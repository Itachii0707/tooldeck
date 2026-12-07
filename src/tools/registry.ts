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
    icon: Image,
    featured: true,
    keywords: ['png', 'jpg', 'jpeg', 'webp', 'compress', 'convert', '图片压缩', '格式转换'],
    component: lazy(() => import('./images/ImageConverterTool')),
  },
  {
    id: 'image-crop-resize',
    category: 'images',
    icon: Crop,
    keywords: ['resize', 'crop', 'rotate', 'flip', 'aspect', '缩放', '裁剪', '旋转'],
    component: lazy(() => import('./images/ImageCropResizeTool')),
  },
  {
    id: 'image-base64',
    category: 'images',
    icon: FileImage,
    keywords: ['base64', 'data url', 'css', 'img', '图片转base64'],
    component: lazy(() => import('./images/ImageBase64Tool')),
  },
  {
    id: 'svg-to-png',
    category: 'images',
    icon: FileCode2,
    keywords: ['svg', 'png', 'rasterize', 'vector', '矢量转png'],
    component: lazy(() => import('./images/SvgToPngTool')),
  },
  {
    id: 'exif-stripper',
    category: 'images',
    icon: ShieldAlert,
    featured: true,
    keywords: ['exif', 'metadata', 'privacy', 'gps', 'strip', 'clean', 'photo', '去除exif', '隐私'],
    component: lazy(() => import('./images/ExifStripperTool')),
  },

  // PDF (4)
  {
    id: 'pdf-merge',
    category: 'pdf',
    icon: Files,
    featured: true,
    keywords: ['pdf', 'merge', 'combine', 'join', '合并pdf'],
    component: lazy(() => import('./pdf/PdfMergeTool')),
  },
  {
    id: 'pdf-split',
    category: 'pdf',
    icon: Scissors,
    keywords: ['pdf', 'split', 'extract', 'pages', '拆分', '提取页面'],
    component: lazy(() => import('./pdf/PdfSplitTool')),
  },
  {
    id: 'pdf-rotate',
    category: 'pdf',
    icon: RotateCw,
    keywords: ['pdf', 'rotate', 'orientation', '旋转'],
    component: lazy(() => import('./pdf/PdfRotateTool')),
  },
  {
    id: 'images-to-pdf',
    category: 'pdf',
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
    icon: Image,
    title: item.title,
    summary: item.summary,
    keywords: [item.title.toLowerCase(), item.id.replace(/-/g, ' '), 'image', 'photo'],
    accepts: ['image/*'],
    component: ImageEngineTool,
  }));

  const fromPdf: ToolDefinition[] = PDF_CATALOG.map((item) => ({
    id: item.id,
    category: 'pdf',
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
    merged.push(tool);
  }
  return merged;
}

export const TOOLS: ToolDefinition[] = buildCatalogTools();

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOLS.find((tool) => tool.id === id);
}
