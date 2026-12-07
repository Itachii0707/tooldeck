import { useEffect, useState } from 'react';
import { HardDrive, Lock, Scale, ShieldCheck, X } from 'lucide-react';
import { TOOLS } from '../tools/registry';

export type LegalTab = 'privacy' | 'terms' | 'offline';

interface LegalModalProps {
  open: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export function LegalModal({ open, initialTab = 'privacy', onClose }: LegalModalProps) {
  const [tab, setTab] = useState<LegalTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-xs sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="td-card max-h-[88dvh] w-full max-w-xl overflow-y-auto p-5 shadow-[var(--sh-xl)] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--edge)] pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--brand-soft)] text-[var(--brand)]">
              <ShieldCheck className="size-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="legal-modal-title" className="text-base font-bold text-[var(--ink)]">
                Privacy, Terms &amp; Offline Architecture
              </h2>
              <p className="text-xs text-[var(--muted)]">
                ToolDeck · {TOOLS.length} client-side browser utilities
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex size-9 items-center justify-center rounded-lg border border-[var(--edge)] text-[var(--muted)] transition-colors hover:bg-[var(--hover)] hover:text-[var(--ink)]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Segmented tabs */}
        <div className="mt-4 flex flex-wrap gap-1.5 rounded-lg bg-[var(--surface-2)] p-1">
          <button
            type="button"
            onClick={() => setTab('privacy')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              tab === 'privacy'
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[var(--sh-sm)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Lock className="size-3.5" aria-hidden="true" />
            <span>Privacy Policy</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('terms')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              tab === 'terms'
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[var(--sh-sm)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Scale className="size-3.5" aria-hidden="true" />
            <span>Terms &amp; Limits</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('offline')}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-md px-3 py-2 text-xs font-semibold transition-colors ${
              tab === 'offline'
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-[var(--sh-sm)]'
                : 'text-[var(--muted)] hover:text-[var(--ink)]'
            }`}
          >
            <HardDrive className="size-3.5" aria-hidden="true" />
            <span>Offline PWA</span>
          </button>
        </div>

        <div className="mt-4 space-y-3 text-xs leading-relaxed text-[var(--ink-2)]">
          {tab === 'privacy' && (
            <>
              <p>
                <strong className="text-[var(--ink)]">Zero File Uploads:</strong> Every tool executes strictly inside
                your device&apos;s browser memory using standard Web APIs (Canvas, Web Crypto, File API, WebAssembly).
                ToolDeck operates no file-upload backend and never inspects, transmits, or logs your files or pasted
                text.
              </p>
              <p>
                <strong className="text-[var(--ink)]">Zero Tracking Cookies:</strong> ToolDeck uses zero advertising
                trackers or analytics cookies. UI preferences remain strictly on-device in{' '}
                <code className="font-mono text-[11px]">localStorage</code> (<code className="font-mono text-[11px]">tooldeck-theme</code>,{' '}
                <code className="font-mono text-[11px]">tooldeck-locale</code>,{' '}
                <code className="font-mono text-[11px]">tooldeck-favorites</code>,{' '}
                <code className="font-mono text-[11px]">tooldeck-recent</code>).
              </p>
              <p>
                <strong className="text-[var(--ink)]">Optional On-Demand OCR Downloads:</strong> If you explicitly run
                the OCR tool (<code className="font-mono text-[11px]">pdf-ocr</code>), language model weights
                (<code className="font-mono text-[11px]">traineddata</code>) are fetched once from Tesseract&apos;s public
                CDN and cached locally; your document pixels never leave your browser.
              </p>
            </>
          )}

          {tab === 'terms' && (
            <>
              <p>
                <strong className="text-[var(--ink)]">Provided As-Is:</strong> ToolDeck is provided free of charge
                without warranty. Always keep backup copies of critical documents before compressing, redacting, merging,
                or encrypting files.
              </p>
              <ul className="list-disc space-y-1.5 ps-5">
                <li>
                  <strong className="text-[var(--ink)]">PDF Encryption:</strong> <code className="font-mono text-[11px]">pdf-protect</code>{' '}
                  applies standard RC4 128-bit password encryption for broad PDF viewer compatibility (not AES-256 R6).
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Office ↔ PDF:</strong> Parses OOXML content locally without a
                  LibreOffice server; custom desktop typography or complex chart vectors may normalize during conversion.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">On-Device AI Translation:</strong> Uses offline extractive
                  summarization natively and Chrome&apos;s <code className="font-mono text-[11px]">window.Translator</code> API
                  only on browsers where Chrome AI is enabled.
                </li>
                <li>
                  <strong className="text-[var(--ink)]">Device Memory:</strong> Processing massive high-resolution media
                  or multi-hundred-MB PDFs depends on available browser RAM on your phone or computer.
                </li>
              </ul>
            </>
          )}

          {tab === 'offline' && (
            <>
              <p>
                <strong className="text-[var(--ink)]">Offline-Ready App Shell:</strong> ToolDeck bundles self-hosted
                typography (<code className="font-mono text-[11px]">Inter</code>,{' '}
                <code className="font-mono text-[11px]">Archivo</code>,{' '}
                <code className="font-mono text-[11px]">JetBrains Mono</code>) with zero third-party font requests and
                registers a Service Worker (<code className="font-mono text-[11px]">sw.js</code>) to cache visited tool
                chunks locally.
              </p>
              <p>
                <strong className="text-[var(--ink)]">Install as App:</strong> Use your browser&apos;s{' '}
                <em>Install App</em> or <em>Add to Home Screen</em> option to launch ToolDeck in standalone desktop or
                mobile mode without network connectivity.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
