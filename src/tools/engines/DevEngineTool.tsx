import { useEffect, useMemo, useState } from 'react';
import { Download, Eraser, Sparkles } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { useI18n } from '../../i18n';
import {
  contrastRatio,
  hexToRgb,
  hslToRgb,
  rgbToHex,
  rgbToHsl,
} from '../../lib/color';
import {
  csvToJson,
  encodeBase64Utf8,
  jsonToCsv,
  parseBigIntBase,
  yamlToJson,
} from '../../lib/codecs';
import { downloadText } from '../../lib/format';
import { markdownToHtml } from '../../lib/text-diff';
import { DEV_CATALOG } from '../catalog/devCatalog';

const HTTP_STATUSES: Array<[number, string, string]> = [
  [200, 'OK', 'Standard success response'],
  [201, 'Created', 'Resource created successfully'],
  [204, 'No Content', 'Success with empty body'],
  [301, 'Moved Permanently', 'Permanent URL redirect'],
  [302, 'Found', 'Temporary redirect'],
  [304, 'Not Modified', 'Cached resource still valid'],
  [400, 'Bad Request', 'Malformed syntax or invalid parameters'],
  [401, 'Unauthorized', 'Authentication required or invalid'],
  [403, 'Forbidden', 'Authenticated but lacking permission'],
  [404, 'Not Found', 'Requested resource does not exist'],
  [409, 'Conflict', 'State conflict (e.g. duplicate key)'],
  [422, 'Unprocessable Entity', 'Semantic validation failed'],
  [429, 'Too Many Requests', 'Rate limit exceeded'],
  [500, 'Internal Server Error', 'Unhandled server failure'],
  [502, 'Bad Gateway', 'Invalid upstream server response'],
  [503, 'Service Unavailable', 'Server overloaded or in maintenance'],
  [504, 'Gateway Timeout', 'Upstream response timed out'],
];

const MIME_MAP: Record<string, string> = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  mjs: 'application/javascript; charset=utf-8',
  json: 'application/json',
  xml: 'application/xml',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
  gif: 'image/gif',
  ico: 'image/x-icon',
  pdf: 'application/pdf',
  zip: 'application/zip',
  csv: 'text/csv; charset=utf-8',
  txt: 'text/plain; charset=utf-8',
  wasm: 'application/wasm',
  woff2: 'font/woff2',
  mp4: 'video/mp4',
  mp3: 'audio/mpeg',
};

const PORT_MAP: Array<[number, string, string]> = [
  [21, 'FTP', 'File Transfer Protocol'],
  [22, 'SSH', 'Secure Shell'],
  [25, 'SMTP', 'Simple Mail Transfer'],
  [53, 'DNS', 'Domain Name System'],
  [80, 'HTTP', 'Hypertext Transfer Protocol'],
  [443, 'HTTPS', 'TLS Encrypted HTTP'],
  [3000, 'Dev', 'Node / Next.js dev default'],
  [3306, 'MySQL', 'MySQL / MariaDB'],
  [5173, 'Vite', 'Vite dev server default'],
  [5432, 'PostgreSQL', 'PostgreSQL database'],
  [6379, 'Redis', 'Redis in-memory store'],
  [8080, 'HTTP-Alt', 'Alternate HTTP / proxy'],
  [27017, 'MongoDB', 'MongoDB database'],
];

function toPascal(s: string): string {
  const c = s.replace(/[^a-zA-Z0-9]+/g, ' ').trim().split(/\s+/).map((w) => w[0].toUpperCase() + w.slice(1)).join('');
  return c || 'Payload';
}

function formatXml(xml: string): string {
  const tokens = xml.replace(/>\s*</g, '><').replace(/(>)(<)(\/*)/g, '$1\n$2$3').split('\n');
  let indent = 0;
  return tokens
    .map((line) => {
      if (/^<\/\w/.test(line)) indent = Math.max(0, indent - 1);
      const pad = '  '.repeat(indent);
      if (/^<\w[^>]*[^/]>.*$/.test(line) && !/<\/[^>]+>$/.test(line)) indent += 1;
      return pad + line;
    })
    .join('\n');
}

function flattenObj(obj: unknown, prefix = '', out: Record<string, unknown> = {}): Record<string, unknown> {
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const nextKey = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && Object.keys(v as object).length > 0) {
        flattenObj(v, nextKey, out);
      } else {
        out[nextKey] = v;
      }
    }
  }
  return out;
}

function unflattenObj(flat: Record<string, unknown>): Record<string, unknown> {
  const root: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(flat)) {
    const parts = k.split('.');
    let cur = root;
    for (let i = 0; i < parts.length - 1; i++) {
      if (!cur[parts[i]] || typeof cur[parts[i]] !== 'object') cur[parts[i]] = {};
      cur = cur[parts[i]] as Record<string, unknown>;
    }
    cur[parts[parts.length - 1]] = v;
  }
  return root;
}

function parseCurl(cmd: string) {
  const urlMatch = cmd.match(/https?:\/\/[^\s'"]+/);
  const methodMatch = cmd.match(/-X\s+([A-Z]+)/i);
  const headers: Record<string, string> = {};
  const headerRe = /-H\s+['"]([^'"]+)['"]/g;
  let hm: RegExpExecArray | null;
  while ((hm = headerRe.exec(cmd)) !== null) {
    const idx = hm[1].indexOf(':');
    if (idx > 0) headers[hm[1].slice(0, idx).trim()] = hm[1].slice(idx + 1).trim();
  }
  const dataMatch = cmd.match(/(?:-d|--data|--data-raw)\s+(['"])([\s\S]*?)\1/);
  const url = urlMatch?.[0] ?? 'https://api.example.com';
  const method = (methodMatch?.[1] ?? (dataMatch ? 'POST' : 'GET')).toUpperCase();
  return { url, method, headers, body: dataMatch?.[2] };
}

function toRoman(num: number): string {
  const n = Math.floor(num);
  if (n <= 0 || n >= 4000) return 'Enter 1–3999';
  const map: Array<[number, string]> = [
    [1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'],
    [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'],
    [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
  ];
  let rem = n, out = '';
  for (const [val, sym] of map) {
    while (rem >= val) { out += sym; rem -= val; }
  }
  return out;
}

function fromRoman(str: string): number {
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  const s = str.trim().toUpperCase();
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const cur = map[s[i]] ?? 0, next = map[s[i + 1]] ?? 0;
    total += cur < next ? -cur : cur;
  }
  return total;
}

function runDevTransform(id: string, input: string, param: string): string {
  try {
    switch (id) {
      case 'json-minifier':
        return JSON.stringify(JSON.parse(input));
      case 'json-key-sorter': {
        const sort = (v: unknown): unknown =>
          Array.isArray(v)
            ? v.map(sort)
            : v && typeof v === 'object'
              ? Object.fromEntries(Object.keys(v as object).sort().map((k) => [k, sort((v as Record<string, unknown>)[k])]))
              : v;
        return JSON.stringify(sort(JSON.parse(input)), null, 2);
      }
      case 'json-flattener':
        return JSON.stringify(flattenObj(JSON.parse(input)), null, 2);
      case 'json-unflattener':
        return JSON.stringify(unflattenObj(JSON.parse(input) as Record<string, unknown>), null, 2);
      case 'json-path-extractor': {
        let cur: unknown = JSON.parse(input);
        for (const seg of param.split('.').filter(Boolean)) {
          cur = cur && typeof cur === 'object' ? (cur as Record<string, unknown>)[seg] : undefined;
        }
        return JSON.stringify(cur, null, 2) ?? 'undefined';
      }
      case 'json-to-go': {
        const obj = JSON.parse(input) as Record<string, unknown>;
        const name = toPascal(param || 'Payload');
        const goType = (v: unknown): string =>
          typeof v === 'string' ? 'string'
          : typeof v === 'boolean' ? 'bool'
          : typeof v === 'number' ? (Number.isInteger(v) ? 'int64' : 'float64')
          : Array.isArray(v) ? `[]${v.length ? goType(v[0]) : 'any'}`
          : v && typeof v === 'object' ? 'map[string]any' : 'any';
        const lines = Object.entries(obj).map(([k, v]) => `\t${toPascal(k)} ${goType(v)} \`json:"${k}"\``);
        return `type ${name} struct {\n${lines.join('\n')}\n}`;
      }
      case 'json-to-rust': {
        const obj = JSON.parse(input) as Record<string, unknown>;
        const name = toPascal(param || 'Record');
        const rsType = (v: unknown): string =>
          typeof v === 'string' ? 'String'
          : typeof v === 'boolean' ? 'bool'
          : typeof v === 'number' ? (Number.isInteger(v) ? 'i64' : 'f64')
          : Array.isArray(v) ? `Vec<${v.length ? rsType(v[0]) : 'serde_json::Value'}>`
          : 'serde_json::Value';
        const lines = Object.entries(obj).map(([k, v]) => `    pub ${k.replace(/[^a-zA-Z0-9_]/g, '_')}: ${rsType(v)},`);
        return `use serde::{Deserialize, Serialize};\n\n#[derive(Debug, Serialize, Deserialize)]\npub struct ${name} {\n${lines.join('\n')}\n}`;
      }
      case 'json-to-python': {
        const obj = JSON.parse(input) as Record<string, unknown>;
        const name = toPascal(param || 'Item');
        const pyType = (v: unknown): string =>
          typeof v === 'string' ? 'str'
          : typeof v === 'boolean' ? 'bool'
          : typeof v === 'number' ? (Number.isInteger(v) ? 'int' : 'float')
          : Array.isArray(v) ? `list[${v.length ? pyType(v[0]) : 'Any'}]`
          : 'dict[str, Any]';
        const lines = Object.entries(obj).map(([k, v]) => `    ${k}: ${pyType(v)}`);
        return `from dataclasses import dataclass\nfrom typing import Any\n\n@dataclass\nclass ${name}:\n${lines.join('\n')}`;
      }
      case 'json-to-zod': {
        const obj = JSON.parse(input) as Record<string, unknown>;
        const name = param.trim() || 'PayloadSchema';
        const zType = (v: unknown): string =>
          typeof v === 'string' ? 'z.string()'
          : typeof v === 'boolean' ? 'z.boolean()'
          : typeof v === 'number' ? 'z.number()'
          : v === null ? 'z.null()'
          : Array.isArray(v) ? `z.array(${v.length ? zType(v[0]) : 'z.unknown()'})`
          : 'z.record(z.unknown())';
        const lines = Object.entries(obj).map(([k, v]) => `  ${k}: ${zType(v)},`);
        return `import { z } from 'zod';\n\nexport const ${name} = z.object({\n${lines.join('\n')}\n});`;
      }
      case 'json-to-json-schema': {
        const infer = (v: unknown): Record<string, unknown> => {
          if (v === null) return { type: 'null' };
          if (Array.isArray(v)) return { type: 'array', items: v.length ? infer(v[0]) : {} };
          if (typeof v === 'object') {
            const props: Record<string, unknown> = {};
            const req: string[] = [];
            for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
              props[k] = infer(val);
              req.push(k);
            }
            return { type: 'object', properties: props, required: req };
          }
          if (typeof v === 'number') return { type: Number.isInteger(v) ? 'integer' : 'number' };
          return { type: typeof v };
        };
        return JSON.stringify({ $schema: 'http://json-schema.org/draft-07/schema#', ...infer(JSON.parse(input)) }, null, 2);
      }
      case 'json-to-sql-insert': {
        const arr = JSON.parse(input) as Array<Record<string, unknown>>;
        const table = param.trim() || 'items';
        const esc = (v: unknown) => (v === null || v === undefined ? 'NULL' : typeof v === 'number' || typeof v === 'boolean' ? String(v).toUpperCase() : `'${String(v).replace(/'/g, "''")}'`);
        return arr
          .map((row) => {
            const cols = Object.keys(row);
            return `INSERT INTO ${table} (${cols.join(', ')}) VALUES (${cols.map((c) => esc(row[c])).join(', ')});`;
          })
          .join('\n');
      }
      case 'json-to-markdown-table': {
        const arr = JSON.parse(input) as Array<Record<string, unknown>>;
        if (!Array.isArray(arr) || arr.length === 0) return 'Provide a non-empty JSON array of objects';
        const cols = Array.from(new Set(arr.flatMap((o) => Object.keys(o))));
        const head = `| ${cols.join(' | ')} |\n| ${cols.map(() => '---').join(' | ')} |`;
        const rows = arr.map((r) => `| ${cols.map((c) => String(r[c] ?? '')).join(' | ')} |`);
        return [head, ...rows].join('\n');
      }
      case 'xml-formatter':
      case 'html-formatter':
        return formatXml(input);
      case 'xml-minifier':
      case 'html-minifier':
        return input.replace(/<!--[\s\S]*?-->/g, '').replace(/>\s+</g, '><').replace(/\s{2,}/g, ' ').trim();
      case 'xml-validator': {
        const doc = new DOMParser().parseFromString(input, 'application/xml');
        const err = doc.querySelector('parsererror');
        return err ? `INVALID XML:\n${err.textContent}` : `VALID XML — Root element: <${doc.documentElement.nodeName}>`;
      }
      case 'css-formatter':
        return input.replace(/\s*\{\s*/g, ' {\n  ').replace(/;\s*/g, ';\n  ').replace(/\s*\}\s*/g, '\n}\n\n').replace(/\n {2}\n\}/g, '\n}').trim();
      case 'css-minifier':
        return input.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{}:;,])\s*/g, '$1').replace(/;}/g, '}').trim();
      case 'js-minifier':
        return input.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '').replace(/\s+/g, ' ').trim();
      case 'sql-minifier':
        return input.replace(/--.*$/gm, '').replace(/\s+/g, ' ').trim();
      case 'curl-to-fetch': {
        const c = parseCurl(input);
        return `const res = await fetch(${JSON.stringify(c.url)}, {\n  method: ${JSON.stringify(c.method)},\n  headers: ${JSON.stringify(c.headers, null, 2)}${c.body ? `,\n  body: ${JSON.stringify(c.body)}` : ''}\n});\nconst data = await res.json();`;
      }
      case 'curl-to-axios': {
        const c = parseCurl(input);
        return `import axios from 'axios';\n\nconst { data } = await axios({\n  method: ${JSON.stringify(c.method.toLowerCase())},\n  url: ${JSON.stringify(c.url)},\n  headers: ${JSON.stringify(c.headers, null, 2)}${c.body ? `,\n  data: ${c.body}` : ''}\n});`;
      }
      case 'curl-to-python': {
        const c = parseCurl(input);
        return `import requests\n\nresp = requests.${c.method.toLowerCase()}(\n    ${JSON.stringify(c.url)},\n    headers=${JSON.stringify(c.headers, null, 4)}${c.body ? `,\n    data=${JSON.stringify(c.body)}` : ''}\n)\nprint(resp.json())`;
      }
      case 'http-headers-parser': {
        const out: Record<string, string> = {};
        for (const line of input.split(/\r?\n/)) {
          const i = line.indexOf(':');
          if (i > 0) out[line.slice(0, i).trim()] = line.slice(i + 1).trim();
        }
        return JSON.stringify(out, null, 2);
      }
      case 'user-agent-parser': {
        const browser = /Edg\/([\d.]+)/.exec(input)?.[0] || /Chrome\/([\d.]+)/.exec(input)?.[0] || /Firefox\/([\d.]+)/.exec(input)?.[0] || /Safari\/([\d.]+)/.exec(input)?.[0] || 'Unknown';
        const os = /Windows NT [\d.]+/.test(input) ? 'Windows' : /Mac OS X/.test(input) ? 'macOS' : /Android/.test(input) ? 'Android' : /iPhone|iPad/.test(input) ? 'iOS' : /Linux/.test(input) ? 'Linux' : 'Unknown';
        const mobile = /Mobile|Android|iPhone/i.test(input);
        return JSON.stringify({ browser, os, mobile, rawLength: input.length }, null, 2);
      }
      case 'query-string-to-json': {
        const sp = new URLSearchParams(input.trim().replace(/^\?/, ''));
        const out: Record<string, string | string[]> = {};
        sp.forEach((v, k) => {
          if (k in out) {
            const cur = out[k];
            out[k] = Array.isArray(cur) ? [...cur, v] : [cur, v];
          } else out[k] = v;
        });
        return JSON.stringify(out, null, 2);
      }
      case 'json-to-query-string': {
        const obj = JSON.parse(input) as Record<string, unknown>;
        const sp = new URLSearchParams();
        for (const [k, v] of Object.entries(obj)) sp.append(k, String(v));
        return `?${sp.toString()}`;
      }
      case 'cookie-parser': {
        const out: Record<string, string> = {};
        input.split(';').forEach((p) => {
          const i = p.indexOf('=');
          if (i > 0) out[p.slice(0, i).trim()] = p.slice(i + 1).trim();
        });
        return JSON.stringify(out, null, 2);
      }
      case 'chmod-calculator': {
        const clean = input.trim().replace(/^0+/, '').padStart(3, '0').slice(-3);
        const sym = (d: number) => `${d & 4 ? 'r' : '-'}${d & 2 ? 'w' : '-'}${d & 1 ? 'x' : '-'}`;
        const [u, g, o] = clean.split('').map(Number);
        return `Octal: ${clean}\nSymbolic: ${sym(u)}${sym(g)}${sym(o)}\nCommand: chmod ${clean} <file>`;
      }
      case 'cidr-subnet-calculator': {
        const [ipStr, prefixStr] = input.trim().split('/');
        const pfx = Math.max(0, Math.min(32, Number(prefixStr ?? 24)));
        const octets = ipStr.split('.').map(Number);
        const ipInt = ((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0;
        const mask = pfx === 0 ? 0 : (0xffffffff << (32 - pfx)) >>> 0;
        const net = (ipInt & mask) >>> 0;
        const bcast = (net | (~mask >>> 0)) >>> 0;
        const toIp = (n: number) => [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
        const hosts = pfx >= 31 ? (pfx === 32 ? 1 : 2) : Math.pow(2, 32 - pfx) - 2;
        return `Network:   ${toIp(net)}/${pfx}\nNetmask:   ${toIp(mask)}\nBroadcast: ${toIp(bcast)}\nFirst Host: ${toIp(net + (pfx < 31 ? 1 : 0))}\nLast Host:  ${toIp(bcast - (pfx < 31 ? 1 : 0))}\nUsable Hosts: ${hosts.toLocaleString()}`;
      }
      case 'ipv4-to-int': {
        const oct = input.trim().split('.').map(Number);
        const n = ((oct[0] << 24) | (oct[1] << 16) | (oct[2] << 8) | oct[3]) >>> 0;
        return `Decimal (uint32): ${n}\nHexadecimal:      0x${n.toString(16).padStart(8, '0').toUpperCase()}`;
      }
      case 'int-to-ipv4': {
        const n = Number(input.trim()) >>> 0;
        return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.');
      }
      case 'ipv4-to-binary':
        return input.trim().split('.').map((o) => Number(o).toString(2).padStart(8, '0')).join('.');
      case 'mac-address-generator': {
        const count = Math.max(1, Math.min(50, Number(param || input) || 10));
        return Array.from({ length: count }, () => {
          const bytes = crypto.getRandomValues(new Uint8Array(6));
          bytes[0] = (bytes[0] & 0xfe) | 0x02;
          return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(':');
        }).join('\n');
      }
      case 'mac-formatter': {
        const hex = input.replace(/[^0-9a-fA-F]/g, '').toUpperCase().slice(0, 12).padEnd(12, '0');
        const pairs = hex.match(/.{2}/g) ?? [];
        const quads = hex.match(/.{4}/g) ?? [];
        return `Colon:   ${pairs.join(':')}\nHyphen:  ${pairs.join('-')}\nCisco:   ${quads.join('.').toLowerCase()}\nPlain:   ${hex}`;
      }
      case 'semver-comparator': {
        const [a = '0.0.0', b = '0.0.0'] = input.trim().split('\n');
        const parse = (s: string) => s.replace(/^v/, '').split('-')[0].split('.').map(Number);
        const pa = parse(a), pb = parse(b);
        let cmp = 0;
        for (let i = 0; i < 3; i++) {
          if ((pa[i] || 0) !== (pb[i] || 0)) { cmp = (pa[i] || 0) > (pb[i] || 0) ? 1 : -1; break; }
        }
        return `${a} ${cmp > 0 ? '>' : cmp < 0 ? '<' : '=='} ${b}`;
      }
      case 'semver-bumper': {
        const [maj = 0, min = 0, pat = 0] = input.trim().replace(/^v/, '').split('.').map(Number);
        return `Current: ${maj}.${min}.${pat}\nPatch:   ${maj}.${min}.${pat + 1}\nMinor:   ${maj}.${min + 1}.0\nMajor:   ${maj + 1}.0.0`;
      }
      case 'gitignore-generator':
        return `# Generated by ToolDeck\nnode_modules/\ndist/\nbuild/\n.env\n.env.local\n.DS_Store\n*.log\n__pycache__/\n.venv/\n.vscode/\n`;
      case 'robots-txt-generator': {
        const paths = param.split(',').map((p) => p.trim()).filter(Boolean);
        return `User-agent: *\n${paths.map((p) => `Disallow: ${p}`).join('\n')}\n\nSitemap: ${input.trim()}`;
      }
      case 'meta-tags-generator':
        return `<title>${input.trim()}</title>\n<meta name="description" content="${param}" />\n<meta name="viewport" content="width=device-width, initial-scale=1.0" />`;
      case 'opengraph-generator':
        return `<meta property="og:type" content="website" />\n<meta property="og:title" content="${input.trim()}" />\n<meta property="og:url" content="${param}" />`;
      case 'twitter-card-generator':
        return `<meta name="twitter:card" content="summary_large_image" />\n<meta name="twitter:creator" content="${param}" />\n<meta name="twitter:title" content="${input.trim()}" />`;
      case 'json-ld-article-gen':
        return `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@type': 'Article', headline: input.trim(), author: { '@type': 'Person', name: param } }, null, 2)}\n</script>`;
      case 'json-ld-product-gen':
        return `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: input.trim(), applicationCategory: param, offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' } }, null, 2)}\n</script>`;
      case 'sitemap-xml-generator': {
        const urls = input.split(/\r?\n/).map((u) => u.trim()).filter(Boolean);
        return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc></url>`).join('\n')}\n</urlset>`;
      }
      case 'csp-header-builder':
        return `Content-Security-Policy: default-src 'self'; script-src 'self' ${input.trim()}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; object-src 'none';`;
      case 'cors-header-generator':
        return `Access-Control-Allow-Origin: ${input.trim()}\nAccess-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\nAccess-Control-Allow-Headers: Content-Type, Authorization\nAccess-Control-Max-Age: 86400`;
      case 'nginx-redirect-gen': {
        const [from = '/old', to = '/new'] = input.split('=>').map((s) => s.trim());
        return `location = ${from} {\n  return 301 ${to};\n}`;
      }
      case 'htaccess-redirect-gen': {
        const [from = '/old', to = '/new'] = input.split('=>').map((s) => s.trim());
        return `Redirect 301 ${from} ${to}`;
      }
      case 'http-status-lookup': {
        const q = input.trim().toLowerCase();
        return HTTP_STATUSES.filter(([code, name, desc]) => !q || String(code).includes(q) || name.toLowerCase().includes(q) || desc.toLowerCase().includes(q))
          .map(([c, n, d]) => `${c} ${n} — ${d}`).join('\n');
      }
      case 'mime-type-lookup': {
        const q = input.trim().toLowerCase().replace(/^\./, '');
        return Object.entries(MIME_MAP).filter(([ext, mime]) => !q || ext.includes(q) || mime.includes(q))
          .map(([ext, mime]) => `.${ext.padEnd(8)} ${mime}`).join('\n');
      }
      case 'port-number-lookup': {
        const q = input.trim().toLowerCase();
        return PORT_MAP.filter(([p, svc, desc]) => !q || String(p).includes(q) || svc.toLowerCase().includes(q) || desc.toLowerCase().includes(q))
          .map(([p, svc, desc]) => `${String(p).padEnd(6)} ${svc.padEnd(12)} ${desc}`).join('\n');
      }
      case 'ascii-table-viewer': {
        const q = input.trim().toLowerCase();
        const rows: string[] = [];
        for (let c = 32; c <= 126; c++) {
          const ch = String.fromCharCode(c);
          const line = `${String(c).padStart(3)}  0x${c.toString(16).toUpperCase()}  ${ch === ' ' ? '[SPACE]' : ch}`;
          if (!q || line.toLowerCase().includes(q)) rows.push(line);
        }
        return rows.join('\n');
      }
      case 'html-entities-reference': {
        const ents = [['&amp;', '&', 'Ampersand'], ['&lt;', '<', 'Less-than'], ['&gt;', '>', 'Greater-than'], ['&quot;', '"', 'Quote'], ['&apos;', "'", 'Apostrophe'], ['&copy;', '©', 'Copyright'], ['&reg;', '®', 'Registered'], ['&trade;', '™', 'Trademark'], ['&mdash;', '—', 'Em dash'], ['&nbsp;', ' ', 'Non-breaking space']];
        const q = input.trim().toLowerCase();
        return ents.filter((e) => !q || e.join(' ').toLowerCase().includes(q)).map(([e, ch, d]) => `${e.padEnd(10)} ${ch}  (${d})`).join('\n');
      }
      case 'markdown-to-html-tool':
        return markdownToHtml(input);
      case 'html-to-markdown':
        return input
          .replace(/<h1[^>]*>(.*?)<\/h1>/gi, '# $1\n\n')
          .replace(/<h2[^>]*>(.*?)<\/h2>/gi, '## $1\n\n')
          .replace(/<strong[^>]*>(.*?)<\/strong>/gi, '**$1**')
          .replace(/<em[^>]*>(.*?)<\/em>/gi, '*$1*')
          .replace(/<a[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, '[$2]($1)')
          .replace(/<li[^>]*>(.*?)<\/li>/gi, '- $1\n')
          .replace(/<[^>]+>/g, '')
          .trim();
      case 'toml-to-json': {
        const out: Record<string, Record<string, unknown>> = {};
        let sec = 'root';
        for (const raw of input.split(/\r?\n/)) {
          const line = raw.trim();
          if (!line || line.startsWith('#')) continue;
          if (line.startsWith('[') && line.endsWith(']')) { sec = line.slice(1, -1).trim(); out[sec] = out[sec] ?? {}; continue; }
          const eq = line.indexOf('=');
          if (eq > 0) {
            out[sec] = out[sec] ?? {};
            const k = line.slice(0, eq).trim(), v = line.slice(eq + 1).trim();
            out[sec][k] = v === 'true' ? true : v === 'false' ? false : !Number.isNaN(Number(v)) ? Number(v) : v.replace(/^["']|["']$/g, '');
          }
        }
        return JSON.stringify(out, null, 2);
      }
      case 'ini-env-to-json': {
        const out: Record<string, string> = {};
        for (const line of input.split(/\r?\n/)) {
          const t = line.trim();
          if (!t || t.startsWith('#')) continue;
          const eq = t.indexOf('=');
          if (eq > 0) out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^["']|["']$/g, '');
        }
        return JSON.stringify(out, null, 2);
      }
      case 'json-to-env':
        return Object.entries(flattenObj(JSON.parse(input)))
          .map(([k, v]) => `${k.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}=${JSON.stringify(String(v))}`)
          .join('\n');
      case 'env-to-docker-args':
        return input.split(/\r?\n/).filter((l) => l.includes('=')).map((l) => `-e ${l.trim()}`).join(' ');
      case 'graphql-query-formatter':
        return input.replace(/\{/g, ' {\n  ').replace(/\}/g, '\n}\n').replace(/\s{2,}/g, ' ').trim();
      case 'base32-encoder': {
        const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        const bytes = new TextEncoder().encode(input);
        let bits = 0, val = 0, out = '';
        for (const b of bytes) {
          val = (val << 8) | b;
          bits += 8;
          while (bits >= 5) { out += alpha[(val >>> (bits - 5)) & 31]; bits -= 5; }
        }
        if (bits > 0) out += alpha[(val << (5 - bits)) & 31];
        while (out.length % 8 !== 0) out += '=';
        return out;
      }
      case 'base32-decoder': {
        const alpha = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
        const clean = input.toUpperCase().replace(/=+$/, '').replace(/\s+/g, '');
        let bits = 0, val = 0;
        const out: number[] = [];
        for (const c of clean) {
          const idx = alpha.indexOf(c);
          if (idx === -1) continue;
          val = (val << 5) | idx;
          bits += 5;
          if (bits >= 8) { out.push((val >>> (bits - 8)) & 255); bits -= 8; }
        }
        return new TextDecoder().decode(new Uint8Array(out));
      }
      case 'base58-encoder': {
        const alpha = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
        const bytes = new TextEncoder().encode(input);
        let num = 0n;
        for (const b of bytes) num = (num << 8n) + BigInt(b);
        let out = '';
        while (num > 0n) { out = alpha[Number(num % 58n)] + out; num /= 58n; }
        for (const b of bytes) if (b === 0) out = '1' + out; else break;
        return out;
      }
      case 'utf8-byte-inspector':
        return Array.from(input).map((ch) => {
          const hex = Array.from(new TextEncoder().encode(ch)).map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');
          return `${ch}  U+${(ch.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, '0')}  UTF-8: [${hex}]`;
        }).join('\n');
      case 'data-uri-decoder': {
        const m = /^data:([^;,]+)?(;base64)?,(.*)$/s.exec(input.trim());
        if (!m) return 'Invalid Data URI';
        const payload = m[2] ? atob(m[3]) : decodeURIComponent(m[3]);
        return `MIME: ${m[1] || 'text/plain'}\nBase64: ${Boolean(m[2])}\n\n${payload}`;
      }
      case 'svg-to-data-uri':
        return `background-image: url("data:image/svg+xml,${encodeURIComponent(input.trim())}");`;
      case 'crontab-presets':
        return `* * * * *       Every minute\n*/5 * * * *     Every 5 minutes\n0 * * * *       Hourly\n0 9 * * 1-5     Weekdays at 09:00\n0 0 1 * *       Monthly on the 1st`;
      case 'slug-to-camel': {
        const parts = input.trim().toLowerCase().split(/[-_\s]+/).filter(Boolean);
        return `camelCase:  ${parts.map((p, i) => (i === 0 ? p : p[0].toUpperCase() + p.slice(1))).join('')}\nPascalCase: ${parts.map((p) => p[0].toUpperCase() + p.slice(1)).join('')}`;
      }
      case 'js-object-to-json': {
        const fixed = input.replace(/,\s*([}\]])/g, '$1').replace(/([{,]\s*)([a-zA-Z_$][a-zA-Z0-9_$]*)\s*:/g, '$1"$2":').replace(/'([^']*)'/g, '"$1"');
        return JSON.stringify(JSON.parse(fixed), null, 2);
      }
      case 'json-string-to-object': {
        const first = JSON.parse(input);
        return JSON.stringify(typeof first === 'string' ? JSON.parse(first) : first, null, 2);
      }
      case 'docker-run-to-compose': {
        const name = /--name\s+(\S+)/.exec(input)?.[1] ?? 'app';
        const ports = Array.from(input.matchAll(/-p\s+(\S+)/g)).map((m) => `      - "${m[1]}"`);
        const envs = Array.from(input.matchAll(/-e\s+(\S+)/g)).map((m) => `      - ${m[1]}`);
        const img = input.trim().split(/\s+/).pop() ?? 'alpine:latest';
        return `services:\n  ${name}:\n    image: ${img}\n${ports.length ? `    ports:\n${ports.join('\n')}\n` : ''}${envs.length ? `    environment:\n${envs.join('\n')}\n` : ''}`;
      }
      case 'jwt-header-builder': {
        const iat = Math.floor(Date.now() / 1000);
        const ttl = Number(param) || 3600;
        return JSON.stringify({ sub: input.trim(), iat, exp: iat + ttl, jti: crypto.randomUUID() }, null, 2);
      }
      case 'license-mit-generator':
        return `MIT License\n\nCopyright (c) ${param || '2026'} ${input.trim()}\n\nPermission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, subject to the following conditions:\n\nTHE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.`;
      case 'conventional-commit-builder':
        return input.trim();
      case 'openapi-curl-snippet':
        return `curl -sS ${input.trim()} -H "Accept: application/json"\n\nfetch(${JSON.stringify(input.trim())}).then(r => r.json())`;
      case 'punycode-inspector': {
        const u = new URL(input.trim().startsWith('http') ? input.trim() : `https://${input.trim()}`);
        return `Hostname (ASCII / Punycode): ${u.hostname}\nNormalized URL: ${u.toString()}`;
      }

      // DATA (22)
      case 'csv-to-markdown': {
        const rows = csvToJson(input, ',', false) as string[][];
        if (rows.length === 0) return '';
        return [`| ${rows[0].join(' | ')} |`, `| ${rows[0].map(() => '---').join(' | ')} |`, ...rows.slice(1).map((r) => `| ${r.join(' | ')} |`)].join('\n');
      }
      case 'csv-to-sql-insert': {
        const rows = csvToJson(input, ',', true) as Record<string, string>[];
        const table = param.trim() || 'records';
        return rows.map((r) => `INSERT INTO ${table} (${Object.keys(r).join(', ')}) VALUES (${Object.values(r).map((v) => `'${v.replace(/'/g, "''")}'`).join(', ')});`).join('\n');
      }
      case 'csv-column-extractor': {
        const rows = csvToJson(input, ',', false) as string[][];
        if (rows.length === 0) return '';
        const idx = /^\d+$/.test(param.trim()) ? Number(param.trim()) : rows[0].findIndex((h) => h.trim() === param.trim());
        if (idx < 0) return 'Column not found';
        return rows.map((r) => r[idx] ?? '').join('\n');
      }
      case 'csv-row-filter': {
        const lines = input.split(/\r?\n/);
        const q = param.toLowerCase();
        return [lines[0], ...lines.slice(1).filter((l) => l.toLowerCase().includes(q))].join('\n');
      }
      case 'csv-stats-summary': {
        const rows = csvToJson(input, ',', true) as Record<string, string>[];
        const cols = rows[0] ? Object.keys(rows[0]) : [];
        return `Data Rows: ${rows.length}\nColumns (${cols.length}): ${cols.join(', ')}`;
      }
      case 'tsv-to-csv':
        return jsonToCsv(csvToJson(input, '\t', true), ',');
      case 'csv-to-tsv':
        return jsonToCsv(csvToJson(input, ',', true), '\t');
      case 'json-array-dedupe': {
        const arr = JSON.parse(input) as unknown[];
        const seen = new Set<string>();
        return JSON.stringify(arr.filter((x) => { const s = JSON.stringify(x); if (seen.has(s)) return false; seen.add(s); return true; }), null, 2);
      }
      case 'json-array-sort': {
        const arr = JSON.parse(input) as unknown[];
        return JSON.stringify([...arr].sort((a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b)))), null, 2);
      }
      case 'json-pick-keys': {
        const keys = new Set(param.split(',').map((k) => k.trim()).filter(Boolean));
        const pickObj = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.has(k)));
        const parsed = JSON.parse(input);
        return JSON.stringify(Array.isArray(parsed) ? parsed.map(pickObj) : pickObj(parsed), null, 2);
      }
      case 'json-omit-keys': {
        const omit = new Set(param.split(',').map((k) => k.trim()).filter(Boolean));
        const omitObj = (o: Record<string, unknown>) => Object.fromEntries(Object.entries(o).filter(([k]) => !omit.has(k)));
        const parsed = JSON.parse(input);
        return JSON.stringify(Array.isArray(parsed) ? parsed.map(omitObj) : omitObj(parsed), null, 2);
      }
      case 'json-size-analyzer': {
        const min = JSON.stringify(JSON.parse(input));
        return `Raw Bytes: ${new TextEncoder().encode(input).length}\nMinified Bytes: ${new TextEncoder().encode(min).length}\nBase64 Preview: ${encodeBase64Utf8(min).slice(0, 48)}...`;
      }
      case 'yaml-validator':
        return JSON.stringify(yamlToJson(input), null, 2);
      case 'ndjson-to-json':
        return JSON.stringify(input.split(/\r?\n/).filter((l) => l.trim()).map((l) => JSON.parse(l)), null, 2);
      case 'json-to-ndjson':
        return (JSON.parse(input) as unknown[]).map((item) => JSON.stringify(item)).join('\n');
      case 'hex-to-decimal':
        return parseBigIntBase(input, 16).toString(10);
      case 'decimal-to-hex':
        return '0x' + parseBigIntBase(input, 10).toString(16).toUpperCase();
      case 'binary-to-decimal':
        return parseBigIntBase(input, 2).toString(10);
      case 'decimal-to-binary':
        return parseBigIntBase(input, 10).toString(2).replace(/(.{4})(?=.)/g, '$1 ');
      case 'octal-to-decimal':
        return parseBigIntBase(input, 8).toString(10);
      case 'ieee754-float-inspector': {
        const buf = new ArrayBuffer(4);
        new DataView(buf).setFloat32(0, Number(input), false);
        const bits = new DataView(buf).getUint32(0, false).toString(2).padStart(32, '0');
        return `Sign:     ${bits[0]}\nExponent: ${bits.slice(1, 9)}\nMantissa: ${bits.slice(9)}\nHex:      0x${new DataView(buf).getUint32(0, false).toString(16).toUpperCase().padStart(8, '0')}`;
      }
      case 'roman-numeral-converter':
        return /^\d+$/.test(input.trim()) ? toRoman(Number(input)) : String(fromRoman(input));

      // DESIGN (25)
      case 'css-grid-generator': {
        const [cols = '3', gap = '24'] = (param || input).split(',').map((s) => s.trim());
        return `.grid-container {\n  display: grid;\n  grid-template-columns: repeat(${cols}, minmax(0, 1fr));\n  gap: ${gap}px;\n}`;
      }
      case 'css-flexbox-generator': {
        const [align = 'center', justify = 'space-between', gap = '16'] = (param || input).split(',').map((s) => s.trim());
        return `.flex-container {\n  display: flex;\n  align-items: ${align};\n  justify-content: ${justify};\n  gap: ${gap}px;\n}`;
      }
      case 'css-border-radius-blob':
        return `border-radius: ${input.trim()};`;
      case 'css-clip-path-maker':
        return `clip-path: ${input.trim()};`;
      case 'css-filter-playground':
        return `filter: ${input.trim()};`;
      case 'css-transform-playground':
        return `transform: ${input.trim()};`;
      case 'css-cubic-bezier':
        return `transition: transform 240ms cubic-bezier(${input.trim()}), opacity 240ms cubic-bezier(${input.trim()});`;
      case 'css-text-shadow-studio':
        return `text-shadow: ${input.trim()};`;
      case 'css-glassmorphism-gen':
        return `background: rgba(255, 255, 255, 0.72);\nbackdrop-filter: blur(${param || input}px);\nborder: 1px solid rgba(0, 0, 0, 0.12);`;
      case 'css-triangle-generator':
        return `.triangle {\n  width: 0;\n  height: 0;\n  border-left: ${param || input}px solid transparent;\n  border-right: ${param || input}px solid transparent;\n  border-bottom: ${param || input}px solid currentColor;\n}`;
      case 'css-keyframes-pulse':
        return `@keyframes ${input.trim() || 'fadeSlideUp'} {\n  from { opacity: 0; transform: translateY(8px); }\n  to { opacity: 1; transform: translateY(0); }\n}`;
      case 'color-tints-shades': {
        const rgb = hexToRgb(input.trim()) ?? { r: 179, g: 139, b: 109 };
        const hsl = rgbToHsl(rgb);
        return [95, 88, 76, 64, 52, 42, 32, 22, 14, 8].map((l, idx) => `${(idx + 1) * 100 - 50}: ${rgbToHex(hslToRgb({ h: hsl.h, s: hsl.s, l }))}`).join('\n');
      }
      case 'color-complementary': {
        const rgb = hexToRgb(input.trim()) ?? { r: 29, g: 78, b: 216 };
        const hsl = rgbToHsl(rgb);
        const comp = rgbToHex(hslToRgb({ h: (hsl.h + 180) % 360, s: hsl.s, l: hsl.l }));
        return `Base:          ${rgbToHex(rgb)}\nComplementary: ${comp}\nContrast vs White: ${contrastRatio(rgb, { r: 255, g: 255, b: 255 }).toFixed(2)}:1`;
      }
      case 'color-triadic-palette': {
        const hsl = rgbToHsl(hexToRgb(input.trim()) ?? { r: 37, g: 99, b: 235 });
        return [0, 120, 240].map((d) => rgbToHex(hslToRgb({ h: (hsl.h + d) % 360, s: hsl.s, l: hsl.l }))).join('\n');
      }
      case 'color-analogous-palette': {
        const hsl = rgbToHsl(hexToRgb(input.trim()) ?? { r: 179, g: 139, b: 109 });
        return [-30, 0, 30].map((d) => rgbToHex(hslToRgb({ h: (hsl.h + d + 360) % 360, s: hsl.s, l: hsl.l }))).join('\n');
      }
      case 'color-mixer': {
        const [c1 = '#000000', c2 = '#FFFFFF'] = input.split(',').map((s) => s.trim());
        const r1 = hexToRgb(c1) ?? { r: 0, g: 0, b: 0 }, r2 = hexToRgb(c2) ?? { r: 255, g: 255, b: 255 };
        const t = Math.max(0, Math.min(1, (Number(param) || 50) / 100));
        return rgbToHex({ r: r1.r + (r2.r - r1.r) * t, g: r1.g + (r2.g - r1.g) * t, b: r1.b + (r2.b - r1.b) * t });
      }
      case 'hex-to-rgb-tool': {
        const rgb = hexToRgb(input.trim());
        return rgb ? `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})\nrgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 1)` : 'Invalid HEX';
      }
      case 'rgb-to-hex-tool': {
        const [r = 0, g = 0, b = 0] = input.split(/[\s,]+/).map(Number);
        return rgbToHex({ r, g, b });
      }
      case 'hex-to-hsl-tool': {
        const rgb = hexToRgb(input.trim());
        if (!rgb) return 'Invalid HEX';
        const hsl = rgbToHsl(rgb);
        return `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
      }
      case 'hsl-to-hex-tool': {
        const [h = 0, s = 50, l = 50] = input.replace(/%/g, '').split(/[\s,]+/).map(Number);
        return rgbToHex(hslToRgb({ h, s, l }));
      }
      case 'hex-to-cmyk-tool': {
        const rgb = hexToRgb(input.trim());
        if (!rgb) return 'Invalid HEX';
        const r = rgb.r / 255, g = rgb.g / 255, b = rgb.b / 255;
        const k = 1 - Math.max(r, g, b);
        if (k === 1) return 'cmyk(0%, 0%, 0%, 100%)';
        const c = Math.round(((1 - r - k) / (1 - k)) * 100);
        const m = Math.round(((1 - g - k) / (1 - k)) * 100);
        const y = Math.round(((1 - b - k) / (1 - k)) * 100);
        return `cmyk(${c}%, ${m}%, ${y}%, ${Math.round(k * 100)}%)`;
      }
      case 'color-blindness-sim': {
        const rgb = hexToRgb(input.trim()) ?? { r: 179, g: 139, b: 109 };
        return `Original:     ${rgbToHex(rgb)}\nGrayscale:    ${rgbToHex({ r: rgb.r * 0.3 + rgb.g * 0.59 + rgb.b * 0.11, g: rgb.r * 0.3 + rgb.g * 0.59 + rgb.b * 0.11, b: rgb.r * 0.3 + rgb.g * 0.59 + rgb.b * 0.11 })}\nContrast vs #FFF: ${contrastRatio(rgb, { r: 255, g: 255, b: 255 }).toFixed(2)}:1`;
      }
      case 'tailwind-color-matcher': {
        const rgb = hexToRgb(input.trim()) ?? { r: 75, g: 85, b: 99 };
        const ref: Array<[string, string]> = [['zinc-950', '#09090b'], ['zinc-700', '#3f3f46'], ['gray-600', '#4b5563'], ['stone-200', '#e7e5e4'], ['blue-600', '#2563eb'], ['emerald-600', '#059669'], ['red-600', '#dc2626'], ['amber-600', '#d97706']];
        const dist = (hex: string) => { const c = hexToRgb(hex)!; return (c.r - rgb.r) ** 2 + (c.g - rgb.g) ** 2 + (c.b - rgb.b) ** 2; };
        const best = [...ref].sort((a, b) => dist(a[1]) - dist(b[1]))[0];
        return `Nearest Token: ${best[0]} (${best[1]})`;
      }
      case 'typography-scale-calc': {
        const base = Math.max(10, Number(input) || 16), ratio = Math.max(1.05, Number(param) || 1.25);
        return [-1, 0, 1, 2, 3, 4, 5].map((step) => {
          const px = base * Math.pow(ratio, step);
          return `Step ${step >= 0 ? `+${step}` : step}: ${px.toFixed(1)}px (${(px / base).toFixed(3)}rem)`;
        }).join('\n');
      }
      case 'fluid-clamp-generator': {
        const [minPx = 16, maxPx = 48] = input.split(',').map(Number);
        const [vwMin = 375, vwMax = 1280] = param.split(',').map(Number);
        const slope = ((maxPx - minPx) / Math.max(1, vwMax - vwMin)) * 100;
        const yInt = (minPx - (slope / 100) * vwMin) / 16;
        return `font-size: clamp(${(minPx / 16).toFixed(3)}rem, ${yInt.toFixed(3)}rem + ${slope.toFixed(3)}vw, ${(maxPx / 16).toFixed(3)}rem);`;
      }
      case 'neo-brutalism-css': {
        const col = input.trim() || '#2563eb';
        return `.card-accent {\n  background: ${col};\n  color: #ffffff;\n  border: 2px solid #09090b;\n  border-radius: 8px;\n  box-shadow: 4px 4px 0 #09090b;\n}`;
      }
      case 'neumorphism-css': {
        const bg = input.trim() || '#f4f4f5';
        return `.surface-soft {\n  background: ${bg};\n  border-radius: 14px;\n  box-shadow: 8px 8px 18px rgba(0,0,0,0.08), -8px -8px 18px rgba(255,255,255,0.85);\n}`;
      }
      case 'css-button-generator': {
        const bg = input.trim() || '#2563eb';
        return `.btn-primary {\n  display: inline-flex;\n  align-items: center;\n  padding: 0.625rem 1.25rem;\n  background: ${bg};\n  color: #ffffff;\n  border-radius: 8px;\n  font-weight: 600;\n}\n.btn-primary:focus-visible {\n  outline: 2px solid ${bg};\n  outline-offset: 2px;\n}`;
      }
      case 'sql-in-clause-gen': {
        const vals = input.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
        return `IN (\n  ${vals.map((v) => `'${v.replace(/'/g, "''")}'`).join(',\n  ')}\n)`;
      }
      case 'regex-match-extractor': {
        const re = new RegExp(param || '\\w+', 'g');
        return (input.match(re) ?? []).join('\n');
      }
      case 'git-branch-slugifier': {
        const prefix = (param || 'feat').replace(/[^a-z0-9-]/gi, '').toLowerCase() || 'feat';
        const slug = input.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return `${prefix}/${slug}`;
      }
      default:
        return input;
    }
  } catch (err) {
    return `Error: ${err instanceof Error ? err.message : String(err)}`;
  }
}

export default function DevEngineTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const spec = useMemo(
    () => DEV_CATALOG.find((item) => item.id === toolId) ?? DEV_CATALOG[0],
    [toolId],
  );

  const [input, setInput] = useState(spec.sample);
  const [param, setParam] = useState(spec.defaultParam ?? '');

  useEffect(() => {
    setInput(spec.sample);
    setParam(spec.defaultParam ?? '');
  }, [spec]);

  const output = useMemo(() => runDevTransform(spec.id, input, param), [spec.id, input, param]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--edge)] pb-3">
        {spec.paramLabel ? (
          <div className="w-64">
            <label className="td-label mb-1 block">{spec.paramLabel}</label>
            <input
              type="text"
              value={param}
              onChange={(e) => setParam(e.target.value)}
              className="td-input h-9 font-mono text-xs"
            />
          </div>
        ) : (
          <div className="font-mono text-xs text-[var(--ink-3)]">
            {pick('本地实时计算', 'Real-time local developer workbench')}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setInput(spec.sample)} className="td-btn">
            <Sparkles className="size-3.5" />
            <span>{t.common.sample}</span>
          </button>
          <button type="button" onClick={() => setInput('')} className="td-btn">
            <Eraser className="size-3.5" />
            <span>{t.common.clear}</span>
          </button>
          <CopyButton text={output} />
          <button
            type="button"
            onClick={() => downloadText(output, `${spec.id}.txt`)}
            disabled={!output}
            className="td-btn td-btn-primary"
          >
            <Download className="size-3.5" />
            <span>{t.common.download}</span>
          </button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <span className="td-label">{t.common.input}</span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={14}
            spellCheck={false}
            className="td-textarea min-h-[300px]"
          />
        </div>
        <div className="space-y-1.5">
          <span className="td-label">{t.common.output}</span>
          <textarea
            value={output}
            readOnly
            rows={14}
            spellCheck={false}
            className="td-textarea min-h-[300px] bg-[var(--paper-2)]"
          />
        </div>
      </div>
    </div>
  );
}
