import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  Download,
  Eraser,
  PenTool,
  RotateCw,
  ScanFace,
  SmilePlus,
  Square,
  Stamp,
  Type,
  Undo2,
} from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';

type StudioMode =
  | 'photo-editor'
  | 'blur-face-censor'
  | 'smart-background-remover'
  | 'meme-generator'
  | 'image-watermark-studio';

interface OverlayOp {
  kind: 'pen' | 'rect' | 'censor-blur' | 'censor-pixel' | 'text';
  color: string;
  size: number;
  x: number;
  y: number;
  w?: number;
  h?: number;
  points?: Array<{ x: number; y: number }>;
  text?: string;
}

function drawMemeTemplate(variant: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 800;
  c.height = 600;
  const ctx = c.getContext('2d')!;
  if (variant === 0) {
    // Classic split comparison canvas
    ctx.fillStyle = '#09090b';
    ctx.fillRect(0, 0, 800, 300);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 300, 800, 300);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(40, 40, 720, 220);
    ctx.fillRect(40, 340, 720, 220);
  } else if (variant === 1) {
    // Spotlight poster
    const g = ctx.createRadialGradient(400, 300, 40, 400, 300, 440);
    g.addColorStop(0, '#3b82f6');
    g.addColorStop(1, '#111827');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 800, 600);
  } else {
    ctx.fillStyle = '#fef3c7';
    ctx.fillRect(0, 0, 800, 600);
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 12;
    ctx.strokeRect(24, 24, 752, 552);
  }
  return c;
}

function parseHexRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16) || 0;
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function PhotoEditorStudioTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const mode = (toolId as StudioMode) || 'photo-editor';

  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('edited-image');

  // Photo editor adjustments & tools
  const [brightness, setBrightness] = useState(100);
  const [contrast, setContrast] = useState(100);
  const [saturation, setSaturation] = useState(100);
  const [blurPx, setBlurPx] = useState(0);
  const [sepiaPct, setSepiaPct] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [editTool, setEditTool] = useState<'pen' | 'rect' | 'text'>('pen');
  const [drawColor, setDrawColor] = useState('#2563eb');
  const [drawSize, setDrawSize] = useState(6);
  const [overlayText, setOverlayText] = useState('ToolDeck Studio');
  const [ops, setOps] = useState<OverlayOp[]>([]);

  // Blur/censor state
  const [censorStyle, setCensorStyle] = useState<'censor-blur' | 'censor-pixel'>('censor-pixel');
  const [censorStrength, setCensorStrength] = useState(18);
  const [autoMsg, setAutoMsg] = useState('');

  // Background remover state
  const [bgKeyHex, setBgKeyHex] = useState('#ffffff');
  const [bgTolerance, setBgTolerance] = useState(34);
  const [bgFeather, setBgFeather] = useState(14);
  const [floodFillOnly, setFloodFillOnly] = useState(true);

  // Meme generator state
  const [topCaption, setTopCaption] = useState('WHEN ALL 650+ TOOLS');
  const [bottomCaption, setBottomCaption] = useState('RUN LOCALLY WITH ZERO UPLOADS');
  const [memeFontSize, setMemeFontSize] = useState(44);

  // Watermark state
  const [wmType, setWmType] = useState<'text' | 'logo'>('text');
  const [wmText, setWmText] = useState('© TOOLDECK');
  const [wmLogo, setWmLogo] = useState<HTMLImageElement | null>(null);
  const [wmPattern, setWmPattern] = useState<'bottom-right' | 'center' | 'tiled'>('tiled');
  const [wmOpacity, setWmOpacity] = useState(0.32);

  const [draftBox, setDraftBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftPen, setDraftPen] = useState<Array<{ x: number; y: number }>>([]);
  const drawingRef = useRef(false);
  const originRef = useRef<{ x: number; y: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const loadImgFromUrl = (url: string, name: string, revoke = true) => {
    const el = new Image();
    el.onload = () => {
      setImg(el);
      setFileName(name);
      setOps([]);
      setAutoMsg('');
      if (revoke) URL.revokeObjectURL(url);
    };
    el.src = url;
  };

  useEffect(() => {
    const f = consumeFileForTool(mode);
    if (f) {
      loadImgFromUrl(URL.createObjectURL(f), f.name.replace(/\.[^.]+$/, ''));
    } else if (mode === 'meme-generator' && !img) {
      loadImgFromUrl(drawMemeTemplate(0).toDataURL('image/png'), 'meme-template', false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  // Render active studio canvas
  useEffect(() => {
    if (!img || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const swapped = mode === 'photo-editor' && rotation % 180 !== 0;
    const W = Math.min(1600, img.naturalWidth);
    const H = Math.round((img.naturalHeight * W) / img.naturalWidth);
    canvas.width = swapped ? H : W;
    canvas.height = swapped ? W : H;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    if (mode === 'photo-editor') {
      ctx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) blur(${blurPx}px) sepia(${sepiaPct}%)`;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((rotation * Math.PI) / 180);
      ctx.drawImage(img, -W / 2, -H / 2, W, H);
    } else {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    ctx.restore();

    // Background removal pass
    if (mode === 'smart-background-remover') {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const [kr, kg, kb] = parseHexRgb(bgKeyHex);
      const cw = canvas.width;
      const ch = canvas.height;

      const colorDist = (idx: number) =>
        Math.hypot(data[idx] - kr, data[idx + 1] - kg, data[idx + 2] - kb);

      if (floodFillOnly) {
        const visited = new Uint8Array(cw * ch);
        const queue: number[] = [];
        const enqueueIfMatch = (px: number, py: number) => {
          const p = py * cw + px;
          if (visited[p]) return;
          if (colorDist(p * 4) <= bgTolerance + bgFeather) {
            visited[p] = 1;
            queue.push(p);
          }
        };
        for (let x = 0; x < cw; x++) {
          enqueueIfMatch(x, 0);
          enqueueIfMatch(x, ch - 1);
        }
        for (let y = 0; y < ch; y++) {
          enqueueIfMatch(0, y);
          enqueueIfMatch(cw - 1, y);
        }
        let head = 0;
        while (head < queue.length) {
          const cur = queue[head++];
          const px = cur % cw;
          const py = Math.floor(cur / cw);
          const dist = colorDist(cur * 4);
          if (dist <= bgTolerance) {
            data[cur * 4 + 3] = 0;
          } else {
            const alphaScale = (dist - bgTolerance) / Math.max(1, bgFeather);
            data[cur * 4 + 3] = Math.round(data[cur * 4 + 3] * Math.min(1, alphaScale));
          }
          if (px > 0) enqueueIfMatch(px - 1, py);
          if (px < cw - 1) enqueueIfMatch(px + 1, py);
          if (py > 0) enqueueIfMatch(px, py - 1);
          if (py < ch - 1) enqueueIfMatch(px, py + 1);
        }
      } else {
        for (let i = 0; i < data.length; i += 4) {
          const dist = colorDist(i);
          if (dist <= bgTolerance) {
            data[i + 3] = 0;
          } else if (dist < bgTolerance + bgFeather) {
            const scale = (dist - bgTolerance) / Math.max(1, bgFeather);
            data[i + 3] = Math.round(data[i + 3] * scale);
          }
        }
      }
      ctx.putImageData(imageData, 0, 0);
    }

    // Apply Censor boxes & Photo Editor overlays
    const renderOp = (op: OverlayOp) => {
      if (op.kind === 'pen' && op.points && op.points.length > 1) {
        ctx.strokeStyle = op.color;
        ctx.lineWidth = op.size;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(op.points[0].x * canvas.width, op.points[0].y * canvas.height);
        for (let i = 1; i < op.points.length; i++) {
          ctx.lineTo(op.points[i].x * canvas.width, op.points[i].y * canvas.height);
        }
        ctx.stroke();
      } else if (op.kind === 'rect') {
        ctx.strokeStyle = op.color;
        ctx.lineWidth = Math.max(2, op.size);
        ctx.strokeRect(
          op.x * canvas.width,
          op.y * canvas.height,
          (op.w ?? 0.1) * canvas.width,
          (op.h ?? 0.1) * canvas.height,
        );
      } else if (op.kind === 'text' && op.text) {
        ctx.fillStyle = op.color;
        ctx.font = `700 ${Math.max(16, op.size * 4)}px Inter, sans-serif`;
        ctx.fillText(op.text, op.x * canvas.width, op.y * canvas.height);
      } else if (op.kind === 'censor-blur' || op.kind === 'censor-pixel') {
        const bx = Math.round(op.x * canvas.width);
        const by = Math.round(op.y * canvas.height);
        const bw = Math.max(8, Math.round((op.w ?? 0.1) * canvas.width));
        const bh = Math.max(8, Math.round((op.h ?? 0.1) * canvas.height));
        const patch = document.createElement('canvas');
        patch.width = bw;
        patch.height = bh;
        const pCtx = patch.getContext('2d')!;
        if (op.kind === 'censor-blur') {
          pCtx.filter = `blur(${op.size}px)`;
          pCtx.drawImage(canvas, bx, by, bw, bh, 0, 0, bw, bh);
        } else {
          const blk = Math.max(4, op.size);
          const tinyW = Math.max(1, Math.floor(bw / blk));
          const tinyH = Math.max(1, Math.floor(bh / blk));
          const tiny = document.createElement('canvas');
          tiny.width = tinyW;
          tiny.height = tinyH;
          tiny.getContext('2d')!.drawImage(canvas, bx, by, bw, bh, 0, 0, tinyW, tinyH);
          pCtx.imageSmoothingEnabled = false;
          pCtx.drawImage(tiny, 0, 0, bw, bh);
        }
        ctx.drawImage(patch, bx, by);
      }
    };

    for (const op of ops) renderOp(op);

    if (draftBox) {
      ctx.strokeStyle = mode === 'blur-face-censor' ? '#ef4444' : drawColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(
        draftBox.x * canvas.width,
        draftBox.y * canvas.height,
        draftBox.w * canvas.width,
        draftBox.h * canvas.height,
      );
    }
    if (draftPen.length > 1) {
      ctx.strokeStyle = drawColor;
      ctx.lineWidth = drawSize;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(draftPen[0].x * canvas.width, draftPen[0].y * canvas.height);
      for (let i = 1; i < draftPen.length; i++) {
        ctx.lineTo(draftPen[i].x * canvas.width, draftPen[i].y * canvas.height);
      }
      ctx.stroke();
    }

    // Meme generator text pass
    if (mode === 'meme-generator') {
      const fz = Math.round((memeFontSize * canvas.width) / 700);
      ctx.font = `900 ${fz}px Impact, "Archivo", sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#09090b';
      ctx.lineWidth = Math.max(4, Math.round(fz / 7));
      ctx.lineJoin = 'round';
      if (topCaption.trim()) {
        ctx.textBaseline = 'top';
        ctx.strokeText(topCaption.toUpperCase(), canvas.width / 2, 22, canvas.width - 36);
        ctx.fillText(topCaption.toUpperCase(), canvas.width / 2, 22, canvas.width - 36);
      }
      if (bottomCaption.trim()) {
        ctx.textBaseline = 'bottom';
        ctx.strokeText(bottomCaption.toUpperCase(), canvas.width / 2, canvas.height - 22, canvas.width - 36);
        ctx.fillText(bottomCaption.toUpperCase(), canvas.width / 2, canvas.height - 22, canvas.width - 36);
      }
    }

    // Watermark pass
    if (mode === 'image-watermark-studio') {
      ctx.save();
      ctx.globalAlpha = wmOpacity;
      if (wmType === 'text' && wmText.trim()) {
        const fz = Math.max(18, Math.round(canvas.width / 18));
        ctx.font = `700 ${fz}px Inter, sans-serif`;
        ctx.fillStyle = drawColor;
        if (wmPattern === 'tiled') {
          ctx.translate(canvas.width / 2, canvas.height / 2);
          ctx.rotate(-0.45);
          for (let y = -canvas.height; y < canvas.height; y += fz * 4) {
            for (let x = -canvas.width; x < canvas.width; x += Math.max(220, wmText.length * fz * 0.9)) {
              ctx.fillText(wmText, x, y);
            }
          }
        } else if (wmPattern === 'center') {
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(wmText, canvas.width / 2, canvas.height / 2);
        } else {
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText(wmText, canvas.width - 28, canvas.height - 24);
        }
      } else if (wmType === 'logo' && wmLogo) {
        const lw = Math.round(canvas.width * 0.22);
        const lh = Math.round((wmLogo.naturalHeight * lw) / Math.max(1, wmLogo.naturalWidth));
        if (wmPattern === 'center') {
          ctx.drawImage(wmLogo, (canvas.width - lw) / 2, (canvas.height - lh) / 2, lw, lh);
        } else if (wmPattern === 'tiled') {
          for (let y = 30; y < canvas.height; y += lh + 80) {
            for (let x = 30; x < canvas.width; x += lw + 80) {
              ctx.drawImage(wmLogo, x, y, lw, lh);
            }
          }
        } else {
          ctx.drawImage(wmLogo, canvas.width - lw - 24, canvas.height - lh - 24, lw, lh);
        }
      }
      ctx.restore();
    }
  }, [
    img,
    mode,
    brightness,
    contrast,
    saturation,
    blurPx,
    sepiaPct,
    rotation,
    ops,
    draftBox,
    draftPen,
    drawColor,
    drawSize,
    bgKeyHex,
    bgTolerance,
    bgFeather,
    floodFillOnly,
    topCaption,
    bottomCaption,
    memeFontSize,
    wmType,
    wmText,
    wmLogo,
    wmPattern,
    wmOpacity,
  ]);

  const toNorm = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    };
  };

  const onCanvasDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!img || !canvasRef.current) return;
    const pt = toNorm(e);

    if (mode === 'smart-background-remover') {
      const ctx = canvasRef.current.getContext('2d')!;
      // Sample original image pixel directly
      const temp = document.createElement('canvas');
      temp.width = img.naturalWidth;
      temp.height = img.naturalHeight;
      temp.getContext('2d')!.drawImage(img, 0, 0);
      const px = Math.min(img.naturalWidth - 1, Math.floor(pt.x * img.naturalWidth));
      const py = Math.min(img.naturalHeight - 1, Math.floor(pt.y * img.naturalHeight));
      const d = temp.getContext('2d')!.getImageData(px, py, 1, 1).data;
      const hex = `#${[d[0], d[1], d[2]].map((n) => n.toString(16).padStart(2, '0')).join('')}`;
      void ctx;
      setBgKeyHex(hex);
      return;
    }

    if (mode === 'photo-editor' && editTool === 'text') {
      if (!overlayText.trim()) return;
      setOps((prev) => [...prev, { kind: 'text', color: drawColor, size: drawSize, x: pt.x, y: pt.y, text: overlayText }]);
      return;
    }

    if (mode !== 'photo-editor' && mode !== 'blur-face-censor') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    originRef.current = pt;
    if (mode === 'photo-editor' && editTool === 'pen') {
      setDraftPen([pt]);
    } else {
      setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const onCanvasMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pt = toNorm(e);
    if (mode === 'photo-editor' && editTool === 'pen') {
      setDraftPen((prev) => [...prev, pt]);
    } else if (originRef.current) {
      setDraftBox({
        x: Math.min(originRef.current.x, pt.x),
        y: Math.min(originRef.current.y, pt.y),
        w: Math.abs(pt.x - originRef.current.x),
        h: Math.abs(pt.y - originRef.current.y),
      });
    }
  };

  const onCanvasUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    originRef.current = null;
    if (mode === 'photo-editor' && editTool === 'pen' && draftPen.length > 1) {
      setOps((prev) => [
        ...prev,
        { kind: 'pen', color: drawColor, size: drawSize, x: draftPen[0].x, y: draftPen[0].y, points: draftPen },
      ]);
      setDraftPen([]);
    } else if (draftBox && draftBox.w > 0.01 && draftBox.h > 0.01) {
      setOps((prev) => [
        ...prev,
        {
          kind: mode === 'blur-face-censor' ? censorStyle : 'rect',
          color: drawColor,
          size: mode === 'blur-face-censor' ? censorStrength : drawSize,
          x: draftBox.x,
          y: draftBox.y,
          w: draftBox.w,
          h: draftBox.h,
        },
      ]);
      setDraftBox(null);
    } else {
      setDraftBox(null);
      setDraftPen([]);
    }
  };

  const autoDetectFaces = async () => {
    if (!img) return;
    const FaceDetectorCtor = (window as unknown as {
      FaceDetector?: new () => { detect: (src: HTMLImageElement) => Promise<Array<{ boundingBox: DOMRectReadOnly }>> };
    }).FaceDetector;
    if (!FaceDetectorCtor) {
      setAutoMsg(pick('当前浏览器未开启内置 FaceDetector API，请直接在图上拖动框选人脸打码', 'Browser Shape Detection API is unavailable in this browser — drag boxes manually over faces or license plates cleanly.'));
      return;
    }
    try {
      const detector = new FaceDetectorCtor();
      const faces = await detector.detect(img);
      if (faces.length === 0) {
        setAutoMsg(pick('未自动检测到正脸，请手动框选打码', 'No frontal faces auto-detected — drag censor boxes manually.'));
        return;
      }
      const nextOps: OverlayOp[] = faces.map((f) => ({
        kind: censorStyle,
        color: '#000',
        size: censorStrength,
        x: Math.max(0, f.boundingBox.x / img.naturalWidth),
        y: Math.max(0, f.boundingBox.y / img.naturalHeight),
        w: f.boundingBox.width / img.naturalWidth,
        h: f.boundingBox.height / img.naturalHeight,
      }));
      setOps((prev) => [...prev, ...nextOps]);
      setAutoMsg(pick(`已自动打码 ${faces.length} 张人脸`, `Auto-censored ${faces.length} detected faces.`));
    } catch {
      setAutoMsg(pick('自动识别不可用，请手动框选需要打码的区域', 'Auto face detection unavailable; drag boxes manually cleanly.'));
    }
  };

  const exportImage = (mime: 'image/png' | 'image/jpeg' = 'image/png') => {
    canvasRef.current?.toBlob(
      (blob) => {
        if (blob) downloadBlob(blob, `${fileName}-${mode}.${mime === 'image/png' ? 'png' : 'jpg'}`);
      },
      mime,
      mime === 'image/jpeg' ? 0.92 : undefined,
    );
  };

  return (
    <div className="space-y-5">
      <FileDropZone
        accept="image/*"
        onFiles={(files) => files[0] && loadImgFromUrl(URL.createObjectURL(files[0]), files[0].name.replace(/\.[^.]+$/, ''))}
        hint={
          mode === 'smart-background-remover'
            ? pick('上传图片后点击背景任意位置采样颜色，一键抠除透明背景', 'Upload an image and click anywhere on the background to remove it cleanly')
            : mode === 'blur-face-censor'
              ? pick('上传照片并框选人脸/车牌，一键高斯模糊或像素马赛克打码', 'Upload a photo and drag Gaussian Blur or Pixel Mosaic boxes over faces or IDs')
              : pick('上传图片进入本地交互式画布工作台', 'Drop any photo to launch local non-destructive editing')
        }
      />

      {mode === 'meme-generator' && (
        <div className="td-card-flat flex flex-wrap items-center gap-2 p-3">
          <span className="td-label mr-2">
            <SmilePlus className="mr-1 inline size-3.5" />
            Templates:
          </span>
          {[0, 1, 2].map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => loadImgFromUrl(drawMemeTemplate(v).toDataURL('image/png'), `meme-${v}`, false)}
              className="td-btn text-xs"
            >
              Template #{v + 1}
            </button>
          ))}
        </div>
      )}

      {img && (
        <div className="space-y-4">
          {mode === 'photo-editor' && (
            <div className="td-card-flat space-y-3 p-4">
              <div className="grid gap-3 sm:grid-cols-5">
                <label className="text-xs">
                  <span className="td-label">Brightness ({brightness}%)</span>
                  <input type="range" min={50} max={180} value={brightness} onChange={(e) => setBrightness(Number(e.target.value))} className="mt-1 w-full accent-[var(--brand)]" />
                </label>
                <label className="text-xs">
                  <span className="td-label">Contrast ({contrast}%)</span>
                  <input type="range" min={50} max={200} value={contrast} onChange={(e) => setContrast(Number(e.target.value))} className="mt-1 w-full accent-[var(--brand)]" />
                </label>
                <label className="text-xs">
                  <span className="td-label">Saturation ({saturation}%)</span>
                  <input type="range" min={0} max={200} value={saturation} onChange={(e) => setSaturation(Number(e.target.value))} className="mt-1 w-full accent-[var(--brand)]" />
                </label>
                <label className="text-xs">
                  <span className="td-label">Blur ({blurPx}px)</span>
                  <input type="range" min={0} max={16} value={blurPx} onChange={(e) => setBlurPx(Number(e.target.value))} className="mt-1 w-full accent-[var(--brand)]" />
                </label>
                <label className="text-xs">
                  <span className="td-label">Sepia ({sepiaPct}%)</span>
                  <input type="range" min={0} max={100} value={sepiaPct} onChange={(e) => setSepiaPct(Number(e.target.value))} className="mt-1 w-full accent-[var(--brand)]" />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-[var(--edge)] pt-3">
                <button type="button" onClick={() => setEditTool('pen')} className={`td-btn ${editTool === 'pen' ? 'td-btn-primary' : ''}`}>
                  <PenTool className="size-3.5" /> Pen
                </button>
                <button type="button" onClick={() => setEditTool('rect')} className={`td-btn ${editTool === 'rect' ? 'td-btn-primary' : ''}`}>
                  <Square className="size-3.5" /> Shape
                </button>
                <button type="button" onClick={() => setEditTool('text')} className={`td-btn ${editTool === 'text' ? 'td-btn-primary' : ''}`}>
                  <Type className="size-3.5" /> Text
                </button>
                {editTool === 'text' && (
                  <input type="text" value={overlayText} onChange={(e) => setOverlayText(e.target.value)} className="td-input w-40 py-1 text-xs" />
                )}
                <input type="color" value={drawColor} onChange={(e) => setDrawColor(e.target.value)} className="h-8 w-9 cursor-pointer rounded border border-[var(--edge)]" />
                <input type="range" min={2} max={24} value={drawSize} onChange={(e) => setDrawSize(Number(e.target.value))} className="w-24 accent-[var(--brand)]" />
                <button type="button" onClick={() => setRotation((r) => (r + 90) % 360)} className="td-btn">
                  <RotateCw className="size-3.5" /> {rotation}°
                </button>
              </div>
            </div>
          )}

          {mode === 'blur-face-censor' && (
            <div className="td-card-flat flex flex-wrap items-center justify-between gap-3 p-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCensorStyle('censor-pixel')}
                  className={`td-btn ${censorStyle === 'censor-pixel' ? 'td-btn-primary' : ''}`}
                >
                  Mosaic Pixelate
                </button>
                <button
                  type="button"
                  onClick={() => setCensorStyle('censor-blur')}
                  className={`td-btn ${censorStyle === 'censor-blur' ? 'td-btn-primary' : ''}`}
                >
                  Gaussian Blur
                </button>
                <span className="text-xs font-mono">Strength: {censorStrength}</span>
                <input
                  type="range"
                  min={6}
                  max={42}
                  value={censorStrength}
                  onChange={(e) => setCensorStrength(Number(e.target.value))}
                  className="w-28 accent-[var(--brand)]"
                />
              </div>
              <button type="button" onClick={autoDetectFaces} className="td-btn">
                <ScanFace className="size-4" />
                <span>{pick('自动人脸识别打码', 'Auto-Detect Faces')}</span>
              </button>
              {autoMsg && <div className="w-full text-xs text-[var(--muted)]">{autoMsg}</div>}
            </div>
          )}

          {mode === 'smart-background-remover' && (
            <div className="td-card-flat grid gap-3 p-4 sm:grid-cols-4">
              <div>
                <label className="td-label mb-1 block">{pick('待抠除颜色 (可点击画布吸色)', 'Key Color (click image)')}</label>
                <input type="color" value={bgKeyHex} onChange={(e) => setBgKeyHex(e.target.value)} className="h-9 w-full cursor-pointer rounded border border-[var(--edge)]" />
              </div>
              <div>
                <label className="td-label mb-1 block">Tolerance: {bgTolerance}</label>
                <input type="range" min={5} max={140} value={bgTolerance} onChange={(e) => setBgTolerance(Number(e.target.value))} className="mt-2 w-full accent-[var(--brand)]" />
              </div>
              <div>
                <label className="td-label mb-1 block">Edge Feather: {bgFeather}</label>
                <input type="range" min={0} max={60} value={bgFeather} onChange={(e) => setBgFeather(Number(e.target.value))} className="mt-2 w-full accent-[var(--brand)]" />
              </div>
              <label className="flex items-center gap-2 pt-5 text-xs font-medium">
                <input type="checkbox" checked={floodFillOnly} onChange={(e) => setFloodFillOnly(e.target.checked)} className="accent-[var(--brand)]" />
                <span>{pick('仅抠除边缘连通背景 (保留主体内部同色)', 'Contiguous Flood-Fill')}</span>
              </label>
            </div>
          )}

          {mode === 'meme-generator' && (
            <div className="td-card-flat grid gap-3 p-4 sm:grid-cols-3">
              <input type="text" value={topCaption} onChange={(e) => setTopCaption(e.target.value)} placeholder="Top caption" className="td-input" />
              <input type="text" value={bottomCaption} onChange={(e) => setBottomCaption(e.target.value)} placeholder="Bottom caption" className="td-input" />
              <div className="flex items-center gap-2 text-xs">
                <span>Font {memeFontSize}px</span>
                <input type="range" min={22} max={78} value={memeFontSize} onChange={(e) => setMemeFontSize(Number(e.target.value))} className="w-full accent-[var(--brand)]" />
              </div>
            </div>
          )}

          {mode === 'image-watermark-studio' && (
            <div className="td-card-flat grid gap-3 p-4 sm:grid-cols-4">
              <select value={wmType} onChange={(e) => setWmType(e.target.value as 'text' | 'logo')} className="td-select">
                <option value="text">Text Watermark</option>
                <option value="logo">PNG Logo Watermark</option>
              </select>
              {wmType === 'text' ? (
                <input type="text" value={wmText} onChange={(e) => setWmText(e.target.value)} className="td-input" />
              ) : (
                <label className="td-btn cursor-pointer">
                  <Stamp className="size-4" />
                  <span>Upload Logo PNG</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const url = URL.createObjectURL(f);
                      const logo = new Image();
                      logo.onload = () => setWmLogo(logo);
                      logo.src = url;
                    }}
                  />
                </label>
              )}
              <select value={wmPattern} onChange={(e) => setWmPattern(e.target.value as typeof wmPattern)} className="td-select">
                <option value="tiled">Diagonal Tiled Grid</option>
                <option value="center">Center Stamp</option>
                <option value="bottom-right">Bottom Right Corner</option>
              </select>
              <div className="flex items-center gap-2 text-xs">
                <span>Opacity {Math.round(wmOpacity * 100)}%</span>
                <input type="range" min={0.08} max={0.95} step={0.04} value={wmOpacity} onChange={(e) => setWmOpacity(Number(e.target.value))} className="w-full accent-[var(--brand)]" />
              </div>
            </div>
          )}

          <div
            className="flex justify-center overflow-auto rounded-xl border border-[var(--edge)] bg-[var(--surface-2)] p-4"
            style={{
              backgroundImage:
                mode === 'smart-background-remover'
                  ? 'linear-gradient(45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.16) 75%)'
                  : undefined,
              backgroundSize: '20px 20px',
              backgroundPosition: '0 0, 0 10px, 10px -10px, -10px 0px',
            }}
          >
            <canvas
              ref={canvasRef}
              onPointerDown={onCanvasDown}
              onPointerMove={onCanvasMove}
              onPointerUp={onCanvasUp}
              className="max-h-[460px] max-w-full cursor-crosshair touch-none rounded border border-[var(--edge-strong)]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {ops.length > 0 && (
                <>
                  <button type="button" onClick={() => setOps((prev) => prev.slice(0, -1))} className="td-btn">
                    <Undo2 className="size-3.5" /> Undo
                  </button>
                  <button type="button" onClick={() => setOps([])} className="td-btn">
                    <Eraser className="size-3.5" /> Clear Overlays
                  </button>
                </>
              )}
            </div>
            <div className="flex gap-2">
              {mode !== 'smart-background-remover' && (
                <button type="button" onClick={() => exportImage('image/jpeg')} className="td-btn">
                  <Download className="size-4" /> Export JPG
                </button>
              )}
              <button type="button" onClick={() => exportImage('image/png')} className="td-btn td-btn-primary">
                <Download className="size-4" />
                <span>{t.common.download} PNG</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
