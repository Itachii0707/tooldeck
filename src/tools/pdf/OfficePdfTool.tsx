import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, FileText, Presentation } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';
import {
  buildDocxBlob,
  buildPptxBlob,
  buildXlsxBlob,
  compileBlocksToPdf,
  compileSheetsToPdf,
  compileSlidesToPdf,
  parseDocxToBlocks,
  parsePptxToSlides,
  parseXlsxToSheets,
} from '../../lib/office-codec';
import {
  closePdfDocument,
  extractPdfPageTextSpans,
  groupSpansIntoRows,
  openPdfDocument,
  renderPdfPageToBlob,
  spansToCsvRows,
  type PdfDocumentProxy,
} from '../../lib/pdf-client';

type OfficeMode =
  | 'word-to-pdf'
  | 'excel-to-pdf'
  | 'powerpoint-to-pdf'
  | 'pdf-to-word'
  | 'pdf-to-excel'
  | 'pdf-to-powerpoint';

export default function OfficePdfTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const mode = (toolId as OfficeMode) || 'word-to-pdf';

  const [file, setFile] = useState<File | null>(null);
  const [previewTitle, setPreviewTitle] = useState('');
  const [previewLines, setPreviewLines] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const isFromPdf = mode.startsWith('pdf-to-');
  const accept =
    mode === 'word-to-pdf'
      ? '.docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document'
      : mode === 'excel-to-pdf'
        ? '.xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : mode === 'powerpoint-to-pdf'
          ? '.pptx,application/vnd.openxmlformats-officedocument.presentationml.presentation'
          : 'application/pdf,.pdf';

  const processFile = async (incoming: File) => {
    setFile(incoming);
    setBusy(true);
    setError('');
    setPreviewLines([]);
    setPreviewTitle('');
    let pdf: PdfDocumentProxy | null = null;

    try {
      const buf = await incoming.arrayBuffer();
      const base = incoming.name.replace(/\.[^.]+$/, '');

      if (mode === 'word-to-pdf') {
        setStatus(pick('解析 DOCX XML 文档结构…', 'Parsing DOCX XML structure…'));
        const blocks = await parseDocxToBlocks(buf);
        if (blocks.length === 0) throw new Error('No readable paragraphs or tables found in DOCX');
        setPreviewTitle(`${blocks.length} document blocks parsed`);
        setPreviewLines(blocks.slice(0, 12).map((b) => b.text ?? `[Table · ${b.rows?.length ?? 0} rows]`));
        const pdfBytes = await compileBlocksToPdf(blocks);
        downloadBlob(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), `${base}.pdf`);
      } else if (mode === 'excel-to-pdf') {
        setStatus(pick('解析 XLSX 工作表与单元格…', 'Parsing XLSX sheets & cells…'));
        const sheets = await parseXlsxToSheets(buf);
        setPreviewTitle(`${sheets.length} worksheet(s) parsed`);
        setPreviewLines(
          sheets.slice(0, 4).map((s) => `${s.name}: ${s.rows.length} rows × ${s.rows[0]?.length ?? 0} cols`),
        );
        const pdfBytes = await compileSheetsToPdf(sheets);
        downloadBlob(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), `${base}.pdf`);
      } else if (mode === 'powerpoint-to-pdf') {
        setStatus(pick('解析 PPTX 幻灯片文本页…', 'Parsing PPTX slide XML…'));
        const slides = await parsePptxToSlides(buf);
        setPreviewTitle(`${slides.length} slide(s) parsed`);
        setPreviewLines(slides.slice(0, 10).map((s) => `Slide ${s.slideNum}: ${s.title}`));
        const pdfBytes = await compileSlidesToPdf(slides);
        downloadBlob(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), `${base}.pdf`);
      } else if (mode === 'pdf-to-word') {
        setStatus(pick('提取 PDF 段落并构建 Word (.docx)…', 'Extracting PDF lines & compiling Word (.docx)…'));
        pdf = await openPdfDocument(buf);
        const docPages: Array<{ page: number; paragraphs: string[] }> = [];
        for (let p = 1; p <= pdf.numPages; p++) {
          const { spans } = await extractPdfPageTextSpans(pdf, p);
          const rows = groupSpansIntoRows(spans, 5);
          docPages.push({
            page: p,
            paragraphs: rows.map((r) => r.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean),
          });
        }
        setPreviewTitle(`${docPages.length} page(s) converted to Word (.docx)`);
        setPreviewLines(docPages[0]?.paragraphs.slice(0, 10) ?? []);
        const docxBlob = await buildDocxBlob(docPages);
        downloadBlob(docxBlob, `${base}.docx`);
      } else if (mode === 'pdf-to-excel') {
        setStatus(pick('识别 PDF 坐标列并生成 Excel (.xlsx)…', 'Detecting PDF table columns & building Excel (.xlsx)…'));
        pdf = await openPdfDocument(buf);
        const sheets = [];
        for (let p = 1; p <= pdf.numPages; p++) {
          const { spans } = await extractPdfPageTextSpans(pdf, p);
          const parsed = spansToCsvRows(spans);
          const allRows = [parsed.headers, ...parsed.rows];
          if (allRows.some((r) => r.some(Boolean))) {
            sheets.push({ name: `Page ${p}`, rows: allRows });
          }
        }
        if (sheets.length === 0) sheets.push({ name: 'Page 1', rows: [['No extractable text found']] });
        setPreviewTitle(`${sheets.length} Excel worksheet(s) created`);
        setPreviewLines(sheets.map((s) => `${s.name}: ${s.rows.length} rows`));
        const xlsxBlob = await buildXlsxBlob(sheets);
        downloadBlob(xlsxBlob, `${base}.xlsx`);
      } else if (mode === 'pdf-to-powerpoint') {
        setStatus(pick('渲染 PDF 页面为幻灯片并打包 PowerPoint (.pptx)…', 'Rendering PDF slides & packaging PowerPoint (.pptx)…'));
        pdf = await openPdfDocument(buf);
        const slides = [];
        for (let p = 1; p <= pdf.numPages; p++) {
          setStatus(pick(`生成第 ${p}/${pdf.numPages} 页幻灯片…`, `Rendering slide ${p}/${pdf.numPages}…`));
          const { blob, width, height } = await renderPdfPageToBlob(pdf, p, 1.75, 'image/jpeg', 0.9);
          slides.push({ jpgBytes: new Uint8Array(await blob.arrayBuffer()), width, height });
        }
        setPreviewTitle(`${slides.length} slide(s) exported as PowerPoint (.pptx)`);
        setPreviewLines(slides.map((s, idx) => `Slide ${idx + 1}: ${s.width} × ${s.height} px`));
        const pptxBlob = await buildPptxBlob(slides);
        downloadBlob(pptxBlob, `${base}.pptx`);
      }
      setStatus(pick('本地转换完成并已下载', 'Converted cleanly 100% inside browser memory.'));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus('');
    } finally {
      await closePdfDocument(pdf);
      setBusy(false);
    }
  };

  useEffect(() => {
    const f = consumeFileForTool(mode);
    if (f) void processFile(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const Icon =
    mode === 'excel-to-pdf' || mode === 'pdf-to-excel'
      ? FileSpreadsheet
      : mode === 'powerpoint-to-pdf' || mode === 'pdf-to-powerpoint'
        ? Presentation
        : FileText;

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
        {isFromPdf
          ? pick(
              '客户端 OOXML 引擎直接构建标准 .docx / .xlsx / .pptx 压缩包，无需上传文件；复杂矢量图表与扫描件建议搭配 OCR 使用。',
              'Pure client-side OOXML builder (`jszip` + `pdfjs-dist`). Generates valid .docx, .xlsx, and .pptx files locally; exotic floating fonts/macros normalize to standard clean typography.',
            )
          : pick(
              '本地解析 OOXML（.docx / .xlsx / .pptx）文本、表格与幻灯片大纲并生成 A4/宽屏 PDF，全程零服务器上传。',
              'Client-side OOXML parser (`jszip` + `pdf-lib`). Converts structured paragraphs, spreadsheet tables & slides cleanly to PDF with zero uploads; custom desktop fonts normalize to standard PDF typography.',
            )}
      </div>

      <FileDropZone
        accept={accept}
        onFiles={(files) => files[0] && void processFile(files[0])}
        hint={pick(`拖入文件执行 ${mode.toUpperCase()} 转换`, `Drop a file to convert (${mode.toUpperCase()}) 100% locally`)}
      />

      {busy && status && <div className="td-card-flat p-3 font-mono text-xs text-[var(--muted)]">{status}</div>}

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {file && !busy && !error && previewTitle && (
        <div className="td-card-flat space-y-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold">
              <Icon className="size-4 text-[var(--brand)]" />
              <span>{previewTitle}</span>
            </div>
            <button type="button" onClick={() => void processFile(file)} className="td-btn td-btn-primary">
              <Download className="size-4" />
              <span>{t.common.download} Again</span>
            </button>
          </div>
          {status && <div className="text-xs font-medium text-[var(--success)]">{status}</div>}
          {previewLines.length > 0 && (
            <ul className="space-y-1 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-3 font-mono text-xs text-[var(--muted)]">
              {previewLines.map((line, i) => (
                <li key={i} className="truncate">{line}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
