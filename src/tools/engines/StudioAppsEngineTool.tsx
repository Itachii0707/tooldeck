import { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Download, Mic, Play, RefreshCw, Shield, Square } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { useI18n } from '../../i18n';
import { downloadBlob, downloadText, formatBytes } from '../../lib/format';
import { STUDIO_CATALOG } from '../catalog/studioCatalog';

// --- Code 128B minimal compliant encoder (codes 32-126) ---
const CODE128_PATTERNS: string[] = [
  '11011001100','11001101100','11001100110','10010011000','10010001100','10001001100','10011001000','10011000100',
  '10001100100','11001001000','11001000100','11000100100','10110011100','10011011100','10011001110','10111001100',
  '10011101100','10011100110','11001110010','11001011100','11001001110','11011100100','11001110100','11101101110',
  '11101001100','11100101100','11100100110','11101100100','11100110100','11100110010','11011011000','11011000110',
  '11000110110','10100011000','10001011000','10001000110','10110001000','10001101000','10001100010','11010001000',
  '11000101000','11000100010','10110111000','10110001110','10001101110','10111011000','10111000110','10001110110',
  '11101110110','11010001110','11000101110','11011101000','11011100010','11011101110','11101011000','11101000110',
  '11100010110','11101101000','11101100010','11100011010','11101111010','11001000010','11110001010','10100110000',
  '10100001100','10010110000','10010000110','10000101100','10000100110','10110010000','10110000100','10011010000',
  '10011000010','10000110100','10000110010','11000010010','11001010000','11110111010','11000010100','10001111010',
  '10100111100','10010111100','10010011110','10111100100','10011110100','10011110010','11110100100','11110010100',
  '11110010010','11011011110','11011110110','11110110110','10101111000','10100011110','10001011110','10111101000',
  '10111100010','11110101000','11110100010','10111011110','10111101110','11101011110','11110101110','11010000100',
  '11010010000','11010011100',
];
const CODE128_STOP = '1100011101011';

function encodeCode128B(text: string): string {
  const safe = text.replace(/[^\x20-\x7E]/g, '') || 'TOOLDECK';
  const codes = [104];
  let checksum = 104;
  for (let i = 0; i < safe.length; i++) {
    const val = safe.charCodeAt(i) - 32;
    codes.push(val);
    checksum += val * (i + 1);
  }
  codes.push(checksum % 103);
  return codes.map((c) => CODE128_PATTERNS[c]).join('') + CODE128_STOP;
}

// --- Safe Recursive-Descent Math Evaluator (no eval) ---
function evaluateMath(expr: string): number {
  const src = expr.replace(/\s+/g, '');
  let pos = 0;
  const peek = () => src[pos] ?? '';
  const consume = () => src[pos++] ?? '';

  const parseExpr = (): number => {
    let left = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const right = parseTerm();
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };
  const parseTerm = (): number => {
    let left = parsePow();
    while (peek() === '*' || peek() === '/' || peek() === '%') {
      const op = consume();
      const right = parsePow();
      left = op === '*' ? left * right : op === '/' ? left / right : left % right;
    }
    return left;
  };
  const parsePow = (): number => {
    const base = parseUnary();
    if (peek() === '^') {
      consume();
      return Math.pow(base, parsePow());
    }
    return base;
  };
  const parseUnary = (): number => {
    if (peek() === '-') { consume(); return -parseUnary(); }
    if (peek() === '+') { consume(); return parseUnary(); }
    return parsePrimary();
  };
  const parsePrimary = (): number => {
    if (peek() === '(') {
      consume();
      const v = parseExpr();
      if (consume() !== ')') throw new Error('Missing closing parenthesis');
      return v;
    }
    if (/[a-zA-Z]/.test(peek())) {
      let ident = '';
      while (/[a-zA-Z0-9]/.test(peek())) ident += consume();
      const lower = ident.toLowerCase();
      if (lower === 'pi') return Math.PI;
      if (lower === 'e') return Math.E;
      if (consume() !== '(') throw new Error(`Unknown symbol: ${ident}`);
      const arg = parseExpr();
      if (consume() !== ')') throw new Error(`Missing ) for ${ident}`);
      const fnMap: Record<string, (x: number) => number> = {
        sin: Math.sin, cos: Math.cos, tan: Math.tan,
        asin: Math.asin, acos: Math.acos, atan: Math.atan,
        sqrt: Math.sqrt, abs: Math.abs, log: Math.log10,
        ln: Math.log, ceil: Math.ceil, floor: Math.floor, round: Math.round,
      };
      const fn = fnMap[lower];
      if (!fn) throw new Error(`Unknown function: ${ident}`);
      return fn(arg);
    }
    let numStr = '';
    while (/[0-9.]/.test(peek())) numStr += consume();
    if (!numStr) throw new Error(`Unexpected token near "${src.slice(pos, pos + 8)}"`);
    return Number(numStr);
  };

  if (!src) return 0;
  const val = parseExpr();
  if (pos < src.length) throw new Error(`Unexpected trailing character "${src[pos]}"`);
  return val;
}

// --- Base32 decode + RFC 6238 TOTP ---
function decodeBase32(str: string): Uint8Array {
  const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const clean = str.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const ch of clean) {
    val = (val << 5) | alpha.indexOf(ch);
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

async function computeTotp(secretBase32: string, stepSec = 30): Promise<{ code: string; remaining: number }> {
  const nowSec = Math.floor(Date.now() / 1000);
  const remaining = stepSec - (nowSec % stepSec);
  const counter = Math.floor(nowSec / stepSec);
  const msg = new Uint8Array(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    msg[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }
  const keyBytes = decodeBase32(secretBase32);
  if (keyBytes.length === 0) return { code: '000000', remaining };
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    new Uint8Array(keyBytes).buffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const hmac = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, msg.buffer));
  const offset = hmac[hmac.length - 1] & 0x0f;
  const bin =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);
  return { code: String(bin % 1_000_000).padStart(6, '0'), remaining };
}

function arrayBufferToPem(buf: ArrayBuffer, label: string): string {
  const bytes = new Uint8Array(buf);
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  const b64 = btoa(bin).match(/.{1,64}/g)?.join('\n') ?? '';
  return `-----BEGIN ${label}-----\n${b64}\n-----END ${label}-----`;
}

export default function StudioAppsEngineTool({ toolId }: { toolId?: string }) {
  const { pick } = useI18n();
  const spec = useMemo(
    () => STUDIO_CATALOG.find((s) => s.id === toolId) ?? STUDIO_CATALOG[0],
    [toolId],
  );

  switch (spec.id) {
    case 'keyboard-tester':
      return <KeyboardTester />;
    case 'browser-info':
      return <BrowserInfo />;
    case 'html-css-js-playground':
      return <HtmlPlayground />;
    case 'code-to-image':
      return <CodeToImageStudio />;
    case 'mock-data-generator':
      return <MockDataStudio />;
    case 'statistics-calculator':
      return <StatsCalculator />;
    case 'csv-chart-visualizer':
      return <CsvChartVisualizer />;
    case 'totp-authenticator':
      return <TotpStudio />;
    case 'ecdsa-keypair-generator':
      return <KeypairStudio />;
    case 'file-aes-encrypt':
      return <FileAesStudio />;
    case 'pii-text-redactor':
      return <PiiRedactorStudio />;
    case 'barcode-generator':
      return <BarcodeStudio />;
    case 'wifi-qr-builder':
    case 'vcard-qr-builder':
      return <StructuredQrStudio mode={spec.id} />;
    case 'scientific-calculator':
      return <ScientificCalcStudio />;
    case 'stopwatch-lap-timer':
      return <StopwatchTimerStudio />;
    case 'voice-audio-recorder':
      return <VoiceRecorderStudio />;
    case 'image-to-ascii-studio':
      return <ImageToAsciiStudio />;
    default:
      return <div className="text-sm text-[var(--muted)]">{pick('工具已就绪', 'Tool ready')}</div>;
  }
}

function KeyboardTester() {
  const [events, setEvents] = useState<Array<{ key: string; code: string; keyCode: number; mods: string }>>([]);
  const [last, setLast] = useState<{ key: string; code: string; keyCode: number; location: number } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.tagName === 'TEXTAREA') return;
      const mods = [
        e.ctrlKey ? 'Ctrl' : '',
        e.shiftKey ? 'Shift' : '',
        e.altKey ? 'Alt' : '',
        e.metaKey ? 'Meta' : '',
      ].filter(Boolean).join('+') || 'None';
      setLast({ key: e.key === ' ' ? 'Space' : e.key, code: e.code, keyCode: e.keyCode, location: e.location });
      setEvents((prev) => [{ key: e.key === ' ' ? 'Space' : e.key, code: e.code, keyCode: e.keyCode, mods }, ...prev].slice(0, 14));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="td-card-flat p-4 text-center">
          <div className="td-label">e.key</div>
          <div className="mt-1 font-mono text-2xl font-bold text-[var(--ink)]">{last?.key ?? 'Press any key'}</div>
        </div>
        <div className="td-card-flat p-4 text-center">
          <div className="td-label">e.code</div>
          <div className="mt-1 font-mono text-lg font-semibold text-[var(--brand)]">{last?.code ?? '—'}</div>
        </div>
        <div className="td-card-flat p-4 text-center">
          <div className="td-label">e.keyCode</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--ink)]">{last?.keyCode ?? '—'}</div>
        </div>
        <div className="td-card-flat p-4 text-center">
          <div className="td-label">location</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--ink)]">{last?.location ?? '—'}</div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {events.map((ev, idx) => (
          <span key={`${ev.code}-${idx}`} className="td-badge">
            <span>{ev.key}</span>
            <span className="text-[var(--muted)]">({ev.code} · {ev.mods})</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function BrowserInfo() {
  const [info, setInfo] = useState<Record<string, string | number | boolean>>({});

  useEffect(() => {
    const refresh = () => {
      setInfo({
        viewport: `${window.innerWidth} × ${window.innerHeight} px`,
        screen: `${window.screen.width} × ${window.screen.height} px`,
        devicePixelRatio: window.devicePixelRatio,
        colorDepth: `${window.screen.colorDepth}-bit`,
        language: navigator.language,
        languages: navigator.languages.join(', '),
        platform: navigator.platform,
        cpuThreads: navigator.hardwareConcurrency || 'n/a',
        online: navigator.onLine,
        webCrypto: Boolean(window.crypto?.subtle),
        serviceWorker: 'serviceWorker' in navigator,
        userAgent: navigator.userAgent,
      });
    };
    refresh();
    window.addEventListener('resize', refresh);
    return () => window.removeEventListener('resize', refresh);
  }, []);

  const jsonText = JSON.stringify(info, null, 2);

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <CopyButton text={jsonText} />
      </div>
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {Object.entries(info).map(([k, v]) => (
          <div key={k} className="rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-3">
            <div className="td-label">{k}</div>
            <div className="mt-1 break-all font-mono text-xs font-semibold text-[var(--ink)]">{String(v)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function HtmlPlayground() {
  const [html, setHtml] = useState('<div class="card">\n  <h2>Live Sandbox</h2>\n  <p id="msg">Runs locally in an isolated iframe.</p>\n  <button id="btn">Click me</button>\n</div>');
  const [css, setCss] = useState('body { font-family: system-ui; padding: 24px; background: #fafafa; color: #09090b; }\n.card { background: #fff; border: 1px solid #e4e4e7; border-radius: 12px; padding: 20px; }\nbutton { background: #2563eb; color: #fff; border: 0; border-radius: 8px; padding: 8px 14px; cursor: pointer; }');
  const [js, setJs] = useState('let count = 0;\ndocument.getElementById("btn").onclick = () => {\n  count++;\n  document.getElementById("msg").textContent = "Clicked " + count + " times!";\n};');

  const srcDoc = useMemo(
    () => `<!doctype html><html><head><style>${css}</style></head><body>${html}<script>${js}<\/script></body></html>`,
    [html, css, js],
  );

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        <div>
          <label className="td-label mb-1 block">HTML</label>
          <textarea rows={5} value={html} onChange={(e) => setHtml(e.target.value)} className="td-textarea" />
        </div>
        <div>
          <label className="td-label mb-1 block">CSS</label>
          <textarea rows={4} value={css} onChange={(e) => setCss(e.target.value)} className="td-textarea" />
        </div>
        <div>
          <label className="td-label mb-1 block">JavaScript</label>
          <textarea rows={4} value={js} onChange={(e) => setJs(e.target.value)} className="td-textarea" />
        </div>
      </div>
      <div className="flex flex-col space-y-1.5">
        <span className="td-label">Sandboxed Preview</span>
        <iframe
          title="HTML Playground Output"
          sandbox="allow-scripts"
          srcDoc={srcDoc}
          className="min-h-[340px] w-full flex-1 rounded-xl border border-[var(--edge)] bg-white"
        />
      </div>
    </div>
  );
}

function CodeToImageStudio() {
  const [code, setCode] = useState(`export function greet(name: string) {\n  return \`Hello, \${name} — zero uploads!\`;\n}`);
  const [title, setTitle] = useState('greet.ts');
  const [darkBg, setDarkBg] = useState(true);
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    const lines = code.split(/\r?\n/);
    const scale = 2;
    const width = 760;
    const lineHeight = 24;
    const height = Math.max(220, 120 + lines.length * lineHeight);
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(scale, scale);

    ctx.fillStyle = '#2563eb';
    ctx.fillRect(0, 0, width, height);

    const pad = 36;
    const cardW = width - pad * 2;
    const cardH = height - pad * 2;
    ctx.fillStyle = darkBg ? '#09090b' : '#ffffff';
    ctx.beginPath();
    ctx.roundRect(pad, pad, cardW, cardH, 12);
    ctx.fill();

    // Traffic lights + filename
    const dots = ['#ef4444', '#f59e0b', '#10b981'];
    dots.forEach((c, idx) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(pad + 22 + idx * 18, pad + 22, 5.5, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = darkBg ? '#a1a1aa' : '#52525b';
    ctx.font = '600 12px Inter, sans-serif';
    ctx.fillText(title, pad + 88, pad + 26);

    ctx.font = '500 13.5px "JetBrains Mono", monospace';
    lines.forEach((line, idx) => {
      const y = pad + 62 + idx * lineHeight;
      ctx.fillStyle = darkBg ? '#52525b' : '#a1a1aa';
      ctx.fillText(String(idx + 1).padStart(2, ' '), pad + 18, y);
      ctx.fillStyle = darkBg ? '#fafafa' : '#09090b';
      ctx.fillText(line.slice(0, 74), pad + 50, y);
    });

    setPreviewUrl(canvas.toDataURL('image/png'));
  }, [code, title, darkBg]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-3">
        <div className="flex gap-2">
          <input value={title} onChange={(e) => setTitle(e.target.value)} className="td-input" placeholder="Filename" />
          <button type="button" onClick={() => setDarkBg((d) => !d)} className="td-btn">
            {darkBg ? 'Dark Editor' : 'Light Editor'}
          </button>
        </div>
        <textarea rows={9} value={code} onChange={(e) => setCode(e.target.value)} className="td-textarea" />
      </div>
      <div className="space-y-3">
        {previewUrl && <img src={previewUrl} alt="Code snippet render" className="w-full rounded-xl border border-[var(--edge)]" />}
        <button
          type="button"
          onClick={() => {
            if (!previewUrl) return;
            const a = document.createElement('a');
            a.href = previewUrl;
            a.download = `${title || 'snippet'}.png`;
            a.click();
          }}
          className="td-btn td-btn-primary"
        >
          <Download className="size-4" aria-hidden="true" />
          <span>Download High-DPI PNG</span>
        </button>
      </div>
    </div>
  );
}

function MockDataStudio() {
  const [rows, setRows] = useState(12);
  const [format, setFormat] = useState<'json' | 'csv' | 'sql'>('json');
  const [nonce, setNonce] = useState(0);

  const output = useMemo(() => {
    void nonce;
    const first = ['Maya', 'Liam', 'Aria', 'Noah', 'Zara', 'Owen', 'Elena', 'Kenji', 'Nadia', 'Lucas'];
    const last = ['Patel', 'Chen', 'Rivera', 'Muller', 'Sato', 'Kim', 'Silva', 'Hassan'];
    const roles = ['Admin', 'Editor', 'Viewer', 'Developer', 'Analyst'];
    const cities = ['Zurich', 'Tokyo', 'Austin', 'Berlin', 'Toronto', 'Singapore', 'London'];

    const data = Array.from({ length: Math.min(200, Math.max(1, rows)) }, (_, i) => {
      const f = first[(i * 7 + nonce) % first.length];
      const l = last[(i * 3 + nonce) % last.length];
      return {
        id: i + 1,
        name: `${f} ${l}`,
        email: `${f.toLowerCase()}.${l.toLowerCase()}${i + 1}@example.com`,
        role: roles[(i + nonce) % roles.length],
        city: cities[(i * 5 + nonce) % cities.length],
        active: i % 4 !== 0,
      };
    });

    if (format === 'json') return JSON.stringify(data, null, 2);
    if (format === 'csv') {
      return ['id,name,email,role,city,active', ...data.map((r) => `${r.id},"${r.name}",${r.email},${r.role},${r.city},${r.active}`)].join('\n');
    }
    return data
      .map((r) => `INSERT INTO users (id, name, email, role, city, active) VALUES (${r.id}, '${r.name}', '${r.email}', '${r.role}', '${r.city}', ${r.active ? 'TRUE' : 'FALSE'});`)
      .join('\n');
  }, [rows, format, nonce]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="number"
          min={1}
          max={200}
          value={rows}
          onChange={(e) => setRows(Number(e.target.value) || 10)}
          className="td-input w-24 font-mono"
        />
        {(['json', 'csv', 'sql'] as const).map((fmt) => (
          <button
            key={fmt}
            type="button"
            onClick={() => setFormat(fmt)}
            className={`td-btn ${format === fmt ? 'td-btn-primary' : ''}`}
          >
            {fmt.toUpperCase()}
          </button>
        ))}
        <button type="button" onClick={() => setNonce((n) => n + 1)} className="td-btn">
          <RefreshCw className="size-3.5" aria-hidden="true" />
          <span>Regenerate</span>
        </button>
        <div className="ms-auto flex gap-2">
          <CopyButton text={output} />
          <button type="button" onClick={() => downloadText(output, `mock-data.${format}`)} className="td-btn">
            <Download className="size-3.5" aria-hidden="true" />
            <span>Download</span>
          </button>
        </div>
      </div>
      <textarea rows={14} readOnly value={output} className="td-textarea" />
    </div>
  );
}

function StatsCalculator() {
  const [input, setInput] = useState('12, 18, 22, 24, 24, 29, 34, 41, 48, 52, 68');
  const stats = useMemo(() => {
    const nums = input.split(/[\s,;]+/).map(Number).filter((n) => Number.isFinite(n)).sort((a, b) => a - b);
    if (nums.length === 0) return null;
    const sum = nums.reduce((a, b) => a + b, 0);
    const mean = sum / nums.length;
    const median = nums.length % 2 === 1 ? nums[(nums.length - 1) / 2] : (nums[nums.length / 2 - 1] + nums[nums.length / 2]) / 2;
    const variance = nums.reduce((a, b) => a + (b - mean) ** 2, 0) / nums.length;
    const stdDev = Math.sqrt(variance);
    const q1 = nums[Math.floor(nums.length * 0.25)];
    const q3 = nums[Math.floor(nums.length * 0.75)];
    const freq = new Map<number, number>();
    nums.forEach((n) => freq.set(n, (freq.get(n) ?? 0) + 1));
    let mode = nums[0];
    let best = 0;
    for (const [k, c] of freq) {
      if (c > best) { best = c; mode = k; }
    }
    return [
      ['Count', String(nums.length)],
      ['Sum', sum.toFixed(4).replace(/\.?0+$/, '')],
      ['Mean', mean.toFixed(4)],
      ['Median', median.toFixed(4)],
      ['Mode', best > 1 ? String(mode) : 'None'],
      ['Min / Max', `${nums[0]} / ${nums[nums.length - 1]}`],
      ['Range', (nums[nums.length - 1] - nums[0]).toFixed(4).replace(/\.?0+$/, '')],
      ['Std Dev (σ)', stdDev.toFixed(4)],
      ['Variance', variance.toFixed(4)],
      ['IQR (Q3 - Q1)', `${q3 - q1} (${q1} → ${q3})`],
    ];
  }, [input]);

  return (
    <div className="space-y-4">
      <textarea rows={3} value={input} onChange={(e) => setInput(e.target.value)} className="td-textarea" placeholder="Enter comma or space-separated numbers..." />
      {stats && (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {stats.map(([label, val]) => (
            <div key={label} className="td-card-flat p-3">
              <div className="td-label">{label}</div>
              <div className="mt-1 font-mono text-sm font-bold tabular-nums text-[var(--ink)]">{val}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function CsvChartVisualizer() {
  const [csv, setCsv] = useState('Category,Count\nUtilities,147\nImages,100\nDeveloper,87\nText,78\nBusiness,38\nDesign,29\nSecurity,29');

  const bars = useMemo(() => {
    const rows = csv.split(/\r?\n/).map((r) => r.trim()).filter(Boolean).slice(1);
    return rows.map((row) => {
      const [label, raw] = row.split(',');
      return { label: label?.trim() || 'Item', value: Math.max(0, Number(raw) || 0) };
    });
  }, [csv]);

  const escapeXml = (s: string) =>
    s
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  const maxVal = Math.max(1, ...bars.map((b) => b.value));
  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 ${40 + bars.length * 36}">${bars
    .map((b, i) => {
      const y = 16 + i * 36;
      const w = Math.round((b.value / maxVal) * 380);
      return `<text x="12" y="${y + 18}" font-family="Inter,sans-serif" font-size="12" fill="currentColor">${escapeXml(b.label)}</text><rect x="135" y="${y + 4}" width="${w}" height="20" rx="4" fill="#2563eb"/><text x="${145 + w}" y="${y + 18}" font-family="monospace" font-size="12" fill="currentColor">${escapeXml(String(b.value))}</text>`;
    })
    .join('')}</svg>`;

  return (
    <div className="grid gap-4 lg:grid-cols-12">
      <div className="space-y-2 lg:col-span-5">
        <label className="td-label">CSV Input (label,value)</label>
        <textarea rows={9} value={csv} onChange={(e) => setCsv(e.target.value)} className="td-textarea" />
      </div>
      <div className="space-y-3 lg:col-span-7">
        <div className="td-card-flat p-4 text-[var(--ink)]" dangerouslySetInnerHTML={{ __html: svgMarkup }} />
        <button type="button" onClick={() => downloadText(svgMarkup, 'chart.svg', 'image/svg+xml')} className="td-btn td-btn-primary">
          <Download className="size-4" aria-hidden="true" />
          <span>Download SVG Chart</span>
        </button>
      </div>
    </div>
  );
}

function TotpStudio() {
  const [secret, setSecret] = useState('JBSWY3DPEHPK3PXP');
  const [code, setCode] = useState('------');
  const [remaining, setRemaining] = useState(30);

  useEffect(() => {
    let active = true;
    const tick = async () => {
      const res = await computeTotp(secret);
      if (active) {
        setCode(res.code);
        setRemaining(res.remaining);
      }
    };
    void tick();
    const id = setInterval(() => void tick(), 1000);
    return () => {
      active = false;
      clearInterval(id);
    };
  }, [secret]);

  return (
    <div className="space-y-4">
      <div className="max-w-md space-y-1">
        <label className="td-label">Base32 TOTP Secret</label>
        <input value={secret} onChange={(e) => setSecret(e.target.value)} className="td-input font-mono uppercase" />
      </div>
      <div className="td-card-flat flex flex-wrap items-center justify-between gap-4 p-5 max-w-md">
        <div>
          <div className="td-label">6-Digit Auth Code</div>
          <div className="mt-1 font-mono text-4xl font-bold tracking-widest tabular-nums text-[var(--brand)]">
            {code.slice(0, 3)} {code.slice(3)}
          </div>
          <div className="mt-1 font-mono text-xs text-[var(--muted)] tabular-nums">Refreshes in {remaining}s</div>
        </div>
        <CopyButton text={code} />
      </div>
    </div>
  );
}

function KeypairStudio() {
  const [alg, setAlg] = useState<'ECDSA' | 'RSA-OAEP'>('ECDSA');
  const [pubPem, setPubPem] = useState('');
  const [privPem, setPrivPem] = useState('');
  const [busy, setBusy] = useState(false);

  const generate = async (targetAlg = alg) => {
    setBusy(true);
    try {
      const pair =
        targetAlg === 'ECDSA'
          ? await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify'])
          : await crypto.subtle.generateKey(
              { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
              true,
              ['encrypt', 'decrypt'],
            );
      const spki = await crypto.subtle.exportKey('spki', pair.publicKey);
      const pkcs8 = await crypto.subtle.exportKey('pkcs8', pair.privateKey);
      setPubPem(arrayBufferToPem(spki, 'PUBLIC KEY'));
      setPrivPem(arrayBufferToPem(pkcs8, 'PRIVATE KEY'));
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    void generate(alg);
  }, [alg]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(['ECDSA', 'RSA-OAEP'] as const).map((mode) => (
          <button
            key={mode}
            type="button"
            onClick={() => setAlg(mode)}
            className={`td-btn ${alg === mode ? 'td-btn-primary' : ''}`}
          >
            {mode === 'ECDSA' ? 'ECDSA P-256' : 'RSA-2048'}
          </button>
        ))}
        <button type="button" onClick={() => void generate()} disabled={busy} className="td-btn">
          <RefreshCw className="size-3.5" aria-hidden="true" />
          <span>{busy ? 'Generating…' : 'New Keypair'}</span>
        </button>
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="td-label">Public Key (SPKI PEM)</label>
            <CopyButton text={pubPem} />
          </div>
          <textarea rows={9} readOnly value={pubPem} className="td-textarea" />
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="td-label">Private Key (PKCS#8 PEM)</label>
            <CopyButton text={privPem} />
          </div>
          <textarea rows={9} readOnly value={privPem} className="td-textarea" />
        </div>
      </div>
    </div>
  );
}

function FileAesStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [passphrase, setPassphrase] = useState('');
  const [mode, setMode] = useState<'encrypt' | 'decrypt'>('encrypt');
  const [status, setStatus] = useState('');

  const run = async () => {
    if (!file || !passphrase) return;
    setStatus('');
    try {
      const raw = new Uint8Array(await file.arrayBuffer());
      const passBytes = new TextEncoder().encode(passphrase);
      const baseKey = await crypto.subtle.importKey('raw', passBytes, 'PBKDF2', false, ['deriveKey']);

      if (mode === 'encrypt') {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const aesKey = await crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt.buffer, iterations: 120000, hash: 'SHA-256' },
          baseKey,
          { name: 'AES-GCM', length: 256 },
          false,
          ['encrypt'],
        );
        const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, raw));
        const packed = new Uint8Array(28 + cipher.length);
        packed.set(salt, 0);
        packed.set(iv, 16);
        packed.set(cipher, 28);
        downloadBlob(new Blob([packed], { type: 'application/octet-stream' }), `${file.name}.tdenc`);
        setStatus(`Encrypted ${file.name} (${formatBytes(packed.length)})`);
      } else {
        if (raw.length < 29) throw new Error('Invalid encrypted file');
        const salt = raw.slice(0, 16);
        const iv = raw.slice(16, 28);
        const cipher = raw.slice(28);
        const aesKey = await crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt: salt.buffer, iterations: 120000, hash: 'SHA-256' },
          baseKey,
          { name: 'AES-GCM', length: 256 },
          false,
          ['decrypt'],
        );
        const plain = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, cipher));
        const outName = file.name.endsWith('.tdenc') ? file.name.slice(0, -6) : `decrypted-${file.name}`;
        downloadBlob(new Blob([plain], { type: 'application/octet-stream' }), outName);
        setStatus(`Decrypted cleanly (${formatBytes(plain.length)})`);
      }
    } catch {
      setStatus('Decryption failed — check passphrase or file format.');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button type="button" onClick={() => setMode('encrypt')} className={`td-btn ${mode === 'encrypt' ? 'td-btn-primary' : ''}`}>Encrypt File</button>
        <button type="button" onClick={() => setMode('decrypt')} className={`td-btn ${mode === 'decrypt' ? 'td-btn-primary' : ''}`}>Decrypt .tdenc</button>
      </div>
      <FileDropZone onFiles={(f) => setFile(f[0] ?? null)} hint={file ? `${file.name} (${formatBytes(file.size)})` : 'Drop any file to encrypt or decrypt locally'} />
      <div className="flex flex-wrap gap-2">
        <input
          type="password"
          value={passphrase}
          onChange={(e) => setPassphrase(e.target.value)}
          placeholder="Passphrase..."
          className="td-input max-w-xs"
        />
        <button type="button" onClick={() => void run()} disabled={!file || !passphrase} className="td-btn td-btn-primary">
          <Shield className="size-4" aria-hidden="true" />
          <span>{mode === 'encrypt' ? 'Encrypt & Download' : 'Decrypt & Download'}</span>
        </button>
      </div>
      {status && <div className="text-xs font-semibold text-[var(--ink)]">{status}</div>}
    </div>
  );
}

function PiiRedactorStudio() {
  const [input, setInput] = useState(
    'Contact alice@example.com or +1 (555) 234-5678 from server 192.168.10.42.\nCard: 4532-1234-5678-9012 · Token: eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig123',
  );
  const redacted = useMemo(() => {
    return input
      .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '[REDACTED_JWT]')
      .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[REDACTED_EMAIL]')
      .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, '[REDACTED_IP]')
      .replace(/\b(?:\d[ -]*?){13,16}\b/g, '[REDACTED_CARD]')
      .replace(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, '[REDACTED_PHONE]');
  }, [input]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <div className="space-y-1.5">
        <label className="td-label">Raw Input Text</label>
        <textarea rows={9} value={input} onChange={(e) => setInput(e.target.value)} className="td-textarea" />
      </div>
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="td-label">Redacted Safe Output</label>
          <CopyButton text={redacted} />
        </div>
        <textarea rows={9} readOnly value={redacted} className="td-textarea" />
      </div>
    </div>
  );
}

function BarcodeStudio() {
  const [text, setText] = useState('TOOLDECK-592');
  const bits = useMemo(() => encodeCode128B(text), [text]);
  const width = bits.length * 2 + 24;
  const barsSvg = useMemo(() => {
    let rects = '';
    for (let i = 0; i < bits.length; i++) {
      if (bits[i] === '1') rects += `<rect x="${12 + i * 2}" y="12" width="2" height="72" fill="#09090b"/>`;
    }
    const safeLabel = (text || 'TOOLDECK')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 106"><rect width="${width}" height="106" fill="#ffffff"/>${rects}<text x="${width / 2}" y="99" text-anchor="middle" font-family="monospace" font-size="11" fill="#09090b">${safeLabel}</text></svg>`;
  }, [bits, width, text]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} className="td-input max-w-sm font-mono" placeholder="Barcode text (ASCII)" />
        <button type="button" onClick={() => downloadText(barsSvg, 'barcode-128.svg', 'image/svg+xml')} className="td-btn td-btn-primary">
          <Download className="size-4" aria-hidden="true" />
          <span>Download SVG</span>
        </button>
      </div>
      <div className="inline-block rounded-xl border border-[var(--edge)] bg-white p-4" dangerouslySetInnerHTML={{ __html: barsSvg }} />
    </div>
  );
}

function StructuredQrStudio({ mode }: { mode: 'wifi-qr-builder' | 'vcard-qr-builder' }) {
  const [ssid, setSsid] = useState('StudioGuest');
  const [pass, setPass] = useState('SwissGrid2026');
  const [enc, setEnc] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');

  const [name, setName] = useState('Alex Rivera');
  const [phone, setPhone] = useState('+15550199');
  const [email, setEmail] = useState('alex@example.com');
  const [org, setOrg] = useState('ToolDeck');

  const [qrUrl, setQrUrl] = useState('');

  const payload =
    mode === 'wifi-qr-builder'
      ? `WIFI:T:${enc};S:${ssid};P:${pass};;`
      : `BEGIN:VCARD\nVERSION:3.0\nFN:${name}\nORG:${org}\nTEL:${phone}\nEMAIL:${email}\nEND:VCARD`;

  useEffect(() => {
    void QRCode.toDataURL(payload, { width: 260, margin: 2 }).then(setQrUrl).catch(() => setQrUrl(''));
  }, [payload]);

  return (
    <div className="grid gap-5 md:grid-cols-12 items-start">
      <div className="space-y-3 md:col-span-7">
        {mode === 'wifi-qr-builder' ? (
          <>
            <input value={ssid} onChange={(e) => setSsid(e.target.value)} className="td-input" placeholder="Network SSID" />
            <input value={pass} onChange={(e) => setPass(e.target.value)} className="td-input" placeholder="Password" />
            <select value={enc} onChange={(e) => setEnc(e.target.value as 'WPA' | 'WEP' | 'nopass')} className="td-select">
              <option value="WPA">WPA/WPA2</option>
              <option value="WEP">WEP</option>
              <option value="nopass">Open (No Password)</option>
            </select>
          </>
        ) : (
          <>
            <input value={name} onChange={(e) => setName(e.target.value)} className="td-input" placeholder="Full Name" />
            <input value={org} onChange={(e) => setOrg(e.target.value)} className="td-input" placeholder="Organization" />
            <input value={phone} onChange={(e) => setPhone(e.target.value)} className="td-input" placeholder="Phone" />
            <input value={email} onChange={(e) => setEmail(e.target.value)} className="td-input" placeholder="Email" />
          </>
        )}
        <textarea rows={3} readOnly value={payload} className="td-textarea text-xs" />
      </div>
      <div className="flex flex-col items-center gap-3 md:col-span-5">
        {qrUrl && <img src={qrUrl} alt="Generated QR" className="rounded-xl border border-[var(--edge)] bg-white p-2" />}
        {qrUrl && (
          <a href={qrUrl} download={`${mode}.png`} className="td-btn td-btn-primary">
            <Download className="size-4" aria-hidden="true" />
            <span>Download PNG</span>
          </a>
        )}
      </div>
    </div>
  );
}

function ScientificCalcStudio() {
  const [expr, setExpr] = useState('sqrt(144) + sin(pi / 2) * 8');
  const result = useMemo(() => {
    try {
      const val = evaluateMath(expr);
      return Number.isFinite(val) ? String(Number(val.toFixed(10))) : 'Undefined';
    } catch (err) {
      return err instanceof Error ? err.message : 'Syntax error';
    }
  }, [expr]);

  const buttons = ['(', ')', 'pi', 'e', 'sqrt(', 'sin(', 'cos(', 'tan(', 'log(', 'ln(', '^', 'abs('];

  return (
    <div className="space-y-4 max-w-xl">
      <input value={expr} onChange={(e) => setExpr(e.target.value)} className="td-input font-mono text-base" />
      <div className="td-card-flat flex items-center justify-between p-4">
        <div>
          <div className="td-label">Result</div>
          <div className="mt-1 font-mono text-2xl font-bold tabular-nums text-[var(--brand)]">{result}</div>
        </div>
        <CopyButton text={result} />
      </div>
      <div className="flex flex-wrap gap-1.5">
        {buttons.map((b) => (
          <button key={b} type="button" onClick={() => setExpr((prev) => `${prev}${b}`)} className="td-btn font-mono">
            {b}
          </button>
        ))}
      </div>
    </div>
  );
}

function StopwatchTimerStudio() {
  const [running, setRunning] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [laps, setLaps] = useState<number[]>([]);
  const baseRef = useRef(0);

  useEffect(() => {
    if (!running) return;
    baseRef.current = performance.now() - elapsedMs;
    const id = setInterval(() => {
      setElapsedMs(performance.now() - baseRef.current);
    }, 30);
    return () => clearInterval(id);
  }, [running]);

  const fmt = (ms: number) => {
    const m = Math.floor(ms / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(cs).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4 max-w-md">
      <div className="td-card-flat p-6 text-center">
        <div className="font-mono text-4xl font-bold tabular-nums text-[var(--ink)]">{fmt(elapsedMs)}</div>
        <div className="mt-4 flex justify-center gap-2">
          <button type="button" onClick={() => setRunning((r) => !r)} className="td-btn td-btn-primary">
            {running ? <Square className="size-4" aria-hidden="true" /> : <Play className="size-4" aria-hidden="true" />}
            <span>{running ? 'Pause' : 'Start'}</span>
          </button>
          <button type="button" onClick={() => setLaps((prev) => [elapsedMs, ...prev])} disabled={!running} className="td-btn">
            Lap
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setElapsedMs(0);
              setLaps([]);
            }}
            className="td-btn"
          >
            Reset
          </button>
        </div>
      </div>
      {laps.length > 0 && (
        <div className="space-y-1">
          {laps.map((lap, idx) => (
            <div key={idx} className="flex justify-between rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-3 py-1.5 font-mono text-xs">
              <span>Lap {laps.length - idx}</span>
              <span className="font-bold tabular-nums">{fmt(lap)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function VoiceRecorderStudio() {
  const [recording, setRecording] = useState(false);
  const [audioUrl, setAudioUrl] = useState('');
  const [error, setError] = useState('');
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const start = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setAudioUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return URL.createObjectURL(blob);
        });
        stream.getTracks().forEach((t) => t.stop());
      };
      mr.start();
      recRef.current = mr;
      setRecording(true);
    } catch {
      setError('Microphone permission denied or unavailable.');
    }
  };

  const stop = () => {
    recRef.current?.stop();
    setRecording(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <button type="button" onClick={recording ? stop : () => void start()} className="td-btn td-btn-primary">
          {recording ? <Square className="size-4" aria-hidden="true" /> : <Mic className="size-4" aria-hidden="true" />}
          <span>{recording ? 'Stop Recording' : 'Start Microphone Recording'}</span>
        </button>
      </div>
      {error && <div className="text-xs font-semibold text-[var(--danger)]">{error}</div>}
      {audioUrl && (
        <div className="space-y-2">
          <audio controls src={audioUrl} className="w-full max-w-md" />
          <a href={audioUrl} download="recording.webm" className="td-btn">
            <Download className="size-4" aria-hidden="true" />
            <span>Download WebM Audio</span>
          </a>
        </div>
      )}
    </div>
  );
}

function ImageToAsciiStudio() {
  const [cols, setCols] = useState(80);
  const [ascii, setAscii] = useState('');
  const fileRef = useRef<File | null>(null);

  const renderAscii = async (file: File, widthCols: number) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.src = url;
    await new Promise((res, rej) => {
      img.onload = res;
      img.onerror = rej;
    });
    const ratio = img.naturalHeight / img.naturalWidth;
    const rows = Math.max(10, Math.round(widthCols * ratio * 0.5));
    const canvas = document.createElement('canvas');
    canvas.width = widthCols;
    canvas.height = rows;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(img, 0, 0, widthCols, rows);
    URL.revokeObjectURL(url);
    const data = ctx.getImageData(0, 0, widthCols, rows).data;
    const ramp = '@%#*+=-:. ';
    const lines: string[] = [];
    for (let y = 0; y < rows; y++) {
      let row = '';
      for (let x = 0; x < widthCols; x++) {
        const i = (y * widthCols + x) * 4;
        const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        row += ramp[Math.min(ramp.length - 1, Math.floor(lum * (ramp.length - 1)))];
      }
      lines.push(row);
    }
    setAscii(lines.join('\n'));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="td-label">Width ({cols} chars)</label>
        <input
          type="range"
          min={40}
          max={140}
          value={cols}
          onChange={(e) => {
            const val = Number(e.target.value);
            setCols(val);
            if (fileRef.current) void renderAscii(fileRef.current, val);
          }}
        />
        {ascii && (
          <div className="ms-auto flex gap-2">
            <CopyButton text={ascii} />
            <button type="button" onClick={() => downloadText(ascii, 'ascii-art.txt')} className="td-btn">
              <Download className="size-3.5" aria-hidden="true" />
              <span>Download .txt</span>
            </button>
          </div>
        )}
      </div>
      <FileDropZone
        accept="image/*"
        onFiles={(f) => {
          const picked = f[0];
          if (!picked) return;
          fileRef.current = picked;
          void renderAscii(picked, cols);
        }}
        hint="Drop PNG, JPG, WebP or SVG to convert into ASCII art"
      />
      {ascii && <textarea rows={16} readOnly value={ascii} className="td-textarea text-[10px] leading-[1.1]" />}
    </div>
  );
}
