import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en } from './locales/en';
import { zhCN } from './locales/zh-CN';
import { es } from './locales/es';
import { fr } from './locales/fr';
import { de } from './locales/de';
import { pt } from './locales/pt';
import { hi } from './locales/hi';
import { ar } from './locales/ar';
import { ja } from './locales/ja';
import { ko } from './locales/ko';
import { vi } from './locales/vi';
import type { LocaleCode, LocaleMessages, ToolLocaleText } from './types';
import type { ToolDefinition } from '../types/tool';

export const LOCALES: Record<LocaleCode, LocaleMessages> = {
  en,
  'zh-CN': zhCN,
  es,
  fr,
  de,
  pt,
  hi,
  ar,
  ja,
  ko,
  vi,
};

export const SUPPORTED_LOCALES: LocaleCode[] = [
  'en',
  'zh-CN',
  'es',
  'fr',
  'de',
  'pt',
  'hi',
  'ar',
  'ja',
  'ko',
  'vi',
];

const STORAGE_KEY = 'tooldeck-locale';

function detectInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LocaleCode | null;
    if (saved && saved in LOCALES) return saved;
  } catch {
    // Ignore storage access failures in private/restricted modes.
  }
  if (typeof navigator !== 'undefined') {
    const lang = navigator.language.toLowerCase();
    if (lang.startsWith('zh')) return 'zh-CN';
    if (lang.startsWith('es')) return 'es';
    if (lang.startsWith('fr')) return 'fr';
    if (lang.startsWith('de')) return 'de';
    if (lang.startsWith('pt')) return 'pt';
    if (lang.startsWith('hi')) return 'hi';
    if (lang.startsWith('ar')) return 'ar';
    if (lang.startsWith('ja')) return 'ja';
    if (lang.startsWith('ko')) return 'ko';
    if (lang.startsWith('vi')) return 'vi';
    if (lang.startsWith('en')) return 'en';
  }
  return 'en';
}

export function getToolCopy(t: LocaleMessages, tool: ToolDefinition): ToolLocaleText {
  const localized = t.tools[tool.id];
  if (localized) return localized;
  return {
    title: tool.title ?? tool.id,
    summary: tool.summary ?? tool.id,
    description: tool.description ?? tool.summary ?? tool.id,
  };
}

interface I18nContextValue {
  locale: LocaleCode;
  t: LocaleMessages;
  setLocale: (next: LocaleCode) => void;
  toggleLocale: () => void;
  pick: (zhText: string, enText: string) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<LocaleCode>(detectInitialLocale);

  const setLocale = useCallback((next: LocaleCode) => {
    if (!(next in LOCALES)) return;
    setLocaleState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Ignore storage failures.
    }
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const idx = SUPPORTED_LOCALES.indexOf(prev);
      const next = SUPPORTED_LOCALES[(idx + 1) % SUPPORTED_LOCALES.length];
      try {
        localStorage.setItem(STORAGE_KEY, next);
      } catch {
        // Ignore storage failures.
      }
      return next;
    });
  }, []);

  const t = LOCALES[locale];
  const [phraseMap, setPhraseMap] = useState<Record<string, Partial<Record<LocaleCode, string>>>>({});

  useEffect(() => {
    document.documentElement.lang = t.meta.htmlLang;
    document.documentElement.dir = t.meta.dir;
  }, [t.meta.htmlLang, t.meta.dir]);

  useEffect(() => {
    if (locale === 'en' || locale === 'zh-CN') return;
    let cancelled = false;
    import('./phrases')
      .then((mod) => {
        if (!cancelled) setPhraseMap(mod.UI_PHRASES);
      })
      .catch(() => {
        // Fallback smoothly to English if phrase chunk cannot be fetched.
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  const pick = useCallback(
    (zhText: string, enText: string) => {
      if (locale === 'zh-CN') return zhText;
      if (locale === 'en') return enText;
      return phraseMap[enText]?.[locale] ?? enText;
    },
    [locale, phraseMap],
  );

  const value = useMemo(
    () => ({ locale, t, setLocale, toggleLocale, pick }),
    [locale, t, setLocale, toggleLocale, pick],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export type { LocaleCode, LocaleMessages };
