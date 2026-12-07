import { useEffect, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download, Gauge } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes } from '../../lib/format';
import { closePdfDocument, openPdfDocument, renderPdfPageToBlob, type PdfDocumentProxy } from '../../lib/pdf-client';

type CompressionPreset = 'lossless-structure' | 'balanced-110' | 'extreme-72' | 'print-150';

export default function PdfCompressTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const [file, setFile] = useState<File | null>(null);
  const [preset, setPreset] = useState<CompressionPreset>('balanced-110');
  const [quality, setQuality] = useState(0.72);
  const [result, setResult] = useState<{ blob: Blob; originalSize: number; pages: number } | null>(null);
  const [progress, setProgress] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const f = consumeFileForTool('pdf-compress');
    if (f) {
      setFile(f);
      setResult(null);
    }
  }, [consumeFileForTool]);

  const handleFiles = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    setResult(null);
    setError('');
  };

  const compress = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    setResult(null);
    let pdf: PdfDocumentProxy | null = null;
    try {
      const srcBytes = await file.arrayBuffer();

      if (preset === 'lossless-structure') {
        setProgress(pick('清理元数据与对象流压缩…', 'Cleaning structure & compressing object streams…'));
        const src = await PDFDocument.load(srcBytes, { ignoreEncryption: true });
        const cleanDoc = await PDFDocument.create();
        const copied = await cleanDoc.copyPages(src, src.getPageIndices());
        copied.forEach((p) => cleanDoc.addPage(p));
        const out = await cleanDoc.save({ useObjectStreams: true, addDefaultPage: false });
        const blob = new Blob([new Uint8Array(out)], { type: 'application/pdf' });
        setResult({ blob, originalSize: file.size, pages: copied.length });
        setProgress('');
        return;
      }

      const scale = preset === 'extreme-72' ? 1.0 : preset === 'print-150' ? 2.0 : 1.5;
      const jpgQuality = preset === 'extreme-72' ? Math.min(quality, 0.58) : quality;

      pdf = await openPdfDocument(srcBytes);
      const outDoc = await PDFDocument.create();
      for (let i = 1; i <= pdf.numPages; i++) {
        setProgress(pick(`压缩第 ${i} / ${pdf.numPages} 页…`, `Compressing page ${i} of ${pdf.numPages}…`));
        const page = await pdf.getPage(i);
        const origVp = page.getViewport({ scale: 1 });
        const { blob } = await renderPdfPageToBlob(pdf, i, scale, 'image/jpeg', jpgQuality);
        const embedded = await outDoc.embedJpg(await blob.arrayBuffer());
        const outPage = outDoc.addPage([origVp.width, origVp.height]);
        outPage.drawImage(embedded, {
          x: 0,
          y: 0,
          width: origVp.width,
          height: origVp.height,
        });
      }

      const outBytes = await outDoc.save({ useObjectStreams: true });
      const blob = new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' });
      setResult({ blob, originalSize: file.size, pages: pdf.numPages });
      setProgress('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setProgress('');
    } finally {
      await closePdfDocument(pdf);
      setBusy(false);
    }
  };

  const savedPct = result
    ? Math.round(((result.originalSize - result.blob.size) / Math.max(1, result.originalSize)) * 100)
    : 0;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="td-label mb-1 block">{pick('压缩模式', 'Compression Level')}</label>
          <select
            value={preset}
            onChange={(e) => {
              setPreset(e.target.value as CompressionPreset);
              setResult(null);
            }}
            className="td-select"
          >
            <option value="balanced-110">Recommended (110 DPI · Small Size & Good Clarity)</option>
            <option value="extreme-72">Extreme (72 DPI · Maximum Size Reduction)</option>
            <option value="print-150">Less Compression (150 DPI · High Visual Detail)</option>
            <option value="lossless-structure">Lossless Structure Clean (Preserves Selectable Text)</option>
          </select>
        </div>

        <div>
          <label className="td-label mb-1 block">
            {pick('JPEG 图像压缩质量', 'Image Quality')}: {Math.round(quality * 100)}%
          </label>
          <input
            type="range"
            min={0.35}
            max={0.92}
            step={0.03}
            disabled={preset === 'lossless-structure'}
            value={quality}
            onChange={(e) => setQuality(Number(e.target.value))}
            className="mt-2 w-full accent-[var(--brand)]"
          />
        </div>
      </div>

      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={handleFiles}
        hint={pick('拖入扫描件或图文 PDF，在本地压缩文件体积', 'Drop a heavy PDF to reduce file size 100% locally in your browser')}
      />

      {file && (
        <div className="td-card-flat space-y-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold">{file.name}</div>
              <div className="font-mono text-xs text-[var(--muted)]">
                {pick('原始体积', 'Original size')}: {formatBytes(file.size)}
              </div>
            </div>
            <button type="button" onClick={compress} disabled={busy} className="td-btn td-btn-primary">
              <Gauge className="size-4" />
              <span>{busy ? t.common.processing : pick('开始压缩 PDF', 'Compress PDF')}</span>
            </button>
          </div>

          {progress && <div className="font-mono text-xs text-[var(--muted)]">{progress}</div>}
          {error && <div className="text-xs font-semibold text-[var(--danger)]">{error}</div>}

          {result && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-3.5">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-sm font-bold">
                  <span>{formatBytes(result.originalSize)} → {formatBytes(result.blob.size)}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                      savedPct > 0
                        ? 'bg-[var(--success-soft)] text-[var(--success)]'
                        : 'bg-[var(--warning-soft)] text-[var(--warning)]'
                    }`}
                  >
                    {savedPct > 0 ? `-${savedPct}% saved` : 'Already minimal vector PDF'}
                  </span>
                </div>
                <p className="text-xs text-[var(--muted)]">
                  {result.pages} {pick('页', 'pages')} ·{' '}
                  {preset === 'lossless-structure'
                    ? pick('文本层已保留；若需更高压缩请选择图像重压缩模式', 'Vector text preserved; pick a DPI tier above for heavier scan reduction')
                    : pick('已按目标分辨率本地重编码完成', 'Re-encoded locally cleanly')}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  downloadBlob(result.blob, `${file.name.replace(/\.pdf$/i, '')}-compressed.pdf`)
                }
                className="td-btn td-btn-primary"
              >
                <Download className="size-4" />
                <span>{t.common.download}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
