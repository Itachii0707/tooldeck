import type { CSSProperties } from 'react';

interface StaggerTextProps {
  text: string;
  startIndex?: number;
  className?: string;
}

/**
 * Option 1 Staggered Kinetic Entrance:
 * Splits plain Latin strings by character and non-Latin/complex-script strings by word
 * so ligatures (Devanagari/Arabic) remain intact, while exposing clean screen-reader text.
 */
export function StaggerText({ text, startIndex = 0, className = '' }: StaggerTextProps) {
  const isSimpleAscii = /^[\x20-\x7E]+$/.test(text);
  const tokens = isSimpleAscii ? text.split('') : text.split(/(\s+)/);

  let seq = 0;
  return (
    <span className={className}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {tokens.map((token, idx) => {
          if (/^\s+$/.test(token)) {
            return (
              <span key={`sp-${idx}`} className="inline-block w-[0.26em]">
                {' '}
              </span>
            );
          }
          const delayStyle = { '--i': startIndex + seq++ } as CSSProperties;
          return (
            <span key={`tk-${idx}`} className="td-char" style={delayStyle}>
              {token}
            </span>
          );
        })}
      </span>
    </span>
  );
}
