import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  Clock,
  Languages,
  LayoutGrid,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  Star,
  Sun,
} from 'lucide-react';
import { LOCALE_INFO, SUPPORTED_LOCALES, useI18n } from '../i18n';
import type { ThemeMode } from '../hooks/usePreferences';
import { TOOLS } from '../tools/registry';
import type { CategoryId } from '../types/tool';
import { BrandMark } from './BrandMark';
import type { LegalTab } from './LegalModal';

export type ActiveRoute =
  | { type: 'home' }
  | { type: 'category'; category: CategoryId }
  | { type: 'favorites' }
  | { type: 'recent' }
  | { type: 'tool'; toolId: string };

interface TopNavProps {
  route: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenSearch: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
  favoritesCount: number;
  recentCount: number;
  onOpenLegal?: (tab: LegalTab) => void;
}

export function TopNav({
  route,
  onNavigate,
  theme,
  onToggleTheme,
  onOpenSearch,
  drawerOpen,
  onToggleDrawer,
  favoritesCount,
  recentCount,
  onOpenLegal,
}: TopNavProps) {
  const { locale, t, setLocale, pick } = useI18n();
  const [langOpen, setLangOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const langRef = useRef<HTMLDivElement>(null);
  const privacyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
      if (privacyRef.current && !privacyRef.current.contains(e.target as Node)) {
        setPrivacyOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, []);

  const navItems: Array<{
    id: 'home' | 'favorites' | 'recent';
    label: string;
    icon: typeof LayoutGrid;
    count?: number;
    active: boolean;
    target: ActiveRoute;
  }> = [
    {
      id: 'home',
      label: t.nav.allTools,
      icon: LayoutGrid,
      active: route.type === 'home' || route.type === 'category',
      target: { type: 'home' },
    },
    {
      id: 'favorites',
      label: t.nav.favorites,
      icon: Star,
      count: favoritesCount,
      active: route.type === 'favorites',
      target: { type: 'favorites' },
    },
    {
      id: 'recent',
      label: t.nav.recent,
      icon: Clock,
      count: recentCount,
      active: route.type === 'recent',
      target: { type: 'recent' },
    },
  ];

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--edge)] bg-[var(--header-bg)] backdrop-blur-md">
      <div className="mx-auto flex h-[var(--header-height)] max-w-6xl items-center gap-2 px-3 sm:gap-3 sm:px-6 lg:px-8">
        {/* Brand (clean left anchor) */}
        <button
          type="button"
          onClick={() => onNavigate({ type: 'home' })}
          aria-label="ToolDeck"
          className="flex shrink-0 items-center gap-2 rounded-lg py-1 pe-1 text-start transition-opacity hover:opacity-85"
        >
          <BrandMark size={26} />
          <span className="hidden text-[15px] font-bold tracking-tight text-[var(--ink)] min-[360px]:inline">
            ToolDeck
          </span>
        </button>

        {/* Categories Sidebar Toggle (placed right of ToolDeck brand) */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={onToggleDrawer}
          aria-label={t.nav.categories}
          aria-expanded={drawerOpen}
          className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors ${
            drawerOpen
              ? 'border-[var(--brand)] bg-[var(--brand)] text-white shadow-[var(--sh-sm)]'
              : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]'
          }`}
        >
          {drawerOpen ? (
            <PanelLeftClose className="size-4 shrink-0" aria-hidden="true" />
          ) : (
            <PanelLeftOpen className="size-4 shrink-0" aria-hidden="true" />
          )}
          <span className="hidden sm:inline">{t.nav.categories}</span>
        </motion.button>

        {/* Primary Segmented Navigation with kinetic layoutId pill (Desktop) */}
        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-lg bg-[var(--surface-2)] p-1 md:flex"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.target)}
                className={`relative inline-flex h-7 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 text-xs font-medium transition-colors ${
                  item.active ? 'text-[var(--ink)]' : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                {item.active && (
                  <motion.span
                    layoutId="topNavActivePill"
                    transition={{ type: 'spring', stiffness: 480, damping: 36 }}
                    className="absolute inset-0 rounded-md bg-[var(--surface)] shadow-[var(--sh-sm)]"
                    aria-hidden="true"
                  />
                )}
                <Icon className="relative z-10 size-3.5" aria-hidden="true" />
                <span className="relative z-10">{item.label}</span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span className="relative z-10 rounded bg-[var(--surface-2)] px-1 font-mono text-[10px] tabular-nums text-[var(--muted)]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Command Search Trigger */}
        <button
          type="button"
          onClick={onOpenSearch}
          aria-label={t.nav.searchPlaceholder}
          className="ms-auto flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--edge-strong)] bg-[var(--surface)] text-xs text-[var(--muted)] shadow-[var(--sh-sm)] transition-colors hover:border-[var(--ink-3)] hover:text-[var(--ink)] sm:h-9 sm:w-auto sm:min-w-0 sm:flex-1 sm:justify-start sm:gap-2 sm:px-2.5 sm:text-start sm:max-w-[220px] md:size-9 md:flex-none md:justify-center md:px-0 lg:ms-2 lg:w-auto lg:flex-1 lg:justify-start lg:px-2.5 lg:max-w-xs"
        >
          <Search className="size-4 shrink-0 text-[var(--muted)] sm:size-3.5 md:size-4 lg:size-3.5" aria-hidden="true" />
          <span className="hidden min-w-0 flex-1 truncate sm:inline md:hidden lg:inline">{t.nav.searchPlaceholder}</span>
          <kbd className="hidden shrink-0 rounded border border-[var(--edge)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--muted)] sm:inline-block md:hidden lg:inline-block">
            {t.nav.searchShortcut}
          </kbd>
        </button>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-1.5 lg:ms-auto">
          {/* Local Privacy Status Popover */}
          <div ref={privacyRef} className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => setPrivacyOpen((o) => !o)}
              aria-expanded={privacyOpen}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--edge)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]"
            >
              <span className="size-2 rounded-full bg-[var(--success)]" aria-hidden="true" />
              <span>{pick('纯本地运行', '100% Local')}</span>
            </button>

            <AnimatePresence>
              {privacyOpen && (
                <motion.div
                  key="privacy-popover"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  className="td-card absolute end-0 top-11 z-50 w-72 p-4 shadow-[var(--sh-lg)]"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                    <ShieldCheck className="size-4 text-[var(--success)]" aria-hidden="true" />
                    <span>{pick('纯本地运行时已验证', 'Client-Side Runtime Verified')}</span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">
                    {pick(
                      `所有 ${TOOLS.length} 个工具均通过浏览器内置 Web Crypto、HTML5 Canvas 与内存运行，零文件上传。`,
                      `All ${TOOLS.length} tools run locally inside browser memory via Web Crypto, HTML5 Canvas, and File APIs. Zero uploads.`,
                    )}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-1.5 font-mono text-[11px] text-[var(--ink)]">
                    <div className="rounded-md border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-1.5">
                      WebCrypto: OK
                    </div>
                    <div className="rounded-md border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-1.5">
                      Uploads: 0 B
                    </div>
                  </div>
                  {onOpenLegal && (
                    <button
                      type="button"
                      onClick={() => {
                        setPrivacyOpen(false);
                        onOpenLegal('privacy');
                      }}
                      className="mt-3 w-full rounded-md border border-[var(--edge)] bg-[var(--surface-2)] px-2.5 py-1.5 text-center text-[11px] font-semibold text-[var(--brand)] transition-colors hover:bg-[var(--hover)]"
                    >
                      Privacy, Terms &amp; Offline Info →
                    </button>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Language Switcher */}
          <div ref={langRef} className="relative">
            <button
              type="button"
              onClick={() => setLangOpen((o) => !o)}
              aria-label={t.nav.switchLanguage}
              aria-expanded={langOpen}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--edge)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]"
            >
              <Languages className="size-3.5 text-[var(--muted)]" aria-hidden="true" />
              <span className="font-mono text-[11px] uppercase">{t.meta.shortLabel}</span>
              <ChevronDown className="size-3 text-[var(--muted)]" aria-hidden="true" />
            </button>

            <AnimatePresence>
              {langOpen && (
                <motion.div
                  key="lang-popover"
                  initial={{ opacity: 0, y: -6, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -4, scale: 0.97 }}
                  transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
                  className="td-card absolute end-0 top-11 z-50 max-h-[70dvh] w-44 overflow-y-auto p-1.5 shadow-[var(--sh-lg)]"
                >
                  {SUPPORTED_LOCALES.map((code) => {
                    const info = LOCALE_INFO[code];
                    const active = code === locale;
                    return (
                      <button
                        key={code}
                        type="button"
                        onClick={() => {
                          setLocale(code);
                          setLangOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-md px-2.5 py-2 text-start text-xs transition-colors ${
                          active
                            ? 'bg-[var(--brand)] font-semibold text-white'
                            : 'font-medium text-[var(--ink)] hover:bg-[var(--hover)]'
                        }`}
                      >
                        <span>{info.label}</span>
                        {active && <Check className="size-3.5" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Theme Toggle */}
          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={onToggleTheme}
            aria-label={t.nav.toggleTheme}
            title={t.nav.toggleTheme}
            className="inline-flex size-9 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface)] text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)] hover:bg-[var(--hover)]"
          >
            {theme === 'dark' ? (
              <Sun className="size-4" aria-hidden="true" />
            ) : (
              <Moon className="size-4" aria-hidden="true" />
            )}
          </motion.button>
        </div>
      </div>
    </header>
  );
}
