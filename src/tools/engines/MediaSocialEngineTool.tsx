import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Download, Play, Square } from 'lucide-react';
import { CopyButton } from '../../components/CopyButton';
import { FileDropZone } from '../../components/FileDropZone';
import { useI18n } from '../../i18n';
import { digestBytes, md5Bytes } from '../../lib/crypto';
import { downloadBlob, downloadText } from '../../lib/format';
import { detectFileSignature } from '../../lib/magic-bytes';
import { MEDIA_SOCIAL_CATALOG } from '../catalog/mediaSocialCatalog';

const EMOJIS: Array<[string, string]> = [
  ['🚀', 'rocket launch deploy fast'],
  ['🔒', 'lock security privacy local'],
  ['📄', 'document file pdf page'],
  ['🎨', 'palette design color art'],
  ['⚡', 'lightning zap fast speed'],
  ['🧪', 'test lab experiment science'],
  ['📦', 'package archive zip box'],
  ['🔍', 'search inspect zoom'],
  ['✅', 'check valid pass ok'],
  ['⚠️', 'warning alert caution'],
  ['🛠️', 'tools wrench build dev'],
  ['🌐', 'globe web network url'],
];

function encodeWav(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * numChannels * 2;
  const arrayBuf = new ArrayBuffer(44 + length);
  const view = new DataView(arrayBuf);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + length, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * numChannels * 2, true);
  view.setUint16(32, numChannels * 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, length, true);
  let offset = 44;
  const channels = Array.from({ length: numChannels }, (_, c) => buffer.getChannelData(c));
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < numChannels; c++) {
      const sample = Math.max(-1, Math.min(1, channels[c][i]));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([arrayBuf], { type: 'audio/wav' });
}

export default function MediaSocialEngineTool({ toolId }: { toolId?: string }) {
  const { t, pick } = useI18n();
  const spec = useMemo(
    () => MEDIA_SOCIAL_CATALOG.find((item) => item.id === toolId) ?? MEDIA_SOCIAL_CATALOG[0],
    [toolId],
  );

  const [input, setInput] = useState(spec.sample);
  const [param, setParam] = useState(spec.defaultParam ?? '');
  const [fileInfo, setFileInfo] = useState('');
  const [fileDownload, setFileDownload] = useState<{ blob: Blob; name: string } | null>(null);
  const [playing, setPlaying] = useState(false);
  const [bpmTaps, setBpmTaps] = useState<number[]>([]);
  const [videoUrl, setVideoUrl] = useState('');
  const [snapshotUrl, setSnapshotUrl] = useState('');

  const audioCtxRef = useRef<AudioContext | null>(null);
  const stopAudioRef = useRef<(() => void) | null>(null);
  const waveCanvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const camStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setInput(spec.sample);
    setParam(spec.defaultParam ?? '');
    setFileInfo('');
    setFileDownload(null);
    setBpmTaps([]);
    setSnapshotUrl('');
    return () => {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
      setPlaying(false);
      camStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      camStreamRef.current = null;
    };
  }, [spec]);

  const socialOutput = useMemo(() => {
    if (spec.category !== 'social' && spec.id !== 'pitch-frequency-note' && spec.id !== 'decibel-ratio-calc' && spec.id !== 'base64-to-file-downloader') {
      return '';
    }
    try {
      switch (spec.id) {
        case 'utm-url-builder': {
          const u = new URL(input.trim());
          const [src = 'newsletter', med = 'email', camp = 'launch'] = param.split(',').map((s) => s.trim());
          if (src) u.searchParams.set('utm_source', src);
          if (med) u.searchParams.set('utm_medium', med);
          if (camp) u.searchParams.set('utm_campaign', camp);
          return u.toString();
        }
        case 'share-url-cleaner': {
          const u = new URL(input.trim());
          for (const k of Array.from(u.searchParams.keys())) {
            if (k.startsWith('utm_') || ['fbclid', 'gclid', 'mc_eid', 'igshid'].includes(k)) u.searchParams.delete(k);
          }
          return u.toString();
        }
        case 'whatsapp-link-generator':
          return `https://wa.me/${input.replace(/[^\d]/g, '')}?text=${encodeURIComponent(param)}`;
        case 'mailto-link-builder': {
          const [subj = '', body = ''] = param.split('|').map((s) => s.trim());
          return `mailto:${input.trim()}?subject=${encodeURIComponent(subj)}&body=${encodeURIComponent(body)}`;
        }
        case 'tel-link-generator':
          return `<a href="tel:${input.replace(/[^\d+]/g, '')}">${input.trim()}</a>`;
        case 'sms-link-generator':
          return `sms:${input.replace(/[^\d+]/g, '')}?body=${encodeURIComponent(param)}`;
        case 'twitter-char-counter': {
          const len = Array.from(input).length;
          return `Characters: ${len}\nX / Twitter (280): ${280 - len} remaining\nLinkedIn (3000):   ${3000 - len} remaining\nInstagram (2200):  ${2200 - len} remaining\nTikTok (2200):     ${2200 - len} remaining`;
        }
        case 'twitter-thread-splitter': {
          const words = input.trim().split(/\s+/);
          const chunks: string[] = [];
          let cur = '';
          for (const w of words) {
            if ((cur + ' ' + w).trim().length > 265) { chunks.push(cur.trim()); cur = w; }
            else cur = `${cur} ${w}`.trim();
          }
          if (cur) chunks.push(cur);
          return chunks.map((c, i) => `${i + 1}/${chunks.length} ${c}`).join('\n\n---\n\n');
        }
        case 'linkedin-post-formatter':
          return `Fold Preview (first 210 chars):\n${input.slice(0, 210)}${input.length > 210 ? '…see more' : ''}\n\nTotal Length: ${input.length} / 3000`;
        case 'instagram-caption-spacer':
          return input.replace(/\n\n/g, '\n\u2800\n');
        case 'youtube-timestamp-link': {
          const parts = param.split(':').map(Number);
          const sec = parts.length === 2 ? parts[0] * 60 + parts[1] : Number(param) || 0;
          const u = new URL(input.trim());
          u.searchParams.set('t', `${sec}s`);
          return u.toString();
        }
        case 'youtube-tag-cleaner': {
          const tags = Array.from(new Set(input.split(',').map((s) => s.trim()).filter(Boolean)));
          const joined = tags.join(', ');
          return `${joined}\n\nCount: ${tags.length} tags · ${joined.length} / 500 chars`;
        }
        case 'hashtag-generator-cleaner':
          return Array.from(new Set(input.split(/[\s,]+/).filter(Boolean).map((w) => '#' + w.replace(/^#+/, '').replace(/[^a-zA-Z0-9_]/g, '')))).join(' ');
        case 'ics-calendar-event': {
          const [dt = '2026-12-10 10:00', dur = '45'] = param.split('|').map((s) => s.trim());
          const start = new Date(dt.replace(' ', 'T') + ':00Z');
          const end = new Date(start.getTime() + (Number(dur) || 30) * 60000);
          const fmtIso = (d: Date) => d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
          return `BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//ToolDeck//EN\nBEGIN:VEVENT\nUID:${crypto.randomUUID()}\nDTSTAMP:${fmtIso(new Date())}\nDTSTART:${fmtIso(start)}\nDTEND:${fmtIso(end)}\nSUMMARY:${input.trim()}\nEND:VEVENT\nEND:VCALENDAR`;
        }
        case 'vcard-generator': {
          const [email = '', phone = '', org = ''] = param.split('|').map((s) => s.trim());
          return `BEGIN:VCARD\nVERSION:3.0\nFN:${input.trim()}\nORG:${org}\nTEL:${phone}\nEMAIL:${email}\nEND:VCARD`;
        }
        case 'discord-timestamp-tag': {
          const epoch = Math.floor(new Date(input.trim()).getTime() / 1000);
          if (Number.isNaN(epoch)) return 'Invalid date/time';
          return `<t:${epoch}:F>  (Full Date & Time)\n<t:${epoch}:R>  (Relative Countdown)\n<t:${epoch}:t>  (Short Time)`;
        }
        case 'slack-mrkdwn-preview':
          return input.replace(/\*\*([^*]+)\*\*/g, '*$1*').replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<$2|$1>');
        case 'reading-time-badge': {
          const words = input.trim().split(/\s+/).filter(Boolean).length;
          return `Words: ${words}\nReading Time (~220 wpm): ${Math.max(1, Math.ceil(words / 220))} min\nSpeaking Time (~140 wpm): ${Math.max(1, Math.ceil(words / 140))} min`;
        }
        case 'social-bio-formatter':
          return `Length: ${input.length} chars\nX / GitHub (160): ${160 - input.length} left\nInstagram (150):  ${150 - input.length} left`;
        case 'og-preview-card':
          return `Title (${input.length}/60): ${input.slice(0, 60)}\nDescription (${param.length}/155): ${param.slice(0, 155)}`;
        case 'podcast-show-notes':
          return input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).join('\n');
        case 'emoji-shortcode-search': {
          const q = input.trim().toLowerCase();
          return EMOJIS.filter(([, kw]) => !q || kw.includes(q)).map(([e, kw]) => `${e}  ${kw}`).join('\n');
        }
        case 'pitch-frequency-note': {
          const hz = Math.max(20, Number(input) || 440);
          const midi = Math.round(69 + 12 * Math.log2(hz / 440));
          const notes = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
          return `Frequency: ${hz} Hz\nNearest Note: ${notes[((midi % 12) + 12) % 12]}${Math.floor(midi / 12) - 1} (MIDI ${midi})`;
        }
        case 'decibel-ratio-calc': {
          const ratio = Math.max(1e-9, Number(input) || 1);
          return `Amplitude dB (20·log₁₀): ${(20 * Math.log10(ratio)).toFixed(2)} dB\nPower dB (10·log₁₀):     ${(10 * Math.log10(ratio)).toFixed(2)} dB`;
        }
        case 'social-fancy-unicode': {
          const mapText = (s: string, upA: number, lowA: number, dig0?: number) =>
            Array.from(s)
              .map((ch) => {
                const c = ch.charCodeAt(0);
                if (c >= 65 && c <= 90) return String.fromCodePoint(upA + (c - 65));
                if (c >= 97 && c <= 122) return String.fromCodePoint(lowA + (c - 97));
                if (dig0 && c >= 48 && c <= 57) return String.fromCodePoint(dig0 + (c - 48));
                return ch;
              })
              .join('');
          return [
            `Bold Sans:   ${mapText(input, 0x1d5d4, 0x1d5ee, 0x1d7ec)}`,
            `Italic Sans: ${mapText(input, 0x1d608, 0x1d622)}`,
            `Monospace:   ${mapText(input, 0x1d670, 0x1d68a, 0x1d7f6)}`,
            `Double-Str:  ${mapText(input, 0x1d538, 0x1d552, 0x1d7d8)}`,
          ].join('\n');
        }
        case 'podcast-time-calc': {
          let totalSec = 0;
          for (const line of input.split(/\r?\n/)) {
            const p = line.trim().split(':').map(Number);
            if (p.length === 2 && p.every(Number.isFinite)) totalSec += p[0] * 60 + p[1];
            else if (p.length === 3 && p.every(Number.isFinite)) totalSec += p[0] * 3600 + p[1] * 60 + p[2];
          }
          const h = Math.floor(totalSec / 3600);
          const m = Math.floor((totalSec % 3600) / 60);
          const s = totalSec % 60;
          return `Total Duration: ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')} (${totalSec}s)`;
        }
        default:
          return '';
      }
    } catch (err) {
      return `Error: ${err instanceof Error ? err.message : String(err)}`;
    }
  }, [spec.category, spec.id, input, param]);

  const toggleSynth = () => {
    if (playing) {
      stopAudioRef.current?.();
      stopAudioRef.current = null;
      setPlaying(false);
      return;
    }
    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    if (ctx.state === 'suspended') void ctx.resume();

    if (spec.id === 'tone-generator') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = Math.max(20, Math.min(20000, Number(input) || 440));
      gain.gain.value = 0.15;
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      stopAudioRef.current = () => { osc.stop(); osc.disconnect(); };
      setPlaying(true);
    } else if (spec.id === 'metronome-bpm') {
      const bpm = Math.max(40, Math.min(220, Number(input) || 120));
      const tick = () => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.frequency.value = 880;
        g.gain.setValueAtTime(0.25, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
        osc.connect(g).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.06);
      };
      tick();
      const timer = setInterval(tick, (60 / bpm) * 1000);
      stopAudioRef.current = () => clearInterval(timer);
      setPlaying(true);
    } else if (spec.id === 'white-noise-generator' || spec.id === 'pink-noise-generator' || spec.id === 'brown-noise-generator') {
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      if (spec.id === 'white-noise-generator') {
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      } else if (spec.id === 'pink-noise-generator') {
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < data.length; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179;
          b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;
          b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;
          b5 = -0.7616 * b5 - w * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        }
      } else {
        let lastOut = 0;
        for (let i = 0; i < data.length; i++) {
          const w = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * w) / 1.02;
          lastOut = data[i];
          data[i] *= 3.2;
        }
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const g = ctx.createGain();
      g.gain.value = Math.max(0.02, Math.min(0.5, Number(input) || 0.15));
      src.connect(g).connect(ctx.destination);
      src.start();
      stopAudioRef.current = () => { src.stop(); src.disconnect(); };
      setPlaying(true);
    } else if (spec.id === 'binaural-beats-synth') {
      const beatHz = Math.max(1, Math.min(40, Number(input) || 10));
      const merger = ctx.createChannelMerger(2);
      const oscL = ctx.createOscillator();
      const oscR = ctx.createOscillator();
      const g = ctx.createGain();
      oscL.frequency.value = 200;
      oscR.frequency.value = 200 + beatHz;
      g.gain.value = 0.12;
      oscL.connect(merger, 0, 0);
      oscR.connect(merger, 0, 1);
      merger.connect(g).connect(ctx.destination);
      oscL.start();
      oscR.start();
      stopAudioRef.current = () => { oscL.stop(); oscR.stop(); merger.disconnect(); };
      setPlaying(true);
    } else if (spec.id === 'frequency-sweep-gen') {
      const targetHz = Math.max(100, Math.min(18000, Number(input) || 1200));
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.frequency.setValueAtTime(20, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(targetHz, ctx.currentTime + 4);
      g.gain.value = 0.14;
      osc.connect(g).connect(ctx.destination);
      osc.start();
      stopAudioRef.current = () => { osc.stop(); osc.disconnect(); };
      setPlaying(true);
    }
  };

  const handleAudioFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const ctx = audioCtxRef.current ?? new AudioContext();
    audioCtxRef.current = ctx;
    const decoded = await ctx.decodeAudioData(await f.arrayBuffer());
    setFileInfo(`${f.name} · ${decoded.duration.toFixed(2)}s · ${decoded.sampleRate} Hz · ${decoded.numberOfChannels} ch`);

    if (spec.id === 'audio-waveform-viewer' && waveCanvasRef.current) {
      const c = waveCanvasRef.current;
      const g = c.getContext('2d')!;
      g.clearRect(0, 0, c.width, c.height);
      const ch = decoded.getChannelData(0);
      const step = Math.max(1, Math.floor(ch.length / c.width));
      g.fillStyle = '#B38B6D';
      for (let x = 0; x < c.width; x++) {
        let min = 1, max = -1;
        for (let i = 0; i < step; i++) {
          const v = ch[x * step + i] ?? 0;
          if (v < min) min = v;
          if (v > max) max = v;
        }
        const y = ((1 - max) * c.height) / 2;
        const h = Math.max(1, ((max - min) * c.height) / 2);
        g.fillRect(x, y, 1, h);
      }
    } else if (spec.id === 'audio-trimmer-wav') {
      const half = Math.max(1, Math.floor(decoded.length / 2));
      const out = ctx.createBuffer(decoded.numberOfChannels, half, decoded.sampleRate);
      for (let c = 0; c < decoded.numberOfChannels; c++) out.copyToChannel(decoded.getChannelData(c).slice(0, half), c);
      setFileDownload({ blob: encodeWav(out), name: `${f.name.replace(/\.[^.]+$/, '')}-trimmed.wav` });
    } else if (spec.id === 'audio-reverse-wav') {
      const out = ctx.createBuffer(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const rev = new Float32Array(decoded.getChannelData(c)).reverse();
        out.copyToChannel(rev, c);
      }
      setFileDownload({ blob: encodeWav(out), name: `${f.name.replace(/\.[^.]+$/, '')}-reversed.wav` });
    } else if (spec.id === 'audio-gain-wav') {
      const out = ctx.createBuffer(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const src = decoded.getChannelData(c);
        const scaled = new Float32Array(src.length);
        for (let i = 0; i < src.length; i++) scaled[i] = Math.max(-1, Math.min(1, src[i] * 1.5));
        out.copyToChannel(scaled, c);
      }
      setFileDownload({ blob: encodeWav(out), name: `${f.name.replace(/\.[^.]+$/, '')}-boosted.wav` });
    } else if (spec.id === 'audio-normalize-wav') {
      let peak = 0.0001;
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const s = decoded.getChannelData(c);
        for (let i = 0; i < s.length; i++) peak = Math.max(peak, Math.abs(s[i]));
      }
      const mult = 0.98 / peak;
      const out = ctx.createBuffer(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const s = decoded.getChannelData(c);
        const norm = new Float32Array(s.length);
        for (let i = 0; i < s.length; i++) norm[i] = Math.max(-1, Math.min(1, s[i] * mult));
        out.copyToChannel(norm, c);
      }
      setFileDownload({ blob: encodeWav(out), name: `${f.name.replace(/\.[^.]+$/, '')}-normalized.wav` });
    } else if (spec.id === 'audio-fade-wav') {
      const fadeSamples = Math.min(Math.floor(decoded.length / 3), Math.floor(decoded.sampleRate * 1.5));
      const out = ctx.createBuffer(decoded.numberOfChannels, decoded.length, decoded.sampleRate);
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const res = new Float32Array(decoded.getChannelData(c));
        for (let i = 0; i < fadeSamples; i++) {
          const factor = i / Math.max(1, fadeSamples);
          res[i] *= factor;
          res[res.length - 1 - i] *= factor;
        }
        out.copyToChannel(res, c);
      }
      setFileDownload({ blob: encodeWav(out), name: `${f.name.replace(/\.[^.]+$/, '')}-faded.wav` });
    } else if (spec.id === 'audio-mono-wav') {
      const out = ctx.createBuffer(1, decoded.length, decoded.sampleRate);
      const mono = new Float32Array(decoded.length);
      for (let c = 0; c < decoded.numberOfChannels; c++) {
        const s = decoded.getChannelData(c);
        for (let i = 0; i < decoded.length; i++) mono[i] += s[i] / decoded.numberOfChannels;
      }
      out.copyToChannel(mono, 0);
      setFileDownload({ blob: encodeWav(out), name: `${f.name.replace(/\.[^.]+$/, '')}-mono.wav` });
    }
  };

  const handleGenericFile = async (files: File[]) => {
    const f = files[0];
    if (!f) return;
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (spec.id === 'file-size-inspector') {
      setFileInfo(`Name: ${f.name}\nBytes: ${f.size.toLocaleString()}\nKiB: ${(f.size / 1024).toFixed(2)}\nMB: ${(f.size / 1e6).toFixed(4)}\nMIME: ${f.type || 'unknown'}`);
    } else if (spec.id === 'file-sha256-checker') {
      setFileInfo(`File: ${f.name}\nSHA-256:\n${await digestBytes('SHA-256', bytes)}`);
    } else if (spec.id === 'file-md5-checker') {
      setFileInfo(`File: ${f.name}\nMD5:\n${md5Bytes(bytes)}`);
    } else if (spec.id === 'file-magic-detector') {
      const sig = detectFileSignature(bytes);
      setFileInfo(`File: ${f.name}\nDetected Signature: ${sig ? `${sig.label} (${sig.mime})` : 'Unknown / Plain Text'}`);
    } else if (spec.id === 'text-file-splitter' || spec.id === 'csv-file-previewer') {
      const txt = await f.text();
      const lines = txt.split(/\r?\n/);
      setFileInfo(`Lines: ${lines.length}\n\nFirst 30 lines:\n${lines.slice(0, 30).join('\n')}`);
    } else if (spec.id === 'json-file-formatter-upload') {
      const formatted = JSON.stringify(JSON.parse(await f.text()), null, 2);
      setFileInfo(formatted.slice(0, 4000));
      setFileDownload({ blob: new Blob([formatted], { type: 'application/json' }), name: f.name });
    }
  };

  // Interactive audio synthesizers
  if (['tone-generator', 'metronome-bpm', 'white-noise-generator', 'pink-noise-generator', 'brown-noise-generator', 'binaural-beats-synth', 'frequency-sweep-gen'].includes(spec.id)) {
    return (
      <div className="space-y-4">
        <div className="max-w-xs space-y-1.5">
          <label className="td-label block">
            {spec.id === 'tone-generator' || spec.id === 'frequency-sweep-gen'
              ? 'Frequency (Hz)'
              : spec.id === 'metronome-bpm'
                ? 'Tempo (BPM)'
                : spec.id === 'binaural-beats-synth'
                  ? 'Beat Offset (Hz, 1–40)'
                  : 'Gain (0.02–0.5)'}
          </label>
          <input type="number" step="any" value={input} onChange={(e) => setInput(e.target.value)} className="td-input font-mono text-sm" />
        </div>
        <button type="button" onClick={toggleSynth} className="td-btn td-btn-primary">
          {playing ? <Square className="size-3.5" /> : <Play className="size-3.5" />}
          <span>{playing ? 'Stop Audio' : 'Start Audio'}</span>
        </button>
      </div>
    );
  }

  if (spec.id === 'bpm-tap-tempo') {
    const avgBpm =
      bpmTaps.length >= 2
        ? Math.round(60000 / ((bpmTaps[bpmTaps.length - 1] - bpmTaps[0]) / (bpmTaps.length - 1)))
        : 0;
    return (
      <div className="space-y-4">
        <div className="text-4xl font-light tabular-nums text-[var(--ink)]">{avgBpm || '—'} BPM</div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setBpmTaps((prev) => [...prev.slice(-7), Date.now()])}
            className="button"
          >
            Tap Beat ({bpmTaps.length})
          </button>
          <button type="button" onClick={() => setBpmTaps([])} className="td-btn">
            Reset
          </button>
        </div>
      </div>
    );
  }

  if (spec.id === 'webcam-snapshot') {
    return (
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={async () => {
              const stream = await navigator.mediaDevices.getUserMedia({ video: true });
              camStreamRef.current = stream;
              if (videoRef.current) videoRef.current.srcObject = stream;
            }}
            className="td-btn td-btn-primary"
          >
            <Camera className="size-3.5" />
            <span>Start Camera</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const v = videoRef.current;
              if (!v || !v.videoWidth) return;
              const c = document.createElement('canvas');
              c.width = v.videoWidth;
              c.height = v.videoHeight;
              c.getContext('2d')!.drawImage(v, 0, 0);
              setSnapshotUrl(c.toDataURL('image/png'));
            }}
            className="td-btn"
          >
            Capture Frame
          </button>
        </div>
        <video ref={videoRef} autoPlay playsInline muted className="max-h-80 border border-[var(--edge)] bg-black" />
        {snapshotUrl && (
          <div className="space-y-2">
            <img src={snapshotUrl} alt="Webcam capture" className="max-h-72 border border-[var(--edge)]" />
            <a href={snapshotUrl} download="webcam-snapshot.png" className="td-btn td-btn-primary">
              <Download className="size-3.5" />
              <span>Download PNG</span>
            </a>
          </div>
        )}
      </div>
    );
  }

  if (['video-frame-grabber', 'video-metadata-inspector'].includes(spec.id)) {
    return (
      <div className="space-y-4">
        <FileDropZone
          accept="video/*"
          onFiles={(files) => {
            const f = files[0];
            if (!f) return;
            if (videoUrl) URL.revokeObjectURL(videoUrl);
            setVideoUrl(URL.createObjectURL(f));
            setFileInfo(f.name);
          }}
        />
        {videoUrl && (
          <div className="space-y-3">
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              onLoadedMetadata={(e) => {
                const v = e.currentTarget;
                setFileInfo(`${v.videoWidth} × ${v.videoHeight} px · ${v.duration.toFixed(2)}s`);
              }}
              className="max-h-80 border border-[var(--edge)]"
            />
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-xs text-[var(--ink-3)]">{fileInfo}</span>
              <button
                type="button"
                onClick={() => {
                  const v = videoRef.current;
                  if (!v || !v.videoWidth) return;
                  const c = document.createElement('canvas');
                  c.width = v.videoWidth;
                  c.height = v.videoHeight;
                  c.getContext('2d')!.drawImage(v, 0, 0);
                  c.toBlob((b) => b && downloadBlob(b, 'video-frame.png'), 'image/png');
                }}
                className="td-btn td-btn-primary"
              >
                <Download className="size-3.5" />
                <span>Grab Current Frame (PNG)</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (['audio-waveform-viewer', 'audio-trimmer-wav', 'audio-reverse-wav', 'audio-gain-wav', 'audio-normalize-wav', 'audio-fade-wav', 'audio-mono-wav', 'audio-inspector'].includes(spec.id)) {
    return (
      <div className="space-y-4">
        <FileDropZone accept="audio/*" onFiles={(f) => void handleAudioFile(f)} />
        {fileInfo && <div className="font-mono text-xs font-semibold">{fileInfo}</div>}
        {spec.id === 'audio-waveform-viewer' && (
          <canvas ref={waveCanvasRef} width={720} height={140} className="w-full border border-[var(--edge)] bg-[var(--paper-2)]" />
        )}
        {fileDownload && (
          <button type="button" onClick={() => downloadBlob(fileDownload.blob, fileDownload.name)} className="td-btn td-btn-primary">
            <Download className="size-3.5" />
            <span>Download {fileDownload.name}</span>
          </button>
        )}
      </div>
    );
  }

  if (spec.category === 'files' && spec.id !== 'base64-to-file-downloader') {
    return (
      <div className="space-y-4">
        <FileDropZone onFiles={(f) => void handleGenericFile(f)} />
        {fileInfo && (
          <textarea value={fileInfo} readOnly rows={12} className="td-textarea bg-[var(--paper-2)]" />
        )}
        {fileDownload && (
          <button type="button" onClick={() => downloadBlob(fileDownload.blob, fileDownload.name)} className="td-btn td-btn-primary">
            <Download className="size-3.5" />
            <span>Download {fileDownload.name}</span>
          </button>
        )}
      </div>
    );
  }

  // Social & Text-driven tools
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--edge)] pb-3">
        {spec.paramLabel ? (
          <div className="w-full max-w-md">
            <label className="td-label mb-1 block">{spec.paramLabel}</label>
            <input type="text" value={param} onChange={(e) => setParam(e.target.value)} className="td-input text-xs" />
          </div>
        ) : (
          <span className="font-mono text-xs text-[var(--ink-3)]">{pick('本地实时生成', 'Client-side instant generator')}</span>
        )}
        <div className="flex items-center gap-2">
          <CopyButton text={socialOutput} />
          {(spec.id === 'ics-calendar-event' || spec.id === 'vcard-generator') && (
            <button
              type="button"
              onClick={() => downloadText(socialOutput, spec.id === 'ics-calendar-event' ? 'event.ics' : 'contact.vcf')}
              className="td-btn td-btn-primary"
            >
              <Download className="size-3.5" />
              <span>{t.common.download}</span>
            </button>
          )}
          {spec.id === 'base64-to-file-downloader' && (
            <button
              type="button"
              onClick={() => {
                const bin = atob(input.trim());
                const arr = new Uint8Array(bin.length);
                for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
                downloadBlob(new Blob([arr]), 'decoded-file.bin');
              }}
              className="td-btn td-btn-primary"
            >
              <Download className="size-3.5" />
              <span>Download Binary</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <span className="td-label">{t.common.input}</span>
          <textarea value={input} onChange={(e) => setInput(e.target.value)} rows={10} className="td-textarea min-h-[220px]" />
        </div>
        <div className="space-y-1.5">
          <span className="td-label">{t.common.output}</span>
          <textarea value={socialOutput} readOnly rows={10} className="td-textarea min-h-[220px] bg-[var(--paper-2)]" />
        </div>
      </div>
    </div>
  );
}
