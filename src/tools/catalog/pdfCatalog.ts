export interface PdfToolSpec {
  id: string;
  title: string;
  summary: string;
  mode: 'metadata-view' | 'metadata-edit' | 'remove-pages' | 'reorder-pages' | 'watermark' | 'blank-page' | 'page-sizes' | 'clean-resave';
}

export const PDF_CATALOG: PdfToolSpec[] = [
  { id: 'pdf-metadata-viewer', title: 'PDF Metadata & Info Viewer', summary: 'Inspect title, author, creator, page count & dimensions', mode: 'metadata-view' },
  { id: 'pdf-metadata-editor', title: 'PDF Metadata Editor', summary: 'Edit PDF title, author & subject properties locally', mode: 'metadata-edit' },
  { id: 'pdf-remove-pages', title: 'PDF Delete Pages', summary: 'Remove unwanted page numbers or ranges from a PDF', mode: 'remove-pages' },
  { id: 'pdf-reorder-pages', title: 'PDF Reverse & Reorder Pages', summary: 'Reverse page order or apply custom page sequence', mode: 'reorder-pages' },
  { id: 'pdf-watermark', title: 'PDF Text Watermark', summary: 'Stamp custom diagonal watermark across all PDF pages', mode: 'watermark' },
  { id: 'pdf-blank-page-insert', title: 'Insert Blank Page into PDF', summary: 'Append or prepend a clean A4 blank page', mode: 'blank-page' },
  { id: 'pdf-page-size-inspector', title: 'PDF Page Dimensions Inspector', summary: 'Check exact width/height (pt & mm) of every PDF page', mode: 'page-sizes' },
  { id: 'pdf-resave-clean', title: 'PDF Rebuild & Strip Metadata', summary: 'Copy pages into a fresh PDF without legacy metadata', mode: 'clean-resave' },
];
