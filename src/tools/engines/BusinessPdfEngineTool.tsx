import { useMemo, useState } from 'react';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { Download, Plus, Trash2 } from 'lucide-react';
import { useI18n } from '../../i18n';
import { downloadBlob } from '../../lib/format';
import { BUSINESS_PDF_CATALOG } from '../catalog/businessPdfCatalog';

interface LineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export default function BusinessPdfEngineTool({ toolId }: { toolId?: string }) {
  const { pick } = useI18n();
  const spec = useMemo(
    () => BUSINESS_PDF_CATALOG.find((item) => item.id === toolId) ?? BUSINESS_PDF_CATALOG[0],
    [toolId],
  );

  const [docNumber, setDocNumber] = useState('DOC-2026-001');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [currency, setCurrency] = useState('$');
  const [taxRate, setTaxRate] = useState(10);
  const [fromOrg, setFromOrg] = useState('Northstar Studio LLC\nhello@example.com');
  const [toOrg, setToOrg] = useState('Acme Industries\nbilling@acme.example');
  const [notes, setNotes] = useState('Thank you for your business. Payment due within 14 days.');
  const [items, setItems] = useState<LineItem[]>([
    { id: '1', description: 'Design System Architecture', qty: 1, unitPrice: 1200 },
    { id: '2', description: 'Frontend Engineering Sprint', qty: 8, unitPrice: 150 },
  ]);
  const [busy, setBusy] = useState(false);

  const isQtyOnly = spec.mode === 'packing-slip';
  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + (Number(item.qty) || 0) * (Number(item.unitPrice) || 0), 0),
    [items],
  );
  const taxAmount = isQtyOnly ? 0 : (subtotal * (Number(taxRate) || 0)) / 100;
  const grandTotal = subtotal + taxAmount;

  const updateItem = (id: string, patch: Partial<LineItem>) => {
    setItems((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      { id: String(Date.now()), description: 'Additional Line Item', qty: 1, unitPrice: 100 },
    ]);
  };

  const removeItem = (id: string) => {
    setItems((prev) => (prev.length > 1 ? prev.filter((row) => row.id !== id) : prev));
  };

  const exportPdf = async () => {
    setBusy(true);
    try {
      const pdf = await PDFDocument.create();
      const page = pdf.addPage([595, 842]);
      const fontRegular = await pdf.embedFont(StandardFonts.Helvetica);
      const fontBold = await pdf.embedFont(StandardFonts.HelveticaBold);

      const dark = rgb(0.06, 0.06, 0.08);
      const muted = rgb(0.35, 0.37, 0.42);
      const accent = rgb(0.145, 0.388, 0.922);
      const line = rgb(0.86, 0.87, 0.9);
      const paper = rgb(0.96, 0.96, 0.97);

      let y = 790;
      page.drawText(spec.docTitle, { x: 48, y, size: 22, font: fontBold, color: dark });
      page.drawText(`# ${docNumber}`, { x: 410, y: y + 4, size: 11, font: fontBold, color: accent });
      page.drawText(`Date: ${issueDate}`, { x: 410, y: y - 14, size: 10, font: fontRegular, color: muted });

      y -= 42;
      page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, thickness: 1, color: line });

      y -= 24;
      page.drawText('FROM', { x: 48, y, size: 8, font: fontBold, color: muted });
      page.drawText('TO', { x: 310, y, size: 8, font: fontBold, color: muted });

      const fromLines = fromOrg.split(/\r?\n/);
      const toLines = toOrg.split(/\r?\n/);
      let partyY = y - 16;
      for (const l of fromLines.slice(0, 4)) {
        page.drawText(l.slice(0, 42), { x: 48, y: partyY, size: 10, font: fontRegular, color: dark });
        partyY -= 14;
      }
      let toY = y - 16;
      for (const l of toLines.slice(0, 4)) {
        page.drawText(l.slice(0, 42), { x: 310, y: toY, size: 10, font: fontRegular, color: dark });
        toY -= 14;
      }

      y = Math.min(partyY, toY) - 24;

      // Table Header
      page.drawRectangle({ x: 48, y: y - 6, width: 499, height: 24, color: paper });
      page.drawText('DESCRIPTION', { x: 58, y: y + 2, size: 8.5, font: fontBold, color: muted });
      page.drawText('QTY', { x: 345, y: y + 2, size: 8.5, font: fontBold, color: muted });
      if (!isQtyOnly) {
        page.drawText('UNIT PRICE', { x: 400, y: y + 2, size: 8.5, font: fontBold, color: muted });
        page.drawText('TOTAL', { x: 485, y: y + 2, size: 8.5, font: fontBold, color: muted });
      }
      y -= 28;

      for (const row of items.slice(0, 18)) {
        const lineTotal = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0);
        page.drawText(row.description.slice(0, 48), { x: 58, y, size: 10, font: fontRegular, color: dark });
        page.drawText(String(row.qty), { x: 345, y, size: 10, font: fontRegular, color: dark });
        if (!isQtyOnly) {
          page.drawText(`${currency}${(Number(row.unitPrice) || 0).toFixed(2)}`, {
            x: 400,
            y,
            size: 10,
            font: fontRegular,
            color: dark,
          });
          page.drawText(`${currency}${lineTotal.toFixed(2)}`, {
            x: 485,
            y,
            size: 10,
            font: fontBold,
            color: dark,
          });
        }
        y -= 10;
        page.drawLine({ start: { x: 48, y }, end: { x: 547, y }, thickness: 0.5, color: line });
        y -= 16;
      }

      if (!isQtyOnly) {
        y -= 8;
        page.drawText('Subtotal:', { x: 395, y, size: 10, font: fontRegular, color: muted });
        page.drawText(`${currency}${subtotal.toFixed(2)}`, { x: 485, y, size: 10, font: fontBold, color: dark });
        y -= 16;
        page.drawText(`Tax (${taxRate}%):`, { x: 395, y, size: 10, font: fontRegular, color: muted });
        page.drawText(`${currency}${taxAmount.toFixed(2)}`, { x: 485, y, size: 10, font: fontBold, color: dark });
        y -= 22;
        page.drawRectangle({ x: 385, y: y - 6, width: 162, height: 24, color: accent });
        page.drawText('TOTAL:', { x: 395, y: y + 2, size: 10.5, font: fontBold, color: rgb(1, 1, 1) });
        page.drawText(`${currency}${grandTotal.toFixed(2)}`, {
          x: 478,
          y: y + 2,
          size: 10.5,
          font: fontBold,
          color: rgb(1, 1, 1),
        });
        y -= 34;
      }

      if (notes.trim()) {
        page.drawText('NOTES', { x: 48, y, size: 8, font: fontBold, color: muted });
        y -= 14;
        for (const nLine of notes.split(/\r?\n/).slice(0, 4)) {
          page.drawText(nLine.slice(0, 90), { x: 48, y, size: 9.5, font: fontRegular, color: muted });
          y -= 13;
        }
      }

      const bytes = await pdf.save();
      downloadBlob(
        new Blob([new Uint8Array(bytes)], { type: 'application/pdf' }),
        `${spec.mode}-${docNumber.toLowerCase().replace(/[^a-z0-9-]+/g, '-')}.pdf`,
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-1">
          <label className="td-label">{pick('单据编号', 'Document #')}</label>
          <input value={docNumber} onChange={(e) => setDocNumber(e.target.value)} className="td-input font-mono" />
        </div>
        <div className="space-y-1">
          <label className="td-label">{pick('日期', 'Issue Date')}</label>
          <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="td-input" />
        </div>
        {!isQtyOnly && (
          <>
            <div className="space-y-1">
              <label className="td-label">{pick('货币符号', 'Currency')}</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="td-select">
                <option value="$">USD ($)</option>
                <option value="EUR ">EUR</option>
                <option value="GBP ">GBP</option>
                <option value="INR ">INR</option>
                <option value="JPY ">JPY</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="td-label">{pick('税率 (%)', 'Tax Rate (%)')}</label>
              <input
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={taxRate}
                onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
                className="td-input font-mono"
              />
            </div>
          </>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <label className="td-label">{pick('开具方 (From)', 'From (Sender)')}</label>
          <textarea rows={3} value={fromOrg} onChange={(e) => setFromOrg(e.target.value)} className="td-textarea" />
        </div>
        <div className="space-y-1">
          <label className="td-label">{pick('接收方 (Bill To)', 'To (Recipient)')}</label>
          <textarea rows={3} value={toOrg} onChange={(e) => setToOrg(e.target.value)} className="td-textarea" />
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <span className="td-label">{pick('明细行', 'Line Items')}</span>
          <button type="button" onClick={addItem} className="td-btn">
            <Plus className="size-3.5" aria-hidden="true" />
            <span>{pick('添加一行', 'Add Item')}</span>
          </button>
        </div>

        <div className="space-y-2">
          {items.map((row) => (
            <div key={row.id} className="grid grid-cols-12 items-center gap-2 rounded-lg border border-[var(--edge)] bg-[var(--surface-2)] p-2">
              <input
                value={row.description}
                onChange={(e) => updateItem(row.id, { description: e.target.value })}
                placeholder="Description"
                className={`td-input col-span-12 ${isQtyOnly ? 'sm:col-span-9' : 'sm:col-span-6'}`}
              />
              <input
                type="number"
                min={0}
                value={row.qty}
                onChange={(e) => updateItem(row.id, { qty: Number(e.target.value) || 0 })}
                aria-label="Quantity"
                className="td-input col-span-5 font-mono sm:col-span-2"
              />
              {!isQtyOnly && (
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={row.unitPrice}
                  onChange={(e) => updateItem(row.id, { unitPrice: Number(e.target.value) || 0 })}
                  aria-label="Unit Price"
                  className="td-input col-span-5 font-mono sm:col-span-3"
                />
              )}
              <button
                type="button"
                onClick={() => removeItem(row.id)}
                disabled={items.length <= 1}
                aria-label="Remove item"
                className="inline-flex h-9 items-center justify-center rounded-lg border border-[var(--edge)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--danger)] col-span-2 sm:col-span-1"
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-12 items-end">
        <div className="space-y-1 md:col-span-7">
          <label className="td-label">{pick('备注', 'Notes / Terms')}</label>
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="td-textarea" />
        </div>

        <div className="td-card-flat p-4 space-y-1.5 md:col-span-5">
          {!isQtyOnly ? (
            <>
              <div className="flex justify-between text-xs text-[var(--muted)]">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{currency}{subtotal.toFixed(2)}</span>
              </div>
              <div className="flex justify-between text-xs text-[var(--muted)]">
                <span>Tax ({taxRate}%)</span>
                <span className="font-mono tabular-nums">{currency}{taxAmount.toFixed(2)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--edge)] pt-2 text-base font-bold text-[var(--ink)]">
                <span>Total</span>
                <span className="font-mono tabular-nums">{currency}{grandTotal.toFixed(2)}</span>
              </div>
            </>
          ) : (
            <div className="flex justify-between text-sm font-semibold text-[var(--ink)]">
              <span>Total Units</span>
              <span className="font-mono tabular-nums">{items.reduce((a, r) => a + (Number(r.qty) || 0), 0)}</span>
            </div>
          )}
          <button
            type="button"
            onClick={exportPdf}
            disabled={busy}
            className="td-btn td-btn-primary mt-2 w-full"
          >
            <Download className="size-4" aria-hidden="true" />
            <span>{busy ? pick('生成中…', 'Generating…') : pick('下载 PDF 文档', `Download ${spec.docTitle} PDF`)}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
