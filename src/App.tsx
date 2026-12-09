import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { TopNav, type ActiveRoute } from './components/TopNav';
import { HomeView } from './components/HomeView';
import type { LegalTab } from './components/LegalModal';
import { useMotionMode, useTheme, useToolCollections } from './hooks/usePreferences';
import { PendingPayloadProvider } from './hooks/usePendingPayload';
import { getToolCopy, useI18n } from './i18n';
import { CATEGORIES, getToolById } from './tools/registry';
import type { CategoryId } from './types/tool';

const CategoryDrawer = lazy(() =>
  import('./components/CategoryDrawer').then((module) => ({ default: module.CategoryDrawer })),
);
const SearchModal = lazy(() =>
  import('./components/SearchModal').then((module) => ({ default: module.SearchModal })),
);
const ToolShell = lazy(() =>
  import('./components/ToolShell').then((module) => ({ default: module.ToolShell })),
);
const LegalModal = lazy(() =>
  import('./components/LegalModal').then((module) => ({ default: module.LegalModal })),
);
const WelcomeView = lazy(() =>
  import('./components/WelcomeView').then((module) => ({ default: module.WelcomeView })),
);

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
  const [searchRequested, setSearchRequested] = useState(false);
  const [drawerRequested, setDrawerRequested] = useState(false);
  const [legalRequested, setLegalRequested] = useState(false);
  const [legalModal, setLegalModal] = useState<{ open: boolean; tab: LegalTab }>({
    open: false,
    tab: 'privacy',
  });

  const openSearch = useCallback(() => {
    setSearchRequested(true);
    setSearchOpen(true);
  }, []);

  const toggleDrawer = useCallback(() => {
    setDrawerRequested(true);
    setDrawerOpen((prev) => !prev);
  }, []);

  const openDrawer = useCallback(() => {
    setDrawerRequested(true);
    setDrawerOpen(true);
  }, []);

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
        setSearchRequested(true);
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
    setLegalRequested(true);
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
            onOpenSearch={openSearch}
            drawerOpen={drawerOpen}
            onToggleDrawer={toggleDrawer}
            favoritesCount={favorites.length}
            recentCount={recent.length}
            onOpenLegal={openLegal}
          />

          {drawerRequested && (
            <Suspense fallback={null}>
              <CategoryDrawer
                open={drawerOpen}
                onClose={() => setDrawerOpen(false)}
                route={route}
                onNavigate={navigate}
                favoritesCount={favorites.length}
                recentCount={recent.length}
              />
            </Suspense>
          )}

          <main id="main" className="flex flex-1 flex-col">
            {showWelcome && route.type === 'home' ? (
              <Suspense fallback={null}>
                <WelcomeView
                  onEnterWorkbench={enterWorkbench}
                  onSelectCategory={(category) => navigate({ type: 'category', category })}
                  onOpenSearch={openSearch}
                  onOpenLegal={openLegal}
                  effectiveReduced={effectiveReduced}
                  osReduced={osReduced}
                  onToggleMotion={toggleMotionMode}
                />
              </Suspense>
            ) : route.type === 'tool' && currentTool ? (
              <motion.div
                key={`tool-${currentTool.id}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              >
                <Suspense fallback={null}>
                  <ToolShell
                    tool={currentTool}
                    isFavorite={favorites.includes(currentTool.id)}
                    onToggleFavorite={() => toggleFavorite(currentTool.id)}
                    onBackHome={() => navigate({ type: 'home' })}
                    onSelectCategory={(category) => navigate({ type: 'category', category })}
                    onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
                  />
                </Suspense>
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
                  onOpenDrawer={openDrawer}
                  onOpenLegal={openLegal}
                  onOpenWelcome={reopenWelcome}
                  effectiveReduced={effectiveReduced}
                  onToggleMotion={toggleMotionMode}
                />
              </motion.div>
            )}
          </main>

          {searchRequested && (
            <Suspense fallback={null}>
              <SearchModal
                open={searchOpen}
                onClose={() => setSearchOpen(false)}
                onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
              />
            </Suspense>
          )}

          {legalRequested && (
            <Suspense fallback={null}>
              <LegalModal
                open={legalModal.open}
                initialTab={legalModal.tab}
                onClose={() => setLegalModal((prev) => ({ ...prev, open: false }))}
              />
            </Suspense>
          )}
        </div>
      </PendingPayloadProvider>
    </MotionConfig>
  );
}
