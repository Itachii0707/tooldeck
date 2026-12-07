import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  Check,
  Download,
  Eraser,
  Highlighter,
  ImagePlus,
  PenTool,
  SearchCheck,
  ShieldAlert,
  Square,
  Type,
  Undo2,
} from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';
import {
  closePdfDocument,
  extractPdfPageTextSpans,
  openPdfDocument,
  renderPdfPageToCanvas,
  type PdfDocumentProxy,
} from '../../lib/pdf-client';

type StudioMode = 'edit' | 'sign' | 'redact';
type DrawTool = 'text' | 'pen' | 'rect' | 'highlight' | 'redact' | 'signature' | 'image';

interface PageAnnotation {
  id: string;
  page: number; // 1-based
  kind: 'text' | 'pen' | 'rect' | 'highlight' | 'redact' | 'signature' | 'image';
  x: number; // normalized 0..1
  y: number; // normalized 0..1
  w?: number;
  h?: number;
  points?: Array<{ x: number; y: number }>;
  text?: string;
  fontSize?: number;
  color: string;
  imageDataUrl?: string;
}

const PII_REGEX =
  /([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}|(?:\+?\d[\d\s\-()]{7,}\d)|\b\d{3}-\d{2}-\d{4}\b|\b(?:\d{4}[-\s]?){3}\d{4}\b)/;

function hexToRgbNorm(hex: string) {
  const clean = hex.replace('#', '');
  const n = parseInt(clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean, 16) || 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

export default function PdfStudioTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const mode: StudioMode =
    toolId === 'pdf-sign' ? 'sign' : toolId === 'pdf-redact' ? 'redact' : 'edit';

  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<ArrayBuffer | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [tool, setTool] = useState<DrawTool>(
    mode === 'sign' ? 'signature' : mode === 'redact' ? 'redact' : 'text',
  );
  const [textInput, setTextInput] = useState('Approved · Reviewed');
  const [fontSize, setFontSize] = useState(18);
  const [color, setColor] = useState(mode === 'redact' ? '#09090b' : '#1d4ed8');
  const [annotations, setAnnotations] = useState<PageAnnotation[]>([]);

  // Signature builder state
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedSig, setTypedSig] = useState('A. Rivera');
  const [sigDataUrl, setSigDataUrl] = useState('');
  const [sigWidthPct, setSigWidthPct] = useState(22);
  const [stampImageUrl, setStampImageUrl] = useState('');

  // Drawing interaction state
  const [draftBox, setDraftBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [draftPen, setDraftPen] = useState<Array<{ x: number; y: number }>>([]);
  const [drawing, setDrawing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pageCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const sigPadRef = useRef<HTMLCanvasElement>(null);
  const sigDrawingRef = useRef(false);
  const dragOriginRef = useRef<{ x: number; y: number } | null>(null);
  const pdfDocRef = useRef<PdfDocumentProxy | null>(null);

  useEffect(() => {
    setTool(mode === 'sign' ? 'signature' : mode === 'redact' ? 'redact' : 'text');
    setColor(mode === 'redact' ? '#09090b' : '#1d4ed8');
  }, [mode]);

  useEffect(() => {
    return () => {
      void closePdfDocument(pdfDocRef.current);
      pdfDocRef.current = null;
    };
  }, []);

  const loadPdf = async (incoming: File) => {
    setBusy(true);
    setError('');
    try {
      const buf = await incoming.arrayBuffer();
      await closePdfDocument(pdfDocRef.current);
      const proxy = await openPdfDocument(buf);
      pdfDocRef.current = proxy;
      setFile(incoming);
      setRawBytes(buf);
      setPageCount(proxy.numPages);
      setCurrentPage(1);
      setAnnotations([]);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    const f = consumeFileForTool(toolId ?? 'pdf-edit');
    if (f) void loadPdf(f);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toolId]);

  // Render active PDF page
  useEffect(() => {
    const proxy = pdfDocRef.current;
    const canvas = pageCanvasRef.current;
    if (!proxy || !canvas || currentPage < 1) return;
    let cancelled = false;
    void (async () => {
      try {
        await renderPdfPageToCanvas(proxy, currentPage, 1.5, canvas);
        if (!cancelled && overlayRef.current) {
          overlayRef.current.width = canvas.width;
          overlayRef.current.height = canvas.height;
        }
      } catch {
        // Ignore cancelled page switch errors
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [currentPage, file]);

  // Draw annotations onto overlay canvas whenever annotations or drafts change
  useEffect(() => {
    const ov = overlayRef.current;
    if (!ov) return;
    const ctx = ov.getContext('2d');
    if (!ctx) return;
    const W = ov.width;
    const H = ov.height;
    ctx.clearRect(0, 0, W, H);

    const drawAnn = async (ann: PageAnnotation) => {
      if (ann.kind === 'redact') {
        ctx.fillStyle = '#09090b';
        ctx.fillRect(ann.x * W, ann.y * H, (ann.w ?? 0.1) * W, (ann.h ?? 0.04) * H);
      } else if (ann.kind === 'highlight') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.38)';
        ctx.fillRect(ann.x * W, ann.y * H, (ann.w ?? 0.1) * W, (ann.h ?? 0.04) * H);
      } else if (ann.kind === 'rect') {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = 3;
        ctx.strokeRect(ann.x * W, ann.y * H, (ann.w ?? 0.1) * W, (ann.h ?? 0.05) * H);
      } else if (ann.kind === 'text' && ann.text) {
        ctx.fillStyle = ann.color;
        ctx.font = `600 ${Math.round((ann.fontSize ?? 16) * 1.5)}px Inter, sans-serif`;
        ctx.textBaseline = 'top';
        ctx.fillText(ann.text, ann.x * W, ann.y * H);
      } else if (ann.kind === 'pen' && ann.points && ann.points.length > 1) {
        ctx.strokeStyle = ann.color;
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(ann.points[0].x * W, ann.points[0].y * H);
        for (let i = 1; i < ann.points.length; i++) {
          ctx.lineTo(ann.points[i].x * W, ann.points[i].y * H);
        }
        ctx.stroke();
      } else if ((ann.kind === 'signature' || ann.kind === 'image') && ann.imageDataUrl) {
        const img = new Image();
        img.onload = () => {
          ctx.drawImage(img, ann.x * W, ann.y * H, (ann.w ?? 0.22) * W, (ann.h ?? 0.1) * H);
        };
        img.src = ann.imageDataUrl;
      }
    };

    for (const ann of annotations.filter((a) => a.page === currentPage)) {
      void drawAnn(ann);
    }

    if (draftBox) {
      ctx.fillStyle = tool === 'redact' ? 'rgba(9,9,11,0.75)' : tool === 'highlight' ? 'rgba(250,204,21,0.35)' : 'rgba(37,99,235,0.12)';
      ctx.strokeStyle = tool === 'redact' ? '#ef4444' : color;
      ctx.lineWidth = 2;
      ctx.fillRect(draftBox.x * W, draftBox.y * H, draftBox.w * W, draftBox.h * H);
      ctx.strokeRect(draftBox.x * W, draftBox.y * H, draftBox.w * W, draftBox.h * H);
    }

    if (draftPen.length > 1) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(draftPen[0].x * W, draftPen[0].y * H);
      for (let i = 1; i < draftPen.length; i++) {
        ctx.lineTo(draftPen[i].x * W, draftPen[i].y * H);
      }
      ctx.stroke();
    }
  }, [annotations, currentPage, draftBox, draftPen, tool, color]);

  // Build typed signature preview onto dataUrl when sigMode === 'type'
  useEffect(() => {
    if (mode !== 'sign' || sigMode !== 'type') return;
    const c = document.createElement('canvas');
    c.width = 480;
    c.height = 160;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#09090b';
    ctx.font = 'italic 64px Georgia, "Brush Script MT", cursive';
    ctx.textBaseline = 'middle';
    ctx.fillText(typedSig || 'Signature', 20, 82);
    setSigDataUrl(c.toDataURL('image/png'));
  }, [mode, sigMode, typedSig]);

  const toNorm = (e: PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const onOverlayDown = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!file) return;
    const pt = toNorm(e);

    if (tool === 'text') {
      if (!textInput.trim()) return;
      setAnnotations((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          page: currentPage,
          kind: 'text',
          x: pt.x,
          y: pt.y,
          text: textInput,
          fontSize,
          color,
        },
      ]);
      return;
    }

    if (tool === 'signature') {
      if (!sigDataUrl) {
        setError(pick('请先在上方绘制、输入或上传签名', 'Draw, type, or upload a signature first'));
        return;
      }
      const img = new Image();
      img.onload = () => {
        const wFrac = sigWidthPct / 100;
        const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
        const ov = overlayRef.current;
        const pageRatio = ov ? ov.width / Math.max(1, ov.height) : 0.707;
        const hFrac = wFrac * aspect * pageRatio;
        setAnnotations((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random()}`,
            page: currentPage,
            kind: 'signature',
            x: Math.max(0, Math.min(1 - wFrac, pt.x - wFrac / 2)),
            y: Math.max(0, Math.min(1 - hFrac, pt.y - hFrac / 2)),
            w: wFrac,
            h: hFrac,
            color: '#09090b',
            imageDataUrl: sigDataUrl,
          },
        ]);
      };
      img.src = sigDataUrl;
      return;
    }

    if (tool === 'image') {
      if (!stampImageUrl) return;
      const img = new Image();
      img.onload = () => {
        const wFrac = 0.25;
        const ov = overlayRef.current;
        const pageRatio = ov ? ov.width / Math.max(1, ov.height) : 0.707;
        const hFrac = wFrac * (img.naturalHeight / Math.max(1, img.naturalWidth)) * pageRatio;
        setAnnotations((prev) => [
          ...prev,
          {
            id: `${Date.now()}-${Math.random()}`,
            page: currentPage,
            kind: 'image',
            x: Math.max(0, pt.x - wFrac / 2),
            y: Math.max(0, pt.y - hFrac / 2),
            w: wFrac,
            h: hFrac,
            color: '#09090b',
            imageDataUrl: stampImageUrl,
          },
        ]);
      };
      img.src = stampImageUrl;
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    setDrawing(true);
    dragOriginRef.current = pt;
    if (tool === 'pen') {
      setDraftPen([pt]);
    } else {
      setDraftBox({ x: pt.x, y: pt.y, w: 0, h: 0 });
    }
  };

  const onOverlayMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing) return;
    const pt = toNorm(e);
    if (tool === 'pen') {
      setDraftPen((prev) => [...prev, pt]);
    } else if (dragOriginRef.current) {
      const ox = dragOriginRef.current.x;
      const oy = dragOriginRef.current.y;
      setDraftBox({
        x: Math.min(ox, pt.x),
        y: Math.min(oy, pt.y),
        w: Math.abs(pt.x - ox),
        h: Math.abs(pt.y - oy),
      });
    }
  };

  const onOverlayUp = () => {
    if (!drawing) return;
    setDrawing(false);
    dragOriginRef.current = null;

    if (tool === 'pen' && draftPen.length > 1) {
      setAnnotations((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          page: currentPage,
          kind: 'pen',
          x: draftPen[0].x,
          y: draftPen[0].y,
          points: draftPen,
          color,
        },
      ]);
      setDraftPen([]);
    } else if (draftBox && draftBox.w > 0.01 && draftBox.h > 0.008) {
      setAnnotations((prev) => [
        ...prev,
        {
          id: `${Date.now()}-${Math.random()}`,
          page: currentPage,
          kind: tool === 'redact' ? 'redact' : tool === 'highlight' ? 'highlight' : 'rect',
          x: draftBox.x,
          y: draftBox.y,
          w: draftBox.w,
          h: draftBox.h,
          color,
        },
      ]);
      setDraftBox(null);
    } else {
      setDraftBox(null);
      setDraftPen([]);
    }
  };

  const autoDetectPiiBoxes = async () => {
    const proxy = pdfDocRef.current;
    if (!proxy) return;
    setBusy(true);
    try {
      const { spans, pageWidth, pageHeight } = await extractPdfPageTextSpans(proxy, currentPage);
      const found: PageAnnotation[] = [];
      for (const s of spans) {
        if (PII_REGEX.test(s.text)) {
          found.push({
            id: `${Date.now()}-${Math.random()}`,
            page: currentPage,
            kind: 'redact',
            x: Math.max(0, (s.x - 2) / pageWidth),
            y: Math.max(0, (s.y - 2) / pageHeight),
            w: Math.min(1, (s.w + 4) / pageWidth),
            h: Math.min(1, (s.h + 4) / pageHeight),
            color: '#09090b',
          });
        }
      }
      if (found.length === 0) {
        setError(pick('当前页未检测到明显的邮箱/电话/卡号文本', 'No email, phone, or card strings detected on this page'));
      } else {
        setError('');
        setAnnotations((prev) => [...prev, ...found]);
      }
    } finally {
      setBusy(false);
    }
  };

  const exportPdf = async () => {
    if (!rawBytes || !file) return;
    setBusy(true);
    setError('');
    try {
      const base = file.name.replace(/\.pdf$/i, '');

      // True permanent redaction: rasterize redacted pages cleanly so underlying text cannot be copied or searched
      if (mode === 'redact' || annotations.some((a) => a.kind === 'redact')) {
        const proxy = pdfDocRef.current!;
        const outDoc = await PDFDocument.create();
        for (let pNum = 1; pNum <= proxy.numPages; pNum++) {
          const pageAnns = annotations.filter((a) => a.page === pNum);
          const pageProxy = await proxy.getPage(pNum);
          const vp1 = pageProxy.getViewport({ scale: 1 });
          const { canvas } = await renderPdfPageToCanvas(proxy, pNum, 2);
          const ctx = canvas.getContext('2d')!;
          for (const ann of pageAnns) {
            if (ann.kind === 'redact') {
              ctx.fillStyle = '#000000';
              ctx.fillRect(
                ann.x * canvas.width,
                ann.y * canvas.height,
                (ann.w ?? 0.1) * canvas.width,
                (ann.h ?? 0.04) * canvas.height,
              );
            }
          }
          const jpgBlob = await new Promise<Blob>((res) =>
            canvas.toBlob((b) => res(b!), 'image/jpeg', 0.92),
          );
          const img = await outDoc.embedJpg(await jpgBlob.arrayBuffer());
          const outPage = outDoc.addPage([vp1.width, vp1.height]);
          outPage.drawImage(img, { x: 0, y: 0, width: vp1.width, height: vp1.height });
        }
        const bytes = await outDoc.save();
        downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), `${base}-redacted.pdf`);
        return;
      }

      // Vector annotation / signature embedding via pdf-lib
      const doc = await PDFDocument.load(rawBytes, { ignoreEncryption: true });
      const font = await doc.embedFont(StandardFonts.HelveticaBold);
      const pages = doc.getPages();

      for (const ann of annotations) {
        const page = pages[ann.page - 1];
        if (!page) continue;
        const { width, height } = page.getSize();

        if (ann.kind === 'text' && ann.text) {
          const size = ann.fontSize ?? 16;
          page.drawText(ann.text.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?'), {
            x: ann.x * width,
            y: height - ann.y * height - size,
            size,
            font,
            color: hexToRgbNorm(ann.color),
          });
        } else if (ann.kind === 'rect' || ann.kind === 'highlight') {
          const rx = ann.x * width;
          const rw = (ann.w ?? 0.1) * width;
          const rh = (ann.h ?? 0.04) * height;
          const ry = height - ann.y * height - rh;
          if (ann.kind === 'highlight') {
            page.drawRectangle({ x: rx, y: ry, width: rw, height: rh, color: rgb(0.98, 0.8, 0.08), opacity: 0.35 });
          } else {
            page.drawRectangle({ x: rx, y: ry, width: rw, height: rh, borderColor: hexToRgbNorm(ann.color), borderWidth: 2 });
          }
        } else if (ann.kind === 'pen' && ann.points && ann.points.length > 1) {
          const c = hexToRgbNorm(ann.color);
          for (let i = 1; i < ann.points.length; i++) {
            page.drawLine({
              start: { x: ann.points[i - 1].x * width, y: height - ann.points[i - 1].y * height },
              end: { x: ann.points[i].x * width, y: height - ann.points[i].y * height },
              thickness: 2,
              color: c,
            });
          }
        } else if ((ann.kind === 'signature' || ann.kind === 'image') && ann.imageDataUrl) {
          const imgRes = await fetch(ann.imageDataUrl);
          const imgBytes = await imgRes.arrayBuffer();
          const embedded = ann.imageDataUrl.includes('image/jpeg')
            ? await doc.embedJpg(imgBytes)
            : await doc.embedPng(imgBytes);
          const iw = (ann.w ?? 0.22) * width;
          const ih = (ann.h ?? 0.1) * height;
          page.drawImage(embedded, {
            x: ann.x * width,
            y: height - ann.y * height - ih,
            width: iw,
            height: ih,
          });
        }
      }

      const outBytes = await doc.save();
      downloadBlob(
        new Blob([new Uint8Array(outBytes)], { type: 'application/pdf' }),
        `${base}-${mode}.pdf`,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  // Signature pad handlers
  const handleSigDown = (e: PointerEvent<HTMLCanvasElement>) => {
    sigDrawingRef.current = true;
    const ctx = sigPadRef.current?.getContext('2d');
    if (!ctx || !sigPadRef.current) return;
    const r = sigPadRef.current.getBoundingClientRect();
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(((e.clientX - r.left) / r.width) * sigPadRef.current.width, ((e.clientY - r.top) / r.height) * sigPadRef.current.height);
  };
  const handleSigMove = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!sigDrawingRef.current || !sigPadRef.current) return;
    const ctx = sigPadRef.current.getContext('2d')!;
    const r = sigPadRef.current.getBoundingClientRect();
    ctx.lineTo(((e.clientX - r.left) / r.width) * sigPadRef.current.width, ((e.clientY - r.top) / r.height) * sigPadRef.current.height);
    ctx.stroke();
  };
  const handleSigUp = () => {
    if (!sigDrawingRef.current || !sigPadRef.current) return;
    sigDrawingRef.current = false;
    setSigDataUrl(sigPadRef.current.toDataURL('image/png'));
  };

  return (
    <div className="space-y-5">
      {!file && (
        <FileDropZone
          accept="application/pdf,.pdf"
          onFiles={(files) => files[0] && void loadPdf(files[0])}
          hint={
            mode === 'sign'
              ? pick('拖入 PDF，创建并点击放置电子签名', 'Drop any PDF to draw, type, or upload a signature and stamp pages')
              : mode === 'redact'
                ? pick('拖入敏感 PDF，框选或自动识别邮箱/电话后永久涂黑销毁底层文本', 'Drop a sensitive PDF to blackout & permanently flatten redacted areas')
                : pick('拖入 PDF，在线添加文字、手绘涂鸦、高亮或图片印章', 'Drop any PDF to annotate with text, drawings, highlights, or image stamps')
          }
        />
      )}

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      {file && (
        <div className="space-y-4">
          {mode === 'sign' && (
            <div className="td-card-flat space-y-3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex gap-1.5">
                  {(['draw', 'type', 'upload'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSigMode(m)}
                      className={`td-btn ${sigMode === m ? 'td-btn-primary' : ''}`}
                    >
                      {m === 'draw' ? pick('手绘签名', 'Draw') : m === 'type' ? pick('文字签名', 'Type') : pick('上传签名图', 'Upload')}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span>{pick('印章宽度', 'Width')}: {sigWidthPct}%</span>
                  <input
                    type="range"
                    min={10}
                    max={45}
                    value={sigWidthPct}
                    onChange={(e) => setSigWidthPct(Number(e.target.value))}
                    className="accent-[var(--brand)]"
                  />
                </div>
              </div>

              {sigMode === 'draw' && (
                <div className="space-y-2">
                  <canvas
                    ref={sigPadRef}
                    width={520}
                    height={140}
                    onPointerDown={handleSigDown}
                    onPointerMove={handleSigMove}
                    onPointerUp={handleSigUp}
                    onPointerLeave={handleSigUp}
                    className="w-full max-w-md cursor-crosshair touch-none rounded-lg border border-dashed border-[var(--edge-strong)] bg-white"
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        sigPadRef.current?.getContext('2d')?.clearRect(0, 0, 520, 140);
                        setSigDataUrl('');
                      }}
                      className="td-btn"
                    >
                      <Eraser className="size-3.5" />
                      <span>{pick('清空签名板', 'Clear Pad')}</span>
                    </button>
                    <span className="text-xs text-[var(--muted)]">
                      {pick('绘制完成后直接点击下方 PDF 页面即可盖章', 'Draw above, then click anywhere on the PDF page below to stamp')}
                    </span>
                  </div>
                </div>
              )}

              {sigMode === 'type' && (
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="text"
                    value={typedSig}
                    onChange={(e) => setTypedSig(e.target.value)}
                    placeholder="Your Name"
                    className="td-input max-w-xs"
                  />
                  {sigDataUrl && (
                    <img src={sigDataUrl} alt="Signature preview" className="h-12 rounded border border-[var(--edge)] bg-white px-2" />
                  )}
                </div>
              )}

              {sigMode === 'upload' && (
                <label className="td-btn inline-flex cursor-pointer">
                  <ImagePlus className="size-4" />
                  <span>{pick('选择透明背景 PNG 签名图片', 'Choose PNG/JPG Signature Image')}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const r = new FileReader();
                      r.onload = () => setSigDataUrl(String(r.result || ''));
                      r.readAsDataURL(f);
                    }}
                  />
                </label>
              )}
            </div>
          )}

          {mode === 'edit' && (
            <div className="td-card-flat flex flex-wrap items-center gap-2 p-3">
              <button type="button" onClick={() => setTool('text')} className={`td-btn ${tool === 'text' ? 'td-btn-primary' : ''}`}>
                <Type className="size-3.5" />
                <span>{pick('文本', 'Text')}</span>
              </button>
              <button type="button" onClick={() => setTool('pen')} className={`td-btn ${tool === 'pen' ? 'td-btn-primary' : ''}`}>
                <PenTool className="size-3.5" />
                <span>{pick('画笔', 'Draw')}</span>
              </button>
              <button type="button" onClick={() => setTool('highlight')} className={`td-btn ${tool === 'highlight' ? 'td-btn-primary' : ''}`}>
                <Highlighter className="size-3.5" />
                <span>{pick('高亮', 'Highlight')}</span>
              </button>
              <button type="button" onClick={() => setTool('rect')} className={`td-btn ${tool === 'rect' ? 'td-btn-primary' : ''}`}>
                <Square className="size-3.5" />
                <span>{pick('方框', 'Box')}</span>
              </button>
              <label className={`td-btn cursor-pointer ${tool === 'image' ? 'td-btn-primary' : ''}`}>
                <ImagePlus className="size-3.5" />
                <span>{pick('贴图', 'Stamp Image')}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const r = new FileReader();
                    r.onload = () => {
                      setStampImageUrl(String(r.result || ''));
                      setTool('image');
                    };
                    r.readAsDataURL(f);
                  }}
                />
              </label>

              {tool === 'text' && (
                <>
                  <input
                    type="text"
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Text to place"
                    className="td-input w-44 py-1 text-xs"
                  />
                  <input
                    type="number"
                    min={8}
                    max={64}
                    value={fontSize}
                    onChange={(e) => setFontSize(Number(e.target.value) || 14)}
                    className="td-input w-16 py-1 text-xs font-mono"
                    title="Font Size"
                  />
                </>
              )}

              <input
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="h-8 w-10 cursor-pointer rounded border border-[var(--edge)] bg-transparent"
                title="Ink Color"
              />
            </div>
          )}

          {mode === 'redact' && (
            <div className="td-card-flat flex flex-wrap items-center justify-between gap-2 p-3">
              <div className="flex items-center gap-2 text-xs text-[var(--muted)]">
                <ShieldAlert className="size-4 text-[var(--danger)]" />
                <span>
                  {pick('拖动鼠标框选敏感区域；导出时将永久光栅化销毁底层文本层', 'Drag black boxes on page. Export permanently flattens pages so underlying text cannot be copied or searched.')}
                </span>
              </div>
              <button type="button" onClick={autoDetectPiiBoxes} disabled={busy} className="td-btn">
                <SearchCheck className="size-3.5" />
                <span>{pick('自动标记邮箱/电话/身份证', 'Auto-Mark Emails & Phones')}</span>
              </button>
            </div>
          )}

          {/* Toolbar & Page Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="td-btn"
              >
                Prev
              </button>
              <span className="font-mono text-xs text-[var(--muted)]">
                Page {currentPage} / {pageCount}
              </span>
              <button
                type="button"
                disabled={currentPage >= pageCount}
                onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                className="td-btn"
              >
                Next
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={annotations.length === 0}
                onClick={() => setAnnotations((prev) => prev.slice(0, -1))}
                className="td-btn"
              >
                <Undo2 className="size-3.5" />
                <span>{pick('撤销', 'Undo')}</span>
              </button>
              <button type="button" onClick={exportPdf} disabled={busy} className="td-btn td-btn-primary">
                {mode === 'sign' ? <Check className="size-4" /> : <Download className="size-4" />}
                <span>
                  {busy
                    ? t.common.processing
                    : mode === 'redact'
                      ? pick('永久涂黑并导出 PDF', 'Apply Redactions & Download PDF')
                      : pick('导出 PDF', 'Save & Download PDF')}
                </span>
              </button>
            </div>
          </div>

          {/* Interactive PDF Canvas Stage */}
          <div className="flex justify-center overflow-auto rounded-xl border border-[var(--edge)] bg-zinc-200/60 px-4 py-4 dark:bg-zinc-900/60">
            <div className="relative inline-block shadow-lg">
              <canvas ref={pageCanvasRef} className="block max-w-full rounded bg-white" />
              <canvas
                ref={overlayRef}
                onPointerDown={onOverlayDown}
                onPointerMove={onOverlayMove}
                onPointerUp={onOverlayUp}
                className="absolute inset-0 h-full w-full cursor-crosshair touch-none"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
