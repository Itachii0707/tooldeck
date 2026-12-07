export type BusinessDocMode =
  | 'invoice'
  | 'receipt'
  | 'quote'
  | 'purchase-order'
  | 'credit-note'
  | 'packing-slip'
  | 'expense-report';

export interface BusinessPdfSpec {
  id: string;
  title: string;
  summary: string;
  docTitle: string;
  mode: BusinessDocMode;
}

export const BUSINESS_PDF_CATALOG: BusinessPdfSpec[] = [
  {
    id: 'invoice-pdf-generator',
    title: 'PDF Invoice Generator',
    summary: 'Create watermark-free vector PDF invoices with line items, taxes & totals',
    docTitle: 'INVOICE',
    mode: 'invoice',
  },
  {
    id: 'receipt-pdf-generator',
    title: 'PDF Payment Receipt Generator',
    summary: 'Generate crisp downloadable PDF payment receipts locally',
    docTitle: 'PAYMENT RECEIPT',
    mode: 'receipt',
  },
  {
    id: 'quote-pdf-generator',
    title: 'PDF Estimate & Quote Builder',
    summary: 'Build client project quotes & estimates as vector PDFs',
    docTitle: 'ESTIMATE / QUOTE',
    mode: 'quote',
  },
  {
    id: 'purchase-order-pdf',
    title: 'PDF Purchase Order Generator',
    summary: 'Create formal PO PDFs with vendor details & SKU quantities',
    docTitle: 'PURCHASE ORDER',
    mode: 'purchase-order',
  },
  {
    id: 'credit-note-pdf',
    title: 'PDF Credit Note Generator',
    summary: 'Issue clean PDF credit memos referencing original invoice items',
    docTitle: 'CREDIT NOTE',
    mode: 'credit-note',
  },
  {
    id: 'packing-slip-pdf',
    title: 'PDF Shipping Packing Slip',
    summary: 'Generate itemized shipment packing slips as crisp A4 PDFs',
    docTitle: 'PACKING SLIP',
    mode: 'packing-slip',
  },
  {
    id: 'expense-report-pdf',
    title: 'PDF Expense Report Generator',
    summary: 'Compile itemized reimbursable expenses into a summary PDF',
    docTitle: 'EXPENSE REPORT',
    mode: 'expense-report',
  },
];
