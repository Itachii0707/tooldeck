import { useCallback, useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { TopNav, type ActiveRoute } from './components/TopNav';
import { CategoryDrawer } from './components/CategoryDrawer';
import { SearchModal } from './components/SearchModal';
import { HomeView } from './components/HomeView';
import { ToolShell } from './components/ToolShell';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { WelcomeView } from './components/WelcomeView';
import { useMotionMode, useTheme, useToolCollections } from './hooks/usePreferences';
import { PendingPayloadProvider } from './hooks/usePendingPayload';
import { getToolCopy, useI18n } from './i18n';
import { CATEGORIES, getToolById } from './tools/registry';
import type { CategoryId } from './types/tool';

function parseSegments(raw: string): ActiveRoute {
  const clean = raw.replace(/^#?\/+|\/+$/g, '');
  if (!clean) return { type: 'home' };
  const [segment, param] = clean.split('/');
  if (segment === 'tool' && param && getToolById(param)) {
    return { type: 'tool', toolId: param };
  }
  if (segment === 'category' && param && CATEGORIES.some((c) => c.id === param)) {
    return { type: 'category', category: param as CategoryId };
  }
  if (segment === 'favorites') return { type: 'favorites' };
  if (segment === 'recent') return { type: 'recent' };
  return { type: 'home' };
}

function parseBrowserRoute(): ActiveRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (hash) return parseSegments(hash);
  return parseSegments(window.location.pathname);
}

function serializePath(route: ActiveRoute): string {
  switch (route.type) {
    case 'home':
      return '/';
    case 'category':
      return `/category/${route.category}`;
    case 'favorites':
      return '/favorites';
    case 'recent':
      return '/recent';
    case 'tool':
      return `/tool/${route.toolId}`;
  }
}

export default function App() {
  const { t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { motionMode, osReduced, effectiveReduced, toggleMotionMode } = useMotionMode();
  const { favorites, recent, toggleFavorite, recordRecent, clearRecent } = useToolCollections();

  const [route, setRoute] = useState<ActiveRoute>(parseBrowserRoute);
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      const initial = parseBrowserRoute();
      if (initial.type !== 'home') return false;
      return localStorage.getItem('tooldeck-welcomed') !== '1';
    } catch {
      return false;
    }
  });
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTab }>({
    open: false,
    tab: 'privacy',
  });

  const enterWorkbench = useCallback(() => {
    setShowWelcome(false);
    try {
      localStorage.setItem('tooldeck-welcomed', '1');
    } catch {
      // Ignore storage failures in restricted contexts.
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const reopenWelcome = useCallback(() => {
    setShowWelcome(true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Upgrade legacy #/hash URLs smoothly into clean SEO History API paths on mount.
  useEffect(() => {
    if (window.location.hash.startsWith('#/')) {
      const targetPath = serializePath(parseSegments(window.location.hash));
      window.history.replaceState(null, '', targetPath);
    }
  }, []);

  const navigate = useCallback(
    (next: ActiveRoute) => {
      setShowWelcome(false);
      try {
        localStorage.setItem('tooldeck-welcomed', '1');
      } catch {
        // Ignore storage errors.
      }
      setRoute(next);
      const targetPath = serializePath(next);
      if (window.location.pathname !== targetPath || window.location.hash) {
        window.history.pushState(null, '', targetPath);
      }
      if (next.type === 'tool') {
        recordRecent(next.toolId);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [recordRecent],
  );

  useEffect(() => {
    const syncRoute = () => {
      if (window.location.hash.startsWith('#/')) {
        const nextFromHash = parseSegments(window.location.hash);
        window.history.replaceState(null, '', serializePath(nextFromHash));
        setRoute(nextFromHash);
        if (nextFromHash.type === 'tool') recordRecent(nextFromHash.toolId);
        return;
      }
      const next = parseBrowserRoute();
      setRoute(next);
      if (next.type === 'tool') recordRecent(next.toolId);
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, [recordRecent]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentTool = route.type === 'tool' ? getToolById(route.toolId) : undefined;

  useEffect(() => {
    const pageTitle =
      route.type === 'tool' && currentTool
        ? `${getToolCopy(t, currentTool).title} · ToolDeck`
        : route.type === 'category'
          ? `${t.categories[route.category].name} · ToolDeck`
          : t.meta.appTitle;

    const pageDescription =
      route.type === 'tool' && currentTool
        ? getToolCopy(t, currentTool).description
        : route.type === 'category'
          ? t.categories[route.category].description
          : t.meta.appDescription;

    document.title = pageTitle;
    const descMeta = document.querySelector('meta[name="description"]');
    if (descMeta) descMeta.setAttribute('content', pageDescription);
    const canonical = document.querySelector('link[rel="canonical"]');
    if (canonical) {
      canonical.setAttribute('href', `${window.location.origin}${serializePath(route)}`);
    }
  }, [route, currentTool, t]);

  const openLegal = useCallback((tab: LegalTab) => {
    setLegalModal({ open: true, tab });
  }, []);

  return (
    <MotionConfig reducedMotion={motionMode === 'reduced' || effectiveReduced ? 'always' : 'never'}>
      <PendingPayloadProvider>
        <div className="flex min-h-dvh flex-col bg-[var(--paper)] text-[var(--ink)]">
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-50 focus:border-2 focus:border-[var(--ink)] focus:bg-[var(--ink)] focus:px-3 focus:py-1.5 focus:text-xs focus:font-bold focus:uppercase focus:text-[var(--paper)]"
          >
            Skip to content
          </a>

          <TopNav
            route={route}
            onNavigate={navigate}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenSearch={() => setSearchOpen(true)}
            drawerOpen={drawerOpen}
            onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
            favoritesCount={favorites.length}
            recentCount={recent.length}
            onOpenLegal={openLegal}
          />

          <CategoryDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            route={route}
            onNavigate={navigate}
            favoritesCount={favorites.length}
            recentCount={recent.length}
          />

          <main id="main" className="flex flex-1 flex-col">
            {showWelcome && route.type === 'home' ? (
              <WelcomeView
                onEnterWorkbench={enterWorkbench}
                onSelectCategory={(category) => navigate({ type: 'category', category })}
                onOpenSearch={() => setSearchOpen(true)}
                onOpenLegal={openLegal}
                effectiveReduced={effectiveReduced}
                osReduced={osReduced}
                onToggleMotion={toggleMotionMode}
              />
            ) : route.type === 'tool' && currentTool ? (
              <motion.div
                key={`tool-${currentTool.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <ToolShell
                  tool={currentTool}
                  isFavorite={favorites.includes(currentTool.id)}
                  onToggleFavorite={() => toggleFavorite(currentTool.id)}
                  onBackHome={() => navigate({ type: 'home' })}
                  onSelectCategory={(category) => navigate({ type: 'category', category })}
                  onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
                />
              </motion.div>
            ) : (
              <motion.div
                key={`browse-${route.type}-${route.type === 'category' ? route.category : 'all'}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <HomeView
                  mode={route.type === 'tool' ? 'home' : route.type}
                  selectedCategory={route.type === 'category' ? route.category : undefined}
                  favorites={favorites}
                  recent={recent}
                  onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
                  onToggleFavorite={toggleFavorite}
                  onSelectCategory={(category) =>
                    navigate(category ? { type: 'category', category } : { type: 'home' })
                  }
                  onClearRecent={clearRecent}
                  onOpenDrawer={() => setDrawerOpen(true)}
                  onOpenLegal={openLegal}
                  onOpenWelcome={reopenWelcome}
                  effectiveReduced={effectiveReduced}
                  onToggleMotion={toggleMotionMode}
                />
              </motion.div>
            )}
          </main>

          <SearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
          />

          <LegalModal
            open={legalModal.open}
            initialTab={legalModal.tab}
            onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
          />
        </div>
      </PendingPayloadProvider>
    </MotionConfig>
  );
}
