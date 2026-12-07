import { useEffect, useState } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import { Download } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { downloadBlob, parsePageRanges } from '../../lib/format';
import { closePdfDocument, openPdfDocument, renderPdfPageToBlob, type PdfDocumentProxy } from '../../lib/pdf-client';
import { useI18n } from '../../i18n';

export default function PdfRotateTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [angle, setAngle] = useState<90 | 180 | 270>(90);
  const [rangeExpr, setRangeExpr] = useState('');
  const [thumbUrl, setThumbUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const f = consumeFileForTool('pdf-rotate');
    if (f) void handleFile([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    setThumbUrl('');
    let pdfProxy: PdfDocumentProxy | null = null;
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      setFile(f);
      setPageCount(doc.getPageCount());
      setRangeExpr('');
      pdfProxy = await openPdfDocument(buf);
      const { blob } = await renderPdfPageToBlob(pdfProxy, 1, 0.55, 'image/jpeg', 0.8);
      setThumbUrl(URL.createObjectURL(blob));
    } catch {
      setError(pick('无法读取该 PDF', 'Unable to read PDF'));
    } finally {
      await closePdfDocument(pdfProxy);
    }
  };

  const rotatePdf = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const doc = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const pages = doc.getPages();
      const targetIndices = rangeExpr.trim()
        ? parsePageRanges(rangeExpr, pages.length)
        : pages.map((_, i) => i);
      targetIndices.forEach((idx) => {
        const page = pages[idx];
        const current = page.getRotation().angle;
        page.setRotation(degrees((current + angle) % 360));
      });
      const bytes = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        `${file.name.replace(/\.pdf$/i, '')}-rotated.pdf`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropZone accept="application/pdf,.pdf" onFiles={handleFile} />

      {file && (
        <div className="td-card-flat space-y-4 p-4">
          <div className="text-sm font-bold">
            {file.name} ({pageCount} {pick('页', 'pages')})
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="td-label mb-1 block">{pick('顺时针旋转角度', 'Clockwise Rotation')}</label>
              <select value={angle} onChange={(e) => setAngle(Number(e.target.value) as 90 | 180 | 270)} className="td-select">
                <option value={90}>90°</option>
                <option value={180}>180°</option>
                <option value={270}>270°</option>
              </select>
            </div>
            <div>
              <label className="td-label mb-1 block">
                {pick('指定页码（留空旋转全部）', 'Page Range (blank = all pages)')}
              </label>
              <input
                type="text"
                value={rangeExpr}
                onChange={(e) => setRangeExpr(e.target.value)}
                placeholder={`1-${pageCount}`}
                className="td-input font-mono"
              />
            </div>
          </div>

          {thumbUrl && (
            <div className="flex items-center gap-4 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-3">
              <img
                src={thumbUrl}
                alt="Rotation preview"
                style={{ transform: `rotate(${angle}deg)` }}
                className="h-28 w-28 rounded border border-[var(--edge)] bg-white object-contain transition-transform duration-200"
              />
              <div className="text-xs text-[var(--muted)]">
                {pick(`实时预览：顺时针旋转 ${angle}° 效果（第 1 页）`, `Live preview: Page 1 rotated ${angle}° clockwise before saving.`)}
              </div>
            </div>
          )}

          {error && <div className="text-xs font-bold text-[var(--danger)]">{error}</div>}

          <button type="button" onClick={rotatePdf} disabled={busy} className="td-btn td-btn-primary">
            <Download className="size-4" />
            <span>{busy ? t.common.processing : pick('旋转并下载 PDF', 'Rotate & Download PDF')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
