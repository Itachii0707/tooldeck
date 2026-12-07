import { useEffect, useMemo, useState } from 'react';
import { Code2, Download, Eraser, Sparkles } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { formatBytes } from '../../lib/format';
import { optimizeSvg, svgToReactJsx } from '../../lib/svg-optimize';

const SAMPLE_SVG = `<?xml version="1.0" encoding="UTF-8"?>
<!-- Sample vector badge -->
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120" fill="none">
  <metadata>Created in Vector Editor</metadata>
  <rect x="8" y="8" width="104" height="104" rx="20" fill="#1D4ED8" />
  <path d="M36 62L52 78L84 44" stroke="#FFFFFF" stroke-width="10" stroke-linecap="round" stroke-linejoin="round" />
</svg>`;

export default function SvgOptimizerTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool, consumeTextForTool } = usePendingPayload();
  const [input, setInput] = useState(SAMPLE_SVG);
  const [removeComments, setRemoveComments] = useState(true);
  const [removeMetadata, setRemoveMetadata] = useState(true);
  const [removeTitleDesc, setRemoveTitleDesc] = useState(false);
  const [collapseWhitespace, setCollapseWhitespace] = useState(true);
  const [previewBg, setPreviewBg] = useState<'checker' | 'light' | 'dark'>('checker');
  const [outputTab, setOutputTab] = useState<'svg' | 'jsx'>('svg');

  useEffect(() => {
    const text = consumeTextForTool('svg-optimizer');
    if (text) {
      setInput(text);
      return;
    }
    const file = consumeFileForTool('svg-optimizer');
    if (file) {
      file.text().then((raw) => setInput(raw)).catch(() => undefined);
    }
  }, [consumeFileForTool, consumeTextForTool]);

  const optimized = useMemo(
    () =>
      optimizeSvg(input, {
        removeComments,
        removeMetadata,
        removeTitleDesc,
        collapseWhitespace,
      }),
    [input, removeComments, removeMetadata, removeTitleDesc, collapseWhitespace],
  );

  const jsxCode = useMemo(() => svgToReactJsx(optimized.optimized), [optimized.optimized]);
  const activeOutput = outputTab === 'jsx' ? jsxCode : optimized.optimized;

  const previewUri = useMemo(() => {
    if (!optimized.optimized.includes('<svg')) return '';
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(optimized.optimized)}`;
  }, [optimized.optimized]);

  const downloadOptimized = () => {
    const blob = new Blob([optimized.optimized], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'optimized.svg';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept=".svg,image/svg+xml"
        onFiles={(files) => {
          files[0]?.text().then((raw) => setInput(raw)).catch(() => undefined);
        }}
        hint={pick('拖入 .svg 文件或直接在下方粘贴 SVG 代码', 'Drop an .svg file or paste SVG markup below')}
      />

      <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-[var(--edge)] bg-[var(--paper-2)] p-3">
        {[
          { label: pick('移除注释', 'Strip comments'), val: removeComments, set: setRemoveComments },
          { label: pick('移除元数据', 'Strip metadata'), val: removeMetadata, set: setRemoveMetadata },
          { label: pick('移除 title/desc', 'Strip title/desc'), val: removeTitleDesc, set: setRemoveTitleDesc },
          { label: pick('压缩空白', 'Collapse whitespace'), val: collapseWhitespace, set: setCollapseWhitespace },
        ].map((opt) => (
          <label
            key={opt.label}
            className="flex h-8 cursor-pointer items-center gap-2 rounded-md border border-[var(--edge)] bg-[var(--surface)] px-2.5 text-xs font-semibold"
          >
            <input type="checkbox" checked={opt.val} onChange={(e) => opt.set(e.target.checked)} />
            <span>{opt.label}</span>
          </label>
        ))}

        <div className="ms-auto flex flex-wrap items-center gap-2">
          <span className="td-badge tabular-nums">
            {formatBytes(optimized.originalBytes)} → {formatBytes(optimized.optimizedBytes)} (-{optimized.savedPercent}%)
          </span>
          <button type="button" onClick={() => setInput(SAMPLE_SVG)} className="td-btn h-8 text-xs">
            <Sparkles className="size-3.5" />
            <span>{t.common.sample}</span>
          </button>
          <button type="button" onClick={() => setInput('')} className="td-btn h-8 text-xs">
            <Eraser className="size-3.5" />
            <span>{t.common.clear}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <span className="td-label">SVG {t.common.input}</span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={12}
            spellCheck={false}
            className="td-textarea min-h-[260px]"
          />
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="td-label">{pick('实时预览', 'Live Preview')}</span>
            <div className="flex items-center gap-1">
              {(['checker', 'light', 'dark'] as const).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  onClick={() => setPreviewBg(bg)}
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${
                    previewBg === bg
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'border-[var(--edge)] bg-[var(--surface)] text-[var(--ink-3)]'
                  }`}
                >
                  {bg}
                </button>
              ))}
            </div>
          </div>

          <div
            className="flex min-h-[260px] items-center justify-center rounded-lg border border-[var(--edge)] p-6"
            style={
              previewBg === 'light'
                ? { backgroundColor: '#ffffff' }
                : previewBg === 'dark'
                  ? { backgroundColor: '#09090b' }
                  : {
                      backgroundImage:
                        'linear-gradient(45deg, var(--surface-2) 25%, transparent 25%), linear-gradient(-45deg, var(--surface-2) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, var(--surface-2) 75%), linear-gradient(-45deg, transparent 75%, var(--surface-2) 75%)',
                      backgroundSize: '16px 16px',
                      backgroundPosition: '0 0, 0 8px, 8px -8px, -8px 0px',
                    }
            }
          >
            {previewUri ? (
              <img src={previewUri} alt="SVG Preview" className="max-h-48 max-w-full object-contain" />
            ) : (
              <span className="text-xs text-[var(--ink-3)]">{pick('请输入有效的 SVG', 'Enter valid SVG markup')}</span>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setOutputTab('svg')}
              className={`td-btn h-8 text-xs ${outputTab === 'svg' ? 'td-btn-primary' : ''}`}
            >
              Optimized SVG
            </button>
            <button
              type="button"
              onClick={() => setOutputTab('jsx')}
              className={`td-btn h-8 text-xs ${outputTab === 'jsx' ? 'td-btn-primary' : ''}`}
            >
              <Code2 className="size-3.5" />
              <span>React JSX</span>
            </button>
          </div>
          <div className="flex items-center gap-2">
            <CopyButton text={activeOutput} className="h-8 text-xs" />
            <button
              type="button"
              onClick={downloadOptimized}
              disabled={!optimized.optimized}
              className="td-btn td-btn-primary h-8 text-xs"
            >
              <Download className="size-3.5" />
              <span>{t.common.download} SVG</span>
            </button>
          </div>
        </div>
        <textarea value={activeOutput} readOnly rows={7} className="td-textarea bg-[var(--paper-2)]" />
      </div>
    </div>
  );
}
