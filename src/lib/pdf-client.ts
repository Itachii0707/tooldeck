import workerSrc from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

export type PdfJsLib = typeof import('pdfjs-dist');
export type PdfDocumentProxy = import('pdfjs-dist').PDFDocumentProxy;

let pdfjsPromise: Promise<PdfJsLib> | null = null;

/**
 * Lazy-loads pdfjs-dist and configures the bundled local Web Worker so zero
 * requests leave the user's device.
 */
export async function getPdfJs(): Promise<PdfJsLib> {
  if (!pdfjsPromise) {
    pdfjsPromise = import('pdfjs-dist').then((mod) => {
      mod.GlobalWorkerOptions.workerSrc = workerSrc;
      return mod;
    });
  }
  return pdfjsPromise;
}

export async function openPdfDocument(
  bytes: ArrayBuffer | Uint8Array,
  password?: string,
): Promise<PdfDocumentProxy> {
  const pdfjs = await getPdfJs();
  const data = bytes instanceof Uint8Array ? bytes.slice() : new Uint8Array(bytes.slice(0));
  const loadingTask = pdfjs.getDocument({
    data,
    password,
    useSystemFonts: true,
  });
  return loadingTask.promise;
}

export async function closePdfDocument(pdf: PdfDocumentProxy | null | undefined): Promise<void> {
  if (!pdf) return;
  try {
    await pdf.cleanup();
    await pdf.loadingTask.destroy();
  } catch {
    // Ignore cleanup errors on torn-down documents
  }
}

export async function renderPdfPageToCanvas(
  pdf: PdfDocumentProxy,
  pageNum: number,
  scale = 1.5,
  targetCanvas?: HTMLCanvasElement,
): Promise<{ canvas: HTMLCanvasElement; width: number; height: number }> {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale });
  const canvas = targetCanvas ?? document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({
    canvas,
    canvasContext: ctx,
    viewport,
  }).promise;

  return { canvas, width: canvas.width, height: canvas.height };
}

export async function renderPdfPageToBlob(
  pdf: PdfDocumentProxy,
  pageNum: number,
  scale = 1.5,
  mime: 'image/jpeg' | 'image/png' = 'image/jpeg',
  quality = 0.88,
): Promise<{ blob: Blob; width: number; height: number }> {
  const { canvas, width, height } = await renderPdfPageToCanvas(pdf, pageNum, scale);
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Failed to encode PDF page raster'))),
      mime,
      mime === 'image/jpeg' ? quality : undefined,
    );
  });
  return { blob, width, height };
}

export interface PdfTextSpan {
  text: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export async function extractPdfPageTextSpans(
  pdf: PdfDocumentProxy,
  pageNum: number,
): Promise<{ spans: PdfTextSpan[]; pageWidth: number; pageHeight: number }> {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1 });
  const content = await page.getTextContent();
  const spans: PdfTextSpan[] = [];

  for (const item of content.items) {
    if (!('str' in item) || !item.str.trim()) continue;
    const tx = item.transform;
    const fontH = Math.max(8, Math.hypot(tx[2], tx[3]) || item.height || 10);
    // tx[4], tx[5] are bottom-left in PDF space; convert to top-left CSS/viewport pixels at scale=1
    const x = tx[4];
    const y = viewport.height - tx[5] - fontH;
    spans.push({
      text: item.str,
      x,
      y,
      w: Math.max(4, item.width || fontH * item.str.length * 0.5),
      h: fontH,
    });
  }

  return { spans, pageWidth: viewport.width, pageHeight: viewport.height };
}

export function groupSpansIntoRows(spans: PdfTextSpan[], yTolerance = 4): PdfTextSpan[][] {
  const sorted = [...spans].sort((a, b) => a.y - b.y || a.x - b.x);
  const rows: PdfTextSpan[][] = [];
  for (const span of sorted) {
    const last = rows[rows.length - 1];
    if (last && Math.abs(last[0].y - span.y) <= yTolerance) {
      last.push(span);
    } else {
      rows.push([span]);
    }
  }
  for (const row of rows) {
    row.sort((a, b) => a.x - b.x);
  }
  return rows;
}

export function spansToMarkdown(pages: Array<{ page: number; spans: PdfTextSpan[] }>): string {
  const sections: string[] = [];
  for (const p of pages) {
    const rows = groupSpansIntoRows(p.spans, 5);
    const heights = p.spans.map((s) => s.h).sort((a, b) => a - b);
    const medianH = heights[Math.floor(heights.length / 2)] || 11;
    const lines: string[] = [`<!-- Page ${p.page} -->`];
    for (const row of rows) {
      const avgH = row.reduce((acc, s) => acc + s.h, 0) / row.length;
      const joined = row.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim();
      if (!joined) continue;
      if (avgH >= medianH * 1.45 && joined.length < 120) {
        lines.push(`# ${joined}`);
      } else if (avgH >= medianH * 1.2 && joined.length < 120) {
        lines.push(`## ${joined}`);
      } else if (/^[•\-*]\s+/.test(joined)) {
        lines.push(`- ${joined.replace(/^[•\-*]\s+/, '')}`);
      } else {
        lines.push(joined);
      }
    }
    sections.push(lines.join('\n\n'));
  }
  return sections.join('\n\n---\n\n');
}

function escapeCsvCell(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function spansToCsvRows(spans: PdfTextSpan[]): { headers: string[]; rows: string[][]; csv: string } {
  const rawRows = groupSpansIntoRows(spans, 5);
  // Segment row cells whenever horizontal gap between spans is >= 14pt (column break)
  const parsedRows: string[][] = rawRows.map((row) => {
    const cells: string[] = [];
    let current = '';
    let prevEnd = -1;
    for (const span of row) {
      if (prevEnd >= 0 && span.x - prevEnd > 14) {
        cells.push(current.trim());
        current = span.text;
      } else {
        current = current ? `${current} ${span.text}` : span.text;
      }
      prevEnd = span.x + span.w;
    }
    if (current.trim()) cells.push(current.trim());
    return cells;
  });

  const maxCols = parsedRows.reduce((m, r) => Math.max(m, r.length), 1);
  const normalized = parsedRows
    .filter((r) => r.some((c) => c.length > 0))
    .map((r) => Array.from({ length: maxCols }, (_, i) => r[i] ?? ''));

  const headers = normalized[0] ?? ['Column 1'];
  const body = normalized.slice(1);
  const csv = normalized.map((r) => r.map(escapeCsvCell).join(',')).join('\n');
  return { headers, rows: body, csv };
}

export function buildVisualCanvasDiff(
  canvasA: HTMLCanvasElement,
  canvasB: HTMLCanvasElement,
): { diffCanvas: HTMLCanvasElement; changedRatio: number } {
  const width = Math.max(canvasA.width, canvasB.width);
  const height = Math.max(canvasA.height, canvasB.height);
  const normA = document.createElement('canvas');
  const normB = document.createElement('canvas');
  normA.width = normB.width = width;
  normA.height = normB.height = height;

  const ctxA = normA.getContext('2d')!;
  const ctxB = normB.getContext('2d')!;
  ctxA.fillStyle = '#ffffff';
  ctxB.fillStyle = '#ffffff';
  ctxA.fillRect(0, 0, width, height);
  ctxB.fillRect(0, 0, width, height);
  ctxA.drawImage(canvasA, 0, 0);
  ctxB.drawImage(canvasB, 0, 0);

  const imgA = ctxA.getImageData(0, 0, width, height).data;
  const imgB = ctxB.getImageData(0, 0, width, height).data;
  const diffCanvas = document.createElement('canvas');
  diffCanvas.width = width;
  diffCanvas.height = height;
  const ctxOut = diffCanvas.getContext('2d')!;
  const outImg = ctxOut.createImageData(width, height);
  const out = outImg.data;

  let changed = 0;
  const total = width * height;
  for (let i = 0; i < out.length; i += 4) {
    const dr = Math.abs(imgA[i] - imgB[i]);
    const dg = Math.abs(imgA[i + 1] - imgB[i + 1]);
    const db = Math.abs(imgA[i + 2] - imgB[i + 2]);
    if (dr + dg + db > 36) {
      changed++;
      out[i] = 220;
      out[i + 1] = 38;
      out[i + 2] = 38;
      out[i + 3] = 255;
    } else {
      // Muted grayscale background so red differences pop clearly
      const luma = Math.round(imgB[i] * 0.299 + imgB[i + 1] * 0.587 + imgB[i + 2] * 0.114);
      const faded = Math.round(255 - (255 - luma) * 0.3);
      out[i] = faded;
      out[i + 1] = faded;
      out[i + 2] = faded;
      out[i + 3] = 255;
    }
  }

  ctxOut.putImageData(outImg, 0, 0);
  return {
    diffCanvas,
    changedRatio: total > 0 ? changed / total : 0,
  };
}
