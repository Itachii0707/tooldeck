import { useEffect, useMemo, useState } from 'react';
import { ArrowLeftRight } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { useI18n } from '../../i18n';
import { UNIT_CATALOG, UNIT_FAMILIES, type UnitFamilyId } from '../catalog/unitCatalog';

function convertValue(val: number, family: UnitFamilyId, fromId: string, toId: string): number {
  if (!Number.isFinite(val)) return NaN;
  if (family === 'temperature') {
    let celsius = val;
    if (fromId === 'f') celsius = ((val - 32) * 5) / 9;
    else if (fromId === 'k') celsius = val - 273.15;
    else if (fromId === 'r') celsius = ((val - 491.67) * 5) / 9;

    if (toId === 'c') return celsius;
    if (toId === 'f') return (celsius * 9) / 5 + 32;
    if (toId === 'k') return celsius + 273.15;
    if (toId === 'r') return ((celsius + 273.15) * 9) / 5;
    return celsius;
  }

  const units = UNIT_FAMILIES[family].units;
  const fromUnit = units.find((u) => u.id === fromId) ?? units[0];
  const toUnit = units.find((u) => u.id === toId) ?? units[1] ?? units[0];
  return (val * fromUnit.toBase) / toUnit.toBase;
}

function formatNum(n: number, precision: number): string {
  if (!Number.isFinite(n)) return '—';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  if (abs >= 1e12 || abs < 1e-6) return n.toExponential(Math.min(precision, 6));
  return Number(n.toFixed(precision)).toLocaleString('en-US', {
    maximumFractionDigits: precision,
  });
}

export default function UnitEngineTool({ toolId }: { toolId?: string }) {
  const { pick } = useI18n();
  const spec = useMemo(
    () => UNIT_CATALOG.find((item) => item.id === toolId) ?? UNIT_CATALOG[0],
    [toolId],
  );

  const [valueStr, setValueStr] = useState(String(spec.defaultValue ?? 1));
  const [fromId, setFromId] = useState(spec.from);
  const [toId, setToId] = useState(spec.to);
  const [precision, setPrecision] = useState(4);

  useEffect(() => {
    setValueStr(String(spec.defaultValue ?? 1));
    setFromId(spec.from);
    setToId(spec.to);
  }, [spec]);

  const familyData = UNIT_FAMILIES[spec.family];
  const numeric = Number(valueStr);
  const converted = convertValue(numeric, spec.family, fromId, toId);
  const formattedResult = Number.isFinite(converted)
    ? String(Number(converted.toFixed(precision)))
    : '';

  const fromUnit = familyData.units.find((u) => u.id === fromId) ?? familyData.units[0];
  const toUnit = familyData.units.find((u) => u.id === toId) ?? familyData.units[0];

  const swap = () => {
    setFromId(toId);
    setToId(fromId);
    if (Number.isFinite(converted)) {
      setValueStr(String(Number(converted.toFixed(precision))));
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-[1fr_auto_1fr] md:items-end">
        <div className="space-y-2">
          <label className="td-label block">{pick('输入数值', 'From Value')}</label>
          <div className="grid grid-cols-[1fr_140px] gap-2">
            <input
              type="number"
              step="any"
              value={valueStr}
              onChange={(e) => setValueStr(e.target.value)}
              className="td-input font-mono text-base font-semibold tabular-nums"
            />
            <select
              value={fromId}
              onChange={(e) => setFromId(e.target.value)}
              className="td-select"
            >
              {familyData.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.symbol} · {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="button"
          onClick={swap}
          aria-label="Swap units"
          className="td-btn h-10 px-3"
        >
          <ArrowLeftRight className="size-4" />
        </button>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="td-label">{pick('转换结果', 'Converted Result')}</label>
            <CopyButton text={formattedResult} className="h-7 px-2 text-[11px]" />
          </div>
          <div className="grid grid-cols-[1fr_140px] gap-2">
            <input
              type="text"
              readOnly
              value={formatNum(converted, precision)}
              className="td-input bg-[var(--paper-2)] font-mono text-base font-bold tabular-nums"
            />
            <select
              value={toId}
              onChange={(e) => setToId(e.target.value)}
              className="td-select"
            >
              {familyData.units.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.symbol} · {u.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--edge)] py-3">
        <div className="font-mono text-xs text-[var(--ink-3)]">
          1 {fromUnit.symbol} = {formatNum(convertValue(1, spec.family, fromId, toId), 6)} {toUnit.symbol}
        </div>
        <label className="flex items-center gap-2 text-xs font-medium">
          <span className="td-label">{pick('精度', 'Precision')}</span>
          <select
            value={precision}
            onChange={(e) => setPrecision(Number(e.target.value))}
            className="td-select w-24 py-1 text-xs"
          >
            {[2, 4, 6, 8].map((p) => (
              <option key={p} value={p}>
                {p} decimals
              </option>
            ))}
          </select>
        </label>
      </div>

      <div>
        <div className="td-label mb-2.5">
          {pick(`所有 ${familyData.name} 单位对照`, `All ${familyData.name} Equivalents`)}
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {familyData.units.map((u) => {
            const val = convertValue(numeric, spec.family, fromId, u.id);
            return (
              <div
                key={u.id}
                className="flex items-center justify-between border border-[var(--edge)] bg-[var(--paper-2)] px-3 py-2"
              >
                <span className="text-xs text-[var(--ink-3)]">
                  {u.label} ({u.symbol})
                </span>
                <span className="font-mono text-xs font-semibold tabular-nums text-[var(--ink)]">
                  {formatNum(val, precision)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
