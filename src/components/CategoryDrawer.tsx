import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  LayoutGrid,
  Search,
  Star,
  X,
} from 'lucide-react';
import { getToolCopy, useI18n } from '../i18n';
import { CATEGORIES, TOOLS } from '../tools/registry';
import type { CategoryId } from '../types/tool';
import { useToolSearch } from '../hooks/useToolSearch';
import type { ActiveRoute } from './TopNav';
import { BrandMark } from './BrandMark';

interface CategoryDrawerProps {
  open: boolean;
  onClose: () => void;
  route: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  favoritesCount: number;
  recentCount: number;
}

export function CategoryDrawer({
  open,
  onClose,
  route,
  onNavigate,
  favoritesCount,
  recentCount,
}: CategoryDrawerProps) {
  const { t, pick } = useI18n();
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [expandedCat, setExpandedCat] = useState<CategoryId | null>('pdf');
  const { results: matchingTools, loading: searchLoading, error: searchError } =
    useToolSearch(TOOLS, sidebarQuery);

  const isRtl = t.meta.dir === 'rtl';

  const activeCategory: CategoryId | undefined =
    route.type === 'category'
      ? route.category
      : route.type === 'tool'
        ? TOOLS.find((item) => item.id === route.toolId)?.category
        : undefined;

  useEffect(() => {
    if (activeCategory) {
      setExpandedCat(activeCategory);
    }
  }, [activeCategory]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const toolsByCategory = useMemo(() => {
    const map = new Map<CategoryId, typeof TOOLS>();
    const filtered = sidebarQuery.trim() ? matchingTools : TOOLS;
    for (const cat of CATEGORIES) {
      map.set(
        cat.id,
        filtered.filter((tool) => tool.category === cat.id),
      );
    }
    return map;
  }, [matchingTools, sidebarQuery]);

  const selectTool = (toolId: string) => {
    onNavigate({ type: 'tool', toolId });
    onClose();
  };

  const selectCategory = (category: CategoryId) => {
    onNavigate({ type: 'category', category });
    onClose();
  };

  const selectRoute = (target: ActiveRoute) => {
    onNavigate(target);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.categories}
        >
          {/* Backdrop scrim */}
          <motion.div
            key="drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/45 backdrop-blur-xs"
          />

          {/* Slide-in Left Category Sidebar */}
          <motion.aside
            key="drawer-panel"
            initial={{ x: isRtl ? '100%' : '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: isRtl ? '100%' : '-100%' }}
            transition={{ type: 'spring', stiffness: 420, damping: 36, mass: 0.85 }}
            className="relative z-10 flex h-dvh w-[min(88vw,350px)] flex-col border-e border-[var(--edge-strong)] bg-[var(--surface)] shadow-[var(--sh-lg)]"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[var(--edge)] px-4 py-3.5">
              <div className="flex items-center gap-2.5">
                <BrandMark size={24} />
                <div>
                  <div className="text-sm font-bold tracking-tight text-[var(--ink)]">
                    {t.nav.categories}
                  </div>
                  <div className="font-mono text-[11px] text-[var(--muted)] tabular-nums">
                    {TOOLS.length} {t.home.toolCountSuffix} · {CATEGORIES.length}{' '}
                    {t.home.statsCategories.toLowerCase()}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.nav.closeMenu}
                className="inline-flex size-9 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)]"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            {/* Quick Nav Tabs + Filter */}
            <div className="space-y-2.5 border-b border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-3">
              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => selectRoute({ type: 'home' })}
                  className={`flex min-h-[36px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors ${
                    route.type === 'home'
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                      : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--edge-strong)]'
                  }`}
                >
                  <LayoutGrid className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{t.nav.allTools}</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectRoute({ type: 'favorites' })}
                  className={`flex min-h-[36px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors ${
                    route.type === 'favorites'
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                      : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--edge-strong)]'
                  }`}
                >
                  <Star className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{favoritesCount}</span>
                </button>
                <button
                  type="button"
                  onClick={() => selectRoute({ type: 'recent' })}
                  className={`flex min-h-[36px] items-center justify-center gap-1 rounded-lg border px-2 text-xs font-medium transition-colors ${
                    route.type === 'recent'
                      ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                      : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--edge-strong)]'
                  }`}
                >
                  <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{recentCount}</span>
                </button>
              </div>

              <div className="relative">
                <Search
                  className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--muted)]"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={sidebarQuery}
                  onChange={(e) => setSidebarQuery(e.target.value)}
                  placeholder={pick('筛选分类或工具…', 'Filter tools by category or name…')}
                  className="td-input h-9 ps-8 pe-8 text-xs"
                />
                {sidebarQuery && (
                  <button
                    type="button"
                    onClick={() => setSidebarQuery('')}
                    aria-label={t.common.clear}
                    className="absolute end-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-[var(--muted)] hover:text-[var(--ink)]"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Accordion List with Sliding Staggered Entrance */}
            <div className="flex-1 overflow-y-auto px-3 py-3 space-y-1.5">
              {searchLoading ? (
                <p role="status" aria-live="polite" className="px-3 py-8 text-center text-xs text-[var(--muted)]">
                  {t.common.processing}
                </p>
              ) : searchError ? (
                <p role="alert" className="px-3 py-8 text-center text-xs text-[var(--danger)]">
                  {t.common.error}: {searchError instanceof Error ? searchError.message : String(searchError)}
                </p>
              ) : CATEGORIES.map((cat, catIdx) => {
                const CatIcon = cat.icon;
                const list = toolsByCategory.get(cat.id) ?? [];
                if (sidebarQuery.trim() && list.length === 0) return null;

                const isExpanded = Boolean(sidebarQuery.trim()) || expandedCat === cat.id;
                const previewTools = sidebarQuery.trim() ? list.slice(0, 14) : list.slice(0, 18);

                return (
                  <motion.div
                    key={cat.id}
                    initial={{ opacity: 0, x: isRtl ? 18 : -18 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.22,
                      delay: Math.min(catIdx * 0.025, 0.22),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="overflow-hidden rounded-xl border border-[var(--edge)] bg-[var(--surface)]"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedCat((prev) => (prev === cat.id ? null : cat.id))
                      }
                      aria-expanded={isExpanded}
                      className={`flex min-h-[44px] w-full items-center justify-between gap-2.5 px-3 py-2.5 text-start transition-colors ${
                        isExpanded ? 'bg-[var(--surface-2)]' : 'hover:bg-[var(--hover)]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <span
                          className="flex size-7 shrink-0 items-center justify-center rounded-md border border-[var(--edge)]"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${cat.colorVar} 14%, transparent)`,
                            color: cat.colorVar,
                          }}
                        >
                          <CatIcon className="size-3.5" aria-hidden="true" />
                        </span>
                        <span className="truncate text-xs font-semibold text-[var(--ink)]">
                          {t.categories[cat.id].name}
                        </span>
                      </span>

                      <span className="flex shrink-0 items-center gap-1.5">
                        <span className="rounded bg-[var(--surface)] px-1.5 py-0.5 font-mono text-[10px] font-medium tabular-nums text-[var(--muted)] border border-[var(--edge)]">
                          {list.length}
                        </span>
                        <ChevronDown
                          className={`size-3.5 text-[var(--muted)] transition-transform duration-150 ${
                            isExpanded ? 'rotate-180' : ''
                          }`}
                          aria-hidden="true"
                        />
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          key={`cat-items-${cat.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                          style={{ overflow: 'hidden' }}
                        >
                          <div className="border-t border-[var(--edge)] px-2 py-1.5 space-y-0.5">
                            {previewTools.map((tool, toolIdx) => {
                              const ToolIcon = tool.icon;
                              const isCurrent =
                                route.type === 'tool' && route.toolId === tool.id;
                              return (
                                <motion.button
                                  key={tool.id}
                                  type="button"
                                  initial={{ opacity: 0, x: isRtl ? 10 : -10 }}
                                  animate={{ opacity: 1, x: 0 }}
                                  transition={{
                                    duration: 0.18,
                                    delay: Math.min(toolIdx * 0.015, 0.16),
                                    ease: [0.16, 1, 0.3, 1],
                                  }}
                                  whileHover={{ x: isRtl ? -3 : 3 }}
                                  whileTap={{ scale: 0.98 }}
                                  onClick={() => selectTool(tool.id)}
                                  className={`flex min-h-[36px] w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-start text-xs transition-colors ${
                                    isCurrent
                                      ? 'bg-[var(--brand)] font-semibold text-white'
                                      : 'text-[var(--ink)] hover:bg-[var(--hover)]'
                                  }`}
                                >
                                  <ToolIcon
                                    className={`size-3.5 shrink-0 ${
                                      isCurrent ? 'text-white' : 'text-[var(--muted)]'
                                    }`}
                                    aria-hidden="true"
                                  />
                                  <span className="min-w-0 flex-1 truncate">
                                    {getToolCopy(t, tool).title}
                                  </span>
                                </motion.button>
                              );
                            })}

                            <button
                              type="button"
                              onClick={() => selectCategory(cat.id)}
                              className="mt-1 flex min-h-[34px] w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[var(--brand)] transition-colors hover:bg-[var(--brand-soft)]"
                            >
                              <span>
                                {pick(
                                  `查看全部 ${list.length} 个工具`,
                                  `View all ${list.length} ${t.categories[cat.id].name} tools`,
                                )}
                              </span>
                              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
