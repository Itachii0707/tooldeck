import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { Crop, Download, FlipHorizontal, FlipVertical, RotateCw } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';

type AspectPreset = 'free' | 'original' | '1:1' | '16:9' | '4:3' | '9:16';

interface CropBox {
  x: number; // 0..1
  y: number;
  w: number;
  h: number;
}

export default function ImageCropResizeTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [fileName, setFileName] = useState('image');
  const [aspect, setAspect] = useState<AspectPreset>('free');
  const [crop, setCrop] = useState<CropBox>({ x: 0, y: 0, w: 1, h: 1 });
  const [outW, setOutW] = useState(800);
  const [outH, setOutH] = useState(600);
  const [rotation, setRotation] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const stageRef = useRef<HTMLCanvasElement>(null);
  const dragModeRef = useRef<'move' | 'resize' | 'new' | null>(null);
  const startPtRef = useRef<{ x: number; y: number; box: CropBox }>({
    x: 0,
    y: 0,
    box: { x: 0, y: 0, w: 1, h: 1 },
  });

  const loadImage = (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setLoadError(null);
    setFileName(file.name.replace(/\.[^.]+$/, ''));
    const url = URL.createObjectURL(file);
    const el = new Image();
    el.onload = () => {
      setImg(el);
      setCrop({ x: 0, y: 0, w: 1, h: 1 });
      setOutW(el.naturalWidth);
      setOutH(el.naturalHeight);
      setRotation(0);
      setFlipH(false);
      setFlipV(false);
      setAspect('free');
      URL.revokeObjectURL(url);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      setLoadError(pick('无法读取此图片。请选择有效的图片文件。', 'Could not read this image. Choose a valid image file.'));
    };
    el.src = url;
  };

  useEffect(() => {
    const f = consumeFileForTool('image-crop-resize');
    if (f) loadImage([f]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Apply aspect ratio lock when user switches preset
  useEffect(() => {
    if (!img) return;
    const natRatio = img.naturalWidth / img.naturalHeight;
    if (aspect === 'free') return;
    const targetRatio =
      aspect === 'original'
        ? natRatio
        : aspect === '1:1'
          ? 1
          : aspect === '16:9'
            ? 16 / 9
            : aspect === '4:3'
              ? 4 / 3
              : 9 / 16;

    // Fit centered normalized box in image space
    let normW = 0.85;
    let normH = (normW * natRatio) / targetRatio;
    if (normH > 0.85) {
      normH = 0.85;
      normW = (normH * targetRatio) / natRatio;
    }
    const nextBox = {
      x: Math.max(0, (1 - normW) / 2),
      y: Math.max(0, (1 - normH) / 2),
      w: Math.min(1, normW),
      h: Math.min(1, normH),
    };
    setCrop(nextBox);
    setOutW(Math.max(1, Math.round(nextBox.w * img.naturalWidth)));
    setOutH(Math.max(1, Math.round(nextBox.h * img.naturalHeight)));
  }, [aspect, img]);

  // Draw interactive crop stage
  useEffect(() => {
    if (!img || !stageRef.current) return;
    const canvas = stageRef.current;
    const maxDisplayW = 720;
    const scale = Math.min(1, maxDisplayW / img.naturalWidth);
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    // Dim outside area
    const rx = crop.x * canvas.width;
    const ry = crop.y * canvas.height;
    const rw = crop.w * canvas.width;
    const rh = crop.h * canvas.height;

    ctx.fillStyle = 'rgba(9, 9, 11, 0.56)';
    ctx.fillRect(0, 0, canvas.width, ry);
    ctx.fillRect(0, ry + rh, canvas.width, canvas.height - (ry + rh));
    ctx.fillRect(0, ry, rx, rh);
    ctx.fillRect(rx + rw, ry, canvas.width - (rx + rw), rh);

    // Crop outline & rule-of-thirds guides
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, ry, rw, rh);

    ctx.strokeStyle = 'rgba(255,255,255,0.38)';
    ctx.lineWidth = 1;
    for (let i = 1; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(rx + (rw * i) / 3, ry);
      ctx.lineTo(rx + (rw * i) / 3, ry + rh);
      ctx.moveTo(rx, ry + (rh * i) / 3);
      ctx.lineTo(rx + rw, ry + (rh * i) / 3);
      ctx.stroke();
    }

    // Corner SE resize handle (sized for comfortable finger & pointer hit)
    ctx.fillStyle = '#2563eb';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.fillRect(rx + rw - 18, ry + rh - 18, 22, 22);
    ctx.strokeRect(rx + rw - 18, ry + rh - 18, 22, 22);
  }, [img, crop]);

  const toNorm = (e: PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      y: Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    };
  };

  const onStageDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!img) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = toNorm(e);
    const touchMargin = e.pointerType === 'touch' ? 0.1 : 0.06;
    const nearSe = Math.abs(pt.x - (crop.x + crop.w)) < touchMargin && Math.abs(pt.y - (crop.y + crop.h)) < touchMargin;
    const inside =
      pt.x >= crop.x && pt.x <= crop.x + crop.w && pt.y >= crop.y && pt.y <= crop.y + crop.h;

    dragModeRef.current = nearSe ? 'resize' : inside ? 'move' : 'new';
    startPtRef.current = { x: pt.x, y: pt.y, box: { ...crop } };
  };

  const onStageMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!dragModeRef.current || !img) return;
    const pt = toNorm(e);
    const { x: sx, y: sy, box } = startPtRef.current;
    let next = { ...crop };

    if (dragModeRef.current === 'move') {
      const nx = Math.max(0, Math.min(1 - box.w, box.x + (pt.x - sx)));
      const ny = Math.max(0, Math.min(1 - box.h, box.y + (pt.y - sy)));
      next = { ...box, x: nx, y: ny };
    } else if (dragModeRef.current === 'resize') {
      const nw = Math.max(0.05, Math.min(1 - box.x, pt.x - box.x));
      let nh = Math.max(0.05, Math.min(1 - box.y, pt.y - box.y));
      if (aspect !== 'free') {
        const natRatio = img.naturalWidth / img.naturalHeight;
        const r =
          aspect === 'original'
            ? natRatio
            : aspect === '1:1'
              ? 1
              : aspect === '16:9'
                ? 16 / 9
                : aspect === '4:3'
                  ? 4 / 3
                  : 9 / 16;
        nh = Math.min(1 - box.y, (nw * natRatio) / r);
      }
      next = { x: box.x, y: box.y, w: nw, h: Math.max(0.05, nh) };
    } else {
      const nx = Math.min(sx, pt.x);
      const ny = Math.min(sy, pt.y);
      const nw = Math.max(0.04, Math.abs(pt.x - sx));
      const nh = Math.max(0.04, Math.abs(pt.y - sy));
      next = { x: nx, y: ny, w: Math.min(1 - nx, nw), h: Math.min(1 - ny, nh) };
    }

    setCrop(next);
    setOutW(Math.max(1, Math.round(next.w * img.naturalWidth)));
    setOutH(Math.max(1, Math.round(next.h * img.naturalHeight)));
  };

  const onStageUp = () => {
    dragModeRef.current = null;
  };

  const handleExport = () => {
    if (!img) return;
    const canvas = document.createElement('canvas');
    const swapped = rotation % 180 !== 0;
    const targetW = Math.max(1, Math.min(8000, outW));
    const targetH = Math.max(1, Math.min(8000, outH));
    canvas.width = swapped ? targetH : targetW;
    canvas.height = swapped ? targetW : targetH;
    const ctx = canvas.getContext('2d')!;

    const sx = crop.x * img.naturalWidth;
    const sy = crop.y * img.naturalHeight;
    const sw = Math.max(1, crop.w * img.naturalWidth);
    const sh = Math.max(1, crop.h * img.naturalHeight);

    ctx.save();
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotation * Math.PI) / 180);
    ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
    ctx.drawImage(img, sx, sy, sw, sh, -targetW / 2, -targetH / 2, targetW, targetH);
    ctx.restore();

    canvas.toBlob((blob) => {
      if (blob) downloadBlob(blob, `${fileName}-cropped.png`);
    }, 'image/png');
  };

  return (
    <div className="space-y-5">
      <FileDropZone
        accept="image/*"
        onFiles={loadImage}
        hint={pick('上传图片并在画布上直接拖拽框选裁剪区域与调整尺寸', 'Drop an image to drag custom crop bounds, resize, rotate, or flip')}
      />

      {loadError && (
        <p role="alert" className="rounded-lg border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-sm text-[var(--danger)]">
          {loadError}
        </p>
      )}

      {img && (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="crop-aspect" className="td-label mb-1 block">{pick('裁剪比例', 'Aspect Lock')}</label>
              <select id="crop-aspect" value={aspect} onChange={(e) => setAspect(e.target.value as AspectPreset)} className="td-select">
                <option value="free">{pick('自由拖选', 'Freehand Crop Box')}</option>
                <option value="original">{pick('原始比例', 'Original Ratio')}</option>
                <option value="1:1">1:1 ({pick('正方形', 'Square')})</option>
                <option value="16:9">16:9 (Widescreen)</option>
                <option value="4:3">4:3</option>
                <option value="9:16">9:16 (Story)</option>
              </select>
            </div>
            <div>
              <label htmlFor="crop-output-width" className="td-label mb-1 block">{pick('输出宽度 (px)', 'Output Width (px)')}</label>
              <input
                id="crop-output-width"
                type="number"
                min={1}
                max={8000}
                value={outW}
                onChange={(e) => setOutW(Math.max(1, Number(e.target.value) || 1))}
                className="td-input"
              />
            </div>
            <div>
              <label htmlFor="crop-output-height" className="td-label mb-1 block">{pick('输出高度 (px)', 'Output Height (px)')}</label>
              <input
                id="crop-output-height"
                type="number"
                min={1}
                max={8000}
                value={outH}
                onChange={(e) => setOutH(Math.max(1, Number(e.target.value) || 1))}
                className="td-input"
              />
            </div>
            <div className="flex items-end gap-2">
              <button
                type="button"
                onClick={() => setRotation((r) => (r + 90) % 360)}
                className="td-btn flex-1"
                title={pick('旋转 90°', 'Rotate 90°')}
              >
                <RotateCw className="size-4" />
                <span>{rotation}°</span>
              </button>
              <button
                type="button"
                onClick={() => setFlipH((v) => !v)}
                aria-label={pick('水平翻转', 'Flip horizontally')}
                className={`td-btn ${flipH ? 'td-btn-primary' : ''}`}
                title={pick('水平翻转', 'Flip Horizontal')}
              >
                <FlipHorizontal className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setFlipV((v) => !v)}
                aria-label={pick('垂直翻转', 'Flip vertically')}
                className={`td-btn ${flipV ? 'td-btn-primary' : ''}`}
                title={pick('垂直翻转', 'Flip Vertical')}
              >
                <FlipVertical className="size-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="td-card-flat flex flex-col items-center gap-4 bg-[var(--surface-2)] p-4">
            <div className="flex w-full flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
              <span className="inline-flex items-center gap-1.5">
                <Crop className="size-3.5" />
                {pick('在图上拖动蓝色角标调整大小，或拖动选框内部移动裁剪区域', 'Drag the blue bottom-right corner handle to resize, or drag inside to move selection.')}
              </span>
              <button
                type="button"
                onClick={() => {
                  setCrop({ x: 0, y: 0, w: 1, h: 1 });
                  setOutW(img.naturalWidth);
                  setOutH(img.naturalHeight);
                  setAspect('free');
                }}
                className="td-btn px-2.5 py-1 text-xs"
              >
                {pick('重置选区', 'Reset Full')}
              </button>
            </div>

            <canvas
              ref={stageRef}
              onPointerDown={onStageDown}
              onPointerMove={onStageMove}
              onPointerUp={onStageUp}
              style={{
                transform: `rotate(${rotation}deg) scale(${flipH ? -1 : 1}, ${flipV ? -1 : 1})`,
              }}
              className="max-h-[440px] max-w-full cursor-crosshair touch-none rounded border border-[var(--edge-strong)] bg-white transition-transform duration-150"
            />

            <button type="button" onClick={handleExport} className="td-btn td-btn-primary">
              <Download className="size-4" />
              <span>
                {t.common.download} PNG ({outW}×{outH})
              </span>
            </button>
          </div>
        </>
      )}
    </div>
  );
}
