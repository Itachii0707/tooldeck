import { useEffect, useRef, useState } from 'react';
import { PDFDocument } from 'pdf-lib';
import { Camera, Download, Printer, Square, Trash2, Video } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';

interface ScannedShot {
  id: string;
  url: string;
  blob: Blob;
}

const DEFAULT_HTML = `<!DOCTYPE html>
<html>
<head>
<style>
  body { font-family: Inter, system-ui, sans-serif; color: #09090b; margin: 40px; line-height: 1.6; }
  h1 { font-size: 28px; margin-bottom: 6px; letter-spacing: -0.02em; }
  .badge { display: inline-block; background: #2563eb; color: #fff; padding: 3px 10px; border-radius: 999px; font-size: 12px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  th, td { border: 1px solid #e4e4e7; padding: 10px 12px; text-align: left; font-size: 14px; }
  th { background: #f4f4f5; }
</style>
</head>
<body>
  <span class="badge">TOOLDECK LOCAL HTML → PDF</span>
  <h1>Quarterly Engineering Report</h1>
  <p>Rendered cleanly inside your browser with zero remote requests.</p>
  <table>
    <thead><tr><th>Metric</th><th>Q3</th><th>Q4</th></tr></thead>
    <tbody>
      <tr><td>Local Latency</td><td>14 ms</td><td>8 ms</td></tr>
      <tr><td>Client Privacy</td><td>100%</td><td>100%</td></tr>
    </tbody>
  </table>
</body>
</html>`;

function applyScanFilter(canvas: HTMLCanvasElement, mode: 'bw' | 'enhanced' | 'original') {
  if (mode === 'original') return;
  const ctx = canvas.getContext('2d')!;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (mode === 'bw') {
      const l = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const boosted = l > 142 ? Math.min(255, l * 1.18 + 20) : Math.max(0, (l - 25) * 0.72);
      d[i] = d[i + 1] = d[i + 2] = boosted;
    } else {
      d[i] = Math.min(255, Math.max(0, (d[i] - 128) * 1.25 + 138));
      d[i + 1] = Math.min(255, Math.max(0, (d[i + 1] - 128) * 1.25 + 138));
      d[i + 2] = Math.min(255, Math.max(0, (d[i + 2] - 128) * 1.25 + 138));
    }
  }
  ctx.putImageData(img, 0, 0);
}

export default function ScanHtmlToPdfTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const isHtmlMode = toolId === 'html-to-pdf';

  const [shots, setShots] = useState<ScannedShot[]>([]);
  const [scanFilter, setScanFilter] = useState<'enhanced' | 'bw' | 'original'>('enhanced');
  const [camActive, setCamActive] = useState(false);
  const [html, setHtml] = useState(DEFAULT_HTML);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
    setCamActive(false);
  };

  useEffect(() => stopCamera, []);

  const startCamera = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1600 }, height: { ideal: 1200 } },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCamActive(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Camera permission denied or unavailable');
    }
  };

  const captureFromCamera = () => {
    const v = videoRef.current;
    if (!v) return;
    const c = document.createElement('canvas');
    c.width = v.videoWidth || 1280;
    c.height = v.videoHeight || 720;
    c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
    applyScanFilter(c, scanFilter);
    c.toBlob((blob) => {
      if (!blob) return;
      setShots((prev) => [
        ...prev,
        { id: `${Date.now()}-${Math.random()}`, url: URL.createObjectURL(blob), blob },
      ]);
    }, 'image/jpeg', 0.9);
  };

  const addPhotoFiles = async (files: File[]) => {
    const added: ScannedShot[] = [];
    for (const f of files) {
      if (!f.type.startsWith('image/')) continue;
      const bmp = await createImageBitmap(f);
      const c = document.createElement('canvas');
      c.width = bmp.width;
      c.height = bmp.height;
      c.getContext('2d')!.drawImage(bmp, 0, 0);
      bmp.close();
      applyScanFilter(c, scanFilter);
      const blob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/jpeg', 0.9));
      added.push({ id: `${f.name}-${Date.now()}-${Math.random()}`, url: URL.createObjectURL(blob), blob });
    }
    setShots((prev) => [...prev, ...added]);
  };

  const exportScannedPdf = async () => {
    if (shots.length === 0) return;
    setBusy(true);
    try {
      const doc = await PDFDocument.create();
      const a4W = 595.28;
      const a4H = 841.89;
      for (const s of shots) {
        const img = await doc.embedJpg(await s.blob.arrayBuffer());
        const page = doc.addPage([a4W, a4H]);
        const pad = 20;
        const scale = Math.min((a4W - pad * 2) / img.width, (a4H - pad * 2) / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        page.drawImage(img, { x: (a4W - w) / 2, y: (a4H - h) / 2, width: w, height: h });
      }
      const bytes = await doc.save();
      downloadBlob(new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }), 'scanned-document.pdf');
    } finally {
      setBusy(false);
    }
  };

  const exportHtmlToPdf = async () => {
    setBusy(true);
    setError('');
    try {
      const width = 794; // A4 width at 96 DPI
      const height = 1123;
      const xhtml = `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;min-height:${height}px;background:#ffffff;color:#09090b;overflow:hidden;">${html}</div>`;
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * 2}" height="${height * 2}" viewBox="0 0 ${width} ${height}"><foreignObject width="100%" height="100%">${xhtml}</foreignObject></svg>`;
      const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
      const svgUrl = URL.createObjectURL(svgBlob);

      const img = await new Promise<HTMLImageElement>((resolve, reject) => {
        const el = new Image();
        el.onload = () => resolve(el);
        el.onerror = () => reject(new Error('HTML contains syntax or external asset blocked inside SVG foreignObject. Use "Print / Vector PDF" for complex pages.'));
        el.src = svgUrl;
      });
      URL.revokeObjectURL(svgUrl);

      const c = document.createElement('canvas');
      c.width = width * 2;
      c.height = height * 2;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0);

      const jpgBlob = await new Promise<Blob>((res) => c.toBlob((b) => res(b!), 'image/jpeg', 0.94));
      const doc = await PDFDocument.create();
      const page = doc.addPage([595.28, 841.89]);
      const embedded = await doc.embedJpg(await jpgBlob.arrayBuffer());
      page.drawImage(embedded, { x: 0, y: 0, width: 595.28, height: 841.89 });
      const pdfBytes = await doc.save();
      downloadBlob(new Blob([new Uint8Array(pdfBytes)], { type: 'application/pdf' }), 'webpage.pdf');
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  if (isHtmlMode) {
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="td-label">{pick('HTML / CSS 源代码与实时预览', 'HTML + CSS Source & Live Print Preview')}</div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => iframeRef.current?.contentWindow?.print()}
              className="td-btn"
            >
              <Printer className="size-4" />
              <span>{pick('矢量打印另存 PDF', 'Vector Print to PDF')}</span>
            </button>
            <button type="button" onClick={exportHtmlToPdf} disabled={busy} className="td-btn td-btn-primary">
              <Download className="size-4" />
              <span>{busy ? t.common.processing : pick('直接下载 A4 PDF', 'Download A4 PDF')}</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
            {error}
          </div>
        )}

        <div className="grid gap-4 lg:grid-cols-2">
          <textarea
            rows={18}
            value={html}
            onChange={(e) => setHtml(e.target.value)}
            className="td-textarea font-mono text-xs"
          />
          <iframe
            ref={iframeRef}
            title="HTML to PDF Preview"
            sandbox="allow-same-origin allow-modals"
            srcDoc={html}
            className="h-72 w-full rounded-xl border border-[var(--edge)] bg-white sm:h-[440px]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="td-card-flat flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          {!camActive ? (
            <button type="button" onClick={startCamera} className="td-btn td-btn-primary">
              <Video className="size-4" />
              <span>{pick('开启摄像头扫描', 'Start Camera Scanner')}</span>
            </button>
          ) : (
            <>
              <button type="button" onClick={captureFromCamera} className="td-btn td-btn-primary">
                <Camera className="size-4" />
                <span>{pick('拍照采集一页', 'Capture Page')}</span>
              </button>
              <button type="button" onClick={stopCamera} className="td-btn">
                <Square className="size-4" />
                <span>{pick('关闭摄像头', 'Stop Camera')}</span>
              </button>
            </>
          )}
        </div>

        <select
          value={scanFilter}
          onChange={(e) => setScanFilter(e.target.value as 'enhanced' | 'bw' | 'original')}
          className="td-select max-w-xs"
        >
          <option value="enhanced">Document Color Enhance (High Contrast)</option>
          <option value="bw">Black & White Receipt / Doc Mode</option>
          <option value="original">Original Photo Lighting</option>
        </select>
      </div>

      {error && (
        <div className="rounded-md border border-[var(--danger)] bg-[var(--danger-soft)] p-3 text-xs font-semibold text-[var(--danger)]">
          {error}
        </div>
      )}

      <video
        ref={videoRef}
        playsInline
        muted
        className={`w-full max-w-xl rounded-xl border border-[var(--edge)] bg-black ${camActive ? 'block' : 'hidden'}`}
      />

      <FileDropZone
        accept="image/*"
        multiple
        onFiles={(files) => void addPhotoFiles(files)}
        hint={pick('或上传手机拍摄的文档照片，自动增强对比度并打包成 A4 PDF', 'Or upload document photos to apply crisp scan filtering & compile multi-page PDF')}
      />

      {shots.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-mono text-xs text-[var(--muted)]">{shots.length} scanned pages</span>
            <button type="button" onClick={exportScannedPdf} disabled={busy} className="td-btn td-btn-primary">
              <Download className="size-4" />
              <span>{busy ? t.common.processing : pick('生成扫描 PDF', 'Export Scanned PDF')}</span>
            </button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {shots.map((shot, idx) => (
              <div key={shot.id} className="td-card-flat space-y-2 p-2">
                <img src={shot.url} alt={`Scan ${idx + 1}`} className="aspect-[3/4] w-full rounded object-cover" />
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono">Page {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => {
                      URL.revokeObjectURL(shot.url);
                      setShots((prev) => prev.filter((item) => item.id !== shot.id));
                    }}
                    className="td-btn p-1 text-[var(--danger)]"
                  >
                    <Trash2 className="size-3.5" />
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
