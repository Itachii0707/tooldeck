import { useEffect, useMemo, useState } from 'react';
import { PDFDocument, StandardFonts, degrees, rgb } from 'pdf-lib';
import { Download } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes, parsePageRanges } from '../../lib/format';
import { closePdfDocument, openPdfDocument, renderPdfPageToBlob, type PdfDocumentProxy } from '../../lib/pdf-client';
import { PDF_CATALOG } from '../catalog/pdfCatalog';

function toWinAnsiSafe(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

function wrapTextLines(text: string, maxChars: number): string[] {
  const out: string[] = [];
  for (const para of text.split(/\r?\n/)) {
    if (!para.trim()) {
      out.push('');
      continue;
    }
    const words = para.split(/\s+/);
    let current = '';
    for (const w of words) {
      if ((current ? `${current} ${w}` : w).length > maxChars) {
        if (current) out.push(current);
        current = w;
      } else {
        current = current ? `${current} ${w}` : w;
      }
    }
    if (current) out.push(current);
  }
  return out;
}

export default function PdfEngineTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const spec = useMemo(
    () => PDF_CATALOG.find((item) => item.id === toolId) ?? PDF_CATALOG[0],
    [toolId],
  );

  const isTextBuilder = spec.mode === 'text-to-pdf' || spec.mode === 'markdown-to-pdf';

  const [file, setFile] = useState<File | null>(null);
  const [thumbUrl, setThumbUrl] = useState('');
  const [pageCount, setPageCount] = useState(0);
  const [infoLines, setInfoLines] = useState<Array<{ label: string; value: string }>>([]);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [subject, setSubject] = useState('');
  const [expr, setExpr] = useState('1');
  const [watermark, setWatermark] = useState('CONFIDENTIAL');
  const [batesPrefix, setBatesPrefix] = useState('DOC-');
  const [headerText, setHeaderText] = useState('ToolDeck Document');
  const [footerText, setFooterText] = useState('Processed 100% locally');
  const [marginPt, setMarginPt] = useState(24);
  const [draftText, setDraftText] = useState(() =>
    spec.mode === 'markdown-to-pdf'
      ? '# ToolDeck Local Report\n\n## Summary\nEvery word and diagram here compiles locally in browser memory.\n\n- Zero server uploads\n- Instant paginated A4 output\n- Clean typography'
      : 'ToolDeck Local Text to PDF\n\nWrite or paste notes, scripts, or documentation here to compile a clean A4 PDF directly in your browser.',
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const loadPdf = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    if (thumbUrl) URL.revokeObjectURL(thumbUrl);
    setThumbUrl('');
    let pdfProxy: PdfDocumentProxy | null = null;
    try {
      const buf = await f.arrayBuffer();
      const doc = await PDFDocument.load(buf, { ignoreEncryption: true });
      const count = doc.getPageCount();
      setFile(f);
      setPageCount(count);
      setTitle(doc.getTitle() ?? '');
      setAuthor(doc.getAuthor() ?? '');
      setSubject(doc.getSubject() ?? '');
      setExpr(
        spec.mode === 'reorder-pages'
          ? Array.from({ length: count }, (_, i) => count - i).join(', ')
          : spec.mode === 'duplicate-pages'
            ? '1, 1'
            : '1',
      );
      try {
        pdfProxy = await openPdfDocument(buf);
        const { blob } = await renderPdfPageToBlob(pdfProxy, 1, 0.65, 'image/jpeg', 0.8);
        setThumbUrl(URL.createObjectURL(blob));
      } catch {
        // Ignore preview failures for partially malformed PDFs
      } finally {
        await closePdfDocument(pdfProxy);
      }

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

  useEffect(() => {
    const f = consumeFileForTool(spec.id);
    if (f) void loadPdf([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.id]);

  const buildTextPdf = async () => {
    setBusy(true);
    setError('');
    try {
      const doc = await PDFDocument.create();
      const regular = await doc.embedFont(StandardFonts.Helvetica);
      const bold = await doc.embedFont(StandardFonts.HelveticaBold);

      let page = doc.addPage([595, 842]);
      let y = 788;
      const left = 52;
      const dark = rgb(0.08, 0.08, 0.1);
      const muted = rgb(0.35, 0.37, 0.42);

      const ensureRoom = (needed: number) => {
        if (y - needed < 54) {
          page = doc.addPage([595, 842]);
          y = 788;
        }
      };

      if (spec.mode === 'markdown-to-pdf') {
        for (const raw of draftText.split(/\r?\n/)) {
          const safe = toWinAnsiSafe(raw);
          if (safe.startsWith('# ')) {
            ensureRoom(32);
            page.drawText(safe.slice(2), { x: left, y, size: 20, font: bold, color: dark });
            y -= 28;
          } else if (safe.startsWith('## ')) {
            ensureRoom(24);
            page.drawText(safe.slice(3), { x: left, y, size: 15, font: bold, color: dark });
            y -= 22;
          } else if (safe.startsWith('- ') || safe.startsWith('* ')) {
            for (const line of wrapTextLines(`• ${safe.slice(2)}`, 78)) {
              ensureRoom(16);
              page.drawText(toWinAnsiSafe(line), { x: left + 10, y, size: 11, font: regular, color: dark });
              y -= 16;
            }
          } else if (!safe.trim()) {
            y -= 10;
          } else {
            for (const line of wrapTextLines(safe, 82)) {
              ensureRoom(16);
              page.drawText(line, { x: left, y, size: 11, font: regular, color: muted });
              y -= 16;
            }
          }
        }
      } else {
        for (const line of wrapTextLines(toWinAnsiSafe(draftText), 84)) {
          ensureRoom(16);
          if (line) {
            page.drawText(line, { x: left, y, size: 11, font: regular, color: dark });
          }
          y -= 16;
        }
      }

      const out = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
        spec.mode === 'markdown-to-pdf' ? 'markdown-document.pdf' : 'text-document.pdf',
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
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
      } else if (spec.mode === 'reorder-pages' || spec.mode === 'duplicate-pages') {
        const order = expr
          .split(/[\s,]+/)
          .map((s) => Number(s) - 1)
          .filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < src.getPageCount());
        if (order.length === 0) throw new Error('Provide valid 1-based page numbers');
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, order);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(
          new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
          `${base}-${spec.mode === 'duplicate-pages' ? 'duplicated' : 'reordered'}.pdf`,
        );
      } else if (spec.mode === 'extract-odd' || spec.mode === 'extract-even') {
        const keep = src
          .getPageIndices()
          .filter((idx) => (spec.mode === 'extract-odd' ? idx % 2 === 0 : idx % 2 === 1));
        if (keep.length === 0) throw new Error('No matching pages in this PDF');
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, keep);
        copied.forEach((p) => outDoc.addPage(p));
        const out = await outDoc.save();
        downloadBlob(
          new Blob([new Uint8Array(out)], { type: 'application/pdf' }),
          `${base}-${spec.mode === 'extract-odd' ? 'odd' : 'even'}.pdf`,
        );
      } else if (spec.mode === 'watermark') {
        const font = await src.embedFont(StandardFonts.HelveticaBold);
        for (const page of src.getPages()) {
          const { width, height } = page.getSize();
          page.drawText(toWinAnsiSafe(watermark || 'CONFIDENTIAL'), {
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
      } else if (spec.mode === 'page-numbers' || spec.mode === 'bates' || spec.mode === 'header-footer') {
        const font = await src.embedFont(StandardFonts.Helvetica);
        const pages = src.getPages();
        pages.forEach((page, i) => {
          const { width, height } = page.getSize();
          if (spec.mode === 'page-numbers') {
            page.drawText(`Page ${i + 1} of ${pages.length}`, {
              x: width / 2 - 28,
              y: 22,
              size: 10,
              font,
              color: rgb(0.25, 0.27, 0.32),
            });
          } else if (spec.mode === 'bates') {
            const label = `${toWinAnsiSafe(batesPrefix)}${String(i + 1).padStart(4, '0')}`;
            page.drawText(label, {
              x: width - 96,
              y: 22,
              size: 10,
              font,
              color: rgb(0.15, 0.2, 0.35),
            });
          } else {
            if (headerText.trim()) {
              page.drawText(toWinAnsiSafe(headerText), {
                x: 36,
                y: height - 26,
                size: 9.5,
                font,
                color: rgb(0.3, 0.32, 0.36),
              });
            }
            if (footerText.trim()) {
              page.drawText(toWinAnsiSafe(footerText), {
                x: 36,
                y: 20,
                size: 9.5,
                font,
                color: rgb(0.3, 0.32, 0.36),
              });
            }
          }
        });
        const out = await src.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-stamped.pdf`);
      } else if (spec.mode === 'crop-margins') {
        const trim = Math.max(0, Number(marginPt) || 0);
        for (const page of src.getPages()) {
          const { width, height } = page.getSize();
          const newW = Math.max(72, width - trim * 2);
          const newH = Math.max(72, height - trim * 2);
          page.setCropBox(trim, trim, newW, newH);
          page.setMediaBox(trim, trim, newW, newH);
        }
        const out = await src.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-cropped.pdf`);
      } else if (spec.mode === 'resize-a4') {
        const outDoc = await PDFDocument.create();
        const embeddedPages = await outDoc.embedPdf(src, src.getPageIndices());
        for (const embedded of embeddedPages) {
          const a4 = outDoc.addPage([595.28, 841.89]);
          const scale = Math.min(595.28 / embedded.width, 841.89 / embedded.height);
          const w = embedded.width * scale;
          const h = embedded.height * scale;
          a4.drawPage(embedded, {
            x: (595.28 - w) / 2,
            y: (841.89 - h) / 2,
            width: w,
            height: h,
          });
        }
        const out = await outDoc.save();
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-a4.pdf`);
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

  if (isTextBuilder) {
    return (
      <div className="space-y-4">
        <div className="space-y-1.5">
          <label className="td-label">
            {spec.mode === 'markdown-to-pdf' ? 'Markdown Content' : 'Document Text'}
          </label>
          <textarea
            rows={12}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            className="td-textarea"
          />
        </div>
        {error && (
          <div className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
            {error}
          </div>
        )}
        <button
          type="button"
          onClick={() => void buildTextPdf()}
          disabled={busy || !draftText.trim()}
          className="td-btn td-btn-primary"
        >
          <Download className="size-4" aria-hidden="true" />
          <span>{busy ? t.common.processing : pick('生成并下载 A4 PDF', 'Generate & Download A4 PDF')}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={(f) => void loadPdf(f)}
        hint={pick('拖入本地 PDF，全程在浏览器内存中处理', 'Drop a local PDF — processed inside browser memory')}
      />

      {error && (
        <div className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {file && (
        <div className="space-y-4">
          {thumbUrl && (
            <div className="flex flex-wrap items-center gap-4 rounded-xl border border-[var(--edge)] bg-[var(--surface-2)] p-3.5">
              <div className="relative h-36 w-28 shrink-0 overflow-hidden rounded border border-[var(--edge-strong)] bg-white shadow-sm">
                <img src={thumbUrl} alt="Page 1 preview" className="h-full w-full object-contain" />
                {spec.mode === 'watermark' && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                    <span className="-rotate-35 font-mono text-[10px] font-bold text-zinc-700/60">
                      {watermark || 'CONFIDENTIAL'}
                    </span>
                  </div>
                )}
                {spec.mode === 'page-numbers' && (
                  <div className="pointer-events-none absolute right-0 bottom-1 left-0 text-center font-mono text-[8px] font-bold text-zinc-700">
                    Page 1 of {pageCount}
                  </div>
                )}
                {spec.mode === 'header-footer' && (
                  <>
                    <div className="pointer-events-none absolute top-1 right-1 left-1 truncate text-[7px] text-zinc-600">{headerText}</div>
                    <div className="pointer-events-none absolute right-1 bottom-1 left-1 truncate text-[7px] text-zinc-600">{footerText}</div>
                  </>
                )}
                {spec.mode === 'crop-margins' && marginPt > 0 && (
                  <div
                    className="pointer-events-none absolute border border-dashed border-[var(--danger)]"
                    style={{ inset: `${Math.min(30, marginPt / 3)}px` }}
                  />
                )}
              </div>
              <div className="text-xs text-[var(--muted)]">
                <div className="font-semibold text-[var(--ink)]">{file.name}</div>
                <div className="mt-0.5 font-mono">{pageCount} pages · {formatBytes(file.size)}</div>
                <div className="mt-1">{pick('首页实时预览参考图（含水印/页码/裁剪边距示意）', 'Live Page 1 preview reference before export.')}</div>
              </div>
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {infoLines.map((row) => (
              <div key={row.label} className="rounded-lg border border-[var(--edge)] bg-[var(--paper-2)] p-3">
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

          {(spec.mode === 'remove-pages' || spec.mode === 'reorder-pages' || spec.mode === 'duplicate-pages') && (
            <div className="max-w-md">
              <label className="td-label mb-1 block">
                {spec.mode === 'remove-pages'
                  ? `Pages to remove (1–${pageCount}, e.g. 1, 3-4)`
                  : `Page sequence (1–${pageCount}, e.g. 1, 1, 2)`}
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

          {spec.mode === 'bates' && (
            <div className="max-w-xs">
              <label className="td-label mb-1 block">Bates Prefix</label>
              <input type="text" value={batesPrefix} onChange={(e) => setBatesPrefix(e.target.value)} className="td-input font-mono text-xs" />
            </div>
          )}

          {spec.mode === 'header-footer' && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="td-label mb-1 block">Header Text</label>
                <input type="text" value={headerText} onChange={(e) => setHeaderText(e.target.value)} className="td-input text-xs" />
              </div>
              <div>
                <label className="td-label mb-1 block">Footer Text</label>
                <input type="text" value={footerText} onChange={(e) => setFooterText(e.target.value)} className="td-input text-xs" />
              </div>
            </div>
          )}

          {spec.mode === 'crop-margins' && (
            <div className="max-w-xs">
              <label className="td-label mb-1 block">Uniform Margin Trim (pt)</label>
              <input
                type="number"
                min={0}
                max={200}
                value={marginPt}
                onChange={(e) => setMarginPt(Number(e.target.value) || 0)}
                className="td-input font-mono text-xs"
              />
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
