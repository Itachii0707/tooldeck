import { useMemo, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { Download } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes, parsePageRanges } from '../../lib/format';
import { PDF_CATALOG } from '../catalog/pdfCatalog';

export default function PdfEngineTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const spec = useMemo(
    () => PDF_CATALOG.find((item) => item.id === toolId) ?? PDF_CATALOG[0],
    [toolId],
  );

  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [infoLines, setInfoLines] = useState<Array<{ label: string; value: string }>>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [expr, setExpr] = useState('1');
  const [watermark, setWatermark] = useState('CONFIDENTIAL');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadPdf = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    try {
      const doc = await PDFDocument.load(await f.arrayBuffer(), { ignoreEncryption: true });
      const count = doc.getPageCount();
      setFile(f);
      setPageCount(count);
      setTitle(doc.getTitle() ?? '');
      setAuthor(doc.getAuthor() ?? '');
      setSubject(doc.getSubject() ?? '');
      setExpr(spec.mode === 'reorder-pages' ? Array.from({ length: count }, (_, i) => count - i).join(', ') : '1');

      if (spec.mode === 'page-sizes') {
        const rows = doc.getPages().map((p, idx) => {
          const { width, height } = p.getSize();
          return {
            label: `Page ${idx + 1}`,
            value: `${Math.round(width)} × ${Math.round(height)} pt (${Math.round(width * 0.3528)} × ${Math.round(height * 0.3528)} mm)`,
          };
        });
        setInfoLines(rows);
      } else {
        setInfoLines([
          { label: 'File', value: `${f.name} (${formatBytes(f.size)})` },
          { label: 'Pages', value: String(count) },
          { label: 'Title', value: doc.getTitle() || '—' },
          { label: 'Author', value: doc.getAuthor() || '—' },
          { label: 'Creator', value: doc.getCreator() || '—' },
          { label: 'Producer', value: doc.getProducer() || '—' },
        ]);
      }
    } catch {
      setError(pick('无法读取该 PDF 文件', 'Unable to parse PDF file'));
    }
  };

  const runAction = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const bytes = await file.arrayBuffer();
      const src = await PDFDocument.load(bytes, { ignoreEncryption: true });
      const base = file.name.replace(/\.pdf$/i, '');

      if (spec.mode === 'metadata-edit') {
        src.setTitle(title);
        src.setAuthor(author);
        src.setSubject(subject);
        const out = await src.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-meta.pdf`);
      } else if (spec.mode === 'remove-pages') {
        const removeSet = new Set(parsePageRanges(expr, src.getPageCount()));
        const keep = Array.from({ length: src.getPageCount() }, (_, i) => i).filter((i) => !removeSet.has(i));
        if (keep.length === 0) throw new Error('Cannot remove all pages');
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, keep);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-trimmed.pdf`);
      } else if (spec.mode === 'reorder-pages') {
        const order = expr
          .split(/[\s,]+/)
          .map((s) => Number(s) - 1)
          .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < src.getPageCount());
        if (order.length === 0) throw new Error('Provide valid 1-based page numbers');
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, order);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-reordered.pdf`);
      } else if (spec.mode === 'watermark') {
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        for (const page of src.getPages()) {
          const { width, height } = page.getSize();
          page.drawText(watermark || 'CONFIDENTIAL', {
            x: width * 0.2,
            y: height * 0.45,
            size: Math.max(24, Math.min(54, width / 11)),
            font,
            color: rgb(0.55, 0.55, 0.55),
            opacity: 0.35,
            rotate: degrees(35),
          });
        }
        const out = await src.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-watermarked.pdf`);
      } else if (spec.mode === 'blank-page') {
        src.addPage([595.28, 841.89]);
        const out = await src.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-with-blank.pdf`);
      } else if (spec.mode === 'clean-resave') {
        const outDoc = await PDFDocument.create();
        const indices = src.getPageIndices();
        const copied = await outDoc.copyPages(src, indices);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-clean.pdf`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={(f) => void loadPdf(f)}
        hint={pick('拖入本地 PDF，全程在浏览器内存中处理', 'Drop a local PDF — processed inside browser memory')}
      />

      {error && (
        <div className="border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {file && (
        <div className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {infoLines.map((row) => (
              <div key={row.label} className="border border-[var(--edge)] bg-[var(--paper-2)] p-3">
                <div className="td-label">{row.label}</div>
                <div className="mt-1 truncate font-mono text-xs font-semibold">{row.value}</div>
              </div>
            ))}
          </div>

          {spec.mode === 'metadata-edit' && (
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="td-label mb-1 block">Title</label>
                <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} className="td-input text-xs" />
              </div>
              <div>
                <label className="td-label mb-1 block">Author</label>
                <input type="text" value={author} onChange={(e) => setAuthor(e.target.value)} className="td-input text-xs" />
              </div>
              <div>
                <label className="td-label mb-1 block">Subject</label>
                <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} className="td-input text-xs" />
              </div>
            </div>
          )}

          {(spec.mode === 'remove-pages' || spec.mode === 'reorder-pages') && (
            <div className="max-w-md">
              <label className="td-label mb-1 block">
                {spec.mode === 'remove-pages'
                  ? `Pages to remove (1–${pageCount}, e.g. 1, 3-4)`
                  : `New page sequence (1–${pageCount})`}
              </label>
              <input type="text" value={expr} onChange={(e) => setExpr(e.target.value)} className="td-input font-mono text-xs" />
            </div>
          )}

          {spec.mode === 'watermark' && (
            <div className="max-w-md">
              <label className="td-label mb-1 block">Watermark Text</label>
              <input type="text" value={watermark} onChange={(e) => setWatermark(e.target.value)} className="td-input text-xs" />
            </div>
          )}

          {spec.mode !== 'metadata-view' && spec.mode !== 'page-sizes' && (
            <button type="button" onClick={() => void runAction()} disabled={busy} className="td-btn td-btn-primary">
              <Download className="size-3.5" />
              <span>{busy ? t.common.processing : t.common.download} PDF</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
