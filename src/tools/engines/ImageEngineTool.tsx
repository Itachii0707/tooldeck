import { useCallback, useEffect, useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes } from '../../lib/format';
import { IMAGE_CATALOG } from '../catalog/imageCatalog';

function buildSingleIco(pngBytes: Uint8Array, width: number, height: number): Blob {
  const header = new ArrayBuffer(22);
  const view = new DataView(header);
  view.setUint16(0, 0, true); // reserved
  view.setUint16(2, 1, true); // ICO type
  view.setUint16(4, 1, true); // 1 image
  view.setUint8(6, width >= 256 ? 0 : width);
  view.setUint8(7, height >= 256 ? 0 : height);
  view.setUint8(8, 0);
  view.setUint8(9, 0);
  view.setUint16(10, 1, true);
  view.setUint16(12, 32, true);
  view.setUint32(14, pngBytes.byteLength, true);
  view.setUint32(18, 22, true);
  const combined = new Uint8Array(22 + pngBytes.byteLength);
  combined.set(new Uint8Array(header), 0);
  combined.set(pngBytes, 22);
  return new Blob([combined], { type: 'image/x-icon' });
}

function applyKernel(data: Uint8ClampedArray, w: number, h: number, kernel: number[], divisor = 1, bias = 0) {
  const src = new Uint8ClampedArray(data);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      let r = 0, g = 0, b = 0;
      for (let ky = -1; ky <= 1; ky++) {
        for (let kx = -1; kx <= 1; kx++) {
          const idx = ((y + ky) * w + (x + kx)) * 4;
          const wt = kernel[(ky + 1) * 3 + (kx + 1)];
          r += src[idx] * wt;
          g += src[idx + 1] * wt;
          b += src[idx + 2] * wt;
        }
      }
      const out = (y * w + x) * 4;
      data[out] = Math.max(0, Math.min(255, r / divisor + bias));
      data[out + 1] = Math.max(0, Math.min(255, g / divisor + bias));
      data[out + 2] = Math.max(0, Math.min(255, b / divisor + bias));
    }
  }
}

export default function ImageEngineTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const spec = useMemo(
    () => IMAGE_CATALOG.find((item) => item.id === toolId) ?? IMAGE_CATALOG[0],
    [toolId],
  );

  const [quality, setQuality] = useState(0.9);
  const [watermarkText, setWatermarkText] = useState('TOOLDECK LOCAL');
  const [genWidth, setGenWidth] = useState(1200);
  const [genHeight, setGenHeight] = useState(630);
  const [genColor1, setGenColor1] = useState('#F5F1E8');
  const [genColor2, setGenColor2] = useState('#B38B6D');
  const [previewUrl, setPreviewUrl] = useState('');
  const [resultBlob, setResultBlob] = useState<Blob | null>(null);
  const [resultName, setResultName] = useState('output.png');
  const [tiles, setTiles] = useState<Array<{ url: string; blob: Blob; name: string }>>([]);
  const [palette, setPalette] = useState<string[]>([]);
  const [metaText, setMetaText] = useState('');
  const [busy, setBusy] = useState(false);

  const clearOutputs = useCallback(() => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    tiles.forEach((tile) => URL.revokeObjectURL(tile.url));
    setPreviewUrl('');
    setResultBlob(null);
    setTiles([]);
    setPalette([]);
    setMetaText('');
  }, [previewUrl, tiles]);

  const generateArtwork = useCallback(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(32, Math.min(4096, genWidth));
    canvas.height = Math.max(32, Math.min(4096, genHeight));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (spec.op.type !== 'generator') return;
    if (spec.op.mode === 'solid') {
      ctx.fillStyle = genColor1;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (spec.op.mode === 'gradient') {
      const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
      grad.addColorStop(0, genColor1);
      grad.addColorStop(1, genColor2);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    } else if (spec.op.mode === 'mesh') {
      ctx.fillStyle = genColor1;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const blobs = [
        { x: 0.2, y: 0.25, r: 0.55, c: genColor2 },
        { x: 0.8, y: 0.3, r: 0.5, c: '#3b82f6' },
        { x: 0.55, y: 0.85, r: 0.6, c: '#06b6d4' },
      ];
      for (const b of blobs) {
        const rg = ctx.createRadialGradient(
          canvas.width * b.x, canvas.height * b.y, 0,
          canvas.width * b.x, canvas.height * b.y, Math.max(canvas.width, canvas.height) * b.r,
        );
        rg.addColorStop(0, b.c);
        rg.addColorStop(1, 'transparent');
        ctx.fillStyle = rg;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    } else if (spec.op.mode === 'grain') {
      ctx.fillStyle = genColor1;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const d = imgData.data;
      for (let i = 0; i < d.length; i += 4) {
        const n = (Math.random() - 0.5) * 44;
        d[i] = Math.max(0, Math.min(255, d[i] + n));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
      }
      ctx.putImageData(imgData, 0, 0);
    } else {
      ctx.fillStyle = genColor1;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
      ctx.fillStyle = '#000000';
      ctx.font = `700 ${Math.max(20, Math.round(canvas.width / 14))}px Inter, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${canvas.width} × ${canvas.height}`, canvas.width / 2, canvas.height / 2);
    }

    canvas.toBlob((blob) => {
      if (!blob) return;
      clearOutputs();
      setResultBlob(blob);
      setResultName(`${spec.id}-${canvas.width}x${canvas.height}.png`);
      setPreviewUrl(URL.createObjectURL(blob));
      setMetaText(`${canvas.width} × ${canvas.height} px · ${formatBytes(blob.size)}`);
    }, 'image/png');
  }, [clearOutputs, genColor1, genColor2, genHeight, genWidth, spec]);

  useEffect(() => {
    if (spec.op.type === 'generator') {
      generateArtwork();
    } else {
      setPreviewUrl('');
      setResultBlob(null);
      setTiles([]);
      setPalette([]);
      setMetaText('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spec.id]);

  const handleFiles = async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setBusy(true);
    try {
      const srcUrl = URL.createObjectURL(file);
      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('Unsupported image'));
        el.src = srcUrl;
      });
      URL.revokeObjectURL(srcUrl);

      const baseName = file.name.replace(/\.[^.]+$/, '');
      const op = spec.op;

      if (op.type === 'palette') {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext('2d')!;
        ctx.drawImage(img, 0, 0, 64, 64);
        const px = ctx.getImageData(0, 0, 64, 64).data;
        const buckets = new Map<string, number>();
        for (let i = 0; i < px.length; i += 4) {
          if (px[i + 3] < 128) continue;
          const r = Math.round(px[i] / 24) * 24;
          const g = Math.round(px[i + 1] / 24) * 24;
          const b = Math.round(px[i + 2] / 24) * 24;
          const hex = `#${[r, g, b].map((n) => Math.min(255, n).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
          buckets.set(hex, (buckets.get(hex) ?? 0) + 1);
        }
        const top = Array.from(buckets.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 8)
          .map(([hex]) => hex);
        clearOutputs();
        setPalette(top);
        setPreviewUrl(URL.createObjectURL(file));
        setMetaText(`${img.naturalWidth} × ${img.naturalHeight} px · ${top.length} colors extracted`);
        return;
      }

      if (op.type === 'split') {
        clearOutputs();
        const tw = Math.floor(img.naturalWidth / op.cols);
        const th = Math.floor(img.naturalHeight / op.rows);
        const nextTiles: Array<{ url: string; blob: Blob; name: string }> = [];
        for (let r = 0; r < op.rows; r++) {
          for (let col = 0; col < op.cols; col++) {
            const c = document.createElement('canvas');
            c.width = tw;
            c.height = th;
            c.getContext('2d')!.drawImage(img, col * tw, r * th, tw, th, 0, 0, tw, th);
            const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/png'));
            nextTiles.push({
              url: URL.createObjectURL(blob),
              blob,
              name: `${baseName}-r${r + 1}c${col + 1}.png`,
            });
          }
        }
        setTiles(nextTiles);
        setMetaText(`${op.cols}×${op.rows} grid · ${tw}×${th} px per tile`);
        return;
      }

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d')!;
      let outMime = 'image/png';
      let outExt = 'png';

      if (op.type === 'convert') {
        if (op.to === 'image/x-icon') {
          canvas.width = 64;
          canvas.height = 64;
          ctx.drawImage(img, 0, 0, 64, 64);
          const pngBlob = await new Promise<Blob>((res) => canvas.toBlob((b) => res(b!), 'image/png'));
          const icoBlob = buildSingleIco(new Uint8Array(await pngBlob.arrayBuffer()), 64, 64);
          clearOutputs();
          setResultBlob(icoBlob);
          setResultName(`${baseName}.ico`);
          setPreviewUrl(URL.createObjectURL(pngBlob));
          setMetaText(`64 × 64 ICO · ${formatBytes(icoBlob.size)}`);
          return;
        }
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        if (op.to === 'image/jpeg' || op.to === 'image/bmp') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.drawImage(img, 0, 0);
        outMime = op.to === 'image/bmp' ? 'image/png' : op.to;
        outExt = op.ext;
      } else if (op.type === 'filter') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        if (op.cssFilter) ctx.filter = op.cssFilter;
        ctx.drawImage(img, 0, 0);
        ctx.filter = 'none';

        if (op.pixelOp) {
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const d = imgData.data;
          if (op.pixelOp === 'sharpen') applyKernel(d, canvas.width, canvas.height, [0, -1, 0, -1, 5, -1, 0, -1, 0]);
          else if (op.pixelOp === 'emboss') applyKernel(d, canvas.width, canvas.height, [-2, -1, 0, -1, 1, 1, 0, 1, 2], 1, 128);
          else if (op.pixelOp === 'edge') applyKernel(d, canvas.width, canvas.height, [-1, -1, -1, -1, 8, -1, -1, -1, -1]);
          else if (op.pixelOp === 'threshold') {
            for (let i = 0; i < d.length; i += 4) {
              const v = d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114 > 128 ? 255 : 0;
              d[i] = d[i + 1] = d[i + 2] = v;
            }
          } else if (op.pixelOp === 'posterize') {
            for (let i = 0; i < d.length; i += 4) {
              d[i] = Math.round(d[i] / 64) * 64;
              d[i + 1] = Math.round(d[i + 1] / 64) * 64;
              d[i + 2] = Math.round(d[i + 2] / 64) * 64;
            }
          } else if (op.pixelOp === 'solarize') {
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] > 128) d[i] = 255 - d[i];
              if (d[i + 1] > 128) d[i + 1] = 255 - d[i + 1];
              if (d[i + 2] > 128) d[i + 2] = 255 - d[i + 2];
            }
          } else if (op.pixelOp === 'duotone') {
            for (let i = 0; i < d.length; i += 4) {
              const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114) / 255;
              d[i] = Math.round(20 + lum * 225);
              d[i + 1] = Math.round(18 + lum * 218);
              d[i + 2] = Math.round(16 + lum * 200);
            }
          } else if (op.pixelOp === 'red' || op.pixelOp === 'green' || op.pixelOp === 'blue') {
            for (let i = 0; i < d.length; i += 4) {
              if (op.pixelOp !== 'red') d[i] = 0;
              if (op.pixelOp !== 'green') d[i + 1] = 0;
              if (op.pixelOp !== 'blue') d[i + 2] = 0;
            }
          } else if (op.pixelOp === 'noise') {
            for (let i = 0; i < d.length; i += 4) {
              const n = (Math.random() - 0.5) * 38;
              d[i] = Math.max(0, Math.min(255, d[i] + n));
              d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + n));
              d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + n));
            }
          } else if (op.pixelOp === 'chroma') {
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] > 235 && d[i + 1] > 235 && d[i + 2] > 235) d[i + 3] = 0;
            }
          } else if (op.pixelOp === 'protanopia' || op.pixelOp === 'deuteranopia' || op.pixelOp === 'tritanopia') {
            const m =
              op.pixelOp === 'protanopia'
                ? [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758]
                : op.pixelOp === 'deuteranopia'
                  ? [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7]
                  : [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525];
            for (let i = 0; i < d.length; i += 4) {
              const r = d[i], g = d[i + 1], b = d[i + 2];
              d[i] = Math.min(255, r * m[0] + g * m[1] + b * m[2]);
              d[i + 1] = Math.min(255, r * m[3] + g * m[4] + b * m[5]);
              d[i + 2] = Math.min(255, r * m[6] + g * m[7] + b * m[8]);
            }
          } else if (op.pixelOp === 'sketch') {
            applyKernel(d, canvas.width, canvas.height, [-1, -1, -1, -1, 8, -1, -1, -1, -1]);
            for (let i = 0; i < d.length; i += 4) {
              const lum = 255 - Math.min(255, d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
              d[i] = d[i + 1] = d[i + 2] = lum;
            }
          } else if (op.pixelOp === 'halftone') {
            const step = Math.max(6, Math.round(Math.min(canvas.width, canvas.height) / 65));
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.fillStyle = '#09090b';
            for (let y = 0; y < canvas.height; y += step) {
              for (let x = 0; x < canvas.width; x += step) {
                const idx = (y * canvas.width + x) * 4;
                const lum = (d[idx] * 0.299 + d[idx + 1] * 0.587 + d[idx + 2] * 0.114) / 255;
                const radius = (1 - lum) * (step * 0.48);
                if (radius > 0.4) {
                  ctx.beginPath();
                  ctx.arc(x + step / 2, y + step / 2, radius, 0, Math.PI * 2);
                  ctx.fill();
                }
              }
            }
          } else if (op.pixelOp === 'pixelate') {
            const block = Math.max(8, Math.round(Math.min(canvas.width, canvas.height) / 30));
            const tiny = document.createElement('canvas');
            tiny.width = Math.max(1, Math.floor(canvas.width / block));
            tiny.height = Math.max(1, Math.floor(canvas.height / block));
            tiny.getContext('2d')!.drawImage(img, 0, 0, tiny.width, tiny.height);
            ctx.imageSmoothingEnabled = false;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(tiny, 0, 0, canvas.width, canvas.height);
          } else if (op.pixelOp === 'vignette') {
            const grad = ctx.createRadialGradient(
              canvas.width / 2, canvas.height / 2, Math.min(canvas.width, canvas.height) * 0.25,
              canvas.width / 2, canvas.height / 2, Math.max(canvas.width, canvas.height) * 0.72,
            );
            grad.addColorStop(0, 'rgba(0,0,0,0)');
            grad.addColorStop(1, 'rgba(0,0,0,0.65)');
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }

          if (op.pixelOp !== 'pixelate' && op.pixelOp !== 'vignette' && op.pixelOp !== 'halftone') {
            ctx.putImageData(imgData, 0, 0);
          }
        }
      } else if (op.type === 'transform') {
        if (op.browserFrame) {
          const pad = 40;
          const bar = 36;
          canvas.width = img.naturalWidth + pad * 2;
          canvas.height = img.naturalHeight + pad * 2 + bar;
          ctx.fillStyle = '#2563eb';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.fillStyle = '#09090b';
          ctx.beginPath();
          ctx.roundRect(pad, pad, img.naturalWidth, img.naturalHeight + bar, 12);
          ctx.fill();
          ['#ef4444', '#f59e0b', '#10b981'].forEach((c, idx) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.arc(pad + 20 + idx * 18, pad + 18, 5, 0, Math.PI * 2);
            ctx.fill();
          });
          ctx.drawImage(img, pad, pad + bar);
        } else {
          const rot = op.rotate ?? 0;
        const swapDims = rot === 90 || rot === 270;
        const pad = op.borderPx ?? (op.polaroid ? 28 : 0);
        const bottomExtra = op.polaroid ? 64 : pad;
        const baseW = swapDims ? img.naturalHeight : img.naturalWidth;
        const baseH = swapDims ? img.naturalWidth : img.naturalHeight;
        canvas.width = baseW + pad * 2;
        canvas.height = baseH + pad + bottomExtra;
        if (pad > 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        ctx.save();
        if (op.circle) {
          const size = Math.min(baseW, baseH);
          canvas.width = size;
          canvas.height = size;
          ctx.beginPath();
          ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
          ctx.clip();
          ctx.drawImage(img, (img.naturalWidth - size) / 2, (img.naturalHeight - size) / 2, size, size, 0, 0, size, size);
        } else if (op.roundRadius) {
          const r = Math.min(op.roundRadius, baseW / 2, baseH / 2);
          ctx.beginPath();
          ctx.roundRect(0, 0, baseW, baseH, r);
          ctx.clip();
          ctx.drawImage(img, 0, 0);
        } else {
          ctx.translate(pad + baseW / 2, pad + baseH / 2);
          ctx.rotate((rot * Math.PI) / 180);
          ctx.scale(op.flipX ? -1 : 1, op.flipY ? -1 : 1);
          ctx.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
        }
        ctx.restore();
        }
      } else if (op.type === 'crop') {
        const targetRatio = op.ratioW / op.ratioH;
        const curRatio = img.naturalWidth / img.naturalHeight;
        let cw = img.naturalWidth, ch = img.naturalHeight;
        if (curRatio > targetRatio) cw = Math.round(ch * targetRatio);
        else ch = Math.round(cw / targetRatio);
        canvas.width = cw;
        canvas.height = ch;
        ctx.drawImage(img, (img.naturalWidth - cw) / 2, (img.naturalHeight - ch) / 2, cw, ch, 0, 0, cw, ch);
      } else if (op.type === 'resize') {
        const tw = op.fit === 'scale' ? Math.max(1, Math.round(img.naturalWidth * ((op.scalePct ?? 100) / 100))) : op.width;
        const th = op.fit === 'scale' ? Math.max(1, Math.round(img.naturalHeight * ((op.scalePct ?? 100) / 100))) : op.height;
        canvas.width = tw;
        canvas.height = th;
        if (op.fit === 'contain') {
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, tw, th);
          const scale = Math.min(tw / img.naturalWidth, th / img.naturalHeight);
          const dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
          ctx.drawImage(img, (tw - dw) / 2, (th - dh) / 2, dw, dh);
        } else if (op.fit === 'cover') {
          const scale = Math.max(tw / img.naturalWidth, th / img.naturalHeight);
          const sw = tw / scale, sh = th / scale;
          ctx.drawImage(img, (img.naturalWidth - sw) / 2, (img.naturalHeight - sh) / 2, sw, sh, 0, 0, tw, th);
        } else {
          ctx.drawImage(img, 0, 0, tw, th);
        }
      } else if (op.type === 'watermark') {
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        ctx.drawImage(img, 0, 0);
        const fontSize = Math.max(18, Math.round(canvas.width / 22));
        ctx.font = `700 ${fontSize}px Inter, sans-serif`;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.lineWidth = Math.max(2, Math.round(fontSize / 12));
        ctx.textAlign = 'right';
        ctx.textBaseline = 'bottom';
        ctx.strokeText(watermarkText || 'TOOLDECK', canvas.width - 24, canvas.height - 20);
        ctx.fillText(watermarkText || 'TOOLDECK', canvas.width - 24, canvas.height - 20);
      }

      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed'))), outMime, quality),
      );
      clearOutputs();
      setResultBlob(blob);
      setResultName(`${baseName}-${spec.id}.${outExt}`);
      setPreviewUrl(URL.createObjectURL(blob));
      setMetaText(`${canvas.width} × ${canvas.height} px · ${formatBytes(blob.size)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {spec.op.type === 'generator' ? (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label className="td-label mb-1 block">Width (px)</label>
              <input type="number" value={genWidth} onChange={(e) => setGenWidth(Number(e.target.value))} className="td-input font-mono text-xs" />
            </div>
            <div>
              <label className="td-label mb-1 block">Height (px)</label>
              <input type="number" value={genHeight} onChange={(e) => setGenHeight(Number(e.target.value))} className="td-input font-mono text-xs" />
            </div>
            <div>
              <label className="td-label mb-1 block">Color 1</label>
              <input type="color" value={genColor1} onChange={(e) => setGenColor1(e.target.value)} className="h-9 w-full cursor-pointer border border-[var(--edge-strong)] bg-transparent p-1" />
            </div>
            {(spec.op.mode === 'gradient' || spec.op.mode === 'mesh') && (
              <div>
                <label className="td-label mb-1 block">Color 2</label>
                <input type="color" value={genColor2} onChange={(e) => setGenColor2(e.target.value)} className="h-9 w-full cursor-pointer border border-[var(--edge-strong)] bg-transparent p-1" />
              </div>
            )}
          </div>
          <button type="button" onClick={generateArtwork} className="td-btn td-btn-primary">
            {t.common.generate}
          </button>
        </div>
      ) : (
        <>
          <FileDropZone
            accept="image/*"
            onFiles={(f) => void handleFiles(f)}
            hint={pick('拖入本地图片，直接在浏览器 Canvas 中处理', 'Drop any image to process locally via HTML5 Canvas')}
          />

          {spec.op.type === 'watermark' && (
            <div className="max-w-md">
              <label className="td-label mb-1 block">{pick('水印文字', 'Watermark / Caption Text')}</label>
              <input
                type="text"
                value={watermarkText}
                onChange={(e) => setWatermarkText(e.target.value)}
                className="td-input text-xs"
              />
            </div>
          )}

          {spec.op.type === 'convert' && (spec.op.to === 'image/jpeg' || spec.op.to === 'image/webp') && (
            <label className="flex max-w-xs items-center gap-3 text-xs font-medium">
              <span className="td-label">{pick('质量', 'Quality')}: {Math.round(quality * 100)}%</span>
              <input type="range" min={0.3} max={1} step={0.05} value={quality} onChange={(e) => setQuality(Number(e.target.value))} className="flex-1" />
            </label>
          )}
        </>
      )}

      {busy && <div className="font-mono text-xs text-[var(--ink-3)]">{t.common.processing}</div>}

      {previewUrl && (
        <div className="space-y-3 border border-[var(--edge)] bg-[var(--paper-2)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-medium text-[var(--ink-3)]">{metaText}</span>
            {resultBlob && (
              <button type="button" onClick={() => downloadBlob(resultBlob, resultName)} className="td-btn td-btn-primary">
                <Download className="size-3.5" />
                <span>{t.common.download} {resultName}</span>
              </button>
            )}
          </div>
          <img src={previewUrl} alt="Processed output" className="max-h-96 border border-[var(--edge)] bg-[var(--surface)] object-contain" />
        </div>
      )}

      {palette.length > 0 && (
        <div className="grid gap-2.5 sm:grid-cols-4">
          {palette.map((hex) => (
            <div key={hex} className="flex items-center justify-between border border-[var(--edge)] bg-[var(--surface)] p-2.5">
              <div className="flex items-center gap-2.5">
                <span className="size-6 border border-[var(--edge-strong)]" style={{ backgroundColor: hex }} />
                <span className="font-mono text-xs font-bold">{hex}</span>
              </div>
              <CopyButton text={hex} className="h-7 px-2 text-[10px]" />
            </div>
          ))}
        </div>
      )}

      {tiles.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-3">
          {tiles.map((tile) => (
            <div key={tile.name} className="space-y-2 border border-[var(--edge)] bg-[var(--paper-2)] p-2.5">
              <img src={tile.url} alt={tile.name} className="w-full border border-[var(--edge)] object-contain" />
              <button
                type="button"
                onClick={() => downloadBlob(tile.blob, tile.name)}
                className="td-btn w-full text-[11px]"
              >
                <Download className="size-3.5" />
                <span>{tile.name}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
