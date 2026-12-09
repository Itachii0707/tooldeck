import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CornerDownLeft, Search, X } from 'lucide-react';
import { getToolCopy, useI18n } from '../i18n';
import { TOOLS } from '../tools/registry';
import { useToolSearch } from '../hooks/useToolSearch';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTool: (toolId: string) => void;
}

export function SearchModal({ open, onClose, onSelectTool }: SearchModalProps) {
  const { t } = useI18n();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const { results: matchingTools, loading, error } = useToolSearch(TOOLS, query);
  const results = matchingTools.slice(0, 14);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const id = setTimeout(() => inputRef.current?.focus(), 10);
    return () => clearTimeout(id);
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0,
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        onSelectTool(results[activeIndex].id);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, results, activeIndex, onClose, onSelectTool]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="search-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t.search.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-3 pt-14 backdrop-blur-xs sm:px-4 sm:pt-20"
          onClick={onClose}
        >
          <motion.div
            key="search-panel"
            initial={{ opacity: 0, scale: 0.97, y: -10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: -8 }}
            transition={{ type: 'spring', stiffness: 480, damping: 34 }}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--edge-strong)] bg-[var(--surface)] shadow-[var(--sh-lg)]"
            onClick={(e) => e.stopPropagation()}
          >
        <div className="flex items-center gap-3 border-b border-[var(--edge)] px-4 py-3">
          <Search className="size-4 shrink-0 text-[var(--muted)]" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.search.placeholder}
            className="w-full bg-transparent text-sm font-medium text-[var(--ink)] outline-none placeholder:text-[var(--muted)]"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={t.search.closeHint}
            className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] text-[var(--ink)] transition-colors hover:border-[var(--edge-strong)]"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {loading ? (
            <div role="status" aria-live="polite" className="px-4 py-10 text-center text-sm font-medium text-[var(--muted)]">
              {t.common.processing}
            </div>
          ) : error ? (
            <div role="alert" className="px-4 py-10 text-center text-sm font-medium text-[var(--danger)]">
              {t.common.error}: {error instanceof Error ? error.message : String(error)}
            </div>
          ) : results.length === 0 ? (
            <div className="px-4 py-10 text-center text-sm font-medium text-[var(--muted)]">
              {t.search.noResults}
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((tool, idx) => {
                const Icon = tool.icon;
                const meta = getToolCopy(t, tool);
                const isSelected = idx === activeIndex;
                return (
                  <li key={tool.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => {
                        onSelectTool(tool.id);
                        onClose();
                      }}
                      className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-start transition-colors ${
                        isSelected
                          ? 'bg-[var(--brand)] text-white'
                          : 'text-[var(--ink)] hover:bg-[var(--hover)]'
                      }`}
                    >
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-current/20">
                        <Icon className="size-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold">{meta.title}</span>
                          <span className="shrink-0 rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px] uppercase">
                            {t.categories[tool.category].name}
                          </span>
                        </div>
                        <p className="truncate text-xs opacity-80">{meta.summary}</p>
                      </div>
                      {isSelected && (
                        <CornerDownLeft className="size-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--edge)] bg-[var(--surface-2)] px-4 py-2 font-mono text-[11px] text-[var(--muted)]">
          <div className="hidden items-center gap-4 sm:flex">
            <span>{t.search.navigateHint}</span>
            <span>{t.search.openHint}</span>
            <span>{t.search.closeHint}</span>
          </div>
          <span className="ms-auto tabular-nums">
            {results.length} / {TOOLS.length}
          </span>
        </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
