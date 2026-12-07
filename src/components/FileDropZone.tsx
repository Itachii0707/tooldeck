import { useRef, useState, type DragEvent } from 'react';
import { motion } from 'motion/react';
import { Upload } from 'lucide-react';
import { useI18n } from '../i18n';

interface FileDropZoneProps {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  hint?: string;
}

export function FileDropZone({ accept, multiple = false, onFiles, hint }: FileDropZoneProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const list = Array.from(e.dataTransfer.files);
    if (list.length > 0) {
      onFiles(multiple ? list : [list[0]]);
    }
  };

  return (
    <div
      role="button"
      tabIndex={0}
      data-dragging={dragging}
      onClick={() => inputRef.current?.click()}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className="td-dropzone flex cursor-pointer flex-col items-center justify-center gap-2.5 px-6 py-8 text-center"
    >
      <motion.div
        animate={dragging ? { scale: 1.1, y: -3 } : { scale: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 420, damping: 24 }}
        className="flex size-11 items-center justify-center rounded-xl border border-[var(--edge)] bg-[var(--surface)] text-[var(--brand)] shadow-[var(--sh-sm)]"
      >
        <Upload className="size-5" aria-hidden="true" />
      </motion.div>
      <p className="text-sm font-semibold text-[var(--ink)]">{t.common.dropFilesHere}</p>
      <p className="text-xs text-[var(--muted)]">{hint ?? t.common.orClickToSelect}</p>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="hidden"
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          if (list.length > 0) onFiles(multiple ? list : [list[0]]);
          e.target.value = '';
        }}
      />
    </div>
  );
}
