import type { CategoryId } from '../../types/tool';

export interface StudioAppSpec {
  id: string;
  category: CategoryId;
  title: string;
  summary: string;
}

export const STUDIO_CATALOG: StudioAppSpec[] = [
  { id: 'keyboard-tester', category: 'developer', title: 'Keyboard Key & Event Tester', summary: 'Inspect live KeyboardEvent key, code, modifiers & keystroke log' },
  { id: 'browser-info', category: 'developer', title: 'Browser & Device Capabilities Inspector', summary: 'Inspect viewport, DPR, languages, WebGL, WebCrypto & hardware APIs' },
  { id: 'html-css-js-playground', category: 'developer', title: 'HTML / CSS / JS Live Playground', summary: 'Run HTML, CSS, and JavaScript locally inside a sandboxed preview frame' },
  { id: 'code-to-image', category: 'developer', title: 'Code to PNG Image Studio', summary: 'Render source code inside a framed studio window and export crisp PNG' },
  { id: 'mock-data-generator', category: 'data', title: 'Synthetic Mock Data Generator', summary: 'Generate realistic test records in JSON, CSV, or SQL INSERT format' },
  { id: 'statistics-calculator', category: 'data', title: 'Descriptive Statistics Calculator', summary: 'Compute mean, median, mode, std dev, variance, quartiles & percentiles' },
  { id: 'csv-chart-visualizer', category: 'data', title: 'CSV to SVG Bar Chart Visualizer', summary: 'Plot label/value CSV rows into an exportable SVG chart locally' },
  { id: 'totp-authenticator', category: 'security', title: 'TOTP 2FA Authenticator (RFC 6238)', summary: 'Generate live 6-digit HMAC-SHA1 TOTP codes from any Base32 secret' },
  { id: 'ecdsa-keypair-generator', category: 'security', title: 'ECDSA / RSA Key Pair Generator', summary: 'Generate Web Crypto public/private PEM key pairs locally in browser memory' },
  { id: 'file-aes-encrypt', category: 'security', title: 'File AES-256-GCM Encryptor & Decryptor', summary: 'Encrypt or decrypt any local binary file using PBKDF2 + AES-256-GCM' },
  { id: 'pii-text-redactor', category: 'text', title: 'PII Text Redactor (Email / Phone / IP)', summary: 'Detect and mask emails, phones, IPv4 addresses, cards & JWT tokens' },
  { id: 'barcode-generator', category: 'utilities', title: 'Code 128 Barcode Generator (SVG/PNG)', summary: 'Generate scannable Code 128B barcodes locally and export SVG or PNG' },
  { id: 'wifi-qr-builder', category: 'utilities', title: 'Wi-Fi QR Code Builder', summary: 'Create scannable WPA/WEP Wi-Fi login QR codes without leaving your browser' },
  { id: 'vcard-qr-builder', category: 'utilities', title: 'vCard Contact QR Code Builder', summary: 'Generate scannable vCard contact QR codes for business cards' },
  { id: 'scientific-calculator', category: 'utilities', title: 'Scientific Expression Calculator', summary: 'Evaluate math formulas with sin, cos, log, sqrt, powers & constants' },
  { id: 'stopwatch-lap-timer', category: 'utilities', title: 'Stopwatch & Countdown Timer', summary: 'Track millisecond laps or run a live countdown timer with alert chime' },
  { id: 'voice-audio-recorder', category: 'media', title: 'Microphone Voice & Audio Recorder', summary: 'Record microphone audio locally via MediaRecorder and save WebM audio' },
  { id: 'image-to-ascii-studio', category: 'images', title: 'Image to ASCII Art Studio', summary: 'Convert any photo into crisp monospace ASCII art with adjustable width' },
];
