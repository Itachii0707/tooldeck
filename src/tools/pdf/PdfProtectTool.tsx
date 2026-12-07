import { useEffect, useState } from 'react';
import { AlreadyEncryptedError, PasswordEncodingError, encryptPDF } from '@pdfsmaller/pdf-encrypt-lite';
import { Download, Lock, ShieldCheck } from 'lucide-react';
import { FileDropZone } from '../../components/FileDropZone';
import { usePendingPayload } from '../../hooks/usePendingPayload';
import { useI18n } from '../../i18n';
import { downloadBlob, formatBytes } from '../../lib/format';

export default function PdfProtectTool() {
  const { t, pick } = useI18n();
  const { consumeFileForTool } = usePendingPayload();
  const [file, setFile] = useState<File | null>(null);
  const [userPassword, setUserPassword] = useState('');
  const [ownerPassword, setOwnerPassword] = useState('');
  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(false);
  const [allowModifying, setAllowModifying] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const f = consumeFileForTool('pdf-protect');
    if (f) setFile(f);
  }, [consumeFileForTool]);

  const protect = async () => {
    if (!file) return;
    if (!userPassword.trim()) {
      setError(pick('请输入打开密码（至少 1 个字符）', 'Enter a document open password'));
      return;
    }
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const encrypted = await encryptPDF(bytes, userPassword, {
        ownerPassword: ownerPassword.trim() || `${userPassword}-owner`,
        allowPrinting,
        allowCopying,
        allowModifying,
        allowAnnotating: allowModifying,
      });
      const blob = new Blob([new Uint8Array(encrypted)], { type: 'application/pdf' });
      const base = file.name.replace(/\.pdf$/i, '');
      downloadBlob(blob, `${base}-protected.pdf`);
      setStatus(
        pick(
          `已使用 128-bit RC4 加密（${formatBytes(blob.size)}）并下载`,
          `Encrypted locally with RC4 128-bit PDF security handler (${formatBytes(blob.size)}).`,
        ),
      );
    } catch (e) {
      if (e instanceof AlreadyEncryptedError) {
        setError(
          pick(
            '该 PDF 已经加密。请先使用「解锁 PDF」移除原密码后再重新加密。',
            'This PDF is already encrypted. Unlock it first with "Unlock Password PDF" before re-encrypting.',
          ),
        );
      } else if (e instanceof PasswordEncodingError) {
        setError(
          pick(
            'RC4-128 加密密码仅支持标准拉丁/ASCII 字符。',
            'RC4-128 PDF passwords must use standard Latin/ASCII characters (PDFDocEncoding).',
          ),
        );
      } else {
        setError(e instanceof Error ? e.message : String(e));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs text-[var(--muted)]">
        {pick(
          '在浏览器内直接为 PDF 写入标准 RC4 128-bit 加密字典与权限标志，无需上传云端（若文件已加密，请先解锁再重新设置密码）。',
          'Encrypts PDF streams locally using RC4 128-bit standard PDF security with open & permissions locks (zero uploads).',
        )}
      </div>

      <FileDropZone
        accept="application/pdf,.pdf"
        onFiles={(files) => {
          if (files[0]) {
            setFile(files[0]);
            setError('');
            setStatus('');
          }
        }}
        hint={pick('拖入 PDF 文件以添加打开密码及打印/复制权限限制', 'Drop a PDF to encrypt with password protection locally')}
      />

      {file && (
        <div className="td-card-flat space-y-4 p-4">
          <div className="flex items-center justify-between text-sm font-bold">
            <span>{file.name}</span>
            <span className="font-mono text-xs text-[var(--muted)]">{formatBytes(file.size)}</span>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="td-label mb-1 block">{pick('打开文档密码 *', 'Open Password (Required)')}</label>
              <input
                type="password"
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                placeholder="Required to view PDF"
                className="td-input"
              />
            </div>
            <div>
              <label className="td-label mb-1 block">{pick('权限管理密码（可选）', 'Owner / Permissions Password (Optional)')}</label>
              <input
                type="password"
                value={ownerPassword}
                onChange={(e) => setOwnerPassword(e.target.value)}
                placeholder="Defaults to open password + suffix"
                className="td-input"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-4 text-xs font-medium">
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={allowPrinting} onChange={(e) => setAllowPrinting(e.target.checked)} className="accent-[var(--brand)]" />
              <span>{pick('允许打印', 'Allow Printing')}</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={allowCopying} onChange={(e) => setAllowCopying(e.target.checked)} className="accent-[var(--brand)]" />
              <span>{pick('允许复制内容', 'Allow Copying Text')}</span>
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={allowModifying} onChange={(e) => setAllowModifying(e.target.checked)} className="accent-[var(--brand)]" />
              <span>{pick('允许编辑批注', 'Allow Modifying')}</span>
            </label>
          </div>

          {error && <div className="text-xs font-semibold text-[var(--danger)]">{error}</div>}
          {status && (
            <div className="flex items-center gap-2 rounded-md bg-[var(--success-soft)] p-2.5 text-xs font-semibold text-[var(--success)]">
              <ShieldCheck className="size-4 shrink-0" />
              <span>{status}</span>
            </div>
          )}

          <button type="button" onClick={protect} disabled={busy} className="td-btn td-btn-primary">
            {busy ? <Lock className="size-4 animate-pulse" /> : <Download className="size-4" />}
            <span>{busy ? t.common.processing : pick('加密并下载受保护 PDF', 'Encrypt & Download PDF')}</span>
          </button>
        </div>
      )}
    </div>
  );
}
