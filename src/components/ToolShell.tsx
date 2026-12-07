import { Suspense } from 'react';
import { ArrowLeft, ChevronRight, Star } from 'lucide-react';
import { CATEGORIES, TOOLS } from '../tools/registry';
import { getToolCopy, useI18n } from '../i18n';
import type { CategoryId, ToolDefinition } from '../types/tool';

interface ToolShellProps {
  tool: ToolDefinition;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  onBackHome: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onSelectTool: (toolId: string) => void;
}

const CATEGORY_COLOR_MAP = new Map(CATEGORIES.map((c) => [c.id, c.colorVar]));

export function ToolShell({
  tool,
  isFavorite,
  onToggleFavorite,
  onBackHome,
  onSelectCategory,
  onSelectTool,
}: ToolShellProps) {
  const { t } = useI18n();
  const Icon = tool.icon;
  const meta = getToolCopy(t, tool);
  const ToolComponent = tool.component;
  const catColor = CATEGORY_COLOR_MAP.get(tool.category) ?? 'var(--brand)';
  const related = TOOLS.filter(
    (item) => item.category === tool.category && item.id !== tool.id,
  ).slice(0, 12);

  return (
    <div
      data-cat={tool.category}
      className="mx-auto w-full max-w-6xl space-y-5 px-3 py-5 sm:space-y-6 sm:px-6 sm:py-7 lg:px-8"
    >
      {/* Breadcrumb & Tool Header */}
      <div className="td-card p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-[var(--muted)]"
          >
            <button
              type="button"
              onClick={onBackHome}
              className="rounded px-1 py-0.5 transition-colors hover:text-[var(--ink)]"
            >
              ToolDeck
            </button>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onSelectCategory(tool.category)}
              className="rounded px-1 py-0.5 transition-colors hover:text-[var(--ink)]"
            >
              {t.categories[tool.category].name}
            </button>
            <ChevronRight className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate font-semibold text-[var(--ink)]">{meta.title}</span>
          </nav>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onToggleFavorite} className="td-btn">
              <Star
                className={`size-3.5 ${isFavorite ? 'fill-current text-[var(--yellow)]' : ''}`}
                aria-hidden="true"
              />
              <span>{isFavorite ? t.common.removeFavorite : t.common.addFavorite}</span>
            </button>
            <button type="button" onClick={onBackHome} className="td-btn">
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              <span>{t.common.backHome}</span>
            </button>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-3.5 sm:mt-5">
          <span
            className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-[var(--edge)]"
            style={{
              backgroundColor: `color-mix(in srgb, ${catColor} 12%, transparent)`,
              color: catColor,
            }}
          >
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h1 className="swiss-heading text-xl text-[var(--ink)] sm:text-2xl">{meta.title}</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">{meta.description}</p>
          </div>
        </div>
      </div>

      {/* Main Tool Workspace */}
      <div className="td-card overflow-hidden p-4 shadow-[var(--sh)] sm:p-6">
        <Suspense
          fallback={
            <div className="space-y-3 py-6" aria-label={t.common.loadingTool}>
              <div className="h-9 w-56 animate-pulse rounded-lg bg-[var(--surface-2)]" />
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="h-64 animate-pulse rounded-xl bg-[var(--surface-2)]" />
                <div className="h-64 animate-pulse rounded-xl bg-[var(--surface-2)]" />
              </div>
            </div>
          }
        >
          <ToolComponent toolId={tool.id} />
        </Suspense>
      </div>

      {/* Related Tools Quick-Switcher */}
      {related.length > 0 && (
        <div className="td-card-flat flex items-center gap-2 overflow-x-auto no-scrollbar px-4 py-3 sm:flex-wrap">
          <span className="td-label shrink-0 me-1">{t.home.relatedTools}</span>
          {related.map((rel) => {
            const RelIcon = rel.icon;
            return (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectTool(rel.id)}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]"
              >
                <RelIcon className="size-3.5 text-[var(--muted)]" aria-hidden="true" />
                <span>{getToolCopy(t, rel).title}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
