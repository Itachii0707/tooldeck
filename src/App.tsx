import { useCallback, useEffect, useState } from 'react';
import { MotionConfig, motion } from 'motion/react';
import { TopNav, type ActiveRoute } from './components/TopNav';
import { CategoryDrawer } from './components/CategoryDrawer';
import { SearchModal } from './components/SearchModal';
import { HomeView } from './components/HomeView';
import { ToolShell } from './components/ToolShell';
import { useTheme, useToolCollections } from './hooks/usePreferences';
import { PendingPayloadProvider } from './hooks/usePendingPayload';
import { getToolCopy, useI18n } from './i18n';
import { CATEGORIES, getToolById } from './tools/registry';
import type { CategoryId } from './types/tool';

function parseHashRoute(): ActiveRoute {
  const hash = window.location.hash.replace(/^#\/?/, '');
  if (!hash) return { type: 'home' };
  const [segment, param] = hash.split('/');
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

function serializeRoute(route: ActiveRoute): string {
  switch (route.type) {
    case 'home':
      return '#/';
    case 'category':
      return `#/category/${route.category}`;
    case 'favorites':
      return '#/favorites';
    case 'recent':
      return '#/recent';
    case 'tool':
      return `#/tool/${route.toolId}`;
  }
}

export default function App() {
  const { t } = useI18n();
  const { theme, toggleTheme } = useTheme();
  const { favorites, recent, toggleFavorite, recordRecent, clearRecent } = useToolCollections();

  const [route, setRoute] = useState<ActiveRoute>(parseHashRoute);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const navigate = useCallback(
    (next: ActiveRoute) => {
      setRoute(next);
      const targetHash = serializeRoute(next);
      if (window.location.hash !== targetHash) {
        window.location.hash = targetHash;
      }
      if (next.type === 'tool') {
        recordRecent(next.toolId);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [recordRecent],
  );

  useEffect(() => {
    const onHashChange = () => {
      const next = parseHashRoute();
      setRoute(next);
      if (next.type === 'tool') recordRecent(next.toolId);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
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
    document.title =
      route.type === 'tool' && currentTool
        ? `${getToolCopy(t, currentTool).title} · ToolDeck`
        : t.meta.appTitle;
  }, [route, currentTool, t]);

  return (
    <MotionConfig reducedMotion="user">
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
          />

          <CategoryDrawer
            open={drawerOpen}
            onClose={() => setDrawerOpen(false)}
            route={route}
            onNavigate={navigate}
            favoritesCount={favorites.length}
            recentCount={recent.length}
          />

          <main id="main" className="flex-1">
            {route.type === 'tool' && currentTool ? (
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
                />
              </motion.div>
            )}
          </main>

          <SearchModal
            open={searchOpen}
            onClose={() => setSearchOpen(false)}
            onSelectTool={(toolId) => navigate({ type: 'tool', toolId })}
          />
        </div>
      </PendingPayloadProvider>
    </MotionConfig>
  );
}
