import { lazy } from 'react';
import {
  Image,
  Crop,
  FileImage,
  FileCode2,
  Files,
  Scissors,
  RotateCw,
  Images,
  Braces,
  KeyRound,
  Regex,
  Binary,
  Clock,
  CalendarClock,
  Table2,
  FileJson2,
  Hash,
  GitCompareArrows,
  AlignLeft,
  CaseSensitive,
  ListFilter,
  FileText,
  Palette,
  Paintbrush,
  Layers,
  ShieldCheck,
  Fingerprint,
  Lock,
  Archive,
  FileSearch,
  QrCode,
  Ruler,
  FolderArchive,
  Wrench,
  Code2,
  Database,
  Type,
  Sparkles,
  FileSpreadsheet,
  FileCode,
  Link2,
  Wand2,
  ShieldAlert,
  Briefcase,
  Share2,
  Music,
  Calculator,
  Scale,
  Gauge,
  PenTool,
  LayoutGrid,
  Camera,
  Film,
  ScanFace,
  SmilePlus,
  Stamp,
  Eraser,
  Presentation,
  ScanText,
} from 'lucide-react';
import type { CategoryId, CategoryMeta, ToolDefinition } from '../types/tool';
import { UNIT_CATALOG } from './catalog/unitCatalog';
import { TEXT_CATALOG } from './catalog/textCatalog';
import { CALC_CATALOG } from './catalog/calcCatalog';
import { IMAGE_CATALOG } from './catalog/imageCatalog';
import { PDF_CATALOG } from './catalog/pdfCatalog';
import { DEV_CATALOG } from './catalog/devCatalog';
import { SECURITY_CATALOG } from './catalog/securityCatalog';
import { MEDIA_SOCIAL_CATALOG } from './catalog/mediaSocialCatalog';
import { BUSINESS_PDF_CATALOG } from './catalog/businessPdfCatalog';
import { STUDIO_CATALOG } from './catalog/studioCatalog';
import { resolveToolIcon } from './iconResolver';

const PdfToImagesTool = lazy(() => import('./pdf/PdfToImagesTool'));
const PdfOrganizeTool = lazy(() => import('./pdf/PdfOrganizeTool'));
const PdfCompressTool = lazy(() => import('./pdf/PdfCompressTool'));
const PdfStudioTool = lazy(() => import('./pdf/PdfStudioTool'));
const PdfExtractTool = lazy(() => import('./pdf/PdfExtractTool'));
const PdfCompareTool = lazy(() => import('./pdf/PdfCompareTool'));
const ScanHtmlToPdfTool = lazy(() => import('./pdf/ScanHtmlToPdfTool'));
const BatchImageStudioTool = lazy(() => import('./images/BatchImageStudioTool'));
const PhotoEditorStudioTool = lazy(() => import('./images/PhotoEditorStudioTool'));
const GifHtmlImageTool = lazy(() => import('./images/GifHtmlImageTool'));
const OfficePdfTool = lazy(() => import('./pdf/OfficePdfTool'));
const PdfProtectTool = lazy(() => import('./pdf/PdfProtectTool'));
const PdfOcrSummaryTool = lazy(() => import('./pdf/PdfOcrSummaryTool'));

const PRO_SUITE_TOOLS: ToolDefinition[] = [
  // Flagship PDF Tools (24)
  {
    id: 'pdf-compress',
    category: 'pdf',
    taskGroup: 'optimize',
    icon: Gauge,
    featured: true,
    title: 'Compress PDF',
    summary: 'Shrink PDF file size locally with DPI tiers or lossless structure cleaning',
    keywords: ['compress', 'reduce', 'pdf', 'shrink', 'size', 'optimize', '压缩pdf'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfCompressTool,
  },
  {
    id: 'pdf-organize',
    category: 'pdf',
    taskGroup: 'organize',
    icon: LayoutGrid,
    featured: true,
    title: 'Organize PDF Pages Visually',
    summary: 'Reorder, rotate, duplicate, merge & delete PDF pages via live thumbnails',
    keywords: ['organize', 'reorder', 'arrange', 'thumbnails', 'pages', 'pdf'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfOrganizeTool,
  },
  {
    id: 'pdf-ocr',
    category: 'pdf',
    taskGroup: 'optimize',
    icon: ScanText,
    featured: true,
    title: 'OCR Scanned PDF',
    summary: 'Run local Tesseract WASM OCR (10+ languages) & export Searchable PDF',
    keywords: ['ocr', 'scanned pdf', 'extract text', 'searchable pdf', 'tesseract', 'hindi', 'chinese'],
    accepts: ['.pdf', 'application/pdf', 'image/*'],
    component: PdfOcrSummaryTool,
  },
  {
    id: 'pdf-protect',
    category: 'pdf',
    taskGroup: 'edit',
    icon: Lock,
    featured: true,
    title: 'Protect PDF with Password',
    summary: 'Encrypt PDFs with RC4 128-bit open password & print/copy permissions locally',
    keywords: ['protect pdf', 'encrypt pdf', 'password', 'lock pdf', 'security'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfProtectTool,
  },
  {
    id: 'pdf-to-jpg',
    category: 'pdf',
    taskGroup: 'convert',
    icon: Images,
    featured: true,
    title: 'PDF to JPG Converter',
    summary: 'Render PDF pages at up to 3× DPI as JPG images or bulk ZIP',
    keywords: ['pdf to jpg', 'pdf to image', 'jpeg', 'export pages', 'zip'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfToImagesTool,
  },
  {
    id: 'pdf-to-png',
    category: 'pdf',
    taskGroup: 'convert',
    icon: FileImage,
    title: 'PDF to PNG Converter',
    summary: 'Render crisp lossless PNG screenshots of PDF pages with ZIP batch export',
    keywords: ['pdf to png', 'pdf to image', 'lossless', 'zip'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfToImagesTool,
  },
  {
    id: 'pdf-to-word',
    category: 'pdf',
    taskGroup: 'convert',
    icon: FileText,
    featured: true,
    title: 'PDF to Word (.DOCX)',
    summary: 'Extract PDF paragraphs & pages into a real Word .docx file locally',
    keywords: ['pdf to word', 'pdf to docx', 'word converter'],
    accepts: ['.pdf', 'application/pdf'],
    component: OfficePdfTool,
  },
  {
    id: 'pdf-to-excel',
    category: 'pdf',
    taskGroup: 'convert',
    icon: FileSpreadsheet,
    title: 'PDF to Excel (.XLSX)',
    summary: 'Detect PDF XY columns & export multi-sheet Excel .xlsx workbooks locally',
    keywords: ['pdf to excel', 'pdf to xlsx', 'spreadsheet', 'tables'],
    accepts: ['.pdf', 'application/pdf'],
    component: OfficePdfTool,
  },
  {
    id: 'pdf-to-powerpoint',
    category: 'pdf',
    taskGroup: 'convert',
    icon: Presentation,
    title: 'PDF to PowerPoint (.PPTX)',
    summary: 'Turn every PDF page into a crisp slide inside a valid .pptx deck',
    keywords: ['pdf to ppt', 'pdf to pptx', 'powerpoint', 'slides'],
    accepts: ['.pdf', 'application/pdf'],
    component: OfficePdfTool,
  },
  {
    id: 'word-to-pdf',
    category: 'pdf',
    taskGroup: 'convert',
    icon: FileText,
    title: 'Word (.DOCX) to PDF',
    summary: 'Parse local .docx headings, text & tables cleanly into paginated A4 PDF',
    keywords: ['word to pdf', 'docx to pdf', 'document converter'],
    accepts: ['.docx'],
    component: OfficePdfTool,
  },
  {
    id: 'excel-to-pdf',
    category: 'pdf',
    taskGroup: 'convert',
    icon: FileSpreadsheet,
    title: 'Excel (.XLSX) to PDF',
    summary: 'Render Excel worksheets & cell grids into landscape A4 PDF locally',
    keywords: ['excel to pdf', 'xlsx to pdf', 'spreadsheet to pdf'],
    accepts: ['.xlsx'],
    component: OfficePdfTool,
  },
  {
    id: 'powerpoint-to-pdf',
    category: 'pdf',
    taskGroup: 'convert',
    icon: Presentation,
    title: 'PowerPoint (.PPTX) to PDF',
    summary: 'Convert local .pptx slide decks into clean 16:9 widescreen PDFs',
    keywords: ['ppt to pdf', 'pptx to pdf', 'powerpoint to pdf', 'slides'],
    accepts: ['.pptx'],
    component: OfficePdfTool,
  },
  {
    id: 'pdf-edit',
    category: 'pdf',
    taskGroup: 'edit',
    icon: PenTool,
    featured: true,
    title: 'Edit & Annotate PDF',
    summary: 'Add text, freehand drawings, highlights, rectangles & image stamps locally',
    keywords: ['edit pdf', 'annotate', 'draw', 'text', 'highlight', 'stamp'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfStudioTool,
  },
  {
    id: 'pdf-sign',
    category: 'pdf',
    taskGroup: 'edit',
    icon: ShieldCheck,
    featured: true,
    title: 'Sign PDF Document',
    summary: 'Draw, type, or upload a signature stamp and place it onto any PDF page',
    keywords: ['sign pdf', 'signature', 'esign', 'stamp', '签名'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfStudioTool,
  },
  {
    id: 'pdf-redact',
    category: 'pdf',
    taskGroup: 'edit',
    icon: ShieldAlert,
    title: 'Redact Sensitive PDF Data',
    summary: 'Blackout text or auto-detect emails/phones & permanently flatten pages',
    keywords: ['redact', 'blackout', 'privacy', 'censor', 'pii', 'pdf'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfStudioTool,
  },
  {
    id: 'pdf-compare',
    category: 'pdf',
    taskGroup: 'edit',
    icon: GitCompareArrows,
    title: 'Compare PDF Files',
    summary: 'Side-by-side page visual pixel-diff heatmap + extracted text diff',
    keywords: ['compare pdf', 'diff pdf', 'visual diff', 'changes'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfCompareTool,
  },
  {
    id: 'pdf-ai-summary',
    category: 'pdf',
    taskGroup: 'optimize',
    icon: Sparkles,
    title: 'PDF Summarizer & Translator',
    summary: 'Extract key takeaway bullets, keywords & translate using local browser AI',
    keywords: ['summarize pdf', 'ai summary', 'translate pdf', 'keywords', 'tldr'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfOcrSummaryTool,
  },
  {
    id: 'pdf-to-markdown',
    category: 'pdf',
    taskGroup: 'convert',
    icon: FileText,
    title: 'PDF to Markdown Extractor',
    summary: 'Extract headings, bullet lists, and body prose from PDFs into Markdown',
    keywords: ['pdf to markdown', 'pdf to text', 'extract text', 'md'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfExtractTool,
  },
  {
    id: 'pdf-to-csv',
    category: 'pdf',
    taskGroup: 'convert',
    icon: Table2,
    title: 'PDF Table to CSV / Excel',
    summary: 'Group aligned PDF text columns & rows into downloadable Excel-ready .csv',
    keywords: ['pdf to excel', 'pdf to csv', 'extract table', 'spreadsheet'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfExtractTool,
  },
  {
    id: 'pdf-unlock',
    category: 'pdf',
    taskGroup: 'edit',
    icon: KeyRound,
    title: 'Unlock Password PDF',
    summary: 'Open password-protected PDFs with your known password & save unrestricted copy',
    keywords: ['unlock pdf', 'remove password', 'decrypt pdf'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfExtractTool,
  },
  {
    id: 'pdf-repair',
    category: 'pdf',
    taskGroup: 'optimize',
    icon: Wrench,
    title: 'Repair & Recover PDF',
    summary: 'Rebuild broken XRef tables or recover pages from malformed PDF files',
    keywords: ['repair pdf', 'fix pdf', 'recover damaged pdf'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfExtractTool,
  },
  {
    id: 'pdf-to-pdfa',
    category: 'pdf',
    taskGroup: 'optimize',
    icon: Archive,
    title: 'PDF to PDF/A Archival Packaging',
    summary: 'Attach PDF/A-1b XMP compliance metadata and clean archival document structure',
    keywords: ['pdf/a', 'pdfa', 'archive', 'iso'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfExtractTool,
  },
  {
    id: 'scan-to-pdf',
    category: 'pdf',
    taskGroup: 'convert',
    icon: Camera,
    title: 'Scan Document / Camera to PDF',
    summary: 'Capture camera scans or receipts with contrast filters into multi-page PDF',
    keywords: ['scan to pdf', 'camera scanner', 'receipt pdf', 'document scan'],
    accepts: ['image/*'],
    component: ScanHtmlToPdfTool,
  },
  {
    id: 'html-to-pdf',
    category: 'pdf',
    taskGroup: 'convert',
    icon: FileCode,
    title: 'HTML / Webpage Snippet to PDF',
    summary: 'Live HTML + CSS preview with direct A4 PDF download & vector print export',
    keywords: ['html to pdf', 'webpage to pdf', 'print pdf'],
    component: ScanHtmlToPdfTool,
  },

  // Flagship Image Tools (11)
  {
    id: 'image-compressor',
    category: 'images',
    taskGroup: 'optimize',
    icon: Gauge,
    featured: true,
    title: 'Batch Image Compressor',
    summary: 'Compress multiple JPG/PNG/WebP photos with before/after preview & ZIP',
    keywords: ['compress image', 'reduce size', 'optimize image', 'batch', 'zip'],
    accepts: ['image/*'],
    component: BatchImageStudioTool,
  },
  {
    id: 'batch-image-resize',
    category: 'images',
    taskGroup: 'organize',
    icon: LayoutGrid,
    featured: true,
    title: 'Bulk Image Resizer (%)',
    summary: 'Resize batches of images by percentage or target px with ZIP download',
    keywords: ['bulk resize', 'batch resize', 'scale image', 'dimensions', 'zip'],
    accepts: ['image/*'],
    component: BatchImageStudioTool,
  },
  {
    id: 'batch-image-rotate',
    category: 'images',
    taskGroup: 'organize',
    icon: RotateCw,
    title: 'Batch Image Rotator',
    summary: 'Rotate multiple landscape/portrait images by 90°, 180°, or 270° in one click',
    keywords: ['batch rotate', 'rotate image', 'orientation', 'zip'],
    accepts: ['image/*'],
    component: BatchImageStudioTool,
  },
  {
    id: 'image-upscale-hd',
    category: 'images',
    taskGroup: 'optimize',
    icon: Sparkles,
    title: 'HD Detail Image Upscaler',
    summary: 'Upscale images 2×–4× with edge-crisp unsharp sharpening & split compare slider',
    keywords: ['upscale', 'enlarge', 'super resolution', 'hd', 'sharpen'],
    accepts: ['image/*'],
    component: BatchImageStudioTool,
  },
  {
    id: 'photo-editor',
    category: 'images',
    taskGroup: 'edit',
    icon: Wand2,
    featured: true,
    title: 'Interactive Photo Editor Studio',
    summary: 'Adjust exposure, contrast, saturation, draw freehand, add text & shapes',
    keywords: ['photo editor', 'adjust', 'draw', 'filters', 'stickers', 'canvas'],
    accepts: ['image/*'],
    component: PhotoEditorStudioTool,
  },
  {
    id: 'smart-background-remover',
    category: 'images',
    taskGroup: 'optimize',
    icon: Eraser,
    featured: true,
    title: 'Smart Background Remover',
    summary: 'Sample any backdrop color with Flood-Fill & feathering to export transparent PNG',
    keywords: ['remove background', 'transparent png', 'cutout', 'chroma', 'flood fill'],
    accepts: ['image/*'],
    component: PhotoEditorStudioTool,
  },
  {
    id: 'blur-face-censor',
    category: 'images',
    taskGroup: 'edit',
    icon: ScanFace,
    title: 'Blur Face & Privacy Censor',
    summary: 'Drag Gaussian blur or mosaic censor boxes (+ browser FaceDetector assist)',
    keywords: ['blur face', 'pixelate', 'censor', 'privacy', 'license plate'],
    accepts: ['image/*'],
    component: PhotoEditorStudioTool,
  },
  {
    id: 'meme-generator',
    category: 'images',
    taskGroup: 'edit',
    icon: SmilePlus,
    title: 'Meme Generator Studio',
    summary: 'Upload photos or use built-in layouts with classic bold Impact captions',
    keywords: ['meme', 'caption', 'generator', 'funny', 'impact font'],
    accepts: ['image/*'],
    component: PhotoEditorStudioTool,
  },
  {
    id: 'image-watermark-studio',
    category: 'images',
    taskGroup: 'edit',
    icon: Stamp,
    title: 'Logo & Text Image Watermark',
    summary: 'Stamp text or transparent PNG logos tiled, centered, or cornered onto photos',
    keywords: ['watermark image', 'logo stamp', 'copyright', 'tiled'],
    accepts: ['image/*'],
    component: PhotoEditorStudioTool,
  },
  {
    id: 'images-to-gif',
    category: 'images',
    taskGroup: 'convert',
    icon: Film,
    title: 'Animated GIF Maker',
    summary: 'Combine PNG/JPG frames with custom FPS into a looping animated .gif locally',
    keywords: ['gif maker', 'animated gif', 'jpg to gif', 'frames to gif'],
    accepts: ['image/*'],
    component: GifHtmlImageTool,
  },
  {
    id: 'html-to-image',
    category: 'images',
    taskGroup: 'convert',
    icon: Code2,
    title: 'HTML / CSS to Image (PNG/JPG)',
    summary: 'Render custom HTML & CSS blocks into crisp 2× PNG or JPG graphics locally',
    keywords: ['html to image', 'html to png', 'webpage screenshot', 'og card'],
    component: GifHtmlImageTool,
  },
];

const UnitEngineTool = lazy(() => import('./engines/UnitEngineTool'));
const TextEngineTool = lazy(() => import('./engines/TextEngineTool'));
const CalcEngineTool = lazy(() => import('./engines/CalcEngineTool'));
const ImageEngineTool = lazy(() => import('./engines/ImageEngineTool'));
const PdfEngineTool = lazy(() => import('./engines/PdfEngineTool'));
const DevEngineTool = lazy(() => import('./engines/DevEngineTool'));
const SecurityEngineTool = lazy(() => import('./engines/SecurityEngineTool'));
const MediaSocialEngineTool = lazy(() => import('./engines/MediaSocialEngineTool'));
const BusinessPdfEngineTool = lazy(() => import('./engines/BusinessPdfEngineTool'));
const StudioAppsEngineTool = lazy(() => import('./engines/StudioAppsEngineTool'));

const CATEGORY_DEFAULT_ICON: Record<CategoryId, typeof Wrench> = {
  images: Image,
  pdf: FileText,
  developer: Code2,
  data: Database,
  text: Type,
  design: Sparkles,
  security: ShieldCheck,
  files: FolderArchive,
  utilities: Scale,
  business: Briefcase,
  social: Share2,
  media: Music,
};

export const CATEGORIES: CategoryMeta[] = [
  { id: 'images', colorVar: 'var(--blue)', icon: Image },
  { id: 'pdf', colorVar: 'var(--coral)', icon: FileText },
  { id: 'developer', colorVar: 'var(--accent)', icon: Code2 },
  { id: 'data', colorVar: 'var(--acid)', icon: Database },
  { id: 'text', colorVar: 'var(--yellow)', icon: Type },
  { id: 'design', colorVar: 'var(--pink)', icon: Sparkles },
  { id: 'security', colorVar: 'var(--cyan)', icon: ShieldCheck },
  { id: 'files', colorVar: 'var(--mint)', icon: FolderArchive },
  { id: 'utilities', colorVar: 'var(--orange)', icon: Wrench },
  { id: 'business', colorVar: 'var(--blue)', icon: Briefcase },
  { id: 'social', colorVar: 'var(--coral)', icon: Share2 },
  { id: 'media', colorVar: 'var(--accent)', icon: Music },
];

const CORE_TOOLS: ToolDefinition[] = [
  // Images (5)
  {
    id: 'image-converter',
    category: 'images',
    taskGroup: 'convert',
    icon: Image,
    featured: true,
    keywords: ['png', 'jpg', 'jpeg', 'webp', 'compress', 'convert', '图片压缩', '格式转换'],
    component: lazy(() => import('./images/ImageConverterTool')),
  },
  {
    id: 'image-crop-resize',
    category: 'images',
    taskGroup: 'organize',
    icon: Crop,
    keywords: ['resize', 'crop', 'rotate', 'flip', 'aspect', '缩放', '裁剪', '旋转'],
    component: lazy(() => import('./images/ImageCropResizeTool')),
  },
  {
    id: 'image-base64',
    category: 'images',
    taskGroup: 'convert',
    icon: FileImage,
    keywords: ['base64', 'data url', 'css', 'img', '图片转base64'],
    component: lazy(() => import('./images/ImageBase64Tool')),
  },
  {
    id: 'svg-to-png',
    category: 'images',
    taskGroup: 'convert',
    icon: FileCode2,
    keywords: ['svg', 'png', 'rasterize', 'vector', '矢量转png'],
    component: lazy(() => import('./images/SvgToPngTool')),
  },
  {
    id: 'exif-stripper',
    category: 'images',
    taskGroup: 'optimize',
    icon: ShieldAlert,
    featured: true,
    keywords: ['exif', 'metadata', 'privacy', 'gps', 'strip', 'clean', 'photo', '去除exif', '隐私'],
    component: lazy(() => import('./images/ExifStripperTool')),
  },

  // PDF (4)
  {
    id: 'pdf-merge',
    category: 'pdf',
    taskGroup: 'organize',
    icon: Files,
    featured: true,
    keywords: ['pdf', 'merge', 'combine', 'join', '合并pdf'],
    component: lazy(() => import('./pdf/PdfMergeTool')),
  },
  {
    id: 'pdf-split',
    category: 'pdf',
    taskGroup: 'organize',
    icon: Scissors,
    keywords: ['pdf', 'split', 'extract', 'pages', '拆分', '提取页面'],
    component: lazy(() => import('./pdf/PdfSplitTool')),
  },
  {
    id: 'pdf-rotate',
    category: 'pdf',
    taskGroup: 'edit',
    icon: RotateCw,
    keywords: ['pdf', 'rotate', 'orientation', '旋转'],
    component: lazy(() => import('./pdf/PdfRotateTool')),
  },
  {
    id: 'images-to-pdf',
    category: 'pdf',
    taskGroup: 'convert',
    icon: Images,
    keywords: ['pdf', 'jpg', 'png', 'images to pdf', '图片转pdf'],
    component: lazy(() => import('./pdf/ImagesToPdfTool')),
  },

  // Developer (9)
  {
    id: 'json-formatter',
    category: 'developer',
    icon: Braces,
    featured: true,
    keywords: ['json', 'format', 'pretty', 'minify', 'validate', '格式化', '校验'],
    component: lazy(() => import('./developer/JsonFormatterTool')),
  },
  {
    id: 'json-to-ts',
    category: 'developer',
    icon: FileCode,
    featured: true,
    keywords: ['json', 'typescript', 'interface', 'type', 'schema', 'ts', '类型生成'],
    component: lazy(() => import('./developer/JsonToTsTool')),
  },
  {
    id: 'sql-formatter',
    category: 'developer',
    icon: Database,
    keywords: ['sql', 'postgres', 'mysql', 'query', 'format', 'beautify', 'sql格式化'],
    component: lazy(() => import('./developer/SqlFormatterTool')),
  },
  {
    id: 'url-parser',
    category: 'developer',
    icon: Link2,
    keywords: ['url', 'query', 'params', 'uri', 'searchparams', '链接解析'],
    component: lazy(() => import('./developer/UrlParserTool')),
  },
  {
    id: 'jwt-decoder',
    category: 'developer',
    icon: KeyRound,
    keywords: ['jwt', 'token', 'bearer', 'oauth', 'decode', '令牌'],
    component: lazy(() => import('./developer/JwtDecoderTool')),
  },
  {
    id: 'regex-tester',
    category: 'developer',
    icon: Regex,
    featured: true,
    keywords: ['regex', 'regexp', 'pattern', 'match', '正则', '表达式'],
    component: lazy(() => import('./developer/RegexTesterTool')),
  },
  {
    id: 'base64-codec',
    category: 'developer',
    icon: Binary,
    keywords: ['base64', 'url', 'urlencode', 'html', 'entity', '编码', '解码'],
    component: lazy(() => import('./developer/Base64CodecTool')),
  },
  {
    id: 'cron-parser',
    category: 'developer',
    icon: CalendarClock,
    keywords: ['cron', 'crontab', 'schedule', '定时任务'],
    component: lazy(() => import('./developer/CronParserTool')),
  },
  {
    id: 'timestamp-converter',
    category: 'developer',
    icon: Clock,
    keywords: ['unix', 'epoch', 'timestamp', 'date', 'iso', '时间戳'],
    component: lazy(() => import('./developer/TimestampConverterTool')),
  },

  // Data (4)
  {
    id: 'csv-json-converter',
    category: 'data',
    icon: Table2,
    keywords: ['csv', 'json', 'tsv', 'excel', 'table', '表格'],
    component: lazy(() => import('./data/CsvJsonTool')),
  },
  {
    id: 'yaml-json-converter',
    category: 'data',
    icon: FileJson2,
    keywords: ['yaml', 'yml', 'json', 'config', '配置'],
    component: lazy(() => import('./data/YamlJsonTool')),
  },
  {
    id: 'number-base-converter',
    category: 'data',
    icon: Hash,
    keywords: ['hex', 'bin', 'oct', 'dec', 'binary', 'bigint', '进制', '十六进制'],
    component: lazy(() => import('./data/NumberBaseTool')),
  },
  {
    id: 'diff-checker',
    category: 'data',
    icon: GitCompareArrows,
    featured: true,
    keywords: ['diff', 'compare', 'patch', 'text', '对比', '差异'],
    component: lazy(() => import('./data/DiffCheckerTool')),
  },

  // Text (4)
  {
    id: 'word-counter',
    category: 'text',
    icon: AlignLeft,
    keywords: ['word', 'count', 'char', 'cjk', 'reading time', '字数统计', '词频'],
    component: lazy(() => import('./text/WordCounterTool')),
  },
  {
    id: 'case-converter',
    category: 'text',
    icon: CaseSensitive,
    keywords: ['camel', 'snake', 'kebab', 'pascal', 'upper', 'lower', '命名转换'],
    component: lazy(() => import('./text/CaseConverterTool')),
  },
  {
    id: 'text-cleaner',
    category: 'text',
    icon: ListFilter,
    keywords: ['dedupe', 'unique', 'sort', 'trim', 'lines', '去重', '排序'],
    component: lazy(() => import('./text/TextCleanerTool')),
  },
  {
    id: 'markdown-preview',
    category: 'text',
    icon: FileSpreadsheet,
    keywords: ['markdown', 'md', 'html', 'preview', '预览'],
    component: lazy(() => import('./text/MarkdownPreviewTool')),
  },

  // Design (4)
  {
    id: 'color-converter',
    category: 'design',
    icon: Palette,
    featured: true,
    keywords: ['color', 'hex', 'rgb', 'hsl', 'hsv', 'wcag', 'contrast', '颜色', '对比度'],
    component: lazy(() => import('./design/ColorConverterTool')),
  },
  {
    id: 'svg-optimizer',
    category: 'design',
    icon: Wand2,
    featured: true,
    keywords: ['svg', 'optimize', 'minify', 'jsx', 'react', 'vector', 'svg优化'],
    component: lazy(() => import('./design/SvgOptimizerTool')),
  },
  {
    id: 'gradient-generator',
    category: 'design',
    icon: Paintbrush,
    keywords: ['gradient', 'css', 'linear', 'radial', 'conic', '渐变'],
    component: lazy(() => import('./design/GradientGeneratorTool')),
  },
  {
    id: 'box-shadow-studio',
    category: 'design',
    icon: Layers,
    keywords: ['shadow', 'box-shadow', 'css', 'elevation', '阴影'],
    component: lazy(() => import('./design/BoxShadowTool')),
  },

  // Security (4)
  {
    id: 'password-generator',
    category: 'security',
    icon: ShieldCheck,
    featured: true,
    keywords: ['password', 'passphrase', 'random', 'entropy', '密码'],
    component: lazy(() => import('./security/PasswordGeneratorTool')),
  },
  {
    id: 'hash-generator',
    category: 'security',
    icon: Fingerprint,
    keywords: ['md5', 'sha1', 'sha256', 'sha512', 'checksum', 'digest', '哈希', '校验'],
    component: lazy(() => import('./security/HashGeneratorTool')),
  },
  {
    id: 'uuid-generator',
    category: 'security',
    icon: KeyRound,
    keywords: ['uuid', 'guid', 'ulid', 'nanoid', 'id', '唯一标识'],
    component: lazy(() => import('./security/UuidGeneratorTool')),
  },
  {
    id: 'aes-encrypt',
    category: 'security',
    icon: Lock,
    keywords: ['aes', 'gcm', 'encrypt', 'decrypt', 'crypto', 'pbkdf2', '加密', '解密'],
    component: lazy(() => import('./security/AesEncryptTool')),
  },

  // Files (2)
  {
    id: 'zip-studio',
    category: 'files',
    icon: Archive,
    keywords: ['zip', 'archive', 'unzip', 'compress', 'extract', '压缩包', '解压'],
    component: lazy(() => import('./files/ZipStudioTool')),
  },
  {
    id: 'file-inspector',
    category: 'files',
    icon: FileSearch,
    keywords: ['hex', 'magic', 'binary', 'mime', 'header', 'pe', 'elf', '十六进制', '文件头'],
    component: lazy(() => import('./files/FileInspectorTool')),
  },

  // Utilities (2)
  {
    id: 'qr-generator',
    category: 'utilities',
    icon: QrCode,
    featured: true,
    keywords: ['qr', 'qrcode', 'wifi', 'barcode', 'svg', 'png', '二维码'],
    component: lazy(() => import('./utilities/QrGeneratorTool')),
  },
  {
    id: 'unit-converter',
    category: 'utilities',
    icon: Ruler,
    keywords: ['unit', 'bytes', 'kb', 'mb', 'gb', 'px', 'rem', 'temperature', '单位换算'],
    component: lazy(() => import('./utilities/UnitConverterTool')),
  },
];

function buildCatalogTools(): ToolDefinition[] {
  const fromImages: ToolDefinition[] = IMAGE_CATALOG.map((item) => ({
    id: item.id,
    category: 'images',
    presetVariant: item.op.type !== 'palette' && item.op.type !== 'split',
    taskGroup: item.op.type === 'convert' ? 'convert' : item.op.type === 'resize' || item.op.type === 'crop' ? 'organize' : 'edit',
    icon: Image,
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), 'image', 'photo'],
    accepts: ['image/*'],
    component: ImageEngineTool,
  }));

  const pdfPresetIds = new Set([
    'pdf-extract-odd',
    'pdf-extract-even',
    'pdf-duplicate-pages',
    'pdf-blank-page-insert',
    'pdf-resize-a4',
    'pdf-resave-clean',
  ]);

  const fromPdf: ToolDefinition[] = PDF_CATALOG.map((item) => ({
    id: item.id,
    category: 'pdf',
    presetVariant: pdfPresetIds.has(item.id),
    taskGroup:
      item.mode === 'watermark' || item.mode === 'page-numbers' || item.mode === 'bates' || item.mode === 'header-footer' || item.mode === 'metadata-edit'
        ? 'edit'
        : item.mode === 'text-to-pdf' || item.mode === 'markdown-to-pdf'
          ? 'convert'
          : item.mode === 'clean-resave' || item.mode === 'metadata-view' || item.mode === 'page-sizes'
            ? 'optimize'
            : 'organize',
    icon: FileText,
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), 'pdf', 'document'],
    accepts: ['.pdf', 'application/pdf'],
    component: PdfEngineTool,
  }));

  const fromDev: ToolDefinition[] = DEV_CATALOG.map((item) => ({
    id: item.id,
    category: item.category,
    icon: CATEGORY_DEFAULT_ICON[item.category],
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), item.category],
    component: DevEngineTool,
  }));

  const fromText: ToolDefinition[] = TEXT_CATALOG.map((item) => ({
    id: item.id,
    category: 'text',
    icon: Type,
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), 'text', ...(item.keywords ?? [])],
    component: TextEngineTool,
  }));

  const fromSecurity: ToolDefinition[] = SECURITY_CATALOG.map((item) => ({
    id: item.id,
    category: 'security',
    icon: ShieldCheck,
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), 'security', 'crypto'],
    component: SecurityEngineTool,
  }));

  const fromUnits: ToolDefinition[] = UNIT_CATALOG.map((item) => ({
    id: item.id,
    category: 'utilities',
    icon: Ruler,
    title: item.title,
    summary: item.summary,
    keywords: [
      item.title.toLowerCase(),
      item.id.replace(/-/g, ' '),
      item.family,
      item.from,
      item.to,
      'convert',
      ...(item.keywords ?? []),
    ],
    component: UnitEngineTool,
  }));

  const fromCalcs: ToolDefinition[] = CALC_CATALOG.map((item) => ({
    id: item.id,
    category: item.category,
    icon: item.category === 'business' ? Briefcase : item.category === 'data' ? Database : Calculator,
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), item.category, 'calculator'],
    component: CalcEngineTool,
  }));

  const fromMediaSocial: ToolDefinition[] = MEDIA_SOCIAL_CATALOG.map((item) => ({
    id: item.id,
    category: item.category,
    icon: CATEGORY_DEFAULT_ICON[item.category],
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), item.category],
    component: MediaSocialEngineTool,
  }));

  const fromBusinessPdf: ToolDefinition[] = BUSINESS_PDF_CATALOG.map((item) => ({
    id: item.id,
    category: 'business',
    icon: Briefcase,
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), 'business', 'pdf', 'invoice'],
    component: BusinessPdfEngineTool,
  }));

  const fromStudioApps: ToolDefinition[] = STUDIO_CATALOG.map((item) => ({
    id: item.id,
    category: item.category,
    icon: CATEGORY_DEFAULT_ICON[item.category],
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), item.category],
    component: StudioAppsEngineTool,
  }));

  const merged: ToolDefinition[] = [];
  const seen = new Set<string>();
  for (const tool of [
    ...CORE_TOOLS,
    ...PRO_SUITE_TOOLS,
    ...fromStudioApps,
    ...fromBusinessPdf,
    ...fromImages,
    ...fromPdf,
    ...fromDev,
    ...fromText,
    ...fromSecurity,
    ...fromUnits,
    ...fromCalcs,
    ...fromMediaSocial,
  ]) {
    if (seen.has(tool.id)) continue;
    seen.add(tool.id);
    merged.push({
      ...tool,
      icon: resolveToolIcon(tool.id, tool.category, tool.icon),
    });
  }
  return merged;
}

export const TOOLS: ToolDefinition[] = buildCatalogTools();

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
