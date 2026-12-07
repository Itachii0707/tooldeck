import { useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, ClipboardPaste, FileUp, Sparkles, Upload, X } from 'lucide-react';
import { usePendingPayload } from '../hooks/usePendingPayload';
import { getToolCopy, useI18n } from '../i18n';
import { detectDroppedFile, detectPastedText, type DropMatch } from '../lib/drop-router';
import { getToolById } from '../tools/registry';

interface UniversalDropzoneProps {
  onOpenTool: (toolId: string) => void;
}

export function UniversalDropzone({ onOpenTool }: UniversalDropzoneProps) {
  const { t, pick } = useI18n();
  const { setPendingPayload } = usePendingPayload();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [match, setMatch] = useState<DropMatch | null>(null);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [rawText, setRawText] = useState<string | null>(null);
  const [showPasteBox, setShowPasteBox] = useState(false);
  const [pasteDraft, setPasteDraft] = useState('');

  const handleFile = (file: File) => {
    setRawFile(file);
    setRawText(null);
    setShowPasteBox(false);
    setMatch(detectDroppedFile(file));
  };

  const handleText = (text: string) => {
    if (!text.trim()) return;
    setRawText(text);
    setRawFile(null);
    setShowPasteBox(false);
    setMatch(detectPastedText(text));
  };

  const handlePasteClick = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text.trim()) {
        handleText(text);
        return;
      }
    } catch {
      // Fallback to inline paste box if clipboard API requires manual paste
    }
    setShowPasteBox(true);
  };

  const launchTool = (toolId: string) => {
    if (rawFile) {
      setPendingPayload({ kind: 'file', file: rawFile, targetToolId: toolId });
    } else if (rawText) {
      setPendingPayload({ kind: 'text', text: rawText, targetToolId: toolId });
    }
    onOpenTool(toolId);
  };

  const reset = () => {
    setMatch(null);
    setRawFile(null);
    setRawText(null);
    setShowPasteBox(false);
    setPasteDraft('');
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) {
      handleFile(file);
      return;
    }
    const text = e.dataTransfer.getData('text/plain');
    if (text) handleText(text);
  };

  return (
    <div
      data-dragging={dragging}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className="td-card flex h-full flex-col justify-between p-4 transition-colors data-[dragging=true]:border-[var(--brand)] data-[dragging=true]:bg-[var(--brand-soft)] sm:p-5"
    >
      <input
        ref={inputRef}
        type="file"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleFile(f);
          e.target.value = '';
        }}
      />

      <AnimatePresence mode="wait" initial={false}>
        {match ? (
          <motion.div
            key="drop-match"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--brand)] px-2.5 py-1 text-xs font-semibold text-white">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                  {t.home.dropDetected}: {match.detectedLabel}
                </span>
                <p className="mt-2 text-xs leading-relaxed text-[var(--muted)]">{match.detail}</p>
              </div>
              <button
                type="button"
                onClick={reset}
                aria-label={t.common.clear}
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)]"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2">
              {match.toolIds.map((id, index) => {
                const def = getToolById(id);
                if (!def) return null;
                const Icon = def.icon;
                const meta = getToolCopy(t, def);
                return (
                  <motion.button
                    key={id}
                    type="button"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.18, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => launchTool(id)}
                    className={`flex min-h-[44px] w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-start transition-colors ${
                      index === 0
                        ? 'border-[var(--brand)] bg-[var(--brand)] text-white hover:bg-[var(--brand-hover)]'
                        : 'border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink)] hover:border-[var(--edge-strong)]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2.5">
                      <Icon className="size-4 shrink-0" aria-hidden="true" />
                      <span className="truncate text-sm font-medium">{meta.title}</span>
                    </span>
                    <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        ) : (
          <motion.div
            key="drop-idle"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="flex h-full flex-col justify-between gap-4 rounded-xl border border-dashed border-[var(--edge-strong)] bg-[var(--surface-2)] p-4 sm:p-5"
          >
            <div className="flex items-start gap-3">
              <motion.div
                animate={dragging ? { scale: 1.1, y: -3 } : { scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface)] text-[var(--brand)] shadow-[var(--sh-sm)]"
              >
                <Upload className="size-4" aria-hidden="true" />
              </motion.div>
              <div className="min-w-0">
                <h2 className="text-base font-semibold tracking-tight text-[var(--ink)]">
                  {t.home.dropTitle}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                  {t.home.dropSubtitle}
                </p>
              </div>
            </div>

            {showPasteBox ? (
              <div className="space-y-2.5">
                <textarea
                  value={pasteDraft}
                  onChange={(e) => setPasteDraft(e.target.value)}
                  rows={3}
                  autoFocus
                  placeholder={pick(
                    '在此粘贴 JSON、JWT、SQL、URL 或 SVG…',
                    'Paste JSON, JWT, SQL, URL, or SVG here…',
                  )}
                  className="td-textarea text-xs"
                />
                <div className="flex items-center justify-end gap-2">
                  <button type="button" onClick={() => setShowPasteBox(false)} className="td-btn">
                    {t.common.clear}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleText(pasteDraft)}
                    disabled={!pasteDraft.trim()}
                    className="td-btn td-btn-primary"
                  >
                    {pick('识别并匹配工具', 'Detect Tool')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="hidden flex-wrap gap-1.5 sm:flex">
                  {['PDF', 'PNG / WebP', 'SVG', 'ZIP', 'JSON', 'SQL', 'JWT', 'CSV'].map((fmt) => (
                    <span
                      key={fmt}
                      className="rounded-md border border-[var(--edge)] bg-[var(--surface)] px-2 py-0.5 font-mono text-[11px] font-medium text-[var(--muted)]"
                    >
                      {fmt}
                    </span>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => inputRef.current?.click()}
                    className="button w-full"
                  >
                    <FileUp className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t.common.selectFiles}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handlePasteClick}
                    className="button button--outline w-full"
                  >
                    <ClipboardPaste className="size-4 shrink-0" aria-hidden="true" />
                    <span>{t.home.dropPasteBtn}</span>
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
