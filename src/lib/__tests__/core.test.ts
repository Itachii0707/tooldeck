import { describe, expect, it } from 'vitest';
import {
  convertCases,
  csvToJson,
  decodeBase64Utf8,
  decodeJwt,
  encodeBase64Utf8,
  jsonToCsv,
  jsonToYaml,
  parseBigIntBase,
  yamlToJson,
} from '../codecs';
import { aesGcmDecrypt, aesGcmEncrypt, generatePassword, generateUlid, generateUuidV4, md5Text } from '../crypto';
import { contrastRatio, hexToRgb, hslToRgb, rgbToHex, rgbToHsl } from '../color';
import { getNextCronRuns, parseCronExpression } from '../cron';
import { detectDroppedFile, detectPastedText } from '../drop-router';
import { matchesFileAccept } from '../file-accept';
import { parsePageRanges } from '../format';
import { jsonToTypeScript } from '../json-to-ts';
import { detectFileSignature, formatHexDump } from '../magic-bytes';
import { filterTools } from '../search';
import { formatSql, minifySql } from '../sql-format';
import { optimizeSvg, svgToReactJsx } from '../svg-optimize';
import { analyzeText, computeLineDiff, markdownToHtml } from '../text-diff';
import { getToolCopy, LOCALE_INFO, loadLocale, SUPPORTED_LOCALES } from '../../i18n';
import { encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';
import { encodeAnimatedGif } from '../gif-encoder';
import { CALC_CATALOG } from '../../tools/catalog/calcCatalog';
import {
  buildDocxBlob,
  buildPptxBlob,
  buildXlsxBlob,
  compileBlocksToPdf,
  compileSheetsToPdf,
  summarizeTextOffline,
} from '../office-codec';
import { CATEGORIES, TOOLS } from '../../tools/registry';

describe('codecs', () => {
  it('roundtrips UTF-8 Base64 including CJK and emoji', () => {
    const sample = 'ToolDeck 多语言本地工具 🚀';
    expect(decodeBase64Utf8(encodeBase64Utf8(sample))).toBe(sample);
    expect(decodeBase64Utf8(encodeBase64Utf8(sample, true))).toBe(sample);
  });

  it('decodes JWT header and payload', () => {
    const token =
      'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjMiLCJuYW1lIjoiVG9vbERlY2sifQ.sig';
    const decoded = decodeJwt(token);
    expect(decoded.header.alg).toBe('HS256');
    expect(decoded.payload.name).toBe('ToolDeck');
  });

  it('converts CSV <-> JSON with quoted commas', () => {
    const csv = 'name,note\nAlice,"hello, world"\nBob,simple';
    const json = csvToJson(csv);
    expect(json).toEqual([
      { name: 'Alice', note: 'hello, world' },
      { name: 'Bob', note: 'simple' },
    ]);
    expect(jsonToCsv(json)).toBe(csv);
  });

  it('converts YAML <-> JSON cleanly', () => {
    const yaml = 'app:\n  name: ToolDeck\n  local: true\nlocales:\n  - en\n  - zh-CN';
    const obj = yamlToJson(yaml);
    expect(obj).toEqual({ app: { name: 'ToolDeck', local: true }, locales: ['en', 'zh-CN'] });
    expect(yamlToJson(jsonToYaml(obj))).toEqual(obj);
  });

  it('parses BigInt across bases and converts identifier cases', () => {
    expect(parseBigIntBase('0xDEAD_BEEF', 16)).toBe(3735928559n);
    expect(parseBigIntBase('0b101010', 2)).toBe(42n);
    const cases = convertCases('tooldeck_multiLang-tool');
    expect(cases.camelCase).toBe('tooldeckMultiLangTool');
    expect(cases.snake_case).toBe('tooldeck_multi_lang_tool');
    expect(cases['kebab-case']).toBe('tooldeck-multi-lang-tool');
  });
});

describe('file type acceptance', () => {
  it('matches MIME wildcards, exact MIME types, and case-insensitive extensions', () => {
    expect(matchesFileAccept(new File([], 'photo.png', { type: 'image/png' }), 'image/*')).toBe(true);
    expect(matchesFileAccept(new File([], 'report.pdf'), 'application/pdf,.pdf')).toBe(true);
    expect(matchesFileAccept(new File([], 'report', { type: 'application/pdf' }), '.pdf,application/pdf')).toBe(true);
    expect(matchesFileAccept(new File([], 'notes.txt', { type: 'text/plain' }), 'application/pdf,.pdf')).toBe(false);
    expect(matchesFileAccept(new File([], 'notes.txt'), '  ')).toBe(true);
  });
});

describe('new ToolDeck engines', () => {
  it('infers TypeScript interfaces from nested JSON', () => {
    const ts = jsonToTypeScript(
      JSON.stringify({
        workspace: 'ToolDeck',
        items: [{ id: 1, tag: 'a' }, { id: 2 }],
      }),
      { rootName: 'AppState' },
    );
    expect(ts).toContain('export interface AppState');
    expect(ts).toContain('workspace: string;');
    expect(ts).toContain('items: Item[];');
    expect(ts).toContain('tag?: string;');
  });

  it('formats and minifies SQL queries while preserving string literals', () => {
    const sql = "select id, name from users where status = 'select from' and active = true;";
    const formatted = formatSql(sql, { indent: 2, uppercaseKeywords: true });
    expect(formatted).toContain('SELECT\n  id,\n  name\nFROM users');
    expect(formatted).toContain("'select from'");
    expect(minifySql(formatted)).toBe("SELECT id,name FROM users WHERE status='select from' AND active=TRUE;");
  });

  it('optimizes SVG markup and converts to React JSX', () => {
    const raw = '<?xml version="1.0"?><!-- comment --><svg viewBox="0 0 10 10"><path stroke-width="2" d="M0 0"/></svg>';
    const res = optimizeSvg(raw);
    expect(res.optimized).toBe('<svg viewBox="0 0 10 10"><path stroke-width="2" d="M0 0"/></svg>');
    expect(res.savedPercent).toBeGreaterThan(20);
    const jsx = svgToReactJsx(res.optimized);
    expect(jsx).toContain('strokeWidth="2"');
    expect(jsx).toContain('{...props}');
  });

  it('routes dropped files and pasted text to matching tools', () => {
    const pdfFile = new File(['%PDF-1.7'], 'report.pdf', { type: 'application/pdf' });
    expect(detectDroppedFile(pdfFile).toolIds[0]).toBe('pdf-split');
    expect(detectPastedText('{"hello": 1}').toolIds).toContain('json-to-ts');
    expect(detectPastedText('SELECT id FROM users').toolIds[0]).toBe('sql-formatter');
    expect(detectPastedText('https://example.com/a?x=1').toolIds[0]).toBe('url-parser');
  });
});

describe('calculator catalog', () => {
  it('computes a non-empty default result for every calculator', () => {
    for (const spec of CALC_CATALOG) {
      const values = Object.fromEntries(spec.fields.map((field) => [field.key, field.defaultValue]));
      const results = spec.compute(values);

      expect(results.length, spec.id).toBeGreaterThan(0);
      expect(
        results.every(
          (result) =>
            result.label.trim() &&
            result.value != null &&
            !/^(?:NaN|[-+]?Infinity|undefined|null)$/i.test(String(result.value).trim()),
        ),
        spec.id,
      ).toBe(true);
    }
  });
});

describe('crypto & ids', () => {
  it('computes RFC 1321 MD5 test vectors', () => {
    expect(md5Text('')).toBe('d41d8cd98f00b204e9800998ecf8427e');
    expect(md5Text('abc')).toBe('900150983cd24fb0d6963f7d28e17f72');
  });

  it('encrypts and decrypts AES-256-GCM payloads', async () => {
    const cipher = await aesGcmEncrypt('绝密文本 / Secret 123', 'strong-pass');
    const plain = await aesGcmDecrypt(cipher, 'strong-pass');
    expect(plain).toBe('绝密文本 / Secret 123');
    await expect(aesGcmDecrypt(cipher, 'wrong-pass')).rejects.toThrow();
  });

  it('generates valid passwords, UUID v4, and ULID', () => {
    const { password, entropyBits } = generatePassword({
      length: 24,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    });
    expect(password).toHaveLength(24);
    expect(entropyBits).toBeGreaterThan(100);
    expect(generateUuidV4()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
    expect(generateUlid()).toHaveLength(26);
  });
});

describe('color, cron, diff, text, ranges & magic bytes', () => {
  it('syncs HEX <-> RGB <-> HSL and calculates WCAG contrast', () => {
    expect(rgbToHex(hslToRgb(rgbToHsl(hexToRgb('#336699')!)))).toBe('#336699');
    const rgb = hexToRgb('#1d4ed8')!;
    const back = hslToRgb(rgbToHsl(rgb));
    expect(Math.abs(back.r - rgb.r)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.g - rgb.g)).toBeLessThanOrEqual(2);
    expect(Math.abs(back.b - rgb.b)).toBeLessThanOrEqual(2);
    expect(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })).toBe(21);
  });

  it('searches tools accent-insensitively across locales', async () => {
    const ids = async (q: string) => (await filterTools(TOOLS, q)).map((t) => t.id);
    expect(await ids('diferencas')).toContain('diff-checker');
    expect(await ids('Diferenças')).toContain('diff-checker');
    expect(await ids('差异')).toContain('diff-checker');
    expect(await ids('typescript')).toContain('json-to-ts');
    expect(await ids('no-such-tool-xyz')).toHaveLength(0);
  });

  it('finds tools from natural-language requests and common synonyms', async () => {
    const ids = async (q: string) => (await filterTools(TOOLS, q)).map((t) => t.id);
    expect(await ids('please make my image smaller')).toContain('batch-image-resize');
    expect(await ids('shrink pdf')).toContain('pdf-compress');
    expect(await ids('convert photo to webp')).toContain('jpg-to-webp');
  });

  it('registers 690+ unique tools across all 12 categories and resolves copy in all 11 locales', async () => {
    expect(SUPPORTED_LOCALES).toEqual(['en', 'zh-CN', 'es', 'fr', 'de', 'pt', 'hi', 'ar', 'ja', 'ko', 'vi']);
    expect(LOCALE_INFO.ar.dir).toBe('rtl');
    expect(CATEGORIES).toHaveLength(12);
    expect(TOOLS.length).toBeGreaterThanOrEqual(690);
    expect(new Set(TOOLS.map((t) => t.id)).size).toBe(TOOLS.length);

    for (const tool of TOOLS) {
      expect(tool.id, `${tool.id} route`).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(tool.keywords.some((keyword) => keyword.trim()), `${tool.id} search keywords`).toBe(true);
      expect(CATEGORIES.some((category) => category.id === tool.category), `${tool.id} category`).toBe(true);
    }

    for (const cat of CATEGORIES) {
      expect(TOOLS.filter((t) => t.category === cat.id).length).toBeGreaterThan(0);
    }

    for (const id of [
      'invoice-pdf-generator',
      'totp-authenticator',
      'ecdsa-keypair-generator',
      'file-aes-encrypt',
      'barcode-generator',
      'mock-data-generator',
      'statistics-calculator',
      'html-css-js-playground',
      'markdown-to-pdf',
      'binaural-beats-synth',
      'image-to-ascii-studio',
      'pdf-compress',
      'pdf-organize',
      'pdf-to-jpg',
      'pdf-edit',
      'pdf-sign',
      'pdf-redact',
      'pdf-compare',
      'image-compressor',
      'photo-editor',
      'smart-background-remover',
      'blur-face-censor',
      'meme-generator',
      'images-to-gif',
      'word-to-pdf',
      'excel-to-pdf',
      'powerpoint-to-pdf',
      'pdf-to-word',
      'pdf-to-excel',
      'pdf-to-powerpoint',
      'pdf-protect',
      'pdf-ocr',
      'pdf-ai-summary',
    ]) {
      expect(TOOLS.some((t) => t.id === id)).toBe(true);
    }

    const docxFile = new File(['PK'], 'draft.docx');
    expect(detectDroppedFile(docxFile).toolIds[0]).toBe('word-to-pdf');

    const gif = encodeAnimatedGif(
      [
        { rgba: new Uint8ClampedArray(4 * 4 * 4).fill(255), width: 4, height: 4, delayMs: 100 },
        { rgba: new Uint8ClampedArray(4 * 4 * 4).fill(10), width: 4, height: 4, delayMs: 100 },
      ],
      4,
      4,
    );
    expect(String.fromCharCode(...gif.slice(0, 6))).toBe('GIF89a');
    expect(gif[gif.length - 1]).toBe(0x3b);

    const english = await loadLocale('en');
    for (const code of SUPPORTED_LOCALES) {
      const pack = await loadLocale(code);
      expect(LOCALE_INFO[code]).toMatchObject({
        label: pack.meta.label,
        shortLabel: pack.meta.shortLabel,
        htmlLang: pack.meta.htmlLang,
        dir: pack.meta.dir,
      });
      expect(pack.meta.label.length).toBeGreaterThan(0);
      if (code !== 'en') {
        expect(pack.home.dropTitle).not.toBe(english.home.dropTitle);
      }
      for (const cat of CATEGORIES) {
        expect(pack.categories[cat.id]?.name.length).toBeGreaterThan(0);
        expect(pack.categories[cat.id]?.description.length).toBeGreaterThan(0);
      }
      for (const tool of TOOLS) {
        const copy = getToolCopy(pack, tool);
        expect(copy.title.length).toBeGreaterThan(0);
        expect(copy.summary.length).toBeGreaterThan(0);
        expect(copy.description.length).toBeGreaterThan(0);
      }
    }

    expect((await filterTools(TOOLS, 'compound interest')).map((t) => t.id)).toContain('compound-interest');
    expect((await filterTools(TOOLS, 'png to jpg')).map((t) => t.id)).toContain('png-to-jpg');
  });

  it('compiles PDFs, OOXML archives, offline summaries, and RC4 encrypted PDFs', async () => {
    const blocksPdf = await compileBlocksToPdf([
      { kind: 'h1', text: 'Quarterly Review' },
      { kind: 'p', text: 'Local client-side PDF generation via OOXML.' },
    ]);
    expect(String.fromCharCode(...blocksPdf.slice(0, 5))).toBe('%PDF-');

    const sheetsPdf = await compileSheetsToPdf([
      { name: 'Summary', rows: [['Metric', 'Value'], ['Tools', '691']] },
    ]);
    expect(String.fromCharCode(...sheetsPdf.slice(0, 5))).toBe('%PDF-');

    const encrypted = await encryptPDF(blocksPdf, 'secret123', { allowPrinting: true });
    const encHeader = String.fromCharCode(...encrypted.slice(0, 5));
    expect(encHeader).toBe('%PDF-');
    expect(new TextDecoder('latin1').decode(encrypted)).toContain('/Encrypt');

    const docxBlob = await buildDocxBlob([{ page: 1, paragraphs: ['Hello Word OOXML'] }]);
    expect(docxBlob.size).toBeGreaterThan(200);
    const xlsxBlob = await buildXlsxBlob([{ name: 'Sheet1', rows: [['A', 'B'], ['1', '2']] }]);
    expect(xlsxBlob.size).toBeGreaterThan(200);
    const pptxBlob = await buildPptxBlob([{ jpgBytes: new Uint8Array([0xff, 0xd8, 0xff]), width: 800, height: 600 }]);
    expect(pptxBlob.size).toBeGreaterThan(200);

    const summary = summarizeTextOffline(
      'ToolDeck runs everything locally in the browser. Zero server uploads keep user documents completely private. Users can merge, compress, sign, and encrypt PDF files directly on device.',
      2,
    );
    expect(summary.summary).toHaveLength(2);
    expect(summary.topKeywords.length).toBeGreaterThan(2);

    const bulletSummary = summarizeTextOffline(
      '• Zero server uploads across all PDF utilities\n• Encrypted password handling via RC4 PDF security\n• Local OOXML generation with JSZip',
      2,
    );
    expect(bulletSummary.summary).toHaveLength(2);
    expect(bulletSummary.topKeywords[0]).toBe('pdf');
  });

  it('parses cron expressions and computes upcoming runs', () => {
    const parsed = parseCronExpression('0 9 * * 1-5');
    expect(parsed.hours.has(9)).toBe(true);
    const runs = getNextCronRuns('*/15 * * * *', 4, new Date(2026, 0, 1, 0, 0, 0));
    expect(runs).toHaveLength(4);
    expect(runs[0].getMinutes()).toBe(15);
  });

  it('computes line diffs, text stats, markdown, page ranges and magic headers', () => {
    const diff = computeLineDiff('a\nb\nc', 'a\nx\nc');
    expect(diff.filter((d) => d.type === 'remove')).toHaveLength(1);
    expect(diff.filter((d) => d.type === 'add')).toHaveLength(1);

    const stats = analyzeText('你好世界 hello world');
    expect(stats.cjkChars).toBe(4);
    expect(stats.latinWords).toBe(2);

    expect(markdownToHtml('# Title\n\n**Bold**')).toContain('<h1>Title</h1>');
    expect(parsePageRanges('1-3, 5', 10)).toEqual([0, 1, 2, 4]);

    const pngHeader = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    expect(detectFileSignature(pngHeader)?.mime).toBe('image/png');
    expect(formatHexDump(pngHeader)).toContain('89 50 4e 47');
  });
});
