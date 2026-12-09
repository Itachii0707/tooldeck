import { loadAllLocales } from '../i18n';
import type { LocaleMessages } from '../i18n';
import type { ToolDefinition } from '../types/tool';

/**
 * Normalize a string for accent-insensitive matching: lowercase, then
 * decompose diacritics (ç → c, é → e, ...) so queries like "diferencas"
 * still match "diferenças".
 */
function fold(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

const QUERY_FILLER_WORDS = new Set([
  'a',
  'an',
  'can',
  'do',
  'for',
  'how',
  'i',
  'into',
  'make',
  'me',
  'my',
  'please',
  'the',
  'to',
  'turn',
  'want',
  'you',
]);

const SEARCH_SYNONYMS: Record<string, readonly string[]> = {
  smaller: ['compress', 'reduce', 'resize', 'shrink'],
  shrink: ['compress', 'reduce', 'resize', 'smaller'],
  reduce: ['compress', 'resize', 'shrink', 'smaller'],
  resize: ['dimensions', 'scale'],
  photo: ['image'],
  image: ['photo'],
  convert: ['format', 'transform'],
  remove: ['delete', 'strip'],
};

const haystackCache = new WeakMap<ToolDefinition, string>();
let localePacksPromise: Promise<LocaleMessages[]> | undefined;

function loadSearchLocalePacks(): Promise<LocaleMessages[]> {
  if (!localePacksPromise) {
    localePacksPromise = loadAllLocales().catch((error: unknown) => {
      localePacksPromise = undefined;
      throw error;
    });
  }
  return localePacksPromise;
}

function getHaystack(tool: ToolDefinition, locales: LocaleMessages[]): string {
  const cached = haystackCache.get(tool);
  if (cached !== undefined) return cached;

  const parts: string[] = [
    tool.id,
    tool.category,
    tool.title ?? '',
    tool.summary ?? '',
    tool.description ?? '',
    ...tool.keywords,
  ];

  for (const locale of locales) {
    const tt = locale.tools[tool.id];
    if (tt) {
      parts.push(tt.title, tt.summary, tt.description);
    }
    const cat = locale.categories[tool.category];
    if (cat) {
      parts.push(cat.name);
    }
  }

  const folded = fold(parts.join(' '));
  haystackCache.set(tool, folded);
  return folded;
}

/**
 * Search tools across ALL installed locales + English catalog metadata.
 */
export async function filterTools(tools: ToolDefinition[], query: string): Promise<ToolDefinition[]> {
  const q = query.trim();
  if (!q) return tools;
  const terms = fold(q)
    .split(/\s+/)
    .filter((term) => term && !QUERY_FILLER_WORDS.has(term));
  if (terms.length === 0) return tools;
  const locales = await loadSearchLocalePacks();

  return tools.filter((tool) => {
    const haystack = getHaystack(tool, locales);
    return terms.every((term) =>
      [term, ...(SEARCH_SYNONYMS[term] ?? [])].some((candidate) =>
        haystack.includes(candidate),
      ),
    );
  });
}
