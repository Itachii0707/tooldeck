import { useEffect, useState } from 'react';
import { PDFDocument, degrees } from 'pdf-lib';
import {
  ArrowLeft,
  ArrowRight,
  CopyPlus,
  Download,
  FilePlus2,
  FlipHorizontal2,
  RotateCw,
  Trash2,
} from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';
import { closePdfDocument, openPdfDocument, renderPdfPageToBlob, type PdfDocumentProxy } from '../../lib/pdf-client';

interface PageTile {
  uid: string;
  sourceIdx: number;
  pageIndex: number;
  rotation: 0 | 90 | 180 | 270;
  thumbUrl: string;
  label: string;
}

export default function PdfOrganizeTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const [sources, setSources] = useState<Array<{ name: string; bytes: ArrayBuffer }>>([]);
  const [tiles, setTiles] = useState<PageTile[]>([]);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const addPdfFiles = async (files: File[]) => {
    setBusy(true);
    setError('');
    try {
      const nextSources = [...sources];
      const nextTiles = [...tiles];

      for (const file of files) {
        if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') continue;
        const buf = await file.arrayBuffer();
        const srcIdx = nextSources.length;
        nextSources.push({ name: file.name, bytes: buf });

        let pdf: PdfDocumentProxy | null = null;
        try {
          pdf = await openPdfDocument(buf);
          for (let i = 1; i <= pdf.numPages; i++) {
            setStatus(pick(`生成缩略图 ${file.name} (${i}/${pdf.numPages})…`, `Thumbnailing ${file.name} (${i}/${pdf.numPages})…`));
            const { blob } = await renderPdfPageToBlob(pdf, i, 0.45, 'image/jpeg', 0.72);
            nextTiles.push({
              uid: `${srcIdx}-${i}-${Date.now()}-${Math.random()}`,
              sourceIdx: srcIdx,
              pageIndex: i - 1,
              rotation: 0,
              thumbUrl: URL.createObjectURL(blob),
              label: `${file.name} · P${i}`,
            });
          }
        } finally {
          await closePdfDocument(pdf);
        }
      }

      setSources(nextSources);
      setTiles(nextTiles);
      setStatus('');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStatus('');
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const f = consumeFileForTool('pdf-organize');
    if (f) void addPdfFiles([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const moveTile = (idx: number, delta: -1 | 1) => {
    setTiles((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[target]] = [copy[target], copy[idx]];
      return copy;
    });
  };

  const rotateTile = (uid: string) => {
    setTiles((prev) =>
      prev.map((tile) =>
        tile.uid === uid
          ? { ...tile, rotation: ((tile.rotation + 90) % 360) as 0 | 90 | 180 | 270 }
          : tile,
      ),
    );
  };

  const duplicateTile = (idx: number) => {
    setTiles((prev) => {
      const copy = [...prev];
      const src = copy[idx];
      copy.splice(idx + 1, 0, {
        ...src,
        uid: `${src.uid}-dup-${Date.now()}-${Math.random()}`,
      });
      return copy;
    });
  };

  const deleteTile = (uid: string) => {
    setTiles((prev) => prev.filter((tile) => tile.uid !== uid));
  };

  const reverseAll = () => setTiles((prev) => [...prev].reverse());

  const exportPdf = async () => {
    if (tiles.length === 0) return;
    setBusy(true);
    setError('');
    try {
      const loaded = await Promise.all(
        sources.map((s) => PDFDocument.load(s.bytes, { ignoreEncryption: true })),
      );
      const out = await PDFDocument.create();
      for (const tile of tiles) {
        const srcDoc = loaded[tile.sourceIdx];
        const [copied] = await out.copyPages(srcDoc, [tile.pageIndex]);
        if (tile.rotation !== 0) {
          const cur = copied.getRotation().angle;
          copied.setRotation(degrees((cur + tile.rotation) % 360));
        }
        out.addPage(copied);
      }
      const bytes = await out.save();
      const base = sources[0]?.name.replace(/\.pdf$/i, '') ?? 'document';
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${base}-organized.pdf`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <FileDropZone
        accept="application/pdf,.pdf"
        multiple
        onFiles={(files) => void addPdfFiles(files)}
        hint={pick('拖入 1 个或多个 PDF，可视化排序、旋转、复制或删除任意页面', 'Drop 1+ PDFs to reorder, rotate, duplicate, or remove pages visually')}
      />

      {status && <div className="td-card-flat p-3 font-mono text-xs text-[var(--muted)]">{status}</div>}
      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {tiles.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs text-[var(--muted)]">
              {tiles.length} {pick('页待导出', 'pages in deck')}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <label className="td-btn cursor-pointer">
                <FilePlus2 className="size-3.5" />
                <span>{pick('追加 PDF', 'Add More PDFs')}</span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    const list = Array.from(e.target.files ?? []);
                    if (list.length > 0) void addPdfFiles(list);
                    e.target.value = '';
                  }}
                />
              </label>
              <button type="button" onClick={reverseAll} className="td-btn">
                <FlipHorizontal2 className="size-3.5" />
                <span>{pick('倒序排列', 'Reverse Order')}</span>
              </button>
              <button
                type="button"
                onClick={exportPdf}
                disabled={busy}
                className="td-btn td-btn-primary"
              >
                <Download className="size-4" />
                <span>{busy ? t.common.processing : pick('导出整理后的 PDF', 'Export Organized PDF')}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
            {tiles.map((tile, idx) => (
              <div key={tile.uid} className="td-card-flat flex flex-col gap-2 p-2.5">
                <div className="relative overflow-hidden rounded border border-[var(--edge)] bg-white">
                  <img
                    src={tile.thumbUrl}
                    alt={tile.label}
                    style={{ transform: `rotate(${tile.rotation}deg)` }}
                    className="aspect-[3/4] w-full object-contain transition-transform duration-150"
                  />
                  <span className="absolute top-1.5 left-1.5 rounded bg-zinc-900/80 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                    {idx + 1}
                  </span>
                </div>
                <div className="truncate font-mono text-[10px] text-[var(--muted)]" title={tile.label}>
                  {tile.label}
                </div>
                <div className="flex items-center justify-between gap-1">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveTile(idx, -1)}
                    className="td-btn px-1.5 py-1 disabled:opacity-35"
                    title="Move Left"
                  >
                    <ArrowLeft className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === tiles.length - 1}
                    onClick={() => moveTile(idx, 1)}
                    className="td-btn px-1.5 py-1 disabled:opacity-35"
                    title="Move Right"
                  >
                    <ArrowRight className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => rotateTile(tile.uid)}
                    className="td-btn px-1.5 py-1"
                    title="Rotate 90°"
                  >
                    <RotateCw className="size-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateTile(idx)}
                    className="td-btn px-1.5 py-1"
                    title="Duplicate Page"
                  >
                    <CopyPlus className="size-3" />
                  </button>
                  <button
                    type="button"
                    disabled={tiles.length <= 1}
                    onClick={() => deleteTile(tile.uid)}
                    className="td-btn px-1.5 py-1 text-[var(--danger)] disabled:opacity-35"
                    title="Delete Page"
                  >
                    <Trash2 className="size-3" />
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
