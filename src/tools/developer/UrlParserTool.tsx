import { useEffect, useMemo, useState } from 'react';
import { Link2, Plus, Trash2 } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';

interface ParamRow {
  id: string;
  key: string;
  value: string;
}

const SAMPLE_URL = 'https://api.example.com:8443/v2/reports/export?format=csv&timezone=UTC&limit=100&include_archived=false#summary';

function parseRows(url: URL): ParamRow[] {
  const rows: ParamRow[] = [];
  let idx = 0;
  url.searchParams.forEach((value, key) => {
    rows.push({ id: `${idx++}-${key}`, key, value });
  });
  return rows;
}

export default function UrlParserTool() {
  const { t, pick } = useI18n();
  const { consumeTextForTool } = usePendingPayload();
  const [rawUrl, setRawUrl] = useState(SAMPLE_URL);

  useEffect(() => {
    const text = consumeTextForTool('url-parser');
    if (text) setRawUrl(text);
  }, [consumeTextForTool]);

  const parsed = useMemo(() => {
    if (!rawUrl.trim()) return null;
    try {
      const u = new URL(rawUrl.trim());
      return { ok: true as const, url: u, params: parseRows(u) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : String(err) };
    }
  }, [rawUrl]);

  const updateUrlParams = (nextParams: Array<{ key: string; value: string }>) => {
    if (!parsed || !parsed.ok) return;
    const u = new URL(parsed.url.toString());
    u.search = '';
    for (const row of nextParams) {
      if (row.key.trim()) u.searchParams.append(row.key, row.value);
    }
    setRawUrl(u.toString());
  };

  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="td-label flex items-center gap-1.5">
            <Link2 className="size-3.5" />
            URL {t.common.input}
          </label>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setRawUrl(SAMPLE_URL)} className="td-btn h-8 text-xs">
              {t.common.sample}
            </button>
            <CopyButton text={rawUrl} className="h-8 text-xs" />
          </div>
        </div>
        <input
          type="text"
          value={rawUrl}
          onChange={(e) => setRawUrl(e.target.value)}
          spellCheck={false}
          className="td-input font-mono text-xs"
          placeholder="https://example.com/path?key=value"
        />
      </div>

      {parsed && !parsed.ok && (
        <div className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--danger)]">
          {t.common.invalid}: {parsed.error}
        </div>
      )}

      {parsed && parsed.ok && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Protocol', value: parsed.url.protocol.replace(/:$/, '') },
              { label: 'Hostname', value: parsed.url.hostname },
              { label: 'Port', value: parsed.url.port || pick('默认端口', '(default)') },
              { label: 'Origin', value: parsed.url.origin },
              { label: 'Pathname', value: parsed.url.pathname },
              { label: 'Hash', value: parsed.url.hash || '—' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-[var(--edge)] bg-[var(--paper-2)] p-3"
              >
                <div className="td-label">{item.label}</div>
                <div className="mt-1 truncate font-mono text-xs font-semibold text-[var(--ink)]">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="td-label">
                {pick('查询参数 (URLSearchParams)', 'Query Parameters')} ({parsed.params.length})
              </span>
              <button
                type="button"
                onClick={() =>
                  updateUrlParams([
                    ...parsed.params.map((p) => ({ key: p.key, value: p.value })),
                    { key: `param_${parsed.params.length + 1}`, value: '' },
                  ])
                }
                className="td-btn h-8 text-xs"
              >
                <Plus className="size-3.5" />
                <span>{pick('添加参数', 'Add param')}</span>
              </button>
            </div>

            {parsed.params.length === 0 ? (
              <div className="rounded-lg border border-dashed border-[var(--edge-strong)] px-4 py-6 text-center text-xs text-[var(--ink-3)]">
                {pick('当前 URL 没有查询参数', 'No query parameters in this URL')}
              </div>
            ) : (
              <div className="space-y-2">
                {parsed.params.map((row, idx) => (
                  <div key={row.id} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
                    <input
                      type="text"
                      value={row.key}
                      onChange={(e) => {
                        const copy = parsed.params.map((p) => ({ key: p.key, value: p.value }));
                        copy[idx].key = e.target.value;
                        updateUrlParams(copy);
                      }}
                      className="td-input font-mono text-xs"
                      placeholder="key"
                    />
                    <input
                      type="text"
                      value={row.value}
                      onChange={(e) => {
                        const copy = parsed.params.map((p) => ({ key: p.key, value: p.value }));
                        copy[idx].value = e.target.value;
                        updateUrlParams(copy);
                      }}
                      className="td-input font-mono text-xs"
                      placeholder="value"
                    />
                    <button
                      type="button"
                      aria-label={t.common.remove}
                      onClick={() => {
                        const copy = parsed.params
                          .filter((_, i) => i !== idx)
                          .map((p) => ({ key: p.key, value: p.value }));
                        updateUrlParams(copy);
                      }}
                      className="td-btn px-2.5 text-[var(--danger)]"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
