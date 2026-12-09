import { Suspense, useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, ChevronRight, Sparkles, Star } from 'lucide-react';
import { ErrorBoundary } from './ErrorBoundary';
import { usePendingPayload } from '../hooks/usePendingPayload';
import { subscribeGeneratedOutput } from '../lib/format';
import { CATEGORIES, TOOLS, getToolById } from '../tools/registry';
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
  const { t, pick } = useI18n();
  const { setPendingPayload } = usePendingPayload();
  const Icon = tool.icon;
  const meta = getToolCopy(t, tool);
  const ToolComponent = tool.component;
  const catColor = CATEGORY_COLOR_MAP.get(tool.category) ?? 'var(--brand)';
  const [lastOutput, setLastOutput] = useState<{ file: File; filename: string; kind: 'pdf' | 'image' } | null>(null);

  useEffect(() => {
    setLastOutput(null);
    return subscribeGeneratedOutput(({ blob, filename }) => {
      const lower = filename.toLowerCase();
      const isPdf = blob.type === 'application/pdf' || lower.endsWith('.pdf');
      const isImg = blob.type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp)$/i.test(lower);
      if (!isPdf && !isImg) return;
      const mime = blob.type || (isPdf ? 'application/pdf' : 'image/png');
      const file = new File([blob], filename, { type: mime });
      setLastOutput({ file, filename, kind: isPdf ? 'pdf' : 'image' });
    });
  }, [tool.id]);

  const chainTargets = lastOutput
    ? (lastOutput.kind === 'pdf'
        ? ['pdf-compress', 'pdf-organize', 'pdf-sign', 'pdf-protect', 'pdf-to-jpg', 'pdf-watermark', 'pdf-split']
        : ['image-compressor', 'image-crop-resize', 'photo-editor', 'smart-background-remover', 'exif-stripper', 'images-to-pdf', 'images-to-gif']
      )
        .filter((id) => id !== tool.id)
        .map((id) => getToolById(id))
        .filter((x): x is ToolDefinition => Boolean(x))
        .slice(0, 6)
    : [];

  const handleChainTool = (targetId: string) => {
    if (!lastOutput) return;
    setPendingPayload({ kind: 'file', file: lastOutput.file, targetToolId: targetId });
    onSelectTool(targetId);
  };

  const related = TOOLS.filter(
    (item) => item.category === tool.category && item.id !== tool.id && !item.presetVariant,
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

          <div className="flex min-w-0 flex-wrap items-center gap-2">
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
        <ErrorBoundary resetKey={tool.id} homeLabel={t.common.backHome} onBackHome={onBackHome}>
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
        </ErrorBoundary>
      </div>

      {/* What-Next Output Pipeline Chaining Bar */}
      {lastOutput && chainTargets.length > 0 && (
        <div className="td-card border-[var(--brand)] bg-[var(--brand-soft)]/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
              <Sparkles className="size-4 text-[var(--brand)]" aria-hidden="true" />
              <span>
                {pick(`已生成 ${lastOutput.filename} — 继续下一步操作：`, `Continue with ${lastOutput.filename} →`)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setLastOutput(null)}
              className="text-xs font-medium text-[var(--muted)] hover:text-[var(--ink)]"
            >
              {pick('收起', 'Dismiss')}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {chainTargets.map((nextTool) => {
              const NextIcon = nextTool.icon;
              return (
                <button
                  key={nextTool.id}
                  type="button"
                  onClick={() => handleChainTool(nextTool.id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--edge-strong)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] shadow-[var(--sh-sm)] transition-colors hover:border-[var(--brand)] hover:text-[var(--brand)]"
                >
                  <NextIcon className="size-3.5 text-[var(--brand)]" aria-hidden="true" />
                  <span>{getToolCopy(t, nextTool).title}</span>
                  <ArrowRight className="size-3 text-[var(--muted)]" aria-hidden="true" />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Sticky Bottom Quick Bar */}
      <div className="sticky bottom-0 z-30 -mx-3 flex items-center justify-between gap-2 border-t border-[var(--edge)] bg-[var(--header-bg)] px-3 pt-2.5 pb-[max(0.65rem,env(safe-area-inset-bottom))] backdrop-blur-md sm:hidden">
        <button type="button" onClick={onBackHome} className="td-btn h-9 px-3 text-xs">
          <ArrowLeft className="size-3.5" aria-hidden="true" />
          <span>{t.common.backHome}</span>
        </button>
        {chainTargets[0] ? (
          <button
            type="button"
            onClick={() => handleChainTool(chainTargets[0].id)}
            className="td-btn td-btn-primary h-9 flex-1 justify-center text-xs"
          >
            <span>{getToolCopy(t, chainTargets[0]).title}</span>
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </button>
        ) : (
          <button type="button" onClick={onToggleFavorite} className="td-btn h-9 px-3 text-xs">
            <Star
              className={`size-3.5 ${isFavorite ? 'fill-current text-[var(--yellow)]' : ''}`}
              aria-hidden="true"
            />
            <span>{isFavorite ? t.common.removeFavorite : t.common.addFavorite}</span>
          </button>
        )}
      </div>

      {/* Related Tools Quick-Switcher */}
      {related.length > 0 && (
        <div className="td-card-flat flex flex-wrap items-center gap-2 px-4 py-3">
          <span className="td-label shrink-0 me-1">{t.home.relatedTools}</span>
          {related.map((rel) => {
            const RelIcon = rel.icon;
            return (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectTool(rel.id)}
                className="inline-flex min-h-8 max-w-full items-center gap-1.5 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-1 text-start text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]"
              >
                <RelIcon className="size-3.5 shrink-0 text-[var(--muted)]" aria-hidden="true" />
                <span className="truncate">{getToolCopy(t, rel).title}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
