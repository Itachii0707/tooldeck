import { useState } from 'react';
import { ArrowLeft, ArrowRight, Download, Film, Trash2 } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes } from '../../lib/format';
import { encodeAnimatedGif, type GifFrameInput } from '../../lib/gif-encoder';

interface FrameItem {
  id: string;
  file: File;
  url: string;
}

const DEFAULT_HTML_SNIPPET = `<div style="width:800px;height:450px;background:#09090b;color:#fafafa;display:flex;flex-direction:column;justify-content:center;padding:56px;font-family:Inter,system-ui,sans-serif;">
  <span style="display:inline-block;width:fit-content;background:#2563eb;color:#fff;padding:4px 12px;border-radius:999px;font-size:13px;font-weight:700;margin-bottom:18px;">TOOLDECK HTML → IMAGE</span>
  <h1 style="font-size:48px;line-height:1.08;margin:0 0 14px 0;letter-spacing:-0.03em;">Crisp Social Cards & Posters.</h1>
  <p style="font-size:18px;color:#a1a1aa;margin:0;max-width:560px;">Write raw HTML + CSS and render directly to PNG or JPG completely offline.</p>
</div>`;

export default function GifHtmlImageTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const isHtmlToImg = toolId === 'html-to-image';

  // GIF state
  const [frames, setFrames] = useState<FrameItem[]>([]);
  const [fps, setFps] = useState(4);
  const [gifWidth, setGifWidth] = useState(480);
  const [gifBlob, setGifBlob] = useState<Blob | null>(null);
  const [gifPreviewUrl, setGifPreviewUrl] = useState('');

  // HTML to Image state
  const [html, setHtml] = useState(DEFAULT_HTML_SNIPPET);
  const [imgW, setImgW] = useState(800);
  const [imgH, setImgH] = useState(450);
  const [outPngUrl, setOutPngUrl] = useState('');
  const [outPngBlob, setOutPngBlob] = useState<Blob | null>(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const addFrames = (files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    setFrames((prev) => [
      ...prev,
      ...imgs.map((file) => ({
        id: `${file.name}-${Date.now()}-${Math.random()}`,
        file,
        url: URL.createObjectURL(file),
      })),
    ]);
  };

  const buildGif = async () => {
    if (frames.length < 2) {
      setError(pick('请至少添加 2 张图片帧来制作动图 GIF', 'Add at least 2 images to synthesize an animated GIF'));
      return;
    }
    setBusy(true);
    setError('');
    try {
      const bitmaps = await Promise.all(frames.map((f) => createImageBitmap(f.file)));
      const firstRatio = bitmaps[0].height / Math.max(1, bitmaps[0].width);
      const targetW = Math.max(64, Math.min(960, gifWidth));
      const targetH = Math.max(64, Math.round(targetW * firstRatio));
      const delayMs = Math.round(1000 / Math.max(1, fps));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d')!;

      const gifFrames: GifFrameInput[] = bitmaps.map((bmp) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        const scale = Math.min(targetW / bmp.width, targetH / bmp.height);
        const dw = bmp.width * scale;
        const dh = bmp.height * scale;
        ctx.drawImage(bmp, (targetW - dw) / 2, (targetH - dh) / 2, dw, dh);
        bmp.close();
        const imgData = ctx.getImageData(0, 0, targetW, targetH);
        return { rgba: imgData.data, width: targetW, height: targetH, delayMs };
      });

      const gifBytes = encodeAnimatedGif(gifFrames, targetW, targetH, 0);
      const blob = new Blob([new Uint8Array(gifBytes)], { type: 'image/gif' });
      if (gifPreviewUrl) URL.revokeObjectURL(gifPreviewUrl);
      setGifBlob(blob);
      setGifPreviewUrl(URL.createObjectURL(blob));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const renderHtmlToImage = async (mime: 'image/png' | 'image/jpeg') => {
    setBusy(true);
    setError('');
    try {
      const xhtml = `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${imgW}px;height:${imgH}px;overflow:hidden;">${html}</div>`;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${imgW * 2}" height="${imgH * 2}" viewBox="0 0 ${imgW} ${imgH}"><foreignObject width="100%" height="100%">${xhtml}</foreignObject></svg>`;
      const svgUrl = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('HTML contains syntax blocked inside SVG foreignObject. Use valid closed tags (XHTML-safe).'));
        el.src = svgUrl;
      });
      URL.revokeObjectURL(svgUrl);

      const canvas = document.createElement('canvas');
      canvas.width = imgW * 2;
      canvas.height = imgH * 2;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0);

      const blob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), mime, 0.94));
      if (outPngUrl) URL.revokeObjectURL(outPngUrl);
      setOutPngBlob(blob);
      setOutPngUrl(URL.createObjectURL(blob));
      downloadBlob(blob, `html-render.${mime === 'image/png' ? 'png' : 'jpg'}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (isHtmlToImg) {
    return (
      <div className="space-y-5">
        <div className="td-card-flat flex flex-wrap items-center justify-between gap-3 p-3.5">
          <div className="flex items-center gap-2">
            <label className="text-xs font-mono">W:</label>
            <input type="number" min={100} max={2400} value={imgW} onChange={(e) => setImgW(Number(e.target.value) || 800)} className="td-input w-24 py-1 text-xs" />
            <label className="text-xs font-mono">H:</label>
            <input type="number" min={100} max={2400} value={imgH} onChange={(e) => setImgH(Number(e.target.value) || 450)} className="td-input w-24 py-1 text-xs" />
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={() => void renderHtmlToImage('image/jpeg')} disabled={busy} className="td-btn">
              <Download className="size-4" /> Export JPG
            </button>
            <button type="button" onClick={() => void renderHtmlToImage('image/png')} disabled={busy} className="td-btn td-btn-primary">
              <Download className="size-4" /> Export 2× PNG
            </button>
          </div>
        </div>

        {error && <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">{error}</div>}

        <div className="grid gap-4 lg:grid-cols-2">
          <textarea rows={14} value={html} onChange={(e) => setHtml(e.target.value)} className="td-textarea font-mono text-xs" />
          <div className="td-card-flat overflow-auto p-3">
            <div className="td-label mb-2">Live Preview</div>
            <iframe title="HTML to Image Preview" sandbox="" srcDoc={html} className="h-64 w-full rounded border border-[var(--edge)] bg-white sm:h-[340px]" />
            {outPngUrl && outPngBlob && (
              <div className="mt-3 font-mono text-xs text-[var(--success)]">
                Rendered crisp image ({formatBytes(outPngBlob.size)})
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="td-card-flat grid gap-3 p-4 sm:grid-cols-3">
        <div>
          <label className="td-label mb-1 block">Frame Rate: {fps} FPS</label>
          <input type="range" min={1} max={15} value={fps} onChange={(e) => setFps(Number(e.target.value))} className="mt-2 w-full accent-[var(--brand)]" />
        </div>
        <div>
          <label className="td-label mb-1 block">GIF Width (px): {gifWidth}</label>
          <input type="range" min={160} max={800} step={40} value={gifWidth} onChange={(e) => setGifWidth(Number(e.target.value))} className="mt-2 w-full accent-[var(--brand)]" />
        </div>
        <div className="flex items-end">
          <button type="button" onClick={buildGif} disabled={busy || frames.length < 2} className="td-btn td-btn-primary w-full justify-center">
            <Film className="size-4" />
            <span>{busy ? t.common.processing : pick('合成 GIF 动图', 'Generate Animated GIF')}</span>
          </button>
        </div>
      </div>

      <FileDropZone
        accept="image/*"
        multiple
        onFiles={addFrames}
        hint={pick('上传多张 JPG / PNG 帧图片，按顺序合成为可循环播放的 GIF 动图', 'Drop 2+ PNG/JPG/WebP frames to encode a real animated GIF locally')}
      />

      {error && <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">{error}</div>}

      {frames.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-5">
          {frames.map((frame, i) => (
            <div key={frame.id} className="td-card-flat space-y-2 p-2">
              <img src={frame.url} alt={`Frame ${i + 1}`} className="aspect-square w-full rounded object-cover" />
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  disabled={i === 0}
                  onClick={() => {
                    const copy = [...frames];
                    [copy[i - 1], copy[i]] = [copy[i], copy[i - 1]];
                    setFrames(copy);
                  }}
                  className="td-btn px-1.5 py-1 disabled:opacity-35"
                >
                  <ArrowLeft className="size-3" />
                </button>
                <span className="font-mono text-[10px]">#{i + 1}</span>
                <button
                  type="button"
                  disabled={i === frames.length - 1}
                  onClick={() => {
                    const copy = [...frames];
                    [copy[i], copy[i + 1]] = [copy[i + 1], copy[i]];
                    setFrames(copy);
                  }}
                  className="td-btn px-1.5 py-1 disabled:opacity-35"
                >
                  <ArrowRight className="size-3" />
                </button>
                <button
                  type="button"
                  onClick={() => setFrames((prev) => prev.filter((item) => item.id !== frame.id))}
                  className="td-btn px-1.5 py-1 text-[var(--danger)]"
                >
                  <Trash2 className="size-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {gifPreviewUrl && gifBlob && (
        <div className="td-card-flat flex flex-col items-center gap-4 p-4">
          <img src={gifPreviewUrl} alt="Generated GIF" className="max-h-72 rounded-lg border border-[var(--edge-strong)]" />
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-[var(--muted)]">{formatBytes(gifBlob.size)} · {frames.length} frames</span>
            <button type="button" onClick={() => downloadBlob(gifBlob, 'tooldeck-animation.gif')} className="td-btn td-btn-primary">
              <Download className="size-4" /> Download .GIF
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
