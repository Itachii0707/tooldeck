import { useCallback, useEffect, useState } from 'react';
import JSZip from 'jszip';
import { Archive, Download, Sparkles, Trash2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes } from '../../lib/format';

type BatchMode = 'image-compressor' | 'batch-image-resize' | 'batch-image-rotate' | 'image-upscale-hd';

interface BatchResult {
  id: string;
  file: File;
  origUrl: string;
  outBlob: Blob;
  outUrl: string;
  outName: string;
  origW: number;
  origH: number;
  outW: number;
  outH: number;
}

function applyUnsharpSharpen(canvas: HTMLCanvasElement, amount = 0.35) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const w = canvas.width;
  const h = canvas.height;
  if (w * h > 18_000_000) return; // keep huge renders responsive
  const srcImg = ctx.getImageData(0, 0, w, h);
  const src = srcImg.data;
  const copy = new Uint8ClampedArray(src);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = copy[idx + c];
        const blur =
          (copy[((y - 1) * w + x) * 4 + c] +
            copy[((y + 1) * w + x) * 4 + c] +
            copy[(y * w + (x - 1)) * 4 + c] +
            copy[(y * w + (x + 1)) * 4 + c]) *
          0.25;
        src[idx + c] = Math.max(0, Math.min(255, center + (center - blur) * amount));
      }
    }
  }
  ctx.putImageData(srcImg, 0, 0);
}

export default function BatchImageStudioTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const mode = (toolId as BatchMode) || 'image-compressor';

  const [quality, setQuality] = useState(72);
  const [format, setFormat] = useState<'auto' | 'image/jpeg' | 'image/webp' | 'image/png'>('auto');
  const [resizeMode, setResizeMode] = useState<'pct' | 'px'>('pct');
  const [scalePct, setScalePct] = useState(50);
  const [targetW, setTargetW] = useState(1280);
  const [targetH, setTargetH] = useState(0);
  const [rotateDeg, setRotateDeg] = useState<90 | 180 | 270>(90);
  const [upscaleFactor, setUpscaleFactor] = useState<2 | 3 | 4>(2);
  const [sharpenLevel, setSharpenLevel] = useState(0.45);
  const [compareSplit, setCompareSplit] = useState(50);

  const [items, setItems] = useState<BatchResult[]>([]);
  const [sourceFiles, setSourceFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const clearAll = useCallback(() => {
    items.forEach((it) => {
      URL.revokeObjectURL(it.origUrl);
      URL.revokeObjectURL(it.outUrl);
    });
    setItems([]);
    setSourceFiles([]);
  }, [items]);

  const runBatch = useCallback(
    async (files: File[]) => {
      const valid = files.filter((f) => f.type.startsWith('image/'));
      if (valid.length === 0) return;
      setBusy(true);
      setError('');
      try {
        const next: BatchResult[] = [];
        for (const file of valid) {
          const bmp = await createImageBitmap(file);
          let outW = bmp.width;
          let outH = bmp.height;

          if (mode === 'batch-image-resize') {
            if (resizeMode === 'pct') {
              outW = Math.max(1, Math.round((bmp.width * scalePct) / 100));
              outH = Math.max(1, Math.round((bmp.height * scalePct) / 100));
            } else {
              if (targetW > 0 && targetH > 0) {
                outW = targetW;
                outH = targetH;
              } else if (targetW > 0) {
                outH = Math.max(1, Math.round((bmp.height * targetW) / bmp.width));
                outW = targetW;
              } else if (targetH > 0) {
                outW = Math.max(1, Math.round((bmp.width * targetH) / bmp.height));
                outH = targetH;
              }
            }
          } else if (mode === 'image-upscale-hd') {
            outW = Math.min(6000, bmp.width * upscaleFactor);
            outH = Math.min(6000, bmp.height * upscaleFactor);
          }

          const canvas = document.createElement('canvas');
          const swapped = mode === 'batch-image-rotate' && rotateDeg % 180 !== 0;
          canvas.width = swapped ? outH : outW;
          canvas.height = swapped ? outW : outH;
          const ctx = canvas.getContext('2d')!;
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          let outMime: string =
            format === 'auto'
              ? file.type === 'image/png' && mode !== 'image-compressor'
                ? 'image/png'
                : file.type === 'image/webp'
                  ? 'image/webp'
                  : 'image/jpeg'
              : format;
          if (mode === 'image-upscale-hd' && format === 'auto') outMime = 'image/png';

          if (outMime === 'image/jpeg') {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          if (mode === 'batch-image-rotate') {
            ctx.save();
            ctx.translate(canvas.width / 2, canvas.height / 2);
            ctx.rotate((rotateDeg * Math.PI) / 180);
            ctx.drawImage(bmp, -outW / 2, -outH / 2, outW, outH);
            ctx.restore();
          } else {
            ctx.drawImage(bmp, 0, 0, outW, outH);
          }

          if (mode === 'image-upscale-hd' && sharpenLevel > 0) {
            applyUnsharpSharpen(canvas, sharpenLevel);
          }

          const origUrl = URL.createObjectURL(file);
          const qVal = mode === 'image-compressor' ? quality / 100 : 0.9;
          const outBlob = await new Promise<Blob>((res, rej) =>
            canvas.toBlob(
              (b) => (b ? res(b) : rej(new Error('Encode error'))),
              outMime,
              outMime === 'image/png' ? undefined : qVal,
            ),
          );
          const ext = outMime === 'image/png' ? 'png' : outMime === 'image/webp' ? 'webp' : 'jpg';
          const base = file.name.replace(/\.[^.]+$/, '');
          next.push({
            id: `${file.name}-${Date.now()}-${Math.random()}`,
            file,
            origUrl,
            outBlob,
            outUrl: URL.createObjectURL(outBlob),
            outName: `${base}.${ext}`,
            origW: bmp.width,
            origH: bmp.height,
            outW: canvas.width,
            outH: canvas.height,
          });
          bmp.close();
        }
        setSourceFiles(valid);
        setItems(next);
      } catch (e) {
        setError(e instanceof Error ? e.message : String(e));
      } finally {
        setBusy(false);
      }
    },
    [format, mode, quality, resizeMode, rotateDeg, scalePct, sharpenLevel, targetH, targetW, upscaleFactor],
  );

  useEffect(() => {
    const f = consumeFileForTool(mode);
    if (f) void runBatch([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  const downloadZip = async () => {
    if (items.length === 0) return;
    setBusy(true);
    try {
      const zip = new JSZip();
      items.forEach((it, i) => zip.file(`${String(i + 1).padStart(2, '0')}-${it.outName}`, it.outBlob));
      const blob = await zip.generateAsync({ type: 'blob' });
      downloadBlob(blob, `${mode}-batch.zip`);
    } finally {
      setBusy(false);
    }
  };

  const totalOrig = items.reduce((s, x) => s + x.file.size, 0);
  const totalOut = items.reduce((s, x) => s + x.outBlob.size, 0);
  const totalSavedPct = totalOrig > 0 ? Math.round(((totalOrig - totalOut) / totalOrig) * 100) : 0;

  return (
    <div className="space-y-5">
      <div className="td-card-flat grid gap-3 p-4 sm:grid-cols-3">
        {mode === 'image-compressor' && (
          <>
            <div>
              <label className="td-label mb-1 block">{pick('输出格式', 'Format')}</label>
              <select value={format} onChange={(e) => setFormat(e.target.value as typeof format)} className="td-select">
                <option value="auto">Smart Compress (JPG / WebP)</option>
                <option value="image/webp">WebP (Smallest Size)</option>
                <option value="image/jpeg">JPEG (Universal)</option>
              </select>
            </div>
            <div>
              <label className="td-label mb-1 block">
                {pick('压缩质量', 'Quality')}: {quality}%
              </label>
              <input
                type="range"
                min={25}
                max={95}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--brand)]"
              />
            </div>
          </>
        )}

        {mode === 'batch-image-resize' && (
          <>
            <div>
              <label className="td-label mb-1 block">{pick('缩放方式', 'Resize Mode')}</label>
              <select value={resizeMode} onChange={(e) => setResizeMode(e.target.value as 'pct' | 'px')} className="td-select">
                <option value="pct">{pick('按百分比缩放', 'Percentage (%)')}</option>
                <option value="px">{pick('按像素尺寸缩放', 'Exact Pixels (px)')}</option>
              </select>
            </div>
            {resizeMode === 'pct' ? (
              <div>
                <label className="td-label mb-1 block">Scale: {scalePct}%</label>
                <input
                  type="range"
                  min={10}
                  max={200}
                  value={scalePct}
                  onChange={(e) => setScalePct(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--brand)]"
                />
              </div>
            ) : (
              <div className="flex gap-2">
                <input
                  type="number"
                  value={targetW}
                  onChange={(e) => setTargetW(Number(e.target.value) || 0)}
                  placeholder="Width (0=auto)"
                  className="td-input"
                />
                <input
                  type="number"
                  value={targetH}
                  onChange={(e) => setTargetH(Number(e.target.value) || 0)}
                  placeholder="Height (0=auto)"
                  className="td-input"
                />
              </div>
            )}
          </>
        )}

        {mode === 'batch-image-rotate' && (
          <div>
            <label className="td-label mb-1 block">{pick('批量旋转角度', 'Clockwise Angle')}</label>
            <select
              value={rotateDeg}
              onChange={(e) => setRotateDeg(Number(e.target.value) as 90 | 180 | 270)}
              className="td-select"
            >
              <option value={90}>90° CW</option>
              <option value={180}>180° Flip</option>
              <option value={270}>270° (90° CCW)</option>
            </select>
          </div>
        )}

        {mode === 'image-upscale-hd' && (
          <>
            <div>
              <label className="td-label mb-1 block">{pick('高清放大倍率', 'Upscale Multiplier')}</label>
              <select
                value={upscaleFactor}
                onChange={(e) => setUpscaleFactor(Number(e.target.value) as 2 | 3 | 4)}
                className="td-select"
              >
                <option value={2}>2× HD Smart Detail</option>
                <option value={3}>3× High Resolution</option>
                <option value={4}>4× Ultra Scale (up to 6000px)</option>
              </select>
            </div>
            <div>
              <label className="td-label mb-1 block">
                {pick('边缘锐化强度', 'Edge Crispness')}: {Math.round(sharpenLevel * 100)}%
              </label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={sharpenLevel}
                onChange={(e) => setSharpenLevel(Number(e.target.value))}
                className="mt-2 w-full accent-[var(--brand)]"
              />
            </div>
          </>
        )}

        <div className="flex items-end gap-2">
          {sourceFiles.length > 0 && (
            <button type="button" onClick={() => void runBatch(sourceFiles)} disabled={busy} className="td-btn td-btn-primary">
              <Sparkles className="size-4" />
              <span>{pick('按当前参数重新处理', 'Re-apply Settings')}</span>
            </button>
          )}
        </div>
      </div>

      <FileDropZone
        accept="image/*"
        multiple
        onFiles={(files) => void runBatch(files)}
        hint={pick('支持一次拖入多张 JPG / PNG / WebP 图片批量处理并打包 ZIP 下载', 'Drop 1 or many images to process in parallel inside browser memory')}
      />

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {items.length > 0 && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--edge)] bg-[var(--surface-2)] p-3.5">
            <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
              <span>{items.length} images</span>
              <span>{formatBytes(totalOrig)} → {formatBytes(totalOut)}</span>
              {mode === 'image-compressor' && (
                <span className="rounded-full bg-[var(--success-soft)] px-2 py-0.5 font-bold text-[var(--success)]">
                  {totalSavedPct >= 0 ? `-${totalSavedPct}% saved` : `+${Math.abs(totalSavedPct)}%`}
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={clearAll} className="td-btn">
                <Trash2 className="size-3.5" />
                <span>{t.common.clear}</span>
              </button>
              <button type="button" onClick={downloadZip} disabled={busy} className="td-btn td-btn-primary">
                <Archive className="size-4" />
                <span>{pick('全部打包 ZIP', 'Download All ZIP')}</span>
              </button>
            </div>
          </div>

          {/* Interactive Before/After Comparison Slider on First Result */}
          <div className="td-card-flat space-y-2.5 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="td-label">{pick('前后对比滑块 (左: 原图 / 右: 处理后)', 'Before / After Split Preview')}</span>
              <input
                type="range"
                min={5}
                max={95}
                value={compareSplit}
                onChange={(e) => setCompareSplit(Number(e.target.value))}
                className="w-full accent-[var(--brand)] sm:w-44"
              />
            </div>
            <div
              onPointerMove={(e) => {
                if (e.buttons !== 1 && e.pointerType === 'mouse') return;
                const r = e.currentTarget.getBoundingClientRect();
                const pct = Math.max(5, Math.min(95, Math.round(((e.clientX - r.left) / r.width) * 100)));
                setCompareSplit(pct);
              }}
              className="relative mx-auto w-full max-w-md touch-none select-none overflow-hidden rounded-lg border border-[var(--edge)] bg-[var(--surface)]"
            >
              <img src={items[0].outUrl} alt="After" className="block max-h-72 w-full object-contain" />
              <img
                src={items[0].origUrl}
                alt="Before"
                style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                className="pointer-events-none absolute inset-0 block h-full w-full object-contain"
              />
              <div
                style={{ left: `${compareSplit}%` }}
                className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-[var(--brand)] shadow-sm"
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((it) => {
              const delta = Math.round(((it.file.size - it.outBlob.size) / Math.max(1, it.file.size)) * 100);
              return (
                <div key={it.id} className="td-card-flat flex items-center gap-3 p-3">
                  <img src={it.outUrl} alt={it.outName} className="size-14 shrink-0 rounded border border-[var(--edge)] object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{it.outName}</div>
                    <div className="font-mono text-[11px] text-[var(--muted)]">
                      {it.outW}×{it.outH} · {formatBytes(it.file.size)} → {formatBytes(it.outBlob.size)}{' '}
                      {delta > 0 ? `(-${delta}%)` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => downloadBlob(it.outBlob, it.outName)}
                    className="td-btn shrink-0 px-2.5 py-1.5"
                    title="Download"
                  >
                    <Download className="size-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
