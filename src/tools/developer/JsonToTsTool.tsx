import { useEffect, useMemo, useState } from 'react';
import { Braces, Eraser, Sparkles } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { jsonToTypeScript } from '../../lib/json-to-ts';

const SAMPLE_JSON = `{
  "workspace": "ToolDeck",
  "version": 2,
  "localOnly": true,
  "maintainer": {
    "name": "Alex Rivera",
    "role": "Staff Engineer"
  },
  "modules": [
    { "id": "json-to-ts", "category": "developer", "beta": false },
    { "id": "sql-formatter", "category": "developer" }
  ]
}`;

export default function JsonToTsTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool, consumeTextForTool } = usePendingPayload();
  const [input, setInput] = useState(SAMPLE_JSON);
  const [rootName, setRootName] = useState('WorkspaceConfig');
  const [useTypeAlias, setUseTypeAlias] = useState(false);
  const [exportAll, setExportAll] = useState(true);
  const [optionalNullables, setOptionalNullables] = useState(false);

  useEffect(() => {
    const text = consumeTextForTool('json-to-ts');
    if (text) {
      setInput(text);
      return;
    }
    const file = consumeFileForTool('json-to-ts');
    if (file) {
      file.text().then((raw) => setInput(raw)).catch(() => undefined);
    }
  }, [consumeFileForTool, consumeTextForTool]);

  const result = useMemo(() => {
    if (!input.trim()) return { ok: true as const, code: '' };
    try {
      const code = jsonToTypeScript(input, {
        rootName,
        useTypeAlias,
        exportAll,
        optionalNullables,
      });
      return { ok: true as const, code };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }, [input, rootName, useTypeAlias, exportAll, optionalNullables]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3 rounded-lg border border-[var(--edge)] bg-[var(--paper-2)] p-3">
        <div className="w-44">
          <label className="td-label mb-1 block">{pick('根类型名称', 'Root Name')}</label>
          <input
            type="text"
            value={rootName}
            onChange={(e) => setRootName(e.target.value)}
            placeholder="Root"
            className="td-input h-9 font-mono text-xs"
          />
        </div>

        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-[var(--edge)] bg-[var(--surface)] px-3 text-xs font-semibold">
          <input
            type="checkbox"
            checked={useTypeAlias}
            onChange={(e) => setUseTypeAlias(e.target.checked)}
          />
          <span>{pick('使用 type 别名', 'Use type alias')}</span>
        </label>

        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-[var(--edge)] bg-[var(--surface)] px-3 text-xs font-semibold">
          <input
            type="checkbox"
            checked={exportAll}
            onChange={(e) => setExportAll(e.target.checked)}
          />
          <span>export</span>
        </label>

        <label className="flex h-9 cursor-pointer items-center gap-2 rounded-md border border-[var(--edge)] bg-[var(--surface)] px-3 text-xs font-semibold">
          <input
            type="checkbox"
            checked={optionalNullables}
            onChange={(e) => setOptionalNullables(e.target.checked)}
          />
          <span>{pick('null 字段加 ?', 'Optional on null')}</span>
        </label>

        <div className="ms-auto flex items-center gap-2">
          <button type="button" onClick={() => setInput(SAMPLE_JSON)} className="td-btn">
            <Sparkles className="size-3.5" />
            <span>{t.common.sample}</span>
          </button>
          <button type="button" onClick={() => setInput('')} className="td-btn">
            <Eraser className="size-3.5" />
            <span>{t.common.clear}</span>
          </button>
          <CopyButton text={result.ok ? result.code : ''} />
        </div>
      </div>

      {!result.ok && (
        <div className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--danger)]">
          {t.common.error}: {result.error}
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="td-label flex items-center gap-1.5">
              <Braces className="size-3.5" />
              JSON {t.common.input}
            </span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--ink-3)]">
              {input.length} {t.common.characters}
            </span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={16}
            spellCheck={false}
            className="td-textarea min-h-[340px]"
            placeholder="{ ... }"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="td-label">TypeScript {t.common.output}</span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--ink-3)]">
              {result.ok ? `${result.code.split('\n').length} ${t.common.lines}` : t.common.invalid}
            </span>
          </div>
          <textarea
            value={result.ok ? result.code : ''}
            readOnly
            rows={16}
            spellCheck={false}
            className="td-textarea min-h-[340px] bg-[var(--paper-2)]"
            placeholder="export interface Root { ... }"
          />
        </div>
      </div>
    </div>
  );
}
