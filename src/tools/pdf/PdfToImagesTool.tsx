import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Archive, CheckSquare, Download, Square } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes } from '../../lib/format';
import { closePdfDocument, openPdfDocument, renderPdfPageToBlob, type PdfDocumentProxy } from '../../lib/pdf-client';

interface RenderedPage {
  pageNum: number;
  width: number;
  height: number;
  blob: Blob;
  url: string;
  selected: boolean;
}

export default function PdfToImagesTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const defaultFmt = toolId === 'pdf-to-png' ? 'image/png' : 'image/jpeg';

  const [file, setFile] = useState<File | null>(null);
  const [format, setFormat] = useState<'image/jpeg' | 'image/png'>(defaultFmt);
  const [scale, setScale] = useState<number>(2);
  const [quality, setQuality] = useState<number>(0.9);
  const [pages, setPages] = useState<RenderedPage[]>([]);
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setFormat(toolId === 'pdf-to-png' ? 'image/png' : 'image/jpeg');
  }, [toolId]);

  const clearPages = () => {
    pages.forEach((p) => URL.revokeObjectURL(p.url));
    setPages([]);
  };

  const renderAll = async (incomingFile: File, targetFmt = format, targetScale = scale, targetQ = quality) => {
    setBusy(true);
    setError('');
    setProgress(pick('正在解析 PDF…', 'Loading PDF…'));
    let pdf: PdfDocumentProxy | null = null;
    try {
      pdf = await openPdfDocument(await incomingFile.arrayBuffer());
      const count = pdf.numPages;
      const rendered: RenderedPage[] = [];
      for (let i = 1; i <= count; i++) {
        setProgress(pick(`渲染第 ${i} / ${count} 页…`, `Rendering page ${i} of ${count}…`));
        const { blob, width, height } = await renderPdfPageToBlob(pdf, i, targetScale, targetFmt, targetQ);
        rendered.push({
          pageNum: i,
          width,
          height,
          blob,
          url: URL.createObjectURL(blob),
          selected: true,
        });
      }
      clearPages();
      setFile(incomingFile);
      setPages(rendered);
      setProgress('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setProgress('');
    } finally {
      await closePdfDocument(pdf);
      setBusy(false);
    }
  };

  useEffect(() => {
    const f = consumeFileForTool(toolId ?? 'pdf-to-jpg');
    if (f) void renderAll(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolId]);

  const ext = format === 'image/png' ? 'png' : 'jpg';
  const baseName = file?.name.replace(/\.pdf$/i, '') ?? 'document';

  const toggleAll = (selected: boolean) => {
    setPages((prev) => prev.map((p) => ({ ...p, selected })));
  };

  const downloadZip = async () => {
    const chosen = pages.filter((p) => p.selected);
    if (chosen.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      for (const p of chosen) {
        zip.file(`${baseName}-page-${String(p.pageNum).padStart(3, '0')}.${ext}`, p.blob);
      }
      const archive = await zip.generateAsync({ type: 'blob' });
      downloadBlob(archive, `${baseName}-pages.zip`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-3">
        <div>
          <label className="td-label mb-1 block">{pick('输出格式', 'Output Format')}</label>
          <select
            value={format}
            onChange={(e) => {
              const next = e.target.value as 'image/jpeg' | 'image/png';
              setFormat(next);
              if (file) void renderAll(file, next, scale, quality);
            }}
            className="td-select"
          >
            <option value="image/jpeg">JPG (Compact Photo)</option>
            <option value="image/png">PNG (Lossless Crisp)</option>
          </select>
        </div>

        <div>
          <label className="td-label mb-1 block">{pick('渲染清晰度 (DPI)', 'Render Scale')}</label>
          <select
            value={scale}
            onChange={(e) => {
              const next = Number(e.target.value);
              setScale(next);
              if (file) void renderAll(file, format, next, quality);
            }}
            className="td-select"
          >
            <option value={1}>1× (~72 DPI · Fast)</option>
            <option value={1.5}>1.5× (~108 DPI)</option>
            <option value={2}>2× (~144 DPI · Crisp)</option>
            <option value={3}>3× (~216 DPI · Print)</option>
          </select>
        </div>

        <div>
          <label className="td-label mb-1 block">
            {pick('JPG 质量', 'JPG Quality')}: {Math.round(quality * 100)}%
          </label>
          <input
            type="range"
            min={0.4}
            max={1}
            step={0.05}
            disabled={format === 'image/png'}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            onMouseUp={() => file && void renderAll(file, format, scale, quality)}
            className="mt-2 w-full accent-[var(--brand)]"
          />
        </div>
      </div>

      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={(files) => files[0] && void renderAll(files[0])}
        hint={pick('拖入 PDF 文件，所有页面将在浏览器本地渲染为图片', 'Drop any PDF to convert every page into JPG/PNG locally')}
      />

      {progress && (
        <div className="td-card-flat p-3 font-mono text-xs text-[var(--muted)]">{progress}</div>
      )}

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {pages.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="font-mono text-xs text-[var(--muted)]">
              {pages.length} {pick('页', 'pages')} · {pages.filter((p) => p.selected).length}{' '}
              {pick('已选', 'selected')}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => toggleAll(true)} className="td-btn">
                <CheckSquare className="size-3.5" />
                <span>{pick('全选', 'Select All')}</span>
              </button>
              <button type="button" onClick={() => toggleAll(false)} className="td-btn">
                <Square className="size-3.5" />
                <span>{pick('全不选', 'Select None')}</span>
              </button>
              <button
                type="button"
                onClick={downloadZip}
                disabled={busy || pages.every((p) => !p.selected)}
                className="td-btn td-btn-primary"
              >
                <Archive className="size-4" />
                <span>{busy ? t.common.processing : pick('打包下载 ZIP', 'Download Selected ZIP')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {pages.map((p) => (
              <div key={p.pageNum} className="td-card-flat flex flex-col justify-between gap-2 p-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setPages((prev) =>
                      prev.map((item) =>
                        item.pageNum === p.pageNum ? { ...item, selected: !item.selected } : item,
                      ),
                    )
                  }
                  className="group relative overflow-hidden rounded-md border border-[var(--edge)] bg-white text-left"
                >
                  <img
                    src={p.url}
                    alt={`Page ${p.pageNum}`}
                    className={`aspect-[3/4] w-full object-contain transition-opacity ${p.selected ? 'opacity-100' : 'opacity-45'}`}
                  />
                  <span
                    className={`absolute top-2 right-2 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                      p.selected
                        ? 'bg-[var(--brand)] text-white'
                        : 'bg-zinc-900/70 text-white'
                    }`}
                  >
                    #{p.pageNum}
                  </span>
                </button>
                <div className="flex items-center justify-between gap-1 text-[11px]">
                  <span className="truncate font-mono text-[var(--muted)]">
                    {p.width}×{p.height} · {formatBytes(p.blob.size)}
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadBlob(p.blob, `${baseName}-page-${p.pageNum}.${ext}`)}
                    className="td-btn shrink-0 px-2 py-1 text-[11px]"
                    title={`Download page ${p.pageNum}`}
                  >
                    <Download className="size-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
