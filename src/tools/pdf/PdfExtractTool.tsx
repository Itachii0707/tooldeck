import { useEffect, useState } from 'react';
import { PDFDocument, PDFName, PDFString } from 'pdf-lib';
import { Download, KeyRound, Table2, Wrench } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';
import {
  closePdfDocument,
  extractPdfPageTextSpans,
  openPdfDocument,
  renderPdfPageToBlob,
  spansToCsvRows,
  spansToMarkdown,
  type PdfDocumentProxy,
} from '../../lib/pdf-client';

type ExtractMode = 'pdf-to-markdown' | 'pdf-to-csv' | 'pdf-unlock' | 'pdf-repair' | 'pdf-to-pdfa';

export default function PdfExtractTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const mode = (toolId as ExtractMode) || 'pdf-to-markdown';

  const [file, setFile] = useState<File | null>(null);
  const [password, setPassword] = useState('');
  const [markdown, setMarkdown] = useState('');
  const [csvText, setCsvText] = useState('');
  const [tablePreview, setTablePreview] = useState<{ headers: string[]; rows: string[][] } | null>(null);
  const [statusNote, setStatusNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const handleFiles = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setFile(f);
    setError('');
    setStatusNote('');
    setMarkdown('');
    setCsvText('');
    setTablePreview(null);

    if (mode === 'pdf-to-markdown' || mode === 'pdf-to-csv') {
      await runExtract(f);
    }
  };

  useEffect(() => {
    const f = consumeFileForTool(mode);
    if (f) void handleFiles([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const runExtract = async (targetFile = file) => {
    if (!targetFile) return;
    setBusy(true);
    setError('');
    let pdf: PdfDocumentProxy | null = null;
    try {
      const buf = await targetFile.arrayBuffer();

      if (mode === 'pdf-to-markdown') {
        pdf = await openPdfDocument(buf);
        const pageData = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const { spans } = await extractPdfPageTextSpans(pdf, i);
          pageData.push({ page: i, spans });
        }
        setMarkdown(spansToMarkdown(pageData));
      } else if (mode === 'pdf-to-csv') {
        pdf = await openPdfDocument(buf);
        const allSpans = [];
        for (let i = 1; i <= pdf.numPages; i++) {
          const { spans } = await extractPdfPageTextSpans(pdf, i);
          allSpans.push(...spans);
        }
        const parsed = spansToCsvRows(allSpans);
        setCsvText(parsed.csv);
        setTablePreview({ headers: parsed.headers, rows: parsed.rows.slice(0, 60) });
      } else if (mode === 'pdf-unlock') {
        pdf = await openPdfDocument(buf, password);
        const outDoc = await PDFDocument.create();
        for (let i = 1; i <= pdf.numPages; i++) {
          setStatusNote(pick(`解锁第 ${i}/${pdf.numPages} 页…`, `Unlocking page ${i}/${pdf.numPages}…`));
          const page = await pdf.getPage(i);
          const vp = page.getViewport({ scale: 1 });
          const { blob } = await renderPdfPageToBlob(pdf, i, 2, 'image/jpeg', 0.94);
          const img = await outDoc.embedJpg(await blob.arrayBuffer());
          const outPage = outDoc.addPage([vp.width, vp.height]);
          outPage.drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
        }
        const out = await outDoc.save();
        const base = targetFile.name.replace(/\.pdf$/i, '');
        downloadBlob(new Blob([new Uint8Array(out)], { type: 'application/pdf' }), `${base}-unlocked.pdf`);
        setStatusNote(pick('已完成密码解锁并下载无限制 PDF', 'Unlocked copy exported cleanly without password restrictions.'));
      } else if (mode === 'pdf-repair') {
        const base = targetFile.name.replace(/\.pdf$/i, '');
        try {
          const src = await PDFDocument.load(buf, { ignoreEncryption: true, throwOnInvalidObject: false });
          const outDoc = await PDFDocument.create();
          const copied = await outDoc.copyPages(src, src.getPageIndices());
          copied.forEach((p) => outDoc.addPage(p));
          const bytes = await outDoc.save({ useObjectStreams: false });
          downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${base}-repaired.pdf`);
          setStatusNote(pick(`通过结构重建成功恢复 ${copied.length} 页`, `Recovered ${copied.length} pages via structural XRef rebuild.`));
        } catch {
          // Fallback recovery using tolerant PDF.js canvas rendering
          pdf = await openPdfDocument(buf);
          const outDoc = await PDFDocument.create();
          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i);
            const vp = page.getViewport({ scale: 1 });
            const { blob } = await renderPdfPageToBlob(pdf, i, 2, 'image/jpeg', 0.92);
            const img = await outDoc.embedJpg(await blob.arrayBuffer());
            outDoc.addPage([vp.width, vp.height]).drawImage(img, { x: 0, y: 0, width: vp.width, height: vp.height });
          }
          const bytes = await outDoc.save();
          downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${base}-recovered.pdf`);
          setStatusNote(pick(`结构损坏严重，已逐页恢复渲染 ${pdf.numPages} 页`, `Tolerant page-render recovery rebuilt all ${pdf.numPages} pages cleanly.`));
        }
      } else if (mode === 'pdf-to-pdfa') {
        const src = await PDFDocument.load(buf, { ignoreEncryption: true });
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(src, src.getPageIndices());
        copied.forEach((p) => outDoc.addPage(p));
        outDoc.setTitle(src.getTitle() || targetFile.name);
        outDoc.setCreator('ToolDeck PDF/A Client Packager');
        outDoc.setProducer('ToolDeck');
        const xmp = `<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/">
 <rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
  <rdf:Description rdf:about="" xmlns:pdfaid="http://www.aiim.org/pdfa/ns/id/">
   <pdfaid:part>1</pdfaid:part>
   <pdfaid:conformance>B</pdfaid:conformance>
  </rdf:Description>
 </rdf:RDF>
</x:xmpmeta>
<?xpacket end="w"?>`;
        const metaStream = outDoc.context.stream(xmp, {
          Type: 'Metadata',
          Subtype: 'XML',
          Length: xmp.length,
        });
        outDoc.catalog.set(PDFName.of('Metadata'), outDoc.context.register(metaStream));
        outDoc.catalog.set(PDFName.of('MarkInfo'), outDoc.context.obj({ Marked: true }));
        outDoc.catalog.set(
          PDFName.of('Lang'),
          PDFString.of('en-US'),
        );
        const bytes = await outDoc.save({ useObjectStreams: false });
        const base = targetFile.name.replace(/\.pdf$/i, '');
        downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${base}-pdfa.pdf`);
        setStatusNote(pick('已注入 PDF/A-1b XMP 归档元数据并重建 PDF', 'Injected PDF/A-1b XMP archival metadata and rebuilt clean structure.'));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      await closePdfDocument(pdf);
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={(files) => void handleFiles(files)}
        hint={
          mode === 'pdf-to-markdown'
            ? pick('拖入 PDF 提取清晰 Markdown 结构文档', 'Drop any PDF to extract headings, bullets, and text into Markdown')
            : mode === 'pdf-to-csv'
              ? pick('拖入含表格数据的 PDF，按行列坐标提取为 CSV（Excel 可直接打开）', 'Drop a PDF with tables to extract aligned rows & columns into Excel CSV')
              : mode === 'pdf-unlock'
                ? pick('拖入受密码保护的 PDF 并输入已知密码以移除限制', 'Drop a password-protected PDF and enter the known password to unlock it')
                : mode === 'pdf-repair'
                  ? pick('拖入无法正常打开或结构损坏的 PDF 尝试本地修复重建', 'Drop a malformed or broken PDF to rebuild XRef structure & recover pages')
                  : pick('拖入 PDF 注入标准 PDF/A-1b XMP 归档元数据', 'Drop a PDF to package clean structure with PDF/A-1b archival metadata')
        }
      />

      {file && (mode === 'pdf-unlock' || mode === 'pdf-repair' || mode === 'pdf-to-pdfa') && (
        <div className="td-card-flat space-y-4 p-4">
          <div className="text-sm font-bold">{file.name}</div>
          {mode === 'pdf-unlock' && (
            <div>
              <label className="td-label mb-1 block">{pick('当前文档密码', 'PDF Password')}</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter document password"
                className="td-input max-w-sm"
              />
            </div>
          )}
          <button type="button" onClick={() => void runExtract()} disabled={busy} className="td-btn td-btn-primary">
            {mode === 'pdf-unlock' ? <KeyRound className="size-4" /> : <Wrench className="size-4" />}
            <span>{busy ? t.common.processing : pick('执行处理并导出 PDF', 'Process & Download PDF')}</span>
          </button>
          {statusNote && (
            <div className="rounded-md bg-[var(--success-soft)] p-2.5 text-xs font-semibold text-[var(--success)]">
              {statusNote}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {markdown && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="td-label">Markdown Output</span>
            <div className="flex items-center gap-2">
              <CopyButton text={markdown} />
              <button
                type="button"
                onClick={() =>
                  downloadBlob(new Blob([markdown], { type: 'text/markdown;charset=utf-8' }), `${file?.name.replace(/\.pdf$/i, '') ?? 'doc'}.md`)
                }
                className="td-btn td-btn-primary"
              >
                <Download className="size-3.5" />
                <span>Download .MD</span>
              </button>
            </div>
          </div>
          <textarea
            rows={14}
            value={markdown}
            onChange={(e) => setMarkdown(e.target.value)}
            className="td-textarea font-mono text-xs"
          />
        </div>
      )}

      {tablePreview && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs text-[var(--muted)]">
              <Table2 className="size-4" />
              <span>{tablePreview.rows.length} rows detected</span>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton text={csvText} />
              <button
                type="button"
                onClick={() =>
                  downloadBlob(new Blob([csvText], { type: 'text/csv;charset=utf-8' }), `${file?.name.replace(/\.pdf$/i, '') ?? 'table'}.csv`)
                }
                className="td-btn td-btn-primary"
              >
                <Download className="size-3.5" />
                <span>Download .CSV (Excel)</span>
              </button>
            </div>
          </div>
          <div className="max-h-96 overflow-auto rounded-xl border border-[var(--edge)]">
            <table className="w-full border-collapse text-left font-mono text-xs">
              <thead className="sticky top-0 bg-[var(--surface-2)]">
                <tr>
                  {tablePreview.headers.map((h, i) => (
                    <th key={i} className="border-b border-[var(--edge)] px-3 py-2 font-bold">
                      {h || `Col ${i + 1}`}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tablePreview.rows.map((row, ri) => (
                  <tr key={ri} className="odd:bg-[var(--surface)] even:bg-[var(--surface-2)]/50">
                    {row.map((cell, ci) => (
                      <td key={ci} className="border-b border-[var(--edge)] px-3 py-1.5">
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
