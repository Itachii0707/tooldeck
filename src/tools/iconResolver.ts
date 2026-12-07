import {
  Activity,
  AlignLeft,
  Archive,
  AtSign,
  AudioWaveform,
  Barcode,
  Binary,
  Braces,
  Calculator,
  Calendar,
  CalendarClock,
  Camera,
  CaseSensitive,
  Clock,
  Code2,
  Compass,
  Contact,
  Crop,
  Database,
  DollarSign,
  Eraser,
  EyeOff,
  FileCode2,
  FileImage,
  FileJson2,
  FileSpreadsheet,
  FileText,
  Film,
  Fingerprint,
  FlipHorizontal2,
  Gauge,
  GitCompareArrows,
  Grid3x3,
  HardDrive,
  Hash,
  KeyRound,
  Layers,
  Link2,
  ListFilter,
  Lock,
  Maximize2,
  Mic,
  Minimize2,
  Music,
  Palette,
  PenTool,
  Percent,
  PieChart,
  Presentation,
  QrCode,
  Receipt,
  Regex,
  RotateCw,
  Ruler,
  Scale,
  ScanText,
  Scissors,
  Share2,
  ShieldAlert,
  ShieldCheck,
  Sigma,
  SlidersHorizontal,
  SmilePlus,
  Sparkles,
  Stamp,
  Table2,
  Thermometer,
  TrendingUp,
  Type,
  Unlock,
  Video,
  Wrench,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { CategoryId } from '../types/tool';

/** Maps individual tool IDs and category semantics to distinct, accurate Lucide icons. */
export function resolveToolIcon(id: string, category: CategoryId, fallback: LucideIcon): LucideIcon {
  const s = id.toLowerCase();

  // Security & cryptography
  if (category === 'security' || /hmac|sha\d|md5|crc|pbkdf|digest|hash/.test(s)) {
    if (/password|passphrase/.test(s)) return KeyRound;
    if (/uuid|ulid|nanoid|token|keygen|keypair|nonce|entropy/.test(s)) return Fingerprint;
    if (/decrypt|decode|unlock/.test(s)) return Unlock;
    if (/encrypt|aes|rsa|ecdsa|sign|cert/.test(s)) return Lock;
    if (/totp|2fa|strength|audit/.test(s)) return ShieldCheck;
    if (/sri|csp|xss|leak|header/.test(s)) return ShieldAlert;
    if (/hash|sha|md5|crc|hmac|digest/.test(s)) return Hash;
  }

  // PDF suite
  if (category === 'pdf' || s.includes('pdf')) {
    if (/merge|combine|organize/.test(s)) return Layers;
    if (/split|extract|remove|delete|slice/.test(s)) return Scissors;
    if (/compress|shrink|optimize|clean/.test(s)) return Minimize2;
    if (/rotate|orient/.test(s)) return RotateCw;
    if (/protect|encrypt|password/.test(s)) return Lock;
    if (/unlock|decrypt/.test(s)) return Unlock;
    if (/sign|certify/.test(s)) return PenTool;
    if (/redact/.test(s)) return EyeOff;
    if (/watermark|stamp/.test(s)) return Stamp;
    if (/compare|diff/.test(s)) return GitCompareArrows;
    if (/ocr|scan/.test(s)) return ScanText;
    if (/summary|ai/.test(s)) return Sparkles;
    if (/excel|csv|xlsx/.test(s)) return FileSpreadsheet;
    if (/powerpoint|pptx|slide/.test(s)) return Presentation;
    if (/jpg|png|image/.test(s)) return FileImage;
    return FileText;
  }

  // Images & graphics
  if (category === 'images') {
    if (/crop/.test(s)) return Crop;
    if (/resize|upscale|scale|aspect/.test(s)) return Maximize2;
    if (/rotate/.test(s)) return RotateCw;
    if (/flip|mirror/.test(s)) return FlipHorizontal2;
    if (/blur|censor|redact/.test(s)) return EyeOff;
    if (/pixel/.test(s)) return Grid3x3;
    if (/bg|background|remove|eraser/.test(s)) return Eraser;
    if (/meme/.test(s)) return SmilePlus;
    if (/gif|frame|animate/.test(s)) return Film;
    if (/watermark|stamp/.test(s)) return Stamp;
    if (/palette|color|tint|sepia|hue|bright|contrast|grayscale|invert|saturation/.test(s)) return SlidersHorizontal;
    if (/compress|optimi/.test(s)) return Minimize2;
    if (/svg/.test(s)) return FileCode2;
    return FileImage;
  }

  // Utilities & Unit converters
  if (category === 'utilities') {
    if (/qr/.test(s)) return QrCode;
    if (/barcode/.test(s)) return Barcode;
    if (/temp|celsius|fahrenheit|kelvin/.test(s)) return Thermometer;
    if (/byte|kb|mb|gb|tb|storage|bandwidth|bit/.test(s)) return HardDrive;
    if (/weight|mass|kg|lb|gram|ounce/.test(s)) return Scale;
    if (/speed|velocity|mph|kmh|knot/.test(s)) return Gauge;
    if (/time|sec|min|hour|day|week|timezone|stopwatch|timer/.test(s)) return Clock;
    if (/watt|joule|energy|power|volt|amp/.test(s)) return Zap;
    if (/angle|deg|rad|compass|lat|lon|geo/.test(s)) return Compass;
    if (/percent|ratio|discount|tip/.test(s)) return Percent;
    return Ruler;
  }

  // Business & Finance calculators
  if (category === 'business') {
    if (/invoice|receipt|bill/.test(s)) return Receipt;
    if (/roi|cagr|growth|compound|invest|stock|profit/.test(s)) return TrendingUp;
    if (/tax|vat|margin|markup|discount|Commission|commission|fee/.test(s)) return Percent;
    if (/saas|churn|mrr|arr|ltv|cac|cohort|break-even/.test(s)) return PieChart;
    if (/salary|loan|mortgage|currency|budget|cash|price|pay/.test(s)) return DollarSign;
    return Calculator;
  }

  // Media & Social
  if (category === 'media') {
    if (/binaural|synth|tone|audio|hz|frequency|equalizer|bpm|metronome|noise/.test(s)) return AudioWaveform;
    if (/mic|voice|record/.test(s)) return Mic;
    if (/camera|snapshot|photo/.test(s)) return Camera;
    if (/video|screen-rec|record/.test(s)) return Video;
    if (/frame|gif|clip/.test(s)) return Film;
    return Music;
  }

  if (category === 'social') {
    if (/vcard|contact/.test(s)) return Contact;
    if (/ics|calendar|event/.test(s)) return Calendar;
    if (/utm|link|slug|url/.test(s)) return Link2;
    if (/emoji|bio|handle|username/.test(s)) return AtSign;
    if (/hashtag/.test(s)) return Hash;
    if (/qr/.test(s)) return QrCode;
    return Share2;
  }

  // Data
  if (category === 'data') {
    if (/csv|tsv|excel|table/.test(s)) return Table2;
    if (/yaml|json|toml|ini/.test(s)) return FileJson2;
    if (/base|binary|hex|octal|ascii/.test(s)) return Binary;
    if (/stat|mean|median|std|variance|prob/.test(s)) return Sigma;
    if (/diff|compare/.test(s)) return GitCompareArrows;
    if (/sql|query|db/.test(s)) return Database;
    return Activity;
  }

  // Developer
  if (category === 'developer') {
    if (/json|ts|typescript/.test(s)) return Braces;
    if (/sql/.test(s)) return Database;
    if (/regex/.test(s)) return Regex;
    if (/cron/.test(s)) return CalendarClock;
    if (/time|epoch|unix|date/.test(s)) return Clock;
    if (/jwt|oauth|auth/.test(s)) return KeyRound;
    if (/url|http|slug|uri|querystring/.test(s)) return Link2;
    if (/xml|html|svg|css|jsx|playground/.test(s)) return FileCode2;
    if (/hash|hmac|checksum/.test(s)) return Hash;
    if (/base64|hex|binary|utf|rot13|ascii|morse/.test(s)) return Binary;
    return Code2;
  }

  // Text
  if (category === 'text') {
    if (/case|camel|snake|kebab|pascal|upper|lower|title/.test(s)) return CaseSensitive;
    if (/sort|dedupe|clean|filter|trim|line|shuffle|reverse|unique/.test(s)) return ListFilter;
    if (/diff|compare/.test(s)) return GitCompareArrows;
    if (/markdown|md|html|lorem/.test(s)) return FileText;
    if (/count|stat|word|char|freq/.test(s)) return AlignLeft;
    return Type;
  }

  // Design
  if (category === 'design') {
    if (/color|contrast|wcag|hex|rgb|hsl|palette|shade/.test(s)) return Palette;
    if (/svg|icon/.test(s)) return FileCode2;
    if (/shadow|border|radius|glass/.test(s)) return Layers;
    return Wrench;
  }

  // Files
  if (category === 'files') {
    if (/zip|archive/.test(s)) return Archive;
    if (/hex|magic|inspect/.test(s)) return Binary;
    return FileText;
  }

  return fallback;
}
