import { useEffect, useRef, useState } from 'react';
import { TOOLS } from '../tools/registry';

const MARQUEE_ITEMS = [
  `${TOOLS.length} LOCAL TOOLS`,
  'ZERO SERVER UPLOADS',
  'PDF MERGE · SPLIT · OCR',
  'WORD · EXCEL · PPTX',
  'IMAGE & AUDIO STUDIO',
  'AES-256 WEB CRYPTO',
  'OFFLINE PWA READY',
  '11 LANGUAGES + RTL',
];

function MarqueeStrip({ hidden = false }: { hidden?: boolean }) {
  return (
    <div className="flex shrink-0 items-center" aria-hidden={hidden || undefined}>
      {MARQUEE_ITEMS.map((item, idx) => (
        <span
          key={`${hidden ? 'b' : 'a'}-${idx}`}
          className="inline-flex items-center gap-4 px-4 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--muted)] sm:text-xs"
        >
          <span className="size-1.5 rounded-full bg-[var(--brand)]" aria-hidden="true" />
          <span className="text-[var(--ink-2)]">{item}</span>
        </span>
      ))}
    </div>
  );
}

/** Seamless infinite looping marquee banner adapted to ToolDeck's Light/Dark Swiss palette. */
export function MarqueeBanner({ className = '' }: { className?: string }) {
  const marqueeRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const element = marqueeRef.current;
    if (!element) return;
    if (!('IntersectionObserver' in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { rootMargin: '64px' },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={marqueeRef}
      data-visible={isVisible}
      className={`td-marquee rounded-xl border border-[var(--edge)] bg-[var(--surface)] py-2.5 shadow-[var(--sh-sm)] ${className}`}
    >
      <div className="td-marquee-track">
        <MarqueeStrip />
        <MarqueeStrip hidden />
      </div>
    </div>
  );
}
