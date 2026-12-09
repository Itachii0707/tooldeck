import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowUpRight,
  LayoutGrid,
  List,
  PanelLeftOpen,
  Pause,
  Play,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getToolCopy, useI18n } from '../i18n';
import { CATEGORIES, TOOLS, getToolById } from '../tools/registry';
import type { CategoryId, ToolDefinition } from '../types/tool';
import { useToolSearch } from '../hooks/useToolSearch';
import { BrandMark } from './BrandMark';
import type { LegalTab } from './LegalModal';
import { MarqueeBanner } from './MarqueeBanner';
import { StaggerText } from './StaggerText';
import { UniversalDropzone } from './UniversalDropzone';

interface HomeViewProps {
  mode: 'home' | 'category' | 'favorites' | 'recent';
  selectedCategory?: CategoryId;
  favorites: string[];
  recent: string[];
  onSelectTool: (toolId: string) => void;
  onToggleFavorite: (toolId: string) => void;
  onSelectCategory: (category?: CategoryId) => void;
  onClearRecent: () => void;
  onOpenDrawer?: () => void;
  onOpenLegal?: (tab: LegalTab) => void;
  onOpenWelcome?: () => void;
  effectiveReduced?: boolean;
  onToggleMotion?: () => void;
}

const CATEGORY_COLOR_MAP = new Map(CATEGORIES.map((c) => [c.id, c.colorVar]));

const HERO_EASE = [0.16, 1, 0.3, 1] as const;

export function HomeView({
  mode,
  selectedCategory,
  favorites,
  recent,
  onSelectTool,
  onToggleFavorite,
  onSelectCategory,
  onClearRecent,
  onOpenDrawer,
  onOpenLegal,
  onOpenWelcome,
  effectiveReduced = false,
  onToggleMotion,
}: HomeViewProps) {
  const { locale, t, pick } = useI18n();
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [showAllPresets, setShowAllPresets] = useState(false);
  const [visibleLimit, setVisibleLimit] = useState(48);

  useEffect(() => {
    setVisibleLimit(48);
  }, [mode, selectedCategory, query, showAllPresets]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<CategoryId, number>();
    for (const tool of TOOLS) {
      counts.set(tool.category, (counts.get(tool.category) ?? 0) + 1);
    }
    return counts;
  }, []);

  const baseTools = useMemo(() => {
    let base: ToolDefinition[];
    if (mode === 'favorites') {
      base = favorites
        .map((id) => getToolById(id))
        .filter((x): x is ToolDefinition => Boolean(x));
    } else if (mode === 'recent') {
      base = recent
        .map((id) => getToolById(id))
        .filter((x): x is ToolDefinition => Boolean(x));
    } else if (selectedCategory) {
      base = TOOLS.filter((tool) => tool.category === selectedCategory);
    } else {
      base = TOOLS;
    }

    return base;
  }, [mode, favorites, recent, selectedCategory]);

  const { results: searchResults, loading: searchLoading, error: searchError } =
    useToolSearch(baseTools, query);

  const visibleTools = useMemo(() => {
    if (query.trim()) return searchResults;
    if (mode !== 'favorites' && mode !== 'recent' && !showAllPresets) {
      return baseTools.filter((tool) => !tool.presetVariant);
    }
    return baseTools;
  }, [baseTools, mode, query, searchResults, showAllPresets]);

  const hiddenPresetCount = useMemo(() => {
    if (query.trim() || mode === 'favorites' || mode === 'recent') return 0;
    const base = selectedCategory ? TOOLS.filter((t) => t.category === selectedCategory) : TOOLS;
    return base.filter((t) => t.presetVariant).length;
  }, [selectedCategory, query, mode]);

  const displayedTools = useMemo(
    () => visibleTools.slice(0, visibleLimit),
    [visibleTools, visibleLimit],
  );

  const quickChips = useMemo(() => {
    const ids = favorites.length > 0 ? favorites.slice(0, 6) : recent.slice(0, 6);
    return ids
      .map((id) => getToolById(id))
      .filter((x): x is ToolDefinition => Boolean(x));
  }, [favorites, recent]);

  const spotlightWorkflows = useMemo(() => {
    const ids = [
      'pdf-compress',
      'pdf-merge',
      'pdf-organize',
      'pdf-to-jpg',
      'pdf-sign',
      'image-compressor',
      'photo-editor',
      'smart-background-remover',
      'image-crop-resize',
      'blur-face-censor',
    ];
    return ids
      .map((id) => getToolById(id))
      .filter((x): x is ToolDefinition => Boolean(x));
  }, []);

  return (
    <div className="mx-auto w-full max-w-6xl px-3 sm:px-6 lg:px-8">
      {/* Architectural Workbench Hero + Smart Dropzone */}
      {mode === 'home' && !selectedCategory && !query && (
        <section className="grid items-center gap-6 py-7 sm:gap-8 sm:py-10 lg:grid-cols-12 lg:py-12">
          <div className="space-y-5 lg:col-span-7">
            {/* Crisp Staggered Display Typography (Option 1 Kinetic Entrance) */}
            {locale === 'en' ? (
              <h1 key={effectiveReduced ? 'reduced' : 'live'} className="font-display-tangled text-balance text-[clamp(2.35rem,5vw,3.9rem)] leading-[0.98] tracking-tight text-[var(--ink)]">
                <StaggerText text="One private deck." className="block" startIndex={0} />
                <StaggerText
                  text={`${TOOLS.length} local tools.`}
                  className="mt-1 block text-[var(--brand)] tabular-nums"
                  startIndex={17}
                />
              </h1>
            ) : (
              <h1 key={effectiveReduced ? 'reduced' : 'live'} className="font-display-tangled text-balance text-3xl leading-[1.06] tracking-tight text-[var(--ink)] sm:text-4xl lg:text-[46px]">
                <StaggerText text={t.home.heroTitle} />
              </h1>
            )}

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.08, ease: HERO_EASE }}
              className="max-w-xl text-pretty text-sm leading-relaxed text-[var(--muted)] sm:text-[15px]"
            >
              {t.home.heroSubtitle}
            </motion.p>

            {/* Primary Workspace Actions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: 0.14, ease: HERO_EASE }}
              className="flex flex-wrap items-center gap-2 pt-0.5"
            >
              {onOpenDrawer && (
                <motion.button
                  type="button"
                  whileHover={{ y: -1 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onOpenDrawer}
                  className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--brand)] bg-[var(--brand)] px-3.5 text-xs font-semibold text-white shadow-[var(--sh-sm)] transition-colors hover:bg-[var(--brand-hover)]"
                >
                  <PanelLeftOpen className="size-3.5" aria-hidden="true" />
                  <span>{pick('按分类浏览全部工具', 'Browse Categories')}</span>
                </motion.button>
              )}
              {(['pdf', 'images', 'developer', 'security'] as const).map((catId) => {
                const cat = CATEGORIES.find((c) => c.id === catId);
                if (!cat) return null;
                const CatIcon = cat.icon;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onSelectCategory(cat.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--edge)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] shadow-[var(--sh-sm)] transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]"
                  >
                    <CatIcon className="size-3.5 shrink-0" style={{ color: cat.colorVar }} aria-hidden="true" />
                    <span>{t.categories[cat.id].name}</span>
                  </button>
                );
              })}
            </motion.div>

            {/* Compact Runtime Spec Strip */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[var(--edge)] pt-3.5 font-mono text-[11px] text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
                <span className="size-1.5 rounded-full bg-[var(--success)]" aria-hidden="true" />
                <span>{t.nav.localBadge}</span>
              </span>
              <span className="tabular-nums">
                {CATEGORIES.length} {t.home.statsCategories}
              </span>
              <span>Web Crypto · Canvas · WASM</span>
              <span>Offline PWA</span>
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1, ease: HERO_EASE }}
            className="lg:col-span-5"
          >
            <UniversalDropzone onOpenTool={onSelectTool} />
          </motion.div>
        </section>
      )}

      {/* Looping Capability Marquee Banner */}
      {mode === 'home' && !selectedCategory && !query && (
        <MarqueeBanner className="mb-5" />
      )}

      {/* Quick-Launch Favorites / Recent Strip */}
      {mode === 'home' && !selectedCategory && !query && quickChips.length > 0 && (
        <section className="mb-4 flex items-center gap-2 overflow-x-auto no-scrollbar rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-3 py-2.5 shadow-[var(--sh-sm)]">
          <span className="td-label shrink-0 pe-1">
            {favorites.length > 0 ? t.home.favoritesTitle : t.home.recentTitle}
          </span>
          {quickChips.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.id}
                type="button"
                onClick={() => onSelectTool(tool.id)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]"
              >
                <Icon className="size-3.5 text-[var(--muted)]" aria-hidden="true" />
                <span>{getToolCopy(t, tool).title}</span>
              </button>
            );
          })}
        </section>
      )}

      {/* Spotlight Workflows (Instant Entry for Everyday PDF & Image Tasks) */}
      {mode === 'home' && !selectedCategory && !query && (
        <section className="mb-5 space-y-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="td-label">{t.home.featuredTitle}</span>
            <span className="font-mono text-[11px] text-[var(--muted)]">PDF &amp; IMAGE SUITE</span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {spotlightWorkflows.map((tool) => {
              const Icon = tool.icon;
              const catColor = CATEGORY_COLOR_MAP.get(tool.category) ?? 'var(--brand)';
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => onSelectTool(tool.id)}
                  className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[var(--edge)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] shadow-[var(--sh-sm)] transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)]"
                >
                  <Icon className="size-3.5 shrink-0" style={{ color: catColor }} aria-hidden="true" />
                  <span>{getToolCopy(t, tool).title}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Section Header for Favorites / Recent / Category */}
      {(mode === 'favorites' || mode === 'recent' || selectedCategory) && (
        <section className="flex flex-wrap items-end justify-between gap-4 py-6 sm:py-8">
          <div>
            <h1 className="font-display-tangled text-2xl text-[var(--ink)] sm:text-3xl">
              {mode === 'favorites'
                ? t.home.favoritesTitle
                : mode === 'recent'
                  ? t.home.recentTitle
                  : selectedCategory
                    ? t.categories[selectedCategory].name
                    : t.nav.allTools}
            </h1>
            {selectedCategory && (
              <p className="mt-2 text-sm text-[var(--muted)]">
                {t.categories[selectedCategory].description}
              </p>
            )}
          </div>
          {mode === 'recent' && recent.length > 0 && (
            <button type="button" onClick={onClearRecent} className="td-btn">
              <Trash2 className="size-3.5" aria-hidden="true" />
              <span>{t.home.clearRecent}</span>
            </button>
          )}
        </section>
      )}

      {/* Catalog Filter & Directory Section */}
      <section className="space-y-5 border-t border-[var(--edge)] py-6 sm:py-8">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          {/* Category Rail with staggered slide-in + kinetic layoutId active indicator */}
          {mode !== 'favorites' && mode !== 'recent' && (
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, ease: HERO_EASE }}
              className="-mx-3 flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto no-scrollbar px-3 pb-1 sm:mx-0 sm:px-0 md:flex-wrap md:overflow-visible md:pb-0"
            >
              <motion.button
                type="button"
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.96 }}
                onClick={() => onSelectCategory(undefined)}
                className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                  !selectedCategory
                    ? 'border-[var(--brand)] text-white'
                    : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]'
                }`}
              >
                {!selectedCategory && (
                  <motion.span
                    layoutId="categoryFilterPill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-[7px] bg-[var(--brand)] shadow-[var(--sh-sm)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10">{t.home.allCategoryFilter}</span>
                <span className="relative z-10 font-mono text-[11px] tabular-nums opacity-85">
                  {TOOLS.length}
                </span>
              </motion.button>

              {CATEGORIES.map((cat, idx) => {
                const active = selectedCategory === cat.id;
                const count = categoryCounts.get(cat.id) ?? 0;
                const CatIcon = cat.icon;
                return (
                  <motion.button
                    key={cat.id}
                    type="button"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.24,
                      delay: Math.min(idx * 0.02, 0.24),
                      ease: HERO_EASE,
                    }}
                    whileHover={{ y: -1 }}
                    whileTap={{ scale: 0.96 }}
                    onClick={() => onSelectCategory(active ? undefined : cat.id)}
                    className={`relative inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--brand)] text-white'
                        : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="categoryFilterPill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 rounded-[7px] bg-[var(--brand)] shadow-[var(--sh-sm)]"
                        aria-hidden="true"
                      />
                    )}
                    <CatIcon
                      className="relative z-10 size-3.5 shrink-0"
                      style={{ color: active ? '#ffffff' : cat.colorVar }}
                      aria-hidden="true"
                    />
                    <span className="relative z-10">{t.categories[cat.id].name}</span>
                    <span className="relative z-10 font-mono text-[11px] tabular-nums opacity-80">
                      {count}
                    </span>
                  </motion.button>
                );
              })}
            </motion.div>
          )}

          {/* Inline Filter Input + View Mode Switch */}
          <div className="flex shrink-0 items-center gap-2 lg:ms-auto">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-3.5 -translate-y-1/2 text-[var(--muted)]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.home.inlineFilterPlaceholder}
                className="td-input h-9 ps-9 pe-8 text-xs"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label={t.common.clear}
                  className="absolute end-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded text-[var(--muted)] hover:text-[var(--ink)]"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                aria-label={pick('网格视图', 'Grid view')}
                className={`inline-flex size-8 items-center justify-center rounded-md transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[var(--sh-sm)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <LayoutGrid className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label={pick('列表视图', 'List view')}
                className={`inline-flex size-8 items-center justify-center rounded-md transition-colors ${
                  viewMode === 'list'
                    ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[var(--sh-sm)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                <List className="size-3.5" aria-hidden="true" />
              </button>
            </div>

            {hiddenPresetCount > 0 && (
              <button
                type="button"
                onClick={() => setShowAllPresets((prev) => !prev)}
                className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 font-mono text-[11px] font-semibold transition-colors ${
                  showAllPresets
                    ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
                    : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--edge-strong)] hover:text-[var(--ink)]'
                }`}
                title={pick('显示或隐藏单项快捷预设卡片（Ctrl+K 搜索始终包含全部工具）', 'Toggle granular preset cards (all presets always remain searchable via Ctrl+K)')}
              >
                <span>{showAllPresets ? pick('仅核心工作室', 'Core Studios') : `+${hiddenPresetCount} Presets`}</span>
              </button>
            )}
          </div>
        </div>

        {/* Empty State */}
        {searchLoading ? (
          <div
            role="status"
            aria-live="polite"
            className="td-card px-6 py-12 text-center text-sm font-medium text-[var(--muted)]"
          >
            {t.common.processing}
          </div>
        ) : searchError ? (
          <div
            role="alert"
            className="td-card px-6 py-8 text-center text-sm font-medium text-[var(--danger)]"
          >
            <p>{t.common.error}</p>
            <p className="mt-1 text-xs">{searchError instanceof Error ? searchError.message : String(searchError)}</p>
          </div>
        ) : visibleTools.length === 0 ? (
          <div className="td-card flex flex-col items-center justify-center px-6 py-16 text-center">
            <p className="text-base font-semibold text-[var(--ink)]">
              {mode === 'favorites'
                ? t.home.emptyFavorites
                : mode === 'recent'
                  ? t.home.emptyRecent
                  : t.home.emptySearchTitle}
            </p>
            <p className="mt-1.5 max-w-md text-xs text-[var(--muted)]">
              {t.home.emptySearchDesc}
            </p>
            {(query || selectedCategory || mode !== 'home') && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  onSelectCategory(undefined);
                }}
                className="button mt-5"
              >
                {t.home.allCategoryFilter}
              </button>
            )}
          </div>
        ) : viewMode === 'grid' && !query.trim() && (selectedCategory === 'pdf' || selectedCategory === 'images') ? (
          <div className="space-y-8">
            {(
              [
                { key: 'organize', label: pick('组织与页面管理', 'Organize & Layout') },
                { key: 'optimize', label: pick('压缩、优化与识别', 'Optimize, Compress & OCR') },
                { key: 'convert', label: pick('格式互转与导出', 'Convert To & From') },
                { key: 'edit', label: pick('编辑、签名与安全防护', 'Edit, Annotate & Security') },
              ] as const
            ).map((grp) => {
              const items = visibleTools.filter((tool) => (tool.taskGroup ?? 'edit') === grp.key);
              if (items.length === 0) return null;
              return (
                <div key={grp.key} className="space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--edge)] pb-2">
                    <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                      {grp.label}
                    </h2>
                    <span className="font-mono text-[11px] tabular-nums text-[var(--muted)]">
                      {items.length}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {items.map((tool) => {
                      const Icon = tool.icon;
                      const meta = getToolCopy(t, tool);
                      const isFav = favorites.includes(tool.id);
                      const catColor = CATEGORY_COLOR_MAP.get(tool.category) ?? 'var(--brand)';
                      return (
                        <motion.div
                          key={tool.id}
                          whileHover={{ y: -2 }}
                          whileTap={{ scale: 0.99 }}
                          transition={{ duration: 0.14, ease: 'easeOut' }}
                          className="card group relative flex flex-col justify-between gap-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => onSelectTool(tool.id)}
                              className="flex min-w-0 items-center gap-2.5 text-start"
                            >
                              <span
                                className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--edge)]"
                                style={{
                                  backgroundColor: `color-mix(in srgb, ${catColor} 12%, transparent)`,
                                  color: catColor,
                                }}
                              >
                                <Icon className="size-[18px]" aria-hidden="true" />
                              </span>
                              <h3 className="truncate text-[15px] font-semibold tracking-tight text-[var(--ink)] group-hover:text-[var(--brand)]">
                                {meta.title}
                              </h3>
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleFavorite(tool.id)}
                              aria-label={isFav ? t.common.removeFavorite : t.common.addFavorite}
                              className="inline-flex size-8 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--hover)] hover:text-[var(--ink)]"
                            >
                              <Star
                                className={`size-4 ${isFav ? 'fill-current text-[var(--yellow)]' : ''}`}
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                          <button
                            type="button"
                            onClick={() => onSelectTool(tool.id)}
                            className="text-start"
                          >
                            <p className="line-clamp-2 text-[13px] leading-relaxed text-[var(--muted)]">
                              {meta.summary}
                            </p>
                          </button>
                        </motion.div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : viewMode === 'grid' ? (
          <motion.div
            key={`grid-${mode}-${selectedCategory ?? 'all'}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: HERO_EASE }}
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
          >
            {displayedTools.map((tool) => {
              const Icon = tool.icon;
              const meta = getToolCopy(t, tool);
              const isFav = favorites.includes(tool.id);
              const catColor = CATEGORY_COLOR_MAP.get(tool.category) ?? 'var(--brand)';

              return (
                <motion.div
                  key={tool.id}
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  transition={{ duration: 0.14, ease: 'easeOut' }}
                  className="card group relative flex flex-col justify-between gap-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectTool(tool.id)}
                      className="flex min-w-0 items-center gap-2.5 text-start"
                    >
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--edge)]"
                        style={{
                          backgroundColor: `color-mix(in srgb, ${catColor} 12%, transparent)`,
                          color: catColor,
                        }}
                      >
                        <Icon className="size-[18px]" aria-hidden="true" />
                      </span>
                      <span className="inline-block truncate rounded bg-[var(--surface-2)] px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-[var(--muted)]">
                        {t.categories[tool.category].name}
                      </span>
                    </button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.8 }}
                      animate={isFav ? { scale: [1, 1.24, 1], rotate: [0, -10, 0] } : { scale: 1, rotate: 0 }}
                      transition={{ duration: 0.24 }}
                      onClick={() => onToggleFavorite(tool.id)}
                      aria-label={isFav ? t.common.removeFavorite : t.common.addFavorite}
                      className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
                    >
                      <Star
                        className={`size-4 ${isFav ? 'fill-current text-[var(--yellow)]' : ''}`}
                        aria-hidden="true"
                      />
                    </motion.button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectTool(tool.id)}
                    className="flex flex-1 flex-col justify-between gap-2.5 text-start"
                  >
                    <div>
                      <h3 className="text-[15px] font-semibold leading-snug tracking-tight text-[var(--ink)] group-hover:text-[var(--brand)]">
                        {meta.title}
                      </h3>
                      <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-[var(--muted)]">
                        {meta.summary}
                      </p>
                    </div>
                    <div className="flex items-center justify-between pt-1 text-xs font-medium text-[var(--muted)] group-hover:text-[var(--brand)]">
                      <span>{pick('打开工具', 'Open tool')}</span>
                      <ArrowUpRight className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
                    </div>
                  </button>
                </motion.div>
              );
            })}
          </motion.div>
        ) : (
          <motion.div
            key={`list-${mode}-${selectedCategory ?? 'all'}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: HERO_EASE }}
            className="td-card divide-y divide-[var(--edge)] overflow-hidden"
          >
            {displayedTools.map((tool) => {
              const Icon = tool.icon;
              const meta = getToolCopy(t, tool);
              const isFav = favorites.includes(tool.id);
              const catColor = CATEGORY_COLOR_MAP.get(tool.category) ?? 'var(--brand)';

              return (
                <div
                  key={tool.id}
                  className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-[var(--hover)]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTool(tool.id)}
                    className="flex min-w-0 flex-1 items-center gap-3.5 text-start"
                  >
                    <span
                      className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--edge)]"
                      style={{
                        backgroundColor: `color-mix(in srgb, ${catColor} 12%, transparent)`,
                        color: catColor,
                      }}
                    >
                      <Icon className="size-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-[var(--ink)]">
                          {meta.title}
                        </span>
                        <span className="hidden shrink-0 rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--muted)] sm:inline-flex">
                          {t.categories[tool.category].name}
                        </span>
                      </div>
                      <p className="truncate text-xs text-[var(--muted)]">{meta.summary}</p>
                    </div>
                  </button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.8 }}
                    animate={isFav ? { scale: [1, 1.24, 1], rotate: [0, -10, 0] } : { scale: 1, rotate: 0 }}
                    transition={{ duration: 0.24 }}
                    onClick={() => onToggleFavorite(tool.id)}
                    aria-label={isFav ? t.common.removeFavorite : t.common.addFavorite}
                    className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--ink)]"
                  >
                    <Star
                      className={`size-4 ${isFav ? 'fill-current text-[var(--yellow)]' : ''}`}
                      aria-hidden="true"
                    />
                  </motion.button>
                </div>
              );
            })}
          </motion.div>
        )}

        {visibleTools.length > displayedTools.length && (
          <div className="td-card flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
            <span className="font-mono text-xs text-[var(--muted)] tabular-nums">
              {pick(
                `已显示 ${displayedTools.length} / ${visibleTools.length} 个工具`,
                `Showing ${displayedTools.length} of ${visibleTools.length} tools`,
              )}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setVisibleLimit((prev) => prev + 72)}
                className="td-btn td-btn-primary"
              >
                {pick(
                  `加载更多 (+${Math.min(72, visibleTools.length - displayedTools.length)})`,
                  `Load +${Math.min(72, visibleTools.length - displayedTools.length)} more`,
                )}
              </button>
              <button
                type="button"
                onClick={() => setVisibleLimit(visibleTools.length)}
                className="td-btn"
              >
                {pick(`显示全部 (${visibleTools.length})`, `Show all (${visibleTools.length})`)}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Clean Footer */}
      <footer className="flex flex-col items-start justify-between gap-4 border-t border-[var(--edge)] py-7 text-xs text-[var(--muted)] sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <BrandMark size={20} />
          <span className="font-semibold text-[var(--ink)]">ToolDeck</span>
          <span aria-hidden="true">·</span>
          <span>{t.home.footerNote}</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <nav aria-label="Legal and documentation" className="flex items-center gap-3">
            {onOpenWelcome && (
              <button
                type="button"
                onClick={onOpenWelcome}
                className="font-medium text-[var(--ink-2)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
              >
                Quick Guide
              </button>
            )}
            {onToggleMotion && (
              <button
                type="button"
                onClick={onToggleMotion}
                className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-2)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
              >
                {effectiveReduced ? <Play className="size-3" aria-hidden="true" /> : <Pause className="size-3" aria-hidden="true" />}
                <span>{effectiveReduced ? 'Motion: Off (Play)' : 'Motion: Live'}</span>
              </button>
            )}
            {onOpenLegal && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="font-medium text-[var(--ink-2)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
                >
                  Privacy &amp; Terms
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLegal('offline')}
                  className="font-medium text-[var(--ink-2)] underline-offset-4 transition-colors hover:text-[var(--ink)] hover:underline"
                >
                  Offline PWA
                </button>
              </>
            )}
          </nav>
          <div className="flex shrink-0 items-center gap-2 font-mono text-[11px] text-[var(--ink)]">
            <span className="size-2 rounded-full bg-[var(--success)]" aria-hidden="true" />
            <span>{t.nav.localBadge}</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
