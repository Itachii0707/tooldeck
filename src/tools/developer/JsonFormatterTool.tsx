import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { downloadText } from '../../lib/format';
import { useI18n } from '../../i18n';

const SAMPLE = `{
  "name": "ToolDeck",
  "multilingual": true,
  "locales": ["zh-CN", "en"],
  "privacy": {
    "uploads": 0,
    "clientSide": true
  }
}`;

function sortKeysDeep(val: unknown): unknown {
  if (Array.isArray(val)) return val.map(sortKeysDeep);
  if (val && typeof val === 'object') {
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(val as Record<string, unknown>).sort()) {
      out[k] = sortKeysDeep((val as Record<string, unknown>)[k]);
    }
    return out;
  }
  return val;
}

export default function JsonFormatterTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool, consumeTextForTool } = usePendingPayload();
  const [input, setInput] = useState(SAMPLE);
  const [indent, setIndent] = useState<'2' | '4' | 'tab'>('2');
  const [sortKeys, setSortKeys] = useState(false);

  useEffect(() => {
    const text = consumeTextForTool('json-formatter');
    if (text) {
      setInput(text);
      return;
    }
    const file = consumeFileForTool('json-formatter');
    if (file) {
      file.text().then((raw) => setInput(raw)).catch(() => undefined);
    }
  }, [consumeFileForTool, consumeTextForTool]);

  const parsed = useMemo(() => {
    if (!input.trim()) return { ok: true as const, value: null, formatted: '', minified: '' };
    try {
      const raw = JSON.parse(input);
      const normalized = sortKeys ? sortKeysDeep(raw) : raw;
      const space = indent === 'tab' ? '\t' : Number(indent);
      return {
        ok: true as const,
        value: normalized,
        formatted: JSON.stringify(normalized, null, space),
        minified: JSON.stringify(normalized),
      };
    } catch (e) {
      return { ok: false as const, error: e instanceof Error ? e.message : String(e) };
    }
  }, [input, indent, sortKeys]);

  const [mode, setMode] = useState<'pretty' | 'minify' | 'escape'>('pretty');

  const output = useMemo(() => {
    if (!parsed.ok) return '';
    if (mode === 'minify') return parsed.minified;
    if (mode === 'escape') return JSON.stringify(parsed.formatted);
    return parsed.formatted;
  }, [parsed, mode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setMode('pretty')} className={`td-btn text-xs ${mode === 'pretty' ? 'td-btn-primary' : ''}`}>
          {t.common.format}
        </button>
        <button type="button" onClick={() => setMode('minify')} className={`td-btn text-xs ${mode === 'minify' ? 'td-btn-primary' : ''}`}>
          {t.common.minify}
        </button>
        <button type="button" onClick={() => setMode('escape')} className={`td-btn text-xs ${mode === 'escape' ? 'td-btn-primary' : ''}`}>
          {pick('字符串转义', 'Escape String')}
        </button>

        <select
          value={indent}
          onChange={(e) => setIndent(e.target.value as '2' | '4' | 'tab')}
          className="td-select w-auto text-xs"
        >
          <option value="2">2 {pick('空格', 'spaces')}</option>
          <option value="4">4 {pick('空格', 'spaces')}</option>
          <option value="tab">Tab</option>
        </select>

        <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold">
          <input type="checkbox" checked={sortKeys} onChange={(e) => setSortKeys(e.target.checked)} />
          <span>{pick('按 Key 排序', 'Sort Keys')}</span>
        </label>

        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => setInput(SAMPLE)} className="td-btn text-xs">
            {t.common.sample}
          </button>
          <button type="button" onClick={() => setInput('')} className="td-btn text-xs">
            {t.common.clear}
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="td-label">{t.common.input}</span>
            <span
              className={`font-mono text-xs font-bold ${
                parsed.ok ? 'text-[var(--success)]' : 'text-[var(--danger)]'
              }`}
            >
              {parsed.ok ? t.common.valid : t.common.invalid}
            </span>
          </div>
          <textarea
            rows={14}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            spellCheck={false}
            className="td-textarea"
          />
          {!parsed.ok && (
            <div className="rounded-md border-2 border-[var(--danger)] bg-[var(--danger-soft)] p-2.5 font-mono text-xs text-[var(--danger)]">
              {parsed.error}
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="td-label">{t.common.output}</span>
            <div className="flex gap-2">
              <CopyButton text={output} className="px-2.5 py-1 text-xs" />
              <button
                type="button"
                disabled={!output}
                onClick={() => downloadText(output, 'formatted.json', 'application/json')}
                className="td-btn px-2.5 py-1 text-xs"
              >
                {t.common.download}
              </button>
            </div>
          </div>
          <textarea rows={14} readOnly value={output} className="td-textarea" />
        </div>
      </div>
    </div>
  );
}
