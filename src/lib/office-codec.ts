import JSZip from 'jszip';
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

function xmlEscape(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toWinAnsi(text: string): string {
  return text.replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

function hasNonWinAnsi(text: string): boolean {
  return /[^\x20-\x7E\xA0-\xFF]/.test(text);
}

/**
 * Draws crisp vector text for WinAnsi scripts and seamlessly falls back to 2x HiDPI
 * browser Canvas glyph rasterization for Devanagari, CJK, Arabic, and emoji scripts.
 */
async function drawTextLineSafe(
  doc: PDFDocument,
  page: PDFPage,
  text: string,
  opts: { x: number; y: number; size: number; font: PDFFont; isBold?: boolean; colorRgb: ReturnType<typeof rgb>; cssColor: string },
) {
  if (!hasNonWinAnsi(text) || typeof document === 'undefined') {
    page.drawText(toWinAnsi(text), {
      x: opts.x,
      y: opts.y,
      size: opts.size,
      font: opts.font,
      color: opts.colorRgb,
    });
    return;
  }
  const scale = 2;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  if (!ctx) {
    page.drawText(toWinAnsi(text), { x: opts.x, y: opts.y, size: opts.size, font: opts.font, color: opts.colorRgb });
    return;
  }
  const fontSpec = `${opts.isBold ? '700' : '400'} ${opts.size * scale}px Inter, system-ui, sans-serif`;
  ctx.font = fontSpec;
  const w = Math.max(8, Math.ceil(ctx.measureText(text).width) + 8);
  const h = Math.ceil(opts.size * scale * 1.4);
  c.width = w;
  c.height = h;
  const ctx2 = c.getContext('2d')!;
  ctx2.font = fontSpec;
  ctx2.fillStyle = opts.cssColor;
  ctx2.textBaseline = 'top';
  ctx2.fillText(text, 0, Math.round(opts.size * scale * 0.12));
  const pngBlob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  if (!pngBlob) return;
  const embedded = await doc.embedPng(await pngBlob.arrayBuffer());
  page.drawImage(embedded, {
    x: opts.x,
    y: opts.y - opts.size * 0.25,
    width: w / scale,
    height: h / scale,
  });
}

function wrapChars(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    if (w.length > maxChars) {
      if (line) {
        out.push(line);
        line = '';
      }
      for (let i = 0; i < w.length; i += maxChars) {
        out.push(w.slice(i, i + maxChars));
      }
      continue;
    }
    const candidate = line ? `${line} ${w}` : w;
    if (candidate.length > maxChars && line) {
      out.push(line);
      line = w;
    } else {
      line = candidate;
    }
  }
  if (line) out.push(line);
  return out.length ? out : [''];
}

export interface OfficeBlock {
  kind: 'h1' | 'h2' | 'p' | 'table';
  text?: string;
  rows?: string[][];
}

/**
 * Parses a local .docx archive's word/document.xml into structured headings,
 * paragraphs, and tables cleanly using JSZip + DOMParser.
 */
export async function parseDocxToBlocks(bytes: ArrayBuffer): Promise<OfficeBlock[]> {
  const zip = await JSZip.loadAsync(bytes);
  const docEntry = zip.file('word/document.xml');
  if (!docEntry) throw new Error('Invalid DOCX: missing word/document.xml');
  const xml = await docEntry.async('text');
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  const body = doc.getElementsByTagNameNS('*', 'body')[0];
  if (!body) return [];

  const blocks: OfficeBlock[] = [];
  const getTexts = (el: Element): string =>
    Array.from(el.getElementsByTagNameNS('*', 't'))
      .map((t) => t.textContent ?? '')
      .join('')
      .trim();

  for (const child of Array.from(body.children)) {
    const local = child.localName;
    if (local === 'p') {
      const text = getTexts(child);
      if (!text) continue;
      const pStyle = child.getElementsByTagNameNS('*', 'pStyle')[0]?.getAttribute('w:val') ?? '';
      const kind: OfficeBlock['kind'] = /Heading1|Title/i.test(pStyle)
        ? 'h1'
        : /Heading[2-4]|Subtitle/i.test(pStyle)
          ? 'h2'
          : 'p';
      blocks.push({ kind, text });
    } else if (local === 'tbl') {
      const rows: string[][] = [];
      for (const tr of Array.from(child.getElementsByTagNameNS('*', 'tr'))) {
        const cells = Array.from(tr.getElementsByTagNameNS('*', 'tc')).map((tc) => getTexts(tc));
        if (cells.length > 0) rows.push(cells);
      }
      if (rows.length > 0) blocks.push({ kind: 'table', rows });
    }
  }

  return blocks;
}

export interface XlsxSheetData {
  name: string;
  rows: string[][];
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/\d+/g, '').toUpperCase();
  let n = 0;
  for (let i = 0; i < letters.length; i++) {
    n = n * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, n - 1);
}

/**
 * Parses a local .xlsx archive into sheet names & 2D string cell matrices.
 */
export async function parseXlsxToSheets(bytes: ArrayBuffer): Promise<XlsxSheetData[]> {
  const zip = await JSZip.loadAsync(bytes);

  // Shared strings table
  const sharedStrings: string[] = [];
  const sstFile = zip.file('xl/sharedStrings.xml');
  if (sstFile) {
    const sstDoc = new DOMParser().parseFromString(await sstFile.async('text'), 'application/xml');
    for (const si of Array.from(sstDoc.getElementsByTagNameNS('*', 'si'))) {
      const txt = Array.from(si.getElementsByTagNameNS('*', 't'))
        .map((t) => t.textContent ?? '')
        .join('');
      sharedStrings.push(txt);
    }
  }

  // Sheet names from workbook.xml if present
  const sheetNames: string[] = [];
  const wbFile = zip.file('xl/workbook.xml');
  if (wbFile) {
    const wbDoc = new DOMParser().parseFromString(await wbFile.async('text'), 'application/xml');
    for (const s of Array.from(wbDoc.getElementsByTagNameNS('*', 'sheet'))) {
      sheetNames.push(s.getAttribute('name') || `Sheet ${sheetNames.length + 1}`);
    }
  }

  const sheetFiles = Object.keys(zip.files)
    .filter((k) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort((a, b) => {
      const na = Number(a.match(/\d+/)?.[0] ?? 0);
      const nb = Number(b.match(/\d+/)?.[0] ?? 0);
      return na - nb;
    });

  if (sheetFiles.length === 0) throw new Error('Invalid XLSX: no worksheets found');

  const result: XlsxSheetData[] = [];
  for (let idx = 0; idx < sheetFiles.length; idx++) {
    const xml = await zip.file(sheetFiles[idx])!.async('text');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const rows: string[][] = [];

    for (const rowEl of Array.from(doc.getElementsByTagNameNS('*', 'row'))) {
      const cells: string[] = [];
      for (const cEl of Array.from(rowEl.getElementsByTagNameNS('*', 'c'))) {
        const ref = cEl.getAttribute('r') || '';
        const colIdx = ref ? colRefToIndex(ref) : cells.length;
        const type = cEl.getAttribute('t') || '';
        let val = '';
        if (type === 'inlineStr') {
          val = cEl.getElementsByTagNameNS('*', 't')[0]?.textContent ?? '';
        } else {
          const vText = cEl.getElementsByTagNameNS('*', 'v')[0]?.textContent ?? '';
          if (type === 's') {
            val = sharedStrings[Number(vText)] ?? vText;
          } else {
            val = vText;
          }
        }
        while (cells.length <= colIdx) cells.push('');
        cells[colIdx] = val;
      }
      if (cells.some((c) => c.length > 0)) rows.push(cells);
    }

    result.push({
      name: sheetNames[idx] || `Sheet ${idx + 1}`,
      rows,
    });
  }

  return result;
}

export interface PptxSlideData {
  slideNum: number;
  title: string;
  lines: string[];
}

/**
 * Parses a local .pptx archive's ppt/slides/slide*.xml in numerical order.
 */
export async function parsePptxToSlides(bytes: ArrayBuffer): Promise<PptxSlideData[]> {
  const zip = await JSZip.loadAsync(bytes);
  const slidePaths = Object.keys(zip.files)
    .filter((k) => /^ppt\/slides\/slide\d+\.xml$/i.test(k))
    .sort((a, b) => Number(a.match(/\d+/)?.[0] ?? 0) - Number(b.match(/\d+/)?.[0] ?? 0));

  if (slidePaths.length === 0) throw new Error('Invalid PPTX: no slides found');

  const slides: PptxSlideData[] = [];
  for (let i = 0; i < slidePaths.length; i++) {
    const xml = await zip.file(slidePaths[i])!.async('text');
    const doc = new DOMParser().parseFromString(xml, 'application/xml');
    const paras: string[] = [];
    for (const p of Array.from(doc.getElementsByTagNameNS('*', 'p'))) {
      const text = Array.from(p.getElementsByTagNameNS('*', 't'))
        .map((t) => t.textContent ?? '')
        .join('')
        .trim();
      if (text) paras.push(text);
    }
    slides.push({
      slideNum: i + 1,
      title: paras[0] || `Slide ${i + 1}`,
      lines: paras.slice(1),
    });
  }
  return slides;
}

export async function compileBlocksToPdf(blocks: OfficeBlock[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  let page = doc.addPage([595.28, 841.89]);
  let y = 786;
  const left = 52;
  const ink = rgb(0.06, 0.07, 0.09);
  const muted = rgb(0.28, 0.3, 0.35);

  const ensureSpace = (needed: number) => {
    if (y - needed < 52) {
      page = doc.addPage([595.28, 841.89]);
      y = 786;
    }
  };

  for (const b of blocks) {
    if (b.kind === 'h1' && b.text) {
      ensureSpace(34);
      y -= 6;
      for (const l of wrapChars(b.text, 52)) {
        ensureSpace(24);
        await drawTextLineSafe(doc, page, l, { x: left, y, size: 17, font: bold, isBold: true, colorRgb: ink, cssColor: '#0f1217' });
        y -= 22;
      }
      y -= 4;
    } else if (b.kind === 'h2' && b.text) {
      ensureSpace(26);
      y -= 4;
      for (const l of wrapChars(b.text, 66)) {
        ensureSpace(19);
        await drawTextLineSafe(doc, page, l, { x: left, y, size: 13.5, font: bold, isBold: true, colorRgb: ink, cssColor: '#0f1217' });
        y -= 18;
      }
    } else if (b.kind === 'p' && b.text) {
      for (const l of wrapChars(b.text, 84)) {
        ensureSpace(16);
        await drawTextLineSafe(doc, page, l, { x: left, y, size: 10.5, font: regular, colorRgb: muted, cssColor: '#474c59' });
        y -= 15;
      }
      y -= 4;
    } else if (b.kind === 'table' && b.rows) {
      const maxCols = b.rows.reduce((m, r) => Math.max(m, r.length), 1);
      const colW = Math.min(180, (595.28 - left * 2) / Math.max(1, maxCols));
      for (let ri = 0; ri < b.rows.length; ri++) {
        ensureSpace(20);
        const row = b.rows[ri];
        for (let ci = 0; ci < Math.min(maxCols, 6); ci++) {
          const val = (row[ci] ?? '').slice(0, 28);
          page.drawRectangle({
            x: left + ci * colW,
            y: y - 4,
            width: colW,
            height: 18,
            borderColor: rgb(0.84, 0.85, 0.88),
            borderWidth: 0.6,
            color: ri === 0 ? rgb(0.95, 0.96, 0.98) : undefined,
          });
          await drawTextLineSafe(doc, page, val, {
            x: left + ci * colW + 4,
            y: y + 1,
            size: 8.5,
            font: ri === 0 ? bold : regular,
            isBold: ri === 0,
            colorRgb: ink,
            cssColor: '#0f1217',
          });
        }
        y -= 18;
      }
      y -= 8;
    }
  }

  return doc.save();
}

export async function compileSheetsToPdf(sheets: XlsxSheetData[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  // Landscape A4 for cleaner spreadsheet columns
  const W = 841.89;
  const H = 595.28;
  const left = 40;

  for (const sheet of sheets) {
    let page = doc.addPage([W, H]);
    let y = H - 48;
    await drawTextLineSafe(doc, page, sheet.name, {
      x: left,
      y,
      size: 14,
      font: bold,
      isBold: true,
      colorRgb: rgb(0.08, 0.1, 0.14),
      cssColor: '#141923',
    });
    y -= 24;

    const maxCols = Math.min(8, sheet.rows.reduce((m, r) => Math.max(m, r.length), 1));
    const colW = (W - left * 2) / Math.max(1, maxCols);

    for (let ri = 0; ri < sheet.rows.length; ri++) {
      if (y < 42) {
        page = doc.addPage([W, H]);
        y = H - 48;
      }
      const row = sheet.rows[ri];
      for (let ci = 0; ci < maxCols; ci++) {
        const text = (row[ci] ?? '').slice(0, 26);
        page.drawRectangle({
          x: left + ci * colW,
          y: y - 4,
          width: colW,
          height: 18,
          borderColor: rgb(0.84, 0.85, 0.88),
          borderWidth: 0.5,
          color: ri === 0 ? rgb(0.94, 0.96, 1) : undefined,
        });
        await drawTextLineSafe(doc, page, text, {
          x: left + ci * colW + 4,
          y: y + 1,
          size: 8.5,
          font: ri === 0 ? bold : regular,
          isBold: ri === 0,
          colorRgb: rgb(0.08, 0.09, 0.12),
          cssColor: '#14171f',
        });
      }
      y -= 18;
    }
  }

  return doc.save();
}

export async function compileSlidesToPdf(slides: PptxSlideData[]): Promise<Uint8Array> {
  const doc = await PDFDocument.create();
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);

  const W = 960;
  const H = 540;

  for (const s of slides) {
    const page = doc.addPage([W, H]);
    page.drawRectangle({ x: 0, y: 0, width: W, height: H, color: rgb(0.985, 0.985, 0.99) });
    page.drawRectangle({ x: 0, y: H - 10, width: W, height: 10, color: rgb(0.15, 0.39, 0.92) });

    let y = H - 72;
    for (const l of wrapChars(s.title, 46)) {
      await drawTextLineSafe(doc, page, l, {
        x: 56,
        y,
        size: 24,
        font: bold,
        isBold: true,
        colorRgb: rgb(0.04, 0.05, 0.08),
        cssColor: '#0a0d14',
      });
      y -= 30;
    }
    y -= 14;
    for (const line of s.lines.slice(0, 14)) {
      if (y < 48) break;
      for (const wrapped of wrapChars(line, 72)) {
        if (y < 48) break;
        await drawTextLineSafe(doc, page, `• ${wrapped}`, {
          x: 64,
          y,
          size: 15,
          font: regular,
          colorRgb: rgb(0.22, 0.24, 0.29),
          cssColor: '#383d4a',
        });
        y -= 22;
      }
      y -= 4;
    }
    page.drawText(`Slide ${s.slideNum}`, { x: W - 92, y: 20, size: 10, font: regular, color: rgb(0.45, 0.47, 0.52) });
  }

  return doc.save();
}

/**
 * Generates a valid OOXML Word (.docx) file from extracted PDF paragraphs.
 */
export async function buildDocxBlob(pages: Array<{ page: number; paragraphs: string[] }>): Promise<Blob> {
  const zip = new JSZip();

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>`,
  );

  const parasXml: string[] = [];
  for (let i = 0; i < pages.length; i++) {
    if (i > 0) {
      parasXml.push('<w:p><w:r><w:br w:type="page"/></w:r></w:p>');
    }
    for (const line of pages[i].paragraphs) {
      parasXml.push(`<w:p><w:r><w:t xml:space="preserve">${xmlEscape(line)}</w:t></w:r></w:p>`);
    }
  }

  zip.file(
    'word/document.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${parasXml.join('\n    ')}
    <w:sectPr/>
  </w:body>
</w:document>`,
  );

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
}

function colIndexToLetters(idx: number): string {
  let n = idx + 1;
  let out = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    out = String.fromCharCode(65 + rem) + out;
    n = Math.floor((n - 1) / 26);
  }
  return out;
}

/**
 * Generates a valid multi-sheet OOXML Excel (.xlsx) workbook using inlineStr cells.
 */
export async function buildXlsxBlob(sheets: XlsxSheetData[]): Promise<Blob> {
  const zip = new JSZip();

  const sheetOverrides = sheets
    .map(
      (_, i) =>
        `  <Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`,
    )
    .join('\n');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
${sheetOverrides}
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
</Relationships>`,
  );

  const wbRels = sheets
    .map(
      (_, i) =>
        `  <Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`,
    )
    .join('\n');

  zip.file(
    'xl/_rels/workbook.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${wbRels}
</Relationships>`,
  );

  const wbSheets = sheets
    .map(
      (s, i) =>
        `    <sheet name="${xmlEscape(s.name.slice(0, 31) || `Sheet${i + 1}`)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`,
    )
    .join('\n');

  zip.file(
    'xl/workbook.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
  <sheets>
${wbSheets}
  </sheets>
</workbook>`,
  );

  sheets.forEach((sheet, si) => {
    const rowsXml = sheet.rows
      .map((row, ri) => {
        const rNum = ri + 1;
        const cellsXml = row
          .map((cell, ci) => {
            const ref = `${colIndexToLetters(ci)}${rNum}`;
            return `<c r="${ref}" t="inlineStr"><is><t>${xmlEscape(cell)}</t></is></c>`;
          })
          .join('');
        return `    <row r="${rNum}">${cellsXml}</row>`;
      })
      .join('\n');

    zip.file(
      `xl/worksheets/sheet${si + 1}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
  <sheetData>
${rowsXml}
  </sheetData>
</worksheet>`,
    );
  });

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
}

/**
 * Generates a valid OOXML PowerPoint (.pptx) deck where each PDF page renders cleanly
 * inside slide image + native slide dimensions.
 */
export async function buildPptxBlob(
  slides: Array<{ jpgBytes: Uint8Array; width: number; height: number }>,
): Promise<Blob> {
  const zip = new JSZip();

  const slideOverrides = slides
    .map(
      (_, i) =>
        `  <Override PartName="/ppt/slides/slide${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>`,
    )
    .join('\n');

  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Default Extension="jpg" ContentType="image/jpeg"/>
  <Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>
${slideOverrides}
</Types>`,
  );

  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="ppt/presentation.xml"/>
</Relationships>`,
  );

  const slideIds = slides
    .map((_, i) => `    <p:sldId id="${256 + i}" r:id="rId${i + 1}"/>`)
    .join('\n');

  const slideW = 9144000; // 10 in widescreen
  const slideH = 6858000; // 7.5 in
  zip.file(
    'ppt/presentation.xml',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:presentation xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:sldIdLst>
${slideIds}
  </p:sldIdLst>
  <p:sldSz cx="${slideW}" cy="${slideH}" type="screen4x3"/>
  <p:notesSz cx="${slideH}" cy="${slideW}"/>
</p:presentation>`,
  );

  const presRels = slides
    .map(
      (_, i) =>
        `  <Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide${i + 1}.xml"/>`,
    )
    .join('\n');

  zip.file(
    'ppt/_rels/presentation.xml.rels',
    `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
${presRels}
</Relationships>`,
  );

  slides.forEach((s, i) => {
    const num = i + 1;
    zip.file(`ppt/media/image${num}.jpg`, s.jpgBytes);
    zip.file(
      `ppt/slides/_rels/slide${num}.xml.rels`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image${num}.jpg"/>
</Relationships>`,
    );

    const ratio = Math.min(slideW / Math.max(1, s.width), slideH / Math.max(1, s.height));
    const cx = Math.round(s.width * ratio);
    const cy = Math.round(s.height * ratio);
    const x = Math.round((slideW - cx) / 2);
    const y = Math.round((slideH - cy) / 2);

    zip.file(
      `ppt/slides/slide${num}.xml`,
      `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:slide xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr>
      <p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>
      <p:pic>
        <p:nvPicPr><p:cNvPr id="2" name="Slide ${num}"/><p:cNvPicPr/><p:nvPr/></p:nvPicPr>
        <p:blipFill><a:blip r:embed="rId1"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>
        <p:spPr><a:xfrm><a:off x="${x}" y="${y}"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr>
      </p:pic>
    </p:spTree>
  </p:cSld>
</p:slide>`,
    );
  });

  return zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  });
}

/**
 * Pure TypeScript frequency-based extractive summarizer that scores sentences by
 * non-stopword term salience and returns top points in reading order.
 */
export function summarizeTextOffline(rawText: string, maxBullets = 6): {
  summary: string[];
  topKeywords: string[];
  wordCount: number;
} {
  const stopWords = new Set([
    'the', 'is', 'at', 'which', 'on', 'and', 'a', 'an', 'of', 'to', 'in', 'for', 'with',
    'that', 'this', 'it', 'as', 'are', 'was', 'were', 'be', 'by', 'or', 'from', 'but',
    'not', 'have', 'has', 'had', 'can', 'will', 'would', 'they', 'we', 'you', 'our', 'your',
  ]);
  const sentences = rawText
    .replace(/[ \t]+/g, ' ')
    .split(/(?<=[.!?])\s+|\r?\n+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 16);

  const freq = new Map<string, number>();
  const allWords = rawText.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [];
  for (const w of allWords) {
    if (w.length < 3 || stopWords.has(w)) continue;
    freq.set(w, (freq.get(w) ?? 0) + 1);
  }

  const topKeywords = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([w]) => w);

  if (sentences.length <= maxBullets) {
    return { summary: sentences, topKeywords, wordCount: allWords.length };
  }

  const scored = sentences.map((sentence, index) => {
    const words = sentence.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [];
    const score =
      words.reduce((sum, w) => sum + (w.length < 3 || stopWords.has(w) ? 0 : (freq.get(w) ?? 0)), 0) /
      Math.max(4, Math.sqrt(words.length));
    return { sentence, index, score };
  });

  const picked = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, maxBullets)
    .sort((a, b) => a.index - b.index)
    .map((x) => x.sentence);

  return { summary: picked, topKeywords, wordCount: allWords.length };
}
