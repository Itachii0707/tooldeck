import { useEffect, useMemo, useState } from 'react';
import { Download, Eraser, Sparkles } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { useI18n } from '../../i18n';
import { downloadText } from '../../lib/format';
import { TEXT_CATALOG } from '../catalog/textCatalog';

const MORSE_MAP: Record<string, string> = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.', G: '--.', H: '....',
  I: '..', J: '.---', K: '-.-', L: '.-..', M: '--', N: '-.', O: '---', P: '.--.',
  Q: '--.-', R: '.-.', S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..', '0': '-----', '1': '.----', '2': '..---', '3': '...--',
  '4': '....-', '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
};
const MORSE_REV = Object.fromEntries(Object.entries(MORSE_MAP).map(([k, v]) => [v, k]));

const NATO_MAP: Record<string, string> = {
  A: 'Alpha', B: 'Bravo', C: 'Charlie', D: 'Delta', E: 'Echo', F: 'Foxtrot',
  G: 'Golf', H: 'Hotel', I: 'India', J: 'Juliett', K: 'Kilo', L: 'Lima',
  M: 'Mike', N: 'November', O: 'Oscar', P: 'Papa', Q: 'Quebec', R: 'Romeo',
  S: 'Sierra', T: 'Tango', U: 'Uniform', V: 'Victor', W: 'Whiskey', X: 'X-ray',
  Y: 'Yankee', Z: 'Zulu', '0': 'Zero', '1': 'One', '2': 'Two', '3': 'Three',
  '4': 'Four', '5': 'Five', '6': 'Six', '7': 'Seven', '8': 'Eight', '9': 'Nine',
};

const UPSIDE_DOWN: Record<string, string> = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ',
  k: 'ʞ', l: 'l', m: 'ɯ', n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ',
  u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z', A: '∀', B: '𐐒', C: 'Ɔ', D: 'ᗡ',
  E: 'Ǝ', F: 'Ⅎ', G: 'פ', H: 'H', I: 'I', J: 'ſ', K: 'ʞ', L: '˥', M: 'W', N: 'N',
  O: 'O', P: 'Ԁ', Q: 'Ό', R: 'ᴚ', S: 'S', T: '┴', U: '∩', V: 'Λ', W: 'M', X: 'X',
  Y: '⅄', Z: 'Z', '?': '¿', '!': '¡', '.': '˙', ',': "'",
};

const SMALL_CAPS: Record<string, string> = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ғ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
  k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 's', t: 'ᴛ',
  u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

const LOREM_SENTENCES = [
  'Precision interfaces prioritize clarity, structure, and measurable contrast across every surface.',
  'Client-side computation keeps documents, keys, and images strictly inside local browser memory.',
  'Typographic hierarchy guides attention without relying on decorative clutter or heavy shadows.',
  'Modular tools load lazily on demand so initial page rendering remains immediate and predictable.',
  'Clean grids scale effortlessly from compact mobile viewports to wide desktop workbenches.',
];

function mapAlphaRange(str: string, upperStart: number, lowerStart: number, digitStart?: number): string {
  return Array.from(str)
    .map((ch) => {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) return String.fromCodePoint(upperStart + (code - 65));
      if (code >= 97 && code <= 122) return String.fromCodePoint(lowerStart + (code - 97));
      if (digitStart && code >= 48 && code <= 57) return String.fromCodePoint(digitStart + (code - 48));
      return ch;
    })
    .join('');
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function countSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  const trimmed = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').replace(/^y/, '');
  const matches = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, matches ? matches.length : 1);
}

function transformText(id: string, input: string, param: string): string {
  const lines = input.replace(/\r\n/g, '\n').split('\n');
  switch (id) {
    case 'reverse-text':
      return Array.from(input).reverse().join('');
    case 'reverse-words':
      return lines.map((l) => l.trim().split(/\s+/).reverse().join(' ')).join('\n');
    case 'reverse-lines':
      return [...lines].reverse().join('\n');
    case 'slug-generator':
      return input
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    case 'remove-accents':
      return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    case 'sort-lines-az':
      return [...lines].sort((a, b) => a.localeCompare(b)).join('\n');
    case 'sort-lines-za':
      return [...lines].sort((a, b) => b.localeCompare(a)).join('\n');
    case 'sort-lines-length':
      return [...lines].sort((a, b) => a.length - b.length).join('\n');
    case 'sort-lines-numeric':
      return [...lines]
        .sort((a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0))
        .join('\n');
    case 'deduplicate-lines':
      return Array.from(new Set(lines)).join('\n');
    case 'shuffle-lines': {
      const copy = [...lines];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy.join('\n');
    }
    case 'remove-blank-lines':
      return lines.filter((l) => l.trim() !== '').join('\n');
    case 'trim-lines':
      return lines.map((l) => l.trim()).join('\n');
    case 'collapse-spaces':
      return lines.map((l) => l.replace(/[ \t]+/g, ' ').trim()).join('\n');
    case 'number-lines':
      return lines.map((l, i) => `${String(i + 1).padStart(2, '0')}. ${l}`).join('\n');
    case 'prefix-suffix-lines': {
      const [prefix = '', suffix = ''] = param.split('|');
      return lines.map((l) => `${prefix}${l}${suffix}`).join('\n');
    }
    case 'wrap-lines': {
      const width = Math.max(10, Math.min(200, Number(param) || 60));
      return lines
        .map((line) => {
          const words = line.split(/\s+/);
          const out: string[] = [];
          let cur = '';
          for (const w of words) {
            if (!cur) cur = w;
            else if (cur.length + 1 + w.length <= width) cur += ` ${w}`;
            else {
              out.push(cur);
              cur = w;
            }
          }
          if (cur) out.push(cur);
          return out.join('\n');
        })
        .join('\n');
    }
    case 'join-lines':
      return lines.filter((l) => l.trim() !== '').join(param || ', ');
    case 'split-to-lines':
      return input
        .split(param || ',')
        .map((s) => s.trim())
        .filter(Boolean)
        .join('\n');
    case 'indent-lines':
      return lines.map((l) => (l ? `  ${l}` : '')).join('\n');
    case 'unindent-lines': {
      const indents = lines
        .filter((l) => l.trim().length > 0)
        .map((l) => l.match(/^[ \t]*/)?.[0].length ?? 0);
      const min = indents.length ? Math.min(...indents) : 0;
      return lines.map((l) => l.slice(min)).join('\n');
    }
    case 'extract-emails':
      return Array.from(new Set(input.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g) ?? [])).join('\n');
    case 'extract-urls':
      return Array.from(new Set(input.match(/https?:\/\/[^\s<>"')\]]+/gi) ?? [])).join('\n');
    case 'extract-ips':
      return Array.from(
        new Set(
          (input.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) ?? []).filter((ip) =>
            ip.split('.').every((oct) => Number(oct) <= 255),
          ),
        ),
      ).join('\n');
    case 'extract-numbers':
      return (input.match(/-?\d+(?:\.\d+)?/g) ?? []).join('\n');
    case 'extract-hashtags':
      return Array.from(new Set(input.match(/#[a-zA-Z0-9_\u4e00-\u9fff]+/g) ?? [])).join('\n');
    case 'extract-mentions':
      return Array.from(new Set(input.match(/@[a-zA-Z0-9_.-]+/g) ?? [])).join('\n');
    case 'extract-hex-colors':
      return Array.from(new Set(input.match(/#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g) ?? [])).join('\n');
    case 'extract-domains': {
      const urls = input.match(/https?:\/\/([a-zA-Z0-9.-]+)/gi) ?? [];
      const emails = input.match(/@([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g) ?? [];
      const all = [
        ...urls.map((u) => u.replace(/^https?:\/\//i, '')),
        ...emails.map((e) => e.slice(1)),
      ];
      return Array.from(new Set(all)).join('\n');
    }
    case 'find-replace-regex': {
      const [findStr = '', repStr = ''] = param.split('=>').map((s) => s.trim());
      if (!findStr) return input;
      return input.split(findStr).join(repStr);
    }
    case 'rot13-cipher':
      return input.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
      });
    case 'caesar-cipher': {
      const shift = (((Number(param) || 0) % 26) + 26) % 26;
      return input.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(((c.charCodeAt(0) - base + shift) % 26) + base);
      });
    }
    case 'atbash-cipher':
      return input.replace(/[a-zA-Z]/g, (c) => {
        const base = c <= 'Z' ? 65 : 97;
        return String.fromCharCode(base + (25 - (c.charCodeAt(0) - base)));
      });
    case 'morse-encode':
      return input
        .toUpperCase()
        .split(/\s+/)
        .map((word) =>
          Array.from(word)
            .map((ch) => MORSE_MAP[ch] ?? '')
            .filter(Boolean)
            .join(' '),
        )
        .filter(Boolean)
        .join(' / ');
    case 'morse-decode':
      return input
        .trim()
        .split(/\s*\/\s*/)
        .map((word) =>
          word
            .trim()
            .split(/\s+/)
            .map((code) => MORSE_REV[code] ?? '')
            .join(''),
        )
        .join(' ');
    case 'nato-phonetic':
      return Array.from(input.toUpperCase())
        .map((ch) => (ch === ' ' ? '/' : NATO_MAP[ch] ?? ch))
        .join(' ');
    case 'text-to-binary':
      return Array.from(new TextEncoder().encode(input))
        .map((b) => b.toString(2).padStart(8, '0'))
        .join(' ');
    case 'binary-to-text': {
      const bytes = input
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((b) => parseInt(b, 2))
        .filter((n) => !Number.isNaN(n));
      return new TextDecoder().decode(new Uint8Array(bytes));
    }
    case 'text-to-hex':
      return Array.from(new TextEncoder().encode(input))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join(' ');
    case 'hex-to-text': {
      const clean = input.replace(/[^0-9a-fA-F]/g, '');
      const bytes: number[] = [];
      for (let i = 0; i + 1 < clean.length; i += 2) {
        bytes.push(parseInt(clean.slice(i, i + 2), 16));
      }
      return new TextDecoder().decode(new Uint8Array(bytes));
    }
    case 'text-to-octal':
      return Array.from(new TextEncoder().encode(input))
        .map((b) => b.toString(8).padStart(3, '0'))
        .join(' ');
    case 'text-to-ascii-dec':
      return Array.from(input)
        .map((ch) => ch.codePointAt(0) ?? 0)
        .join(' ');
    case 'ascii-dec-to-text':
      return input
        .trim()
        .split(/[\s,]+/)
        .map((n) => Number(n))
        .filter((n) => Number.isInteger(n) && n >= 0 && n <= 0x10ffff)
        .map((n) => String.fromCodePoint(n))
        .join('');
    case 'unicode-escape':
      return Array.from(input)
        .map((ch) => {
          const cp = ch.codePointAt(0) ?? 0;
          if (cp <= 0x7f) return ch;
          return cp <= 0xffff ? `\\u${cp.toString(16).padStart(4, '0')}` : `\\u{${cp.toString(16)}}`;
        })
        .join('');
    case 'unicode-unescape':
      return input
        .replace(/\\u\{([0-9a-fA-F]+)\}/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
        .replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));
    case 'json-string-escape':
      return JSON.stringify(input).slice(1, -1);
    case 'json-string-unescape':
      try {
        return JSON.parse(`"${input.replace(/^"|"$/g, '')}"`) as string;
      } catch {
        return input;
      }
    case 'upside-down-text':
    case 'mirror-text':
      return Array.from(input)
        .reverse()
        .map((c) => UPSIDE_DOWN[c] ?? c)
        .join('');
    case 'small-caps-text':
      return Array.from(input.toLowerCase())
        .map((c) => SMALL_CAPS[c] ?? c)
        .join('');
    case 'bold-unicode-text':
      return mapAlphaRange(input, 0x1d400, 0x1d41a, 0x1d7ce);
    case 'italic-unicode-text':
      return mapAlphaRange(input, 0x1d434, 0x1d44e);
    case 'monospace-unicode-text':
      return mapAlphaRange(input, 0x1d670, 0x1d68a, 0x1d7f6);
    case 'circled-text':
      return Array.from(input)
        .map((ch) => {
          const c = ch.charCodeAt(0);
          if (c >= 65 && c <= 90) return String.fromCodePoint(0x24b6 + (c - 65));
          if (c >= 97 && c <= 122) return String.fromCodePoint(0x24d0 + (c - 97));
          if (c >= 49 && c <= 57) return String.fromCodePoint(0x2460 + (c - 49));
          if (c === 48) return '⓪';
          return ch;
        })
        .join('');
    case 'mocking-sponge-case': {
      let toggle = false;
      return Array.from(input)
        .map((ch) => {
          if (!/[a-zA-Z]/.test(ch)) return ch;
          toggle = !toggle;
          return toggle ? ch.toLowerCase() : ch.toUpperCase();
        })
        .join('');
    }
    case 'zalgo-text':
      return Array.from(input)
        .map((c) => (c.trim() ? `${c}\u0301\u0328\u0336` : c))
        .join('');
    case 'lorem-ipsum-generator': {
      const count = Math.max(1, Math.min(20, Number(param) || 3));
      return Array.from({ length: count }, (_, i) =>
        [0, 1, 2].map((k) => LOREM_SENTENCES[(i + k) % LOREM_SENTENCES.length]).join(' '),
      ).join('\n\n');
    }
    case 'dummy-names-generator': {
      const first = ['Maya', 'Liam', 'Elena', 'Noah', 'Aria', 'Lucas', 'Nadia', 'Ethan', 'Sora', 'Leo'];
      const last = ['Patel', 'Chen', 'Kim', 'Rivera', 'Novak', 'Sato', 'Brooks', 'Silva', 'Hassan', 'Weber'];
      const count = Math.max(1, Math.min(50, Number(param) || 10));
      return Array.from(
        { length: count },
        (_, i) => `${first[i % first.length]} ${last[(i * 3 + 1) % last.length]}`,
      ).join('\n');
    }
    case 'dummy-emails-generator': {
      const users = ['alex', 'sam', 'taylor', 'jordan', 'morgan', 'casey', 'riley', 'jamie', 'drew', 'quinn'];
      const domains = ['example.com', 'acme.test', 'workbench.dev', 'local.org'];
      const count = Math.max(1, Math.min(50, Number(param) || 10));
      return Array.from(
        { length: count },
        (_, i) => `${users[i % users.length]}.${i + 1}@${domains[i % domains.length]}`,
      ).join('\n');
    }
    case 'strip-html-tags':
      return input.replace(/<[^>]+>/g, ' ').replace(/\s{2,}/g, ' ').trim();
    case 'strip-markdown':
      return input
        .replace(/```[\s\S]*?```/g, '')
        .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
        .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
        .replace(/^#{1,6}\s+/gm, '')
        .replace(/[*_~`>]/g, '')
        .trim();
    case 'smart-to-straight-quotes':
      return input
        .replace(/[“”]/g, '"')
        .replace(/[‘’]/g, "'")
        .replace(/[—–]/g, '-')
        .replace(/…/g, '...');
    case 'tabs-to-spaces':
      return input.replace(/\t/g, '  ');
    case 'spaces-to-tabs':
      return lines.map((l) => l.replace(/^( {2})+/g, (m) => '\t'.repeat(m.length / 2))).join('\n');
    case 'crlf-to-lf':
      return input.replace(/\r\n/g, '\n');
    case 'lf-to-crlf':
      return input.replace(/\r?\n/g, '\r\n');
    case 'palindrome-checker': {
      const clean = input.toLowerCase().replace(/[^a-z0-9]/g, '');
      const rev = Array.from(clean).reverse().join('');
      const isPal = clean.length > 0 && clean === rev;
      return `Normalized: "${clean}"\nReversed:   "${rev}"\nResult:     ${isPal ? 'YES — Palindrome' : 'NO — Not a palindrome'}`;
    }
    case 'anagram-checker': {
      const [a = '', b = ''] = lines;
      const norm = (s: string) => Array.from(s.toLowerCase().replace(/[^a-z0-9]/g, '')).sort().join('');
      const na = norm(a);
      const nb = norm(b);
      return `Line 1 sorted: "${na}"\nLine 2 sorted: "${nb}"\nResult: ${na && na === nb ? 'YES — Anagrams' : 'NO — Not anagrams'}`;
    }
    case 'levenshtein-distance': {
      const [a = '', b = ''] = lines;
      const dist = levenshtein(a, b);
      const maxLen = Math.max(a.length, b.length, 1);
      const sim = Math.round(((maxLen - dist) / maxLen) * 1000) / 10;
      return `String A: "${a}" (${a.length} chars)\nString B: "${b}" (${b.length} chars)\nLevenshtein Distance: ${dist}\nSimilarity: ${sim}%`;
    }
    case 'readability-flesch': {
      const sentences = Math.max(1, (input.match(/[.!?]+/g) ?? []).length);
      const words = input.trim().split(/\s+/).filter(Boolean);
      const syllables = words.reduce((acc, w) => acc + countSyllables(w), 0);
      const wCount = Math.max(1, words.length);
      const score = 206.835 - 1.015 * (wCount / sentences) - 84.6 * (syllables / wCount);
      const grade = 0.39 * (wCount / sentences) + 11.8 * (syllables / wCount) - 15.59;
      return `Words: ${words.length}\nSentences: ${sentences}\nEstimated Syllables: ${syllables}\nFlesch Reading Ease: ${score.toFixed(1)} / 100\nFlesch-Kincaid Grade: ${Math.max(0, grade).toFixed(1)}`;
    }
    case 'char-frequency-table': {
      const freq = new Map<string, number>();
      const chars = Array.from(input);
      for (const c of chars) freq.set(c, (freq.get(c) ?? 0) + 1);
      return Array.from(freq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 30)
        .map(([ch, n]) => {
          const label = ch === ' ' ? '[space]' : ch === '\n' ? '[newline]' : ch;
          const pct = ((n / Math.max(1, chars.length)) * 100).toFixed(1);
          return `${label.padEnd(10)} ${String(n).padStart(4)}  (${pct}%)`;
        })
        .join('\n');
    }
    case 'pig-latin':
      return input.replace(/\b([a-zA-Z]+)\b/g, (word) => {
        if (/^[aeiou]/i.test(word)) return `${word}way`;
        const m = /^([^aeiou]+)(.*)$/i.exec(word);
        return m ? `${m[2]}${m[1].toLowerCase()}ay` : word;
      });
    case 'title-case-ap': {
      const minor = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'nor', 'of', 'on', 'or', 'the', 'to', 'up']);
      const words = input.trim().split(/\s+/);
      return words
        .map((w, i) => {
          const low = w.toLowerCase();
          if (i > 0 && i < words.length - 1 && minor.has(low)) return low;
          return low.charAt(0).toUpperCase() + low.slice(1);
        })
        .join(' ');
    }
    case 'sentence-case-formatter':
      return input
        .toLowerCase()
        .replace(/(^\s*[a-z]|[.!?]\s+[a-z])/g, (m) => m.toUpperCase());
    case 'whitespace-visualizer':
      return input.replace(/ /g, '·').replace(/\t/g, '→\t').replace(/\n/g, '↵\n');
    case 'duplicate-word-finder': {
      const freq = new Map<string, number>();
      for (const w of input.toLowerCase().match(/[a-z0-9]+/g) ?? []) {
        freq.set(w, (freq.get(w) ?? 0) + 1);
      }
      return Array.from(freq.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 30)
        .map(([w, c]) => `${w.padEnd(20)} ${c}`)
        .join('\n');
    }
    case 'extract-phone-numbers':
      return Array.from(new Set(input.match(/(?:\+?\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}/g) ?? [])).join('\n');
    case 'markdown-link-extractor':
      return Array.from(input.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)).map((m) => `${m[1]} -> ${m[2]}`).join('\n');
    case 'markdown-toc-generator':
      return input
        .split(/\r?\n/)
        .map((l) => /^(#{1,4})\s+(.+)$/.exec(l.trim()))
        .filter((m): m is RegExpExecArray => Boolean(m))
        .map((m) => {
          const indent = '  '.repeat(m[1].length - 1);
          const slug = m[2].toLowerCase().replace(/[^a-z0-9\s-]/g, '').trim().replace(/\s+/g, '-');
          return `${indent}- [${m[2]}](#${slug})`;
        })
        .join('\n');
    case 'sentence-counter': {
      const sents = input.split(/[.!?]+/).filter((s) => s.trim().length > 0);
      const paras = input.split(/\n\s*\n/).filter((p) => p.trim().length > 0);
      const words = input.trim().split(/\s+/).filter(Boolean).length;
      return `Sentences: ${sents.length}\nParagraphs: ${paras.length}\nWords: ${words}\nAvg words/sentence: ${(words / Math.max(1, sents.length)).toFixed(1)}`;
    }
    default:
      return input;
  }
}

export default function TextEngineTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const spec = useMemo(
    () => TEXT_CATALOG.find((item) => item.id === toolId) ?? TEXT_CATALOG[0],
    [toolId],
  );

  const [input, setInput] = useState(spec.sample);
  const [param, setParam] = useState(spec.defaultParam ?? '');

  useEffect(() => {
    setInput(spec.sample);
    setParam(spec.defaultParam ?? '');
  }, [spec]);

  const output = useMemo(() => transformText(spec.id, input, param), [spec.id, input, param]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--edge)] pb-3">
        {spec.hasParam ? (
          <div className="w-64">
            <label className="td-label mb-1 block">{spec.paramLabel ?? 'Parameter'}</label>
            <input
              type="text"
              value={param}
              onChange={(e) => setParam(e.target.value)}
              className="td-input h-9 font-mono text-xs"
            />
          </div>
        ) : (
          <div className="font-mono text-xs text-[var(--ink-3)]">
            {pick('实时本地文本处理', 'Real-time local text transform')}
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
          <div className="flex items-center justify-between">
            <span className="td-label">{t.common.input}</span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--ink-3)]">
              {input.length} {t.common.characters}
            </span>
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            rows={13}
            spellCheck={false}
            className="td-textarea min-h-[280px]"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="td-label">{t.common.output}</span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--ink-3)]">
              {output.split('\n').length} {t.common.lines}
            </span>
          </div>
          <textarea
            value={output}
            readOnly
            rows={13}
            spellCheck={false}
            className="td-textarea min-h-[280px] bg-[var(--paper-2)]"
          />
        </div>
      </div>
    </div>
  );
}
