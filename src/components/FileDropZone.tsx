import { useId, useRef, useState, type DragEvent } from 'react';
import { motion } from 'motion/react';
import { Upload } from 'lucide-react';
import { useI18n } from '../i18n';
import { matchesFileAccept } from '../lib/file-accept';

interface FileDropZoneProps {
  accept?: string;
  multiple?: boolean;
  onFiles: (files: File[]) => void;
  hint?: string;
}

export function FileDropZone({ accept, multiple = false, onFiles, hint }: FileDropZoneProps) {
  const { t, pick } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [selectionMessage, setSelectionMessage] = useState('');
  const messageId = useId();

  const handleFiles = (files: File[]) => {
    const matchingFiles = files.filter((file) => matchesFileAccept(file, accept));
    const selectedFiles = multiple ? matchingFiles : matchingFiles.slice(0, 1);
    const unsupportedCount = files.length - matchingFiles.length;
    const extraCount = multiple ? 0 : matchingFiles.length - selectedFiles.length;
    const messages: string[] = [];

    if (unsupportedCount > 0) {
      messages.push(
        pick(
          `${unsupportedCount} 个文件格式不支持，已跳过。`,
          `${unsupportedCount} unsupported ${unsupportedCount === 1 ? 'file was' : 'files were'} skipped.`,
        ),
      );
    }
    if (extraCount > 0) {
      messages.push(
        pick(
          `${extraCount} 个多余文件已跳过；此工具一次只接受一个文件。`,
          `${extraCount} extra ${extraCount === 1 ? 'file was' : 'files were'} skipped; this tool accepts one file.`,
        ),
      );
    }

    setSelectionMessage(messages.join(' '));
    if (selectedFiles.length > 0) onFiles(selectedFiles);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    handleFiles(Array.from(e.dataTransfer.files));
  };

  return (
    <div className="space-y-2">
      <div
        role="button"
        tabIndex={0}
        aria-describedby={selectionMessage ? messageId : undefined}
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
            handleFiles(Array.from(e.target.files ?? []));
            e.target.value = '';
          }}
        />
      </div>
      {selectionMessage && (
        <p id={messageId} role="status" className="text-xs text-[var(--danger)]">
          {selectionMessage}
        </p>
      )}
    </div>
  );
}
