import { useCallback, useEffect, useState } from 'react';
import { Download, ShieldCheck } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes } from '../../lib/format';

interface InspectedImage {
  name: string;
  mime: string;
  originalBytes: number;
  width: number;
  height: number;
  hasExifMarker: boolean;
  cleanBlob: Blob;
  cleanUrl: string;
  cleanBytes: number;
  cleanName: string;
}

async function inspectJpegExif(file: File): Promise<boolean> {
  if (!file.type.includes('jpeg') && !/\.jpe?g$/i.test(file.name)) return false;
  const buf = new Uint8Array(await file.slice(0, 65536).arrayBuffer());
  // Check for APP1 (0xFF 0xE1) followed by "Exif"
  for (let i = 0; i < buf.length - 8; i += 1) {
    if (
      buf[i] === 0xff &&
      buf[i + 1] === 0xe1 &&
      buf[i + 4] === 0x45 &&
      buf[i + 5] === 0x78 &&
      buf[i + 6] === 0x69 &&
      buf[i + 7] === 0x66
    ) {
      return true;
    }
  }
  return false;
}

export default function ExifStripperTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const [outputMime, setOutputMime] = useState<'image/jpeg' | 'image/png' | 'image/webp'>('image/jpeg');
  const [quality, setQuality] = useState(0.92);
  const [item, setItem] = useState<InspectedImage | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [processing, setProcessing] = useState(false);

  const processFile = useCallback(
    async (file: File, targetMime: 'image/jpeg' | 'image/png' | 'image/webp', q: number) => {
      setProcessing(true);
      try {
        const hasExifMarker = await inspectJpegExif(file);
        const bitmapUrl = URL.createObjectURL(file);
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = () => reject(new Error('Failed to decode image'));
          el.src = bitmapUrl;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('Canvas unavailable');
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(bitmapUrl);

        const blob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error('Failed to encode clean image'))),
            targetMime,
            q,
          );
        });

        const ext = targetMime === 'image/png' ? 'png' : targetMime === 'image/webp' ? 'webp' : 'jpg';
        const base = file.name.replace(/\.[^.]+$/, '');
        setItem((prev) => {
          if (prev?.cleanUrl) URL.revokeObjectURL(prev.cleanUrl);
          return {
            name: file.name,
            mime: file.type || 'image/*',
            originalBytes: file.size,
            width: img.naturalWidth,
            height: img.naturalHeight,
            hasExifMarker,
            cleanBlob: blob,
            cleanUrl: URL.createObjectURL(blob),
            cleanBytes: blob.size,
            cleanName: `${base}-clean.${ext}`,
          };
        });
      } finally {
        setProcessing(false);
      }
    },
    [],
  );

  useEffect(() => {
    const file = consumeFileForTool('exif-stripper');
    if (file) {
      setSourceFile(file);
      void processFile(file, outputMime, quality);
    }
  }, [consumeFileForTool, outputMime, processFile, quality]);

  const onFiles = (files: File[]) => {
    const f = files[0];
    if (!f) return;
    setSourceFile(f);
    void processFile(f, outputMime, quality);
  };

  return (
    <div className="space-y-4">
      <FileDropZone
        accept="image/jpeg,image/png,image/webp"
        onFiles={onFiles}
        hint={pick('拖入照片以清除 GPS 位置、相机型号和 EXIF 元数据', 'Drop a photo to strip GPS, camera model, and EXIF metadata')}
      />

      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-[var(--edge)] bg-[var(--paper-2)] p-3">
        <div className="flex items-center gap-2">
          <span className="td-label">{pick('输出格式', 'Format')}</span>
          <select
            value={outputMime}
            onChange={(e) => {
              const next = e.target.value as 'image/jpeg' | 'image/png' | 'image/webp';
              setOutputMime(next);
              if (sourceFile) void processFile(sourceFile, next, quality);
            }}
            className="td-select w-28"
          >
            <option value="image/jpeg">JPEG</option>
            <option value="image/png">PNG</option>
            <option value="image/webp">WebP</option>
          </select>
        </div>

        {outputMime !== 'image/png' && (
          <label className="flex items-center gap-2 text-xs font-semibold">
            <span>{pick('画质', 'Quality')} {Math.round(quality * 100)}%</span>
            <input
              type="range"
              min={0.5}
              max={1}
              step={0.02}
              value={quality}
              onChange={(e) => {
                const q = Number(e.target.value);
                setQuality(q);
                if (sourceFile) void processFile(sourceFile, outputMime, q);
              }}
            />
          </label>
        )}

        {processing && (
          <span className="font-mono text-xs text-[var(--ink-3)]">{t.common.processing}</span>
        )}
      </div>

      {item && (
        <div className="grid gap-4 rounded-lg border border-[var(--edge)] bg-[var(--surface)] p-4 md:grid-cols-[200px_1fr]">
          <img
            src={item.cleanUrl}
            alt={item.cleanName}
            className="h-44 w-full rounded-md border border-[var(--edge)] object-contain bg-[var(--paper-2)]"
          />
          <div className="flex flex-col justify-between gap-4">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <div>
                <div className="td-label">{pick('文件名', 'File')}</div>
                <div className="mt-0.5 truncate font-mono text-xs font-semibold">{item.name}</div>
              </div>
              <div>
                <div className="td-label">{pick('分辨率', 'Dimensions')}</div>
                <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums">
                  {item.width} × {item.height} px
                </div>
              </div>
              <div>
                <div className="td-label">{pick('体积变化', 'Size')}</div>
                <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums">
                  {formatBytes(item.originalBytes)} → {formatBytes(item.cleanBytes)}
                </div>
              </div>
              <div>
                <div className="td-label">EXIF / APP1</div>
                <div className="mt-0.5 flex items-center gap-1.5 text-xs font-semibold text-[var(--success)]">
                  <ShieldCheck className="size-4" />
                  <span>
                    {item.hasExifMarker
                      ? pick('已检测到 EXIF 并完成剥离', 'EXIF detected & stripped')
                      : pick('已通过 Canvas 重新编码净版', 'Re-encoded cleanly without metadata')}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <button
                type="button"
                onClick={() => downloadBlob(item.cleanBlob, item.cleanName)}
                className="td-btn td-btn-primary"
              >
                <Download className="size-4" />
                <span>{t.common.download} {item.cleanName}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
