import { LOCALES } from '../i18n';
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

const haystackCache = new WeakMap<ToolDefinition, string>();

function getHaystack(tool: ToolDefinition): string {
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

  for (const locale of Object.values(LOCALES)) {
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
export function filterTools(tools: ToolDefinition[], query: string): ToolDefinition[] {
  const q = query.trim();
  if (!q) return tools;
  const terms = fold(q).split(/\s+/).filter(Boolean);

  return tools.filter((tool) => {
    const haystack = getHaystack(tool);
    return terms.every((term) => haystack.includes(term));
  });
}
