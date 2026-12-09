import { useEffect, useMemo, useState } from 'react';
import { CopyButton } from '../../components/CopyButton';
import { useI18n } from '../../i18n';
import { CALC_CATALOG } from '../catalog/calcCatalog';

export default function CalcEngineTool({ toolId }: { toolId?: string }) {
  const { pick } = useI18n();
  const spec = useMemo(
    () => CALC_CATALOG.find((item) => item.id === toolId) ?? CALC_CATALOG[0],
    [toolId],
  );

  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(spec.fields.map((f) => [f.key, f.defaultValue])),
  );

  useEffect(() => {
    setValues(Object.fromEntries(spec.fields.map((f) => [f.key, f.defaultValue])));
  }, [spec]);

  const results = useMemo(() => spec.compute(values), [spec, values]);
  const copySummary = results.map((r) => `${r.label}: ${r.value}`).join('\n');

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {spec.fields.map((f) => {
          const inputId = `calc-${toolId ?? 'tool'}-${f.key}`;
          return (
            <div key={f.key} className="space-y-1.5">
              <label htmlFor={inputId} className="td-label block">
                {f.label}
              </label>
              <input
                id={inputId}
                type={f.type}
                step={f.step ?? 'any'}
                value={values[f.key] ?? f.defaultValue}
                onChange={(e) => setValues((prev) => ({ ...prev, [f.key]: e.target.value }))}
                className="td-input font-mono text-sm font-semibold tabular-nums"
              />
            </div>
          );
        })}
      </div>

      <div className="space-y-3 border-t border-[var(--edge)] pt-5">
        <div className="flex items-center justify-between">
          <span className="td-label">{pick('计算结果', 'Calculated Output')}</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setValues(Object.fromEntries(spec.fields.map((f) => [f.key, f.defaultValue])))
              }
              className="td-btn h-8 text-xs"
            >
              Reset
            </button>
            <CopyButton text={copySummary} className="h-8 text-xs" />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((r) => (
            <div
              key={r.label}
              className={`border p-4 ${
                r.highlight
                  ? 'border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]'
                  : 'border-[var(--edge)] bg-[var(--paper-2)] text-[var(--ink)]'
              }`}
            >
              <div className="font-mono text-[11px] uppercase tracking-[0.06em] opacity-75">
                {r.label}
              </div>
              <div className="mt-1.5 break-all font-mono text-lg font-bold tabular-nums">
                {r.value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
