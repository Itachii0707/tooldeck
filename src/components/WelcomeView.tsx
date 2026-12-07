import { ArrowRight, BookOpen, Cpu, Pause, Play, Search, ShieldCheck, Sparkles, Upload } from 'lucide-react';
import { motion } from 'motion/react';
import { useI18n } from '../i18n';
import { CATEGORIES, TOOLS } from '../tools/registry';
import type { CategoryId } from '../types/tool';
import { BrandMark } from './BrandMark';
import type { LegalTab } from './LegalModal';
import { MarqueeBanner } from './MarqueeBanner';
import { StaggerText } from './StaggerText';

interface WelcomeViewProps {
  onEnterWorkbench: () => void;
  onSelectCategory: (category: CategoryId) => void;
  onOpenSearch: () => void;
  onOpenLegal: (tab: LegalTab) => void;
  effectiveReduced: boolean;
  osReduced: boolean;
  onToggleMotion: () => void;
}

const GUIDE_STEPS = [
  {
    step: '01',
    icon: Upload,
    title: 'Drop a file or press Ctrl+K',
    body: 'Drop PDFs, Word/Excel/PowerPoint docs, photos, SVG, ZIP, or paste JSON/SQL/JWT — or filter all 691 tools across 12 categories.',
  },
  {
    step: '02',
    icon: ShieldCheck,
    title: 'Process 100% inside browser memory',
    body: 'Canvas, WebAssembly, and Web Crypto execute everything locally on your device. Zero accounts, zero tracking, and 0 Bytes uploaded.',
  },
  {
    step: '03',
    icon: Sparkles,
    title: 'Export cleanly or chain next step',
    body: 'Download results instantly or click Continue with Output to pass edited PDFs and images straight to Compress, Sign, Protect, or ZIP.',
  },
] as const;

export function WelcomeView({
  onEnterWorkbench,
  onSelectCategory,
  onOpenSearch,
  onOpenLegal,
  effectiveReduced,
  osReduced,
  onToggleMotion,
}: WelcomeViewProps) {
  const { locale, t, pick } = useI18n();
  const animKey = effectiveReduced ? 'reduced' : 'live';

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-between gap-8 px-3 py-8 sm:px-6 sm:py-12 lg:px-8">
      <div className="space-y-8">
        {/* Welcome Hero with Option 1 Staggered Kinetic Entrance */}
        <section className="space-y-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-3 rounded-xl border border-[var(--edge)] bg-[var(--surface)] px-3.5 py-2 shadow-[var(--sh-sm)]">
              <BrandMark size={26} />
              <span className="text-xs font-semibold tracking-tight text-[var(--ink)]">
                {pick('欢迎来到 ToolDeck', 'Welcome to ToolDeck')}
              </span>
              <span className="h-3.5 w-px bg-[var(--edge-strong)]" aria-hidden="true" />
              <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--muted)]">
                <span className="size-1.5 rounded-full bg-[var(--success)]" aria-hidden="true" />
                <span>{t.nav.localBadge}</span>
              </span>
            </div>

            {effectiveReduced && (
              <button
                type="button"
                onClick={onToggleMotion}
                className="inline-flex min-h-9 items-center gap-2 rounded-xl border border-[var(--brand)] bg-[var(--brand-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--brand)] shadow-[var(--sh-sm)] transition-colors hover:bg-[var(--brand)] hover:text-white"
              >
                <Play className="size-3.5 shrink-0 fill-current" aria-hidden="true" />
                <span>
                  {osReduced
                    ? 'OS Reduced Motion Active · Play Live Animations'
                    : 'Animations Paused · Play Live Motion'}
                </span>
              </button>
            )}
          </div>

          {locale === 'en' ? (
            <h1 key={animKey} className="font-display-tangled text-balance text-[clamp(2.5rem,5.8vw,4.35rem)] leading-[0.98] tracking-tight text-[var(--ink)]">
              <StaggerText text="One private deck." className="block" startIndex={0} />
              <StaggerText
                text={`${TOOLS.length} local tools.`}
                className="mt-1 block text-[var(--brand)] tabular-nums"
                startIndex={17}
              />
            </h1>
          ) : (
            <h1 key={animKey} className="font-display-tangled text-balance text-3xl leading-[1.06] tracking-tight text-[var(--ink)] sm:text-5xl">
              <StaggerText text={t.home.heroTitle} />
            </h1>
          )}

          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl text-pretty text-sm leading-relaxed text-[var(--muted)] sm:text-base"
          >
            {t.home.heroSubtitle}
          </motion.p>

          {/* Primary Entry CTA + Fast Suite Jump */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex flex-wrap items-center gap-2.5 pt-1"
          >
            <button
              type="button"
              onClick={onEnterWorkbench}
              className="td-btn td-btn-primary min-h-[44px] px-5 text-sm font-semibold shadow-[var(--sh)]"
            >
              <span>{pick('进入工作台', 'Enter Workbench')}</span>
              <ArrowRight className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onOpenSearch}
              className="td-btn min-h-[44px] px-4 text-xs font-semibold"
            >
              <Search className="size-3.5" aria-hidden="true" />
              <span>{pick('搜索全部工具 (Ctrl+K)', 'Quick Search (Ctrl+K)')}</span>
            </button>
            {(['pdf', 'images', 'developer', 'security'] as const).map((catId) => {
              const cat = CATEGORIES.find((c) => c.id === catId);
              if (!cat) return null;
              const CatIcon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className="td-btn min-h-[44px] px-3.5 text-xs font-medium"
                >
                  <CatIcon className="size-3.5 shrink-0" style={{ color: cat.colorVar }} aria-hidden="true" />
                  <span>{t.categories[cat.id].name}</span>
                </button>
              );
            })}
          </motion.div>
        </section>

        {/* Looping Capability Marquee Banner */}
        <MarqueeBanner />

        {/* Quick Simple 3-Step Website Guide */}
        <section aria-labelledby="quick-guide-heading" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <BookOpen className="size-4 text-[var(--brand)]" aria-hidden="true" />
              <h2 id="quick-guide-heading" className="text-sm font-bold tracking-tight text-[var(--ink)] sm:text-base">
                {pick('3步快速上手指南', 'Quick Guide · How ToolDeck Works')}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--muted)]">
              <Cpu className="size-3.5" aria-hidden="true" />
              <span>Offline PWA · 11 Languages · Zero Sign-Up</span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {GUIDE_STEPS.map((item, idx) => {
              const StepIcon = item.icon;
              return (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.28, delay: 0.12 + idx * 0.06, ease: [0.16, 1, 0.3, 1] }}
                  className="td-card flex flex-col gap-3 p-5"
                >
                  <div className="flex items-center justify-between">
                    <span className="inline-flex size-9 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--brand-soft)] text-[var(--brand)]">
                      <StepIcon className="size-4.5" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-xs font-bold tabular-nums text-[var(--muted)]">
                      STEP {item.step}
                    </span>
                  </div>
                  <h3 className="text-[15px] font-semibold tracking-tight text-[var(--ink)]">{item.title}</h3>
                  <p className="text-xs leading-relaxed text-[var(--muted)]">{item.body}</p>
                </motion.div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Bottom Legal & Offline Status Strip */}
      <footer className="flex flex-col items-start justify-between gap-3 border-t border-[var(--edge)] pt-5 text-xs text-[var(--muted)] sm:flex-row sm:items-center">
        <span>{t.home.footerNote}</span>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onToggleMotion}
            className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-2)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
          >
            {effectiveReduced ? <Play className="size-3" aria-hidden="true" /> : <Pause className="size-3" aria-hidden="true" />}
            <span>{effectiveReduced ? 'Motion: Off (Play)' : 'Motion: Live'}</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('privacy')}
            className="font-medium text-[var(--ink-2)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
          >
            Privacy &amp; Terms
          </button>
          <button
            type="button"
            onClick={() => onOpenLegal('offline')}
            className="font-medium text-[var(--ink-2)] underline-offset-4 hover:text-[var(--ink)] hover:underline"
          >
            Offline PWA
          </button>
          <button
            type="button"
            onClick={onEnterWorkbench}
            className="font-semibold text-[var(--brand)] underline-offset-4 hover:underline"
          >
            Skip to All {TOOLS.length} Tools →
          </button>
        </div>
      </footer>
    </div>
  );
}
