export type PdfToolMode =
  | 'metadata-view'
  | 'metadata-edit'
  | 'remove-pages'
  | 'reorder-pages'
  | 'watermark'
  | 'blank-page'
  | 'page-sizes'
  | 'clean-resave'
  | 'page-numbers'
  | 'bates'
  | 'header-footer'
  | 'extract-odd'
  | 'extract-even'
  | 'duplicate-pages'
  | 'crop-margins'
  | 'resize-a4'
  | 'text-to-pdf'
  | 'markdown-to-pdf';

export interface PdfToolSpec {
  id: string;
  title: string;
  summary: string;
  mode: PdfToolMode;
}

export const PDF_CATALOG: PdfToolSpec[] = [
  { id: 'pdf-metadata-viewer', title: 'PDF Metadata & Info Viewer', summary: 'Inspect title, author, creator, page count & dimensions', mode: 'metadata-view' },
  { id: 'pdf-metadata-editor', title: 'PDF Metadata Editor', summary: 'Edit PDF title, author & subject properties locally', mode: 'metadata-edit' },
  { id: 'pdf-remove-pages', title: 'PDF Delete Pages', summary: 'Remove unwanted page numbers or ranges from a PDF', mode: 'remove-pages' },
  { id: 'pdf-reorder-pages', title: 'PDF Reverse & Reorder Pages', summary: 'Reverse page order or apply custom page sequence', mode: 'reorder-pages' },
  { id: 'pdf-watermark', title: 'PDF Text Watermark', summary: 'Stamp custom diagonal watermark across all PDF pages', mode: 'watermark' },
  { id: 'pdf-blank-page-insert', title: 'Insert Blank Page into PDF', summary: 'Append a clean A4 blank page onto your PDF', mode: 'blank-page' },
  { id: 'pdf-page-size-inspector', title: 'PDF Page Dimensions Inspector', summary: 'Check exact width/height (pt & mm) of every PDF page', mode: 'page-sizes' },
  { id: 'pdf-resave-clean', title: 'PDF Rebuild & Strip Metadata', summary: 'Copy pages into a fresh PDF without legacy metadata', mode: 'clean-resave' },
  { id: 'pdf-page-numbers', title: 'PDF Page Numbering', summary: 'Stamp Page X of Y numbers onto every PDF page', mode: 'page-numbers' },
  { id: 'pdf-bates-numbering', title: 'PDF Bates Numbering', summary: 'Apply sequential legal Bates stamps (DOC-0001...) to pages', mode: 'bates' },
  { id: 'pdf-header-footer', title: 'PDF Header & Footer Stamp', summary: 'Add custom top header and bottom footer text to all pages', mode: 'header-footer' },
  { id: 'pdf-extract-odd', title: 'Extract Odd Pages from PDF', summary: 'Keep only odd-numbered pages (1, 3, 5…) into a new PDF', mode: 'extract-odd' },
  { id: 'pdf-extract-even', title: 'Extract Even Pages from PDF', summary: 'Keep only even-numbered pages (2, 4, 6…) into a new PDF', mode: 'extract-even' },
  { id: 'pdf-duplicate-pages', title: 'PDF Page Duplicator', summary: 'Duplicate selected PDF pages or repeat ranges locally', mode: 'duplicate-pages' },
  { id: 'pdf-crop-margins', title: 'PDF Margin Cropper', summary: 'Trim uniform point margins cleanly on all PDF pages', mode: 'crop-margins' },
  { id: 'pdf-resize-a4', title: 'Resize PDF Pages to A4', summary: 'Scale & center every page cleanly onto standard A4 sheets', mode: 'resize-a4' },
  { id: 'text-to-pdf', title: 'Plain Text to PDF Converter', summary: 'Convert plain text with automatic wrapping into paginated A4 PDF', mode: 'text-to-pdf' },
  { id: 'markdown-to-pdf', title: 'Markdown to PDF Compiler', summary: 'Render Markdown headings, bullets & prose directly to clean PDF', mode: 'markdown-to-pdf' },
];
