import { useEffect, useRef, useState } from 'react';
import { GitCompareArrows } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { useI18n } from '../../i18n';
import {
  buildVisualCanvasDiff,
  closePdfDocument,
  extractPdfPageTextSpans,
  openPdfDocument,
  renderPdfPageToCanvas,
  type PdfDocumentProxy,
} from '../../lib/pdf-client';
import { computeLineDiff, type DiffLine } from '../../lib/text-diff';

export default function PdfCompareTool() {
  const { pick } = useI18n();
  const [fileA, setFileA] = useState<File | null>(null);
  const [fileB, setFileB] = useState<File | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [maxPages, setMaxPages] = useState(1);
  const [diffRatio, setDiffRatio] = useState<number | null>(null);
  const [textDiff, setTextDiff] = useState<DiffLine[]>([]);
  const [error, setError] = useState('');

  const pdfARef = useRef<PdfDocumentProxy | null>(null);
  const pdfBRef = useRef<PdfDocumentProxy | null>(null);
  const canvasARef = useRef<HTMLCanvasElement>(null);
  const canvasBRef = useRef<HTMLCanvasElement>(null);
  const diffCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    return () => {
      void closePdfDocument(pdfARef.current);
      void closePdfDocument(pdfBRef.current);
    };
  }, []);

  const loadSide = async (side: 'A' | 'B', files: File[]) => {
    const f = files[0];
    if (!f) return;
    setError('');
    try {
      const proxy = await openPdfDocument(await f.arrayBuffer());
      if (side === 'A') {
        await closePdfDocument(pdfARef.current);
        pdfARef.current = proxy;
        setFileA(f);
      } else {
        await closePdfDocument(pdfBRef.current);
        pdfBRef.current = proxy;
        setFileB(f);
      }
      const nextMax = Math.max(pdfARef.current?.numPages ?? 1, pdfBRef.current?.numPages ?? 1);
      setMaxPages(nextMax);
      setPageNum(1);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  };

  useEffect(() => {
    const pA = pdfARef.current;
    const pB = pdfBRef.current;
    if (!pA || !pB || !canvasARef.current || !canvasBRef.current || !diffCanvasRef.current) return;

    let cancelled = false;
    void (async () => {
      try {
        const idxA = Math.min(pageNum, pA.numPages);
        const idxB = Math.min(pageNum, pB.numPages);
        await renderPdfPageToCanvas(pA, idxA, 1.15, canvasARef.current!);
        await renderPdfPageToCanvas(pB, idxB, 1.15, canvasBRef.current!);
        if (cancelled) return;

        const { diffCanvas, changedRatio } = buildVisualCanvasDiff(canvasARef.current!, canvasBRef.current!);
        diffCanvasRef.current!.width = diffCanvas.width;
        diffCanvasRef.current!.height = diffCanvas.height;
        diffCanvasRef.current!.getContext('2d')!.drawImage(diffCanvas, 0, 0);
        setDiffRatio(changedRatio);

        const [spA, spB] = await Promise.all([
          extractPdfPageTextSpans(pA, idxA),
          extractPdfPageTextSpans(pB, idxB),
        ]);
        if (cancelled) return;
        const linesA = spA.spans.map((s) => s.text).join('\n');
        const linesB = spB.spans.map((s) => s.text).join('\n');
        setTextDiff(computeLineDiff(linesA, linesB).slice(0, 120));
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : String(e));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [fileA, fileB, pageNum]);

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-2">
          <div className="td-label">{pick('原版本 PDF (A)', 'Original PDF (A)')}</div>
          <FileDropZone
            accept="application/pdf,.pdf"
            onFiles={(files) => void loadSide('A', files)}
            hint={fileA ? `${fileA.name}` : pick('拖入第 1 个 PDF', 'Drop PDF Version A')}
          />
        </div>
        <div className="space-y-2">
          <div className="td-label">{pick('修改版 PDF (B)', 'Modified PDF (B)')}</div>
          <FileDropZone
            accept="application/pdf,.pdf"
            onFiles={(files) => void loadSide('B', files)}
            hint={fileB ? `${fileB.name}` : pick('拖入第 2 个 PDF', 'Drop PDF Version B')}
          />
        </div>
      </div>

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {fileA && fileB && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={pageNum <= 1}
                onClick={() => setPageNum((p) => Math.max(1, p - 1))}
                className="td-btn"
              >
                Prev
              </button>
              <span className="font-mono text-xs text-[var(--muted)]">
                Page {pageNum} / {maxPages}
              </span>
              <button
                type="button"
                disabled={pageNum >= maxPages}
                onClick={() => setPageNum((p) => Math.min(maxPages, p + 1))}
                className="td-btn"
              >
                Next
              </button>
            </div>

            {diffRatio !== null && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--edge)] bg-[var(--surface-2)] px-3 py-1 font-mono text-xs font-semibold">
                <GitCompareArrows className="size-3.5 text-[var(--coral)]" />
                <span>{(diffRatio * 100).toFixed(2)}% pixel delta</span>
              </span>
            )}
          </div>

          <div className="grid gap-3 md:grid-cols-3">
            <div className="td-card-flat space-y-2 p-2.5">
              <div className="td-label">Version A</div>
              <canvas ref={canvasARef} className="w-full rounded border border-[var(--edge)] bg-white" />
            </div>
            <div className="td-card-flat space-y-2 p-2.5">
              <div className="td-label">Version B</div>
              <canvas ref={canvasBRef} className="w-full rounded border border-[var(--edge)] bg-white" />
            </div>
            <div className="td-card-flat space-y-2 p-2.5">
              <div className="td-label text-[var(--danger)]">Visual Pixel Diff Heatmap</div>
              <canvas ref={diffCanvasRef} className="w-full rounded border border-[var(--edge)] bg-white" />
            </div>
          </div>

          {textDiff.length > 0 && (
            <div className="td-card-flat space-y-2 p-3.5">
              <div className="td-label">{pick('文本逐行差异 (Page Text Diff)', 'Text Layer Diff (Page)')}</div>
              <div className="max-h-64 overflow-auto rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-2 font-mono text-xs leading-relaxed">
                {textDiff.map((seg, i) => (
                  <div
                    key={i}
                    className={
                      seg.type === 'add'
                        ? 'bg-emerald-500/15 px-1.5 text-emerald-700 dark:text-emerald-300'
                        : seg.type === 'remove'
                          ? 'bg-rose-500/15 px-1.5 text-rose-700 dark:text-rose-300'
                          : 'px-1.5 text-[var(--muted)]'
                    }
                  >
                    {seg.type === 'add' ? '+ ' : seg.type === 'remove' ? '- ' : '  '}
                    {seg.text}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
