export interface DropMatch {
  kind: 'file' | 'text';
  detectedLabel: string;
  detail: string;
  toolIds: string[];
}

export function detectDroppedFile(file: File): DropMatch {
  const name = file.name.toLowerCase();
  const type = file.type.toLowerCase();

  if (type === 'application/pdf' || name.endsWith('.pdf')) {
    return {
      kind: 'file',
      detectedLabel: 'PDF Document',
      detail: `${file.name} · Split, compress, organize, OCR, protect, convert to Office/JPG, or sign locally`,
      toolIds: [
        'pdf-split',
        'pdf-compress',
        'pdf-organize',
        'pdf-to-jpg',
        'pdf-ocr',
        'pdf-protect',
        'pdf-to-word',
        'pdf-sign',
        'pdf-merge',
        'file-inspector',
      ],
    };
  }

  if (name.endsWith('.docx')) {
    return {
      kind: 'file',
      detectedLabel: 'Word Document (.DOCX)',
      detail: `${file.name} · Convert Word DOCX to clean paginated PDF locally`,
      toolIds: ['word-to-pdf', 'file-inspector', 'zip-studio'],
    };
  }

  if (name.endsWith('.xlsx')) {
    return {
      kind: 'file',
      detectedLabel: 'Excel Workbook (.XLSX)',
      detail: `${file.name} · Convert spreadsheet tables to landscape PDF locally`,
      toolIds: ['excel-to-pdf', 'file-inspector', 'zip-studio'],
    };
  }

  if (name.endsWith('.pptx')) {
    return {
      kind: 'file',
      detectedLabel: 'PowerPoint Deck (.PPTX)',
      detail: `${file.name} · Convert presentation slides into crisp widescreen PDF locally`,
      toolIds: ['powerpoint-to-pdf', 'file-inspector', 'zip-studio'],
    };
  }

  if (type === 'image/svg+xml' || name.endsWith('.svg')) {
    return {
      kind: 'file',
      detectedLabel: 'SVG Vector Graphic',
      detail: `${file.name} · Optimize markup or export crisp raster PNG`,
      toolIds: ['svg-optimizer', 'svg-to-png', 'image-base64'],
    };
  }

  if (type.startsWith('image/') || /\.(png|jpe?g|webp|gif|bmp|avif)$/i.test(name)) {
    return {
      kind: 'file',
      detectedLabel: 'Raster Image',
      detail: `${file.name} · Compress, edit, remove background, crop, strip EXIF, or pack into PDF`,
      toolIds: ['image-compressor', 'photo-editor', 'smart-background-remover', 'image-crop-resize', 'image-converter', 'exif-stripper', 'images-to-pdf'],
    };
  }

  if (type === 'application/zip' || type === 'application/x-zip-compressed' || name.endsWith('.zip')) {
    return {
      kind: 'file',
      detectedLabel: 'ZIP Archive',
      detail: `${file.name} · Browse entries or extract files locally`,
      toolIds: ['zip-studio', 'file-inspector', 'hash-generator'],
    };
  }

  if (name.endsWith('.json') || type === 'application/json') {
    return {
      kind: 'file',
      detectedLabel: 'JSON File',
      detail: `${file.name} · Format, validate, or generate TypeScript interfaces`,
      toolIds: ['json-formatter', 'json-to-ts', 'csv-json-converter', 'yaml-json-converter'],
    };
  }

  if (name.endsWith('.csv') || name.endsWith('.tsv') || type === 'text/csv') {
    return {
      kind: 'file',
      detectedLabel: 'CSV / Tabular Data',
      detail: `${file.name} · Convert between CSV and JSON`,
      toolIds: ['csv-json-converter', 'text-cleaner'],
    };
  }

  if (name.endsWith('.ya?ml') || name.endsWith('.yml') || name.endsWith('.yaml')) {
    return {
      kind: 'file',
      detectedLabel: 'YAML Config',
      detail: `${file.name} · Convert between YAML and JSON`,
      toolIds: ['yaml-json-converter'],
    };
  }

  if (name.endsWith('.md') || name.endsWith('.markdown')) {
    return {
      kind: 'file',
      detectedLabel: 'Markdown Document',
      detail: `${file.name} · Live preview, word count, or HTML export`,
      toolIds: ['markdown-preview', 'word-counter'],
    };
  }

  if (name.endsWith('.sql')) {
    return {
      kind: 'file',
      detectedLabel: 'SQL Query',
      detail: `${file.name} · Format and inspect SQL statements`,
      toolIds: ['sql-formatter'],
    };
  }

  return {
    kind: 'file',
    detectedLabel: 'Local File',
    detail: `${file.name} · Inspect magic bytes, compute SHA-256 checksum, or archive`,
    toolIds: ['file-inspector', 'hash-generator', 'zip-studio'],
  };
}

export function detectPastedText(raw: string): DropMatch {
  const text = raw.trim();

  if (/^eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]*$/.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'JWT Bearer Token',
      detail: 'Detected 3-segment JSON Web Token',
      toolIds: ['jwt-decoder', 'base64-codec'],
    };
  }

  if (/^<svg[\s>]/i.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'SVG Markup',
      detail: 'Optimize SVG code, convert to React JSX, or export PNG',
      toolIds: ['svg-optimizer', 'svg-to-png'],
    };
  }

  if ((text.startsWith('{') && text.endsWith('}')) || (text.startsWith('[') && text.endsWith(']'))) {
    try {
      JSON.parse(text);
      return {
        kind: 'text',
        detectedLabel: 'Valid JSON Payload',
        detail: 'Format, minify, convert to TypeScript, or transform to YAML/CSV',
        toolIds: ['json-formatter', 'json-to-ts', 'yaml-json-converter', 'csv-json-converter'],
      };
    } catch {
      return {
        kind: 'text',
        detectedLabel: 'JSON-like Text',
        detail: 'Inspect syntax error or clean up formatting',
        toolIds: ['json-formatter', 'diff-checker'],
      };
    }
  }

  if (/^https?:\/\/\S+$/i.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'URL / Endpoint',
      detail: 'Parse query parameters, generate a QR code, or encode URL',
      toolIds: ['url-parser', 'qr-generator', 'base64-codec'],
    };
  }

  if (/^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(text) || /^rgba?\(/i.test(text) || /^hsla?\(/i.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'CSS Color Value',
      detail: 'Convert HEX/RGB/HSL and check WCAG contrast ratio',
      toolIds: ['color-converter', 'gradient-generator'],
    };
  }

  if (/^\s*(SELECT|WITH|INSERT\s+INTO|UPDATE|DELETE\s+FROM|CREATE\s+TABLE)\b/i.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'SQL Statement',
      detail: 'Format, indent, and clean up SQL queries',
      toolIds: ['sql-formatter'],
    };
  }

  if (/^(\*|[0-9*/,-]+)(\s+(\*|[0-9*/,-]+)){4}$/.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'Cron Expression',
      detail: 'Parse schedule description and preview upcoming run times',
      toolIds: ['cron-parser'],
    };
  }

  if (/^\d{10}(\d{3})?$/.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'Unix Timestamp',
      detail: 'Convert epoch seconds/milliseconds to ISO-8601 and local time',
      toolIds: ['timestamp-converter', 'number-base-converter'],
    };
  }

  if (/^[A-Za-z0-9+/]{16,}={0,2}$/.test(text) && text.length % 4 === 0) {
    return {
      kind: 'text',
      detectedLabel: 'Base64 String',
      detail: 'Decode Base64 text or inspect checksum',
      toolIds: ['base64-codec', 'hash-generator'],
    };
  }

  if (/^#{1,3}\s+/m.test(text) || /\*\*[^*]+\*\*/.test(text)) {
    return {
      kind: 'text',
      detectedLabel: 'Markdown Text',
      detail: 'Preview rendered HTML or count words & reading time',
      toolIds: ['markdown-preview', 'word-counter', 'text-cleaner'],
    };
  }

  return {
    kind: 'text',
    detectedLabel: 'Plain Text',
    detail: 'Count words, clean lines, encode, hash, or diff',
    toolIds: ['word-counter', 'text-cleaner', 'base64-codec', 'hash-generator', 'diff-checker'],
  };
}
