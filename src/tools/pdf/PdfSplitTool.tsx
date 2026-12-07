import { useEffect, useMemo, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Download } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { downloadBlob, formatBytes, parsePageRanges } from '../../lib/format';
import { closePdfDocument, openPdfDocument, renderPdfPageToBlob, type PdfDocumentProxy } from '../../lib/pdf-client';
import { useI18n } from '../../i18n';

export default function PdfSplitTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const [file, setFile] = useState<File | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [rangeExpr, setRangeExpr] = useState('1');
  const [thumbs, setThumbs] = useState<Array<{ page: number; url: string }>>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const f = consumeFileForTool('pdf-split');
    if (f) void handleFile([f]);
  }, [consumeFileForTool]);

  const handleFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    thumbs.forEach((th) => URL.revokeObjectURL(th.url));
    setThumbs([]);
    let pdfProxy: PdfDocumentProxy | null = null;
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setFile(f);
      setPageCount(count);
      setRangeExpr(count > 1 ? `1-${Math.min(3, count)}` : '1');

      pdfProxy = await openPdfDocument(buf);
      const previewCap = Math.min(count, 24);
      const nextThumbs: Array<{ page: number; url: string }> = [];
      for (let i = 1; i <= previewCap; i++) {
        const { blob } = await renderPdfPageToBlob(pdfProxy, i, 0.36, 'image/jpeg', 0.7);
        nextThumbs.push({ page: i, url: URL.createObjectURL(blob) });
      }
      setThumbs(nextThumbs);
    } catch {
      setError(pick('无法解析该 PDF 文件', 'Unable to load PDF file'));
    } finally {
      await closePdfDocument(pdfProxy);
    }
  };

  const selectedSet = useMemo(() => {
    try {
      return new Set(parsePageRanges(rangeExpr, pageCount).map((i) => i + 1));
    } catch {
      return new Set<number>();
    }
  }, [rangeExpr, pageCount]);

  const toggleThumbPage = (pageNum: number) => {
    const next = new Set(selectedSet);
    if (next.has(pageNum)) next.delete(pageNum);
    else next.add(pageNum);
    const sorted = Array.from(next).sort((a, b) => a - b);
    setRangeExpr(sorted.join(', ') || String(pageNum));
  };

  const extractPages = async () => {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const indices = parsePageRanges(rangeExpr, pageCount);
      if (indices.length === 0) throw new Error(pick('请输入至少一个有效页码', 'Enter at least one page number'));
      const src = await PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: true });
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, indices);
      copied.forEach((p) => out.addPage(p));
      const bytes = await out.save();
      const base = file.name.replace(/\.pdf$/i, '');
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${base}-extracted.pdf`);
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
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-sm font-bold">{file.name}</div>
              <div className="font-mono text-xs text-[var(--ink-3)]">
                {pageCount} {pick('页', 'pages')} · {formatBytes(file.size)}
              </div>
            </div>
            <span className="td-badge">1 - {pageCount}</span>
          </div>

          <div>
            <label className="td-label mb-1.5 block">
              {pick('提取页码范围（例如 1-3, 5, 8-10 — 或点击下方缩略图选中）', 'Page ranges (e.g. 1-3, 5 — or click thumbnails below to toggle)')}
            </label>
            <input
              type="text"
              value={rangeExpr}
              onChange={(e) => setRangeExpr(e.target.value)}
              className="td-input font-mono"
            />
          </div>

          {thumbs.length > 0 && (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
              {thumbs.map((th) => {
                const active = selectedSet.has(th.page);
                return (
                  <button
                    key={th.page}
                    type="button"
                    onClick={() => toggleThumbPage(th.page)}
                    className={`relative overflow-hidden rounded-lg border p-1 transition-all ${
                      active
                        ? 'border-[var(--brand)] ring-2 ring-[var(--brand)]/40 bg-[var(--brand-soft)]'
                        : 'border-[var(--edge)] opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={th.url} alt={`Page ${th.page}`} className="aspect-[3/4] w-full rounded object-contain bg-white" />
                    <span className="mt-1 block text-center font-mono text-[10px] font-bold">P{th.page}</span>
                  </button>
                );
              })}
            </div>
          )}

          {error && <div className="text-xs font-bold text-[var(--danger)]">{error}</div>}

          <button type="button" onClick={extractPages} disabled={busy} className="td-btn td-btn-primary">
            <Download className="size-4" />
            <span>{busy ? t.common.processing : pick('提取并下载新 PDF', 'Extract & Download PDF')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
