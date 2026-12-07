import type { CategoryId } from '../../types/tool';

export interface MediaSocialToolSpec {
  id: string;
  category: CategoryId;
  title: string;
  summary: string;
  sample: string;
  paramLabel?: string;
  defaultParam?: string;
}

export const MEDIA_SOCIAL_CATALOG: MediaSocialToolSpec[] = [
  // SOCIAL (24)
  { id: 'utm-url-builder', category: 'social', title: 'UTM Campaign URL Builder', summary: 'Append utm_source, utm_medium & utm_campaign parameters', sample: 'https://example.com/launch', paramLabel: 'source, medium, campaign', defaultParam: 'newsletter, email, spring_launch' },
  { id: 'share-url-cleaner', category: 'social', title: 'Tracking Parameter Stripper', summary: 'Remove utm_*, fbclid, gclid & mc_eid from URLs', sample: 'https://example.com/post?id=42&utm_source=twitter&fbclid=IwAR123&gclid=xyz' },
  { id: 'whatsapp-link-generator', category: 'social', title: 'WhatsApp Direct Chat Link', summary: 'Generate wa.me/?text=... links from phone & message', sample: '+1 555 234 5678', paramLabel: 'Pre-filled message', defaultParam: 'Hi! Reaching out regarding your project.' },
  { id: 'mailto-link-builder', category: 'social', title: 'HTML Mailto Link Generator', summary: 'Create encoded mailto: links with subject & body', sample: 'hello@example.com', paramLabel: 'Subject | Body', defaultParam: 'Project Inquiry | Hi there,' },
  { id: 'tel-link-generator', category: 'social', title: 'Click-to-Call tel: Link Builder', summary: 'Format clean tel:+... HTML anchor snippets', sample: '+1 (555) 867-5309' },
  { id: 'sms-link-generator', category: 'social', title: 'SMS Deep Link Generator', summary: 'Create sms:?body=... mobile trigger links', sample: '+15551234567', paramLabel: 'SMS Body', defaultParam: 'Confirming our 3pm meeting.' },
  { id: 'twitter-char-counter', category: 'social', title: 'Social Post Character Limits', summary: 'Check text against X (280), LinkedIn (3000), IG (2200) & TikTok', sample: 'Building fast, privacy-first browser utilities with clean Swiss typography. Zero uploads, zero tracking.' },
  { id: 'twitter-thread-splitter', category: 'social', title: 'Post Thread Splitter (280 chars)', summary: 'Split long drafts into numbered 280-char thread posts', sample: 'Thread starter: Client-side web apps can handle PDFs, images, cryptography, and audio directly inside browser memory without sending a single byte to a server. This protects user privacy and eliminates backend bandwidth costs while remaining instantaneous across desktop and mobile devices.' },
  { id: 'linkedin-post-formatter', category: 'social', title: 'LinkedIn Hook & Line-Break Formatter', summary: 'Preview first 210-char fold cutoff & clean spacing', sample: 'Most web tools upload your private files to a remote server.\n\nHere is why running everything locally in WebAssembly & Canvas changes the game:\n1. Zero server cost\n2. Instant execution\n3. Complete privacy' },
  { id: 'instagram-caption-spacer', category: 'social', title: 'Instagram Clean Caption Formatter', summary: 'Format invisible line-break spacing for captions', sample: 'Minimal design system.\n\nSharp lines, high contrast.\n\n#Design #UI' },
  { id: 'youtube-timestamp-link', category: 'social', title: 'YouTube Timestamp URL Builder', summary: 'Append exact ?t=... seconds to YouTube video links', sample: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', paramLabel: 'Timestamp (mm:ss)', defaultParam: '02:15' },
  { id: 'youtube-tag-cleaner', category: 'social', title: 'Video Tag & Keyword Formatter', summary: 'Deduplicate, trim & measure tag character budget (500 max)', sample: 'web dev, browser tools, react, typescript, web dev, local first' },
  { id: 'hashtag-generator-cleaner', category: 'social', title: 'Hashtag Formatter & Deduper', summary: 'Convert keywords into clean deduplicated #CamelTags', sample: 'web design, swiss style, dark mode, minimal ui, web design' },
  { id: 'ics-calendar-event', category: 'social', title: 'Calendar .ICS Event Generator', summary: 'Download standards-compliant .ics calendar invites', sample: 'Design Review Sync', paramLabel: 'Start YYYY-MM-DD HH:MM | Duration min', defaultParam: '2026-12-10 10:00 | 45' },
  { id: 'vcard-generator', category: 'social', title: 'vCard (.VCF) Contact Generator', summary: 'Generate downloadable .vcf contact cards locally', sample: 'Alex Rivera', paramLabel: 'Email | Phone | Org', defaultParam: 'alex@example.com | +15550199 | Studio' },
  { id: 'discord-timestamp-tag', category: 'social', title: 'Discord Dynamic Timestamp Tags', summary: 'Generate <t:epoch:F> / :R relative Discord tags', sample: '2026-12-25T15:00' },
  { id: 'slack-mrkdwn-preview', category: 'social', title: 'Markdown to Slack mrkdwn', summary: 'Convert standard Markdown links & bold to Slack mrkdwn', sample: '**Deploy Complete**: Check [Release Notes](https://example.com) for `v1.0.0`.' },
  { id: 'reading-time-badge', category: 'social', title: 'Article Read Time & Word Badge', summary: 'Calculate estimated reading & speaking duration', sample: 'Paste any blog post or newsletter draft here to calculate reading time at 220 WPM and speaking time at 140 WPM.' },
  { id: 'social-bio-formatter', category: 'social', title: 'Profile Bio Length Checker', summary: 'Verify bio length for X (160), IG (150) & GitHub (160)', sample: 'Building privacy-first web utilities. All computation runs locally in your browser.' },
  { id: 'og-preview-card', category: 'social', title: 'Social Share Card Text Checker', summary: 'Validate OG title (60c) & description (155c) truncation', sample: 'ToolDeck — Client-Side Browser Utilities', paramLabel: 'OG Description', defaultParam: 'Process PDFs, images, code, audio, and data locally with zero uploads.' },
  { id: 'podcast-show-notes', category: 'social', title: 'Chapter Timestamp Formatter', summary: 'Normalize 00:00 chapter markers for YouTube/Podcasts', sample: '0:00 Intro\n2:45 Architecture\n11:20 Performance\n18:05 Wrap-up' },
  { id: 'emoji-shortcode-search', category: 'social', title: 'Common Emoji & Unicode Search', summary: 'Filter developer & UI emojis and copy glyphs', sample: 'rocket' },
  { id: 'social-fancy-unicode', category: 'social', title: 'Fancy Social Bio Font Styler', summary: 'Convert headlines to Unicode Bold, Italic & Script styles', sample: 'ToolDeck Studio 2026' },
  { id: 'podcast-time-calc', category: 'social', title: 'Audio / Podcast Runtime Calculator', summary: 'Compute total show duration across episode segment times', sample: '04:30\n12:15\n08:45\n03:20' },

  // MEDIA (21)
  { id: 'tone-generator', category: 'media', title: 'Web Audio Tone Generator', summary: 'Play pure Sine / Square / Triangle frequencies in browser', sample: '440' },
  { id: 'metronome-bpm', category: 'media', title: 'Interactive BPM Metronome', summary: 'Precision Web Audio clock metronome (40–220 BPM)', sample: '120' },
  { id: 'white-noise-generator', category: 'media', title: 'Focus White Noise Synthesizer', summary: 'Generate continuous browser-synthesized white noise', sample: '0.15' },
  { id: 'pink-noise-generator', category: 'media', title: 'Pink Noise Synthesizer', summary: 'Generate smooth 1/f Pink Noise locally for focus', sample: '0.18' },
  { id: 'brown-noise-generator', category: 'media', title: 'Brown Noise Synthesizer', summary: 'Generate deep low-frequency Brown Noise locally', sample: '0.2' },
  { id: 'binaural-beats-synth', category: 'media', title: 'Binaural Beats Focus Synth', summary: 'Play L/R stereo detuned binaural frequencies (e.g. 200Hz + 10Hz)', sample: '10' },
  { id: 'frequency-sweep-gen', category: 'media', title: 'Audio Frequency Sweep (20Hz–2kHz)', summary: 'Sweep pure sine tones locally to test speakers', sample: '1200' },
  { id: 'audio-waveform-viewer', category: 'media', title: 'Audio Waveform & Peak Analyzer', summary: 'Decode MP3/WAV/OGG locally & draw waveform on Canvas', sample: 'audio' },
  { id: 'audio-trimmer-wav', category: 'media', title: 'Audio Trimmer (WAV Export)', summary: 'Trim audio start/end seconds & export PCM .wav', sample: 'audio' },
  { id: 'audio-reverse-wav', category: 'media', title: 'Reverse Audio (WAV Export)', summary: 'Reverse decoded audio channels & export .wav', sample: 'audio' },
  { id: 'audio-gain-wav', category: 'media', title: 'Audio Volume / Gain Adjuster', summary: 'Boost or attenuate audio amplitude & export .wav', sample: 'audio' },
  { id: 'audio-normalize-wav', category: 'media', title: 'Audio Peak Normalizer (WAV)', summary: 'Normalize audio peak amplitude cleanly & export .wav', sample: 'audio' },
  { id: 'audio-fade-wav', category: 'media', title: 'Audio Fade-In / Fade-Out (WAV)', summary: 'Apply smooth 1.5s fade-in and fade-out envelope & export .wav', sample: 'audio' },
  { id: 'audio-mono-wav', category: 'media', title: 'Stereo to Mono Audio Converter', summary: 'Mix multi-channel audio cleanly down to single-channel .wav', sample: 'audio' },
  { id: 'audio-inspector', category: 'media', title: 'Audio File Metadata & Channels', summary: 'Inspect sample rate, duration & channel count', sample: 'audio' },
  { id: 'video-frame-grabber', category: 'media', title: 'Video Frame Snapshot Grabber', summary: 'Scrub local MP4/WebM & capture full-res PNG frames', sample: 'video' },
  { id: 'video-metadata-inspector', category: 'media', title: 'Video Resolution & Duration Inspector', summary: 'Inspect video dimensions, aspect ratio & length locally', sample: 'video' },
  { id: 'webcam-snapshot', category: 'media', title: 'Webcam Mirror & Photo Snapshot', summary: 'Preview camera locally and save crisp PNG snapshots', sample: 'cam' },
  { id: 'bpm-tap-tempo', category: 'media', title: 'Tap Tempo BPM Calculator', summary: 'Tap button rhythmically to measure exact BPM', sample: 'tap' },
  { id: 'pitch-frequency-note', category: 'media', title: 'Musical Note ↔ Frequency (Hz)', summary: 'Convert Hz frequencies to nearest MIDI/musical note', sample: '440' },
  { id: 'decibel-ratio-calc', category: 'media', title: 'Decibel (dB) Amplitude Calculator', summary: 'Convert amplitude/power ratios to dB gain', sample: '2' },

  // FILES (8)
  { id: 'file-size-inspector', category: 'files', title: 'File Size & Type Inspector', summary: 'Inspect exact byte, KiB & MB sizes for local files', sample: 'file' },
  { id: 'file-sha256-checker', category: 'files', title: 'File SHA-256 Checksum', summary: 'Compute SHA-256 digest of any local file', sample: 'file' },
  { id: 'file-md5-checker', category: 'files', title: 'File MD5 Checksum', summary: 'Compute MD5 digest of local files in browser memory', sample: 'file' },
  { id: 'file-magic-detector', category: 'files', title: 'File Magic Signature Detector', summary: 'Identify real binary format from header bytes', sample: 'file' },
  { id: 'text-file-splitter', category: 'files', title: 'Text File Line-Chunk Preview', summary: 'Inspect line count and split text files by N lines', sample: 'file' },
  { id: 'json-file-formatter-upload', category: 'files', title: 'Local JSON File Beautifier', summary: 'Drop a .json file to validate, format & download', sample: 'file' },
  { id: 'csv-file-previewer', category: 'files', title: 'Local CSV File Table Preview', summary: 'Drop any .csv file to preview rows & columns cleanly', sample: 'file' },
  { id: 'base64-to-file-downloader', category: 'files', title: 'Base64 String to File Download', summary: 'Reconstruct & download binary files from Base64', sample: 'SGVsbG8gVG9vbERlY2sh' },
];
