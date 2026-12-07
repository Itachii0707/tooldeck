import { useEffect, useMemo, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { useI18n } from '../../i18n';
import { digestText, md5Text } from '../../lib/crypto';
import { encodeBase64Utf8, decodeBase64Utf8 } from '../../lib/codecs';
import { SECURITY_CATALOG } from '../catalog/securityCatalog';

const WORDS = [
  'amber', 'anchor', 'atlas', 'beacon', 'birch', 'breeze', 'canyon', 'cedar',
  'cipher', 'cobalt', 'compass', 'copper', 'crest', 'delta', 'ember', 'falcon',
  'fjord', 'flint', 'forest', 'fossil', 'glacier', 'granite', 'harbor', 'horizon',
  'indigo', 'island', 'ivory', 'jasper', 'juniper', 'kernel', 'lantern', 'marble',
  'meadow', 'meteor', 'monolith', 'nebula', 'north', 'obsidian', 'ochre', 'olive',
  'orbit', 'paper', 'pebble', 'pillar', 'pine', 'planet', 'prism', 'quartz',
  'ridge', 'river', 'saffron', 'sand', 'signal', 'silver', 'slate', 'solar',
  'spark', 'spruce', 'stone', 'summit', 'timber', 'topaz', 'valley', 'vector',
];

function crc32(str: string): number {
  const bytes = new TextEncoder().encode(str);
  let crc = 0xffffffff;
  for (const b of bytes) {
    crc ^= b;
    for (let i = 0; i < 8; i++) {
      crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
    }
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function toHex(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join('');
}

function b64UrlBytes(bytes: Uint8Array): string {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function generateUuidV7(): string {
  const ts = BigInt(Date.now());
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const h = toHex(bytes);
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export default function SecurityEngineTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const spec = useMemo(
    () => SECURITY_CATALOG.find((item) => item.id === toolId) ?? SECURITY_CATALOG[0],
    [toolId],
  );

  const [input, setInput] = useState(spec.sample);
  const [secret, setSecret] = useState(spec.defaultSecret ?? '');
  const [output, setOutput] = useState('');
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    setInput(spec.sample);
    setSecret(spec.defaultSecret ?? '');
  }, [spec]);

  useEffect(() => {
    let active = true;
    const compute = async () => {
      try {
        let res = '';
        switch (spec.id) {
          case 'sha1-hash':
            res = await digestText('SHA-1', input);
            break;
          case 'sha256-hash':
            res = await digestText('SHA-256', input);
            break;
          case 'sha384-hash':
            res = await digestText('SHA-384', input);
            break;
          case 'sha512-hash':
            res = await digestText('SHA-512', input);
            break;
          case 'md5-hash':
            res = md5Text(input);
            break;
          case 'crc32-checksum': {
            const val = crc32(input);
            res = `Hex: 0x${val.toString(16).padStart(8, '0').toUpperCase()}\nUnsigned Int: ${val}`;
            break;
          }
          case 'hmac-sha256':
          case 'hmac-sha512': {
            const hashName = spec.id === 'hmac-sha512' ? 'SHA-512' : 'SHA-256';
            const key = await crypto.subtle.importKey(
              'raw',
              new TextEncoder().encode(secret || ' '),
              { name: 'HMAC', hash: hashName },
              false,
              ['sign'],
            );
            const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(input)));
            res = `Hex:    ${toHex(sig)}\nBase64: ${btoa(String.fromCharCode(...sig))}`;
            break;
          }
          case 'pbkdf2-derive': {
            const km = await crypto.subtle.importKey('raw', new TextEncoder().encode(input), 'PBKDF2', false, ['deriveBits']);
            const bits = await crypto.subtle.deriveBits(
              { name: 'PBKDF2', salt: new TextEncoder().encode(secret || 'salt'), iterations: 100000, hash: 'SHA-256' },
              km,
              256,
            );
            res = `256-bit Derived Key (100k PBKDF2-SHA256):\n${toHex(bits)}`;
            break;
          }
          case 'jwt-hs256-signer': {
            const header = b64UrlBytes(new TextEncoder().encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
            const payloadObj = JSON.parse(input);
            const payload = b64UrlBytes(new TextEncoder().encode(JSON.stringify(payloadObj)));
            const signingInput = `${header}.${payload}`;
            const key = await crypto.subtle.importKey(
              'raw',
              new TextEncoder().encode(secret || 'secret'),
              { name: 'HMAC', hash: 'SHA-256' },
              false,
              ['sign'],
            );
            const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signingInput)));
            res = `${signingInput}.${b64UrlBytes(sig)}`;
            break;
          }
          case 'uuid-v7-generator': {
            const count = Math.max(1, Math.min(100, Number(input) || 10));
            res = Array.from({ length: count }, () => generateUuidV7()).join('\n');
            break;
          }
          case 'random-hex-token': {
            const bytes = Math.max(4, Math.min(128, Number(input) || 32));
            res = toHex(crypto.getRandomValues(new Uint8Array(bytes)));
            break;
          }
          case 'random-base64-key': {
            const bytes = Math.max(8, Math.min(128, Number(input) || 32));
            res = b64UrlBytes(crypto.getRandomValues(new Uint8Array(bytes)));
            break;
          }
          case 'passphrase-generator': {
            const wordsCount = Math.max(3, Math.min(12, Number(input) || 5));
            const rand = crypto.getRandomValues(new Uint32Array(wordsCount));
            const chosen = Array.from(rand).map((n) => WORDS[n % WORDS.length]);
            res = `${chosen.join('-')}\n\nEntropy: ~${Math.round(wordsCount * Math.log2(WORDS.length))} bits (${wordsCount} words)`;
            break;
          }
          case 'password-strength-meter': {
            let pool = 0;
            if (/[a-z]/.test(input)) pool += 26;
            if (/[A-Z]/.test(input)) pool += 26;
            if (/[0-9]/.test(input)) pool += 10;
            if (/[^a-zA-Z0-9]/.test(input)) pool += 32;
            const bits = input.length * (pool > 0 ? Math.log2(pool) : 0);
            const label = bits >= 90 ? 'Very Strong' : bits >= 65 ? 'Strong' : bits >= 45 ? 'Moderate' : 'Weak';
            res = `Length: ${input.length} chars\nCharset Size: ${pool}\nEntropy: ${bits.toFixed(1)} bits\nRating: ${label}`;
            break;
          }
          case 'basic-auth-encoder':
            res = `Authorization: Basic ${encodeBase64Utf8(input)}`;
            break;
          case 'basic-auth-decoder': {
            const raw = input.trim().replace(/^Basic\s+/i, '');
            res = decodeBase64Utf8(raw);
            break;
          }
          case 'csp-nonce-generator': {
            const count = Math.max(1, Math.min(20, Number(input) || 5));
            res = Array.from({ length: count }, () => {
              const b = crypto.getRandomValues(new Uint8Array(16));
              return `nonce-${btoa(String.fromCharCode(...b))}`;
            }).join('\n');
            break;
          }
          case 'sri-hash-generator': {
            const buf = await crypto.subtle.digest('SHA-384', new TextEncoder().encode(input));
            const b64 = btoa(String.fromCharCode(...new Uint8Array(buf)));
            res = `sha384-${b64}\n\n<script src="..." integrity="sha384-${b64}" crossorigin="anonymous"></script>`;
            break;
          }
          case 'ecdsa-keygen': {
            const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
            const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
            const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
            res = JSON.stringify({ publicKey: pub, privateKey: priv }, null, 2);
            break;
          }
          case 'rsa-oaep-keygen': {
            const kp = await crypto.subtle.generateKey(
              { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
              true,
              ['encrypt', 'decrypt'],
            );
            const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
            const priv = await crypto.subtle.exportKey('jwk', kp.privateKey);
            res = JSON.stringify({ publicKey: pub, privateKey: priv }, null, 2);
            break;
          }
          case 'pem-inspector': {
            const header = /-----BEGIN ([^-]+)-----/.exec(input)?.[1] ?? 'Unknown';
            const body = input.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
            const bytes = Math.floor((body.length * 3) / 4);
            res = `PEM Type: ${header}\nEncoded Base64 Length: ${body.length}\nApprox. DER Bytes: ${bytes}`;
            break;
          }
          case 'checksum-verifier': {
            const a = input.trim().toLowerCase();
            const b = secret.trim().toLowerCase();
            res = a && a === b ? `MATCH — Checksums are identical (${a.length} chars)` : `MISMATCH — Values do not match`;
            break;
          }
          case 'pin-code-generator': {
            const digits = Math.max(4, Math.min(12, Number(input) || 6));
            const arr = crypto.getRandomValues(new Uint32Array(10));
            res = Array.from(arr).map((n) => String(n % Math.pow(10, digits)).padStart(digits, '0')).join('\n');
            break;
          }
          case 'api-key-generator': {
            const prefix = input.trim() || 'sk_live_';
            res = Array.from({ length: 5 }, () => `${prefix}${b64UrlBytes(crypto.getRandomValues(new Uint8Array(24)))}`).join('\n');
            break;
          }
        }
        if (active) setOutput(res);
      } catch (err) {
        if (active) setOutput(`Error: ${err instanceof Error ? err.message : String(err)}`);
      }
    };
    void compute();
    return () => { active = false; };
  }, [spec.id, input, secret, nonce]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--edge)] pb-3">
        {spec.hasSecret ? (
          <div className="w-full max-w-md">
            <label className="td-label mb-1 block">
              {spec.id === 'checksum-verifier' ? 'Expected Checksum' : 'Secret / Salt'}
            </label>
            <input
              type="text"
              value={secret}
              onChange={(e) => setSecret(e.target.value)}
              className="td-input font-mono text-xs"
            />
          </div>
        ) : (
          <span className="font-mono text-xs text-[var(--ink-3)]">
            {pick('基于浏览器 Web Crypto API 本地运行', 'Executed locally via Web Crypto API')}
          </span>
        )}

        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setNonce((n) => n + 1)} className="td-btn">
            <RefreshCw className="size-3.5" />
            <span>{t.common.generate}</span>
          </button>
          <CopyButton text={output} />
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <span className="td-label">{t.common.input} / Options</span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={10}
            spellCheck={false}
            className="td-textarea min-h-[220px]"
          />
        </div>
        <div className="space-y-1.5">
          <span className="td-label">{t.common.output}</span>
          <textarea
            value={output}
            readOnly
            rows={10}
            spellCheck={false}
            className="td-textarea min-h-[220px] bg-[var(--paper-2)]"
          />
        </div>
      </div>
    </div>
  );
}
