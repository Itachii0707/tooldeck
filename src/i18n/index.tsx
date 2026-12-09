import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { en } from './locales/en';
import type { LocaleCode, LocaleMessages, ToolLocaleText } from './types';
import type { ToolDefinition } from '../types/tool';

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

export const LOCALE_INFO: Record<
  LocaleCode,
  Pick<LocaleMessages['meta'], 'label' | 'shortLabel' | 'htmlLang' | 'dir'>
> = {
  en: { label: 'English', shortLabel: 'EN', htmlLang: 'en', dir: 'ltr' },
  'zh-CN': { label: '简体中文', shortLabel: '中文', htmlLang: 'zh-CN', dir: 'ltr' },
  es: { label: 'Español', shortLabel: 'ES', htmlLang: 'es', dir: 'ltr' },
  fr: { label: 'Français', shortLabel: 'FR', htmlLang: 'fr', dir: 'ltr' },
  de: { label: 'Deutsch', shortLabel: 'DE', htmlLang: 'de', dir: 'ltr' },
  pt: { label: 'Português', shortLabel: 'PT', htmlLang: 'pt', dir: 'ltr' },
  hi: { label: 'हिन्दी', shortLabel: 'HI', htmlLang: 'hi', dir: 'ltr' },
  ar: { label: 'العربية', shortLabel: 'العربية', htmlLang: 'ar', dir: 'rtl' },
  ja: { label: '日本語', shortLabel: '日本語', htmlLang: 'ja', dir: 'ltr' },
  ko: { label: '한국어', shortLabel: '한국어', htmlLang: 'ko', dir: 'ltr' },
  vi: { label: 'Tiếng Việt', shortLabel: 'VI', htmlLang: 'vi', dir: 'ltr' },
};

const localeLoaders: Record<LocaleCode, () => Promise<LocaleMessages>> = {
  en: async () => en,
  'zh-CN': () => import('./locales/zh-CN').then((module) => module.zhCN),
  es: () => import('./locales/es').then((module) => module.es),
  fr: () => import('./locales/fr').then((module) => module.fr),
  de: () => import('./locales/de').then((module) => module.de),
  pt: () => import('./locales/pt').then((module) => module.pt),
  hi: () => import('./locales/hi').then((module) => module.hi),
  ar: () => import('./locales/ar').then((module) => module.ar),
  ja: () => import('./locales/ja').then((module) => module.ja),
  ko: () => import('./locales/ko').then((module) => module.ko),
  vi: () => import('./locales/vi').then((module) => module.vi),
};

const loadedLocalePacks: Partial<Record<LocaleCode, LocaleMessages>> = { en };
const localePackPromises: Partial<Record<LocaleCode, Promise<LocaleMessages>>> = {};

export function loadLocale(code: LocaleCode): Promise<LocaleMessages> {
  const loaded = loadedLocalePacks[code];
  if (loaded) return Promise.resolve(loaded);

  const pending = localePackPromises[code];
  if (pending) return pending;

  const request = localeLoaders[code]()
    .then((pack) => {
      loadedLocalePacks[code] = pack;
      return pack;
    })
    .catch((error: unknown) => {
      delete localePackPromises[code];
      throw error;
    });
  localePackPromises[code] = request;
  return request;
}

export function loadAllLocales(): Promise<LocaleMessages[]> {
  return Promise.all(SUPPORTED_LOCALES.map(loadLocale));
}

const STORAGE_KEY = 'tooldeck-locale';

function detectInitialLocale(): LocaleCode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) as LocaleCode | null;
    if (saved && SUPPORTED_LOCALES.includes(saved)) return saved;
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
  const [loadedLocales, setLoadedLocales] = useState<Partial<Record<LocaleCode, LocaleMessages>>>(() => ({
    en,
  }));
  const [localeLoadError, setLocaleLoadError] = useState<unknown>(null);

  const setLocale = useCallback((next: LocaleCode) => {
    if (!SUPPORTED_LOCALES.includes(next)) return;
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

  const t = loadedLocales[locale] ?? en;
  const [phraseMap, setPhraseMap] = useState<Record<string, Partial<Record<LocaleCode, string>>>>({});

  useEffect(() => {
    document.documentElement.lang = LOCALE_INFO[locale].htmlLang;
    document.documentElement.dir = LOCALE_INFO[locale].dir;
  }, [locale]);

  useEffect(() => {
    let cancelled = false;
    setLocaleLoadError(null);
    void loadLocale(locale)
      .then((pack) => {
        if (!cancelled) {
          setLoadedLocales((previous) =>
            previous[locale] === pack ? previous : { ...previous, [locale]: pack },
          );
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          console.error(`Failed to load the ${locale} language pack.`, error);
          setLocaleLoadError(error);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [locale]);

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

  return (
    <I18nContext.Provider value={value}>
      {localeLoadError !== null && (
        <div
          role="alert"
          className="border-b border-[var(--danger)] bg-[var(--surface)] px-4 py-2 text-center text-xs text-[var(--danger)]"
        >
          Could not load {LOCALE_INFO[locale].label}; showing English.{' '}
          {localeLoadError instanceof Error ? localeLoadError.message : String(localeLoadError)}
        </div>
      )}
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n(): I18nContextValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error('useI18n must be used inside <I18nProvider>');
  return ctx;
}

export type { LocaleCode, LocaleMessages };
