export interface SvgOptimizeOptions {
  removeComments?: boolean;
  removeMetadata?: boolean;
  removeTitleDesc?: boolean;
  collapseWhitespace?: boolean;
}

export interface SvgOptimizeResult {
  optimized: string;
  originalBytes: number;
  optimizedBytes: number;
  savedPercent: number;
}

export function optimizeSvg(raw: string, opts: SvgOptimizeOptions = {}): SvgOptimizeResult {
  const removeComments = opts.removeComments ?? true;
  const removeMetadata = opts.removeMetadata ?? true;
  const removeTitleDesc = opts.removeTitleDesc ?? false;
  const collapseWhitespace = opts.collapseWhitespace ?? true;

  let out = raw.trim();

  // Strip XML declaration and DOCTYPE
  out = out.replace(/<\?xml[\s\S]*?\?>/gi, '');
  out = out.replace(/<!DOCTYPE[\s\S]*?>/gi, '');

  if (removeComments) {
    out = out.replace(/<!--[\s\S]*?-->/g, '');
  }

  if (removeMetadata) {
    out = out.replace(/<metadata[\s\S]*?<\/metadata>/gi, '');
    out = out.replace(/<sodipodi:namedview[\s\S]*?(?:\/>|<\/sodipodi:namedview>)/gi, '');
    out = out.replace(/\s+(?:xmlns:inkscape|xmlns:sodipodi|inkscape:[a-z0-9_-]+|sodipodi:[a-z0-9_-]+|data-name)="[^"]*"/gi, '');
  }

  if (removeTitleDesc) {
    out = out.replace(/<title[\s\S]*?<\/title>/gi, '');
    out = out.replace(/<desc[\s\S]*?<\/desc>/gi, '');
  }

  // Remove empty <g></g> wrappers (one pass)
  out = out.replace(/<g[^>]*>\s*<\/g>/gi, '');

  if (collapseWhitespace) {
    out = out
      .replace(/>\s+</g, '><')
      .replace(/\s{2,}/g, ' ')
      .replace(/\s+\/>/g, '/>')
      .trim();
  }

  const encoder = new TextEncoder();
  const originalBytes = encoder.encode(raw).length;
  const optimizedBytes = encoder.encode(out).length;
  const savedPercent =
    originalBytes > 0 ? Math.max(0, Math.round(((originalBytes - optimizedBytes) / originalBytes) * 100)) : 0;

  return {
    optimized: out,
    originalBytes,
    optimizedBytes,
    savedPercent,
  };
}

export function svgToReactJsx(svg: string): string {
  const attrMap: Record<string, string> = {
    class: 'className',
    'stroke-width': 'strokeWidth',
    'stroke-linecap': 'strokeLinecap',
    'stroke-linejoin': 'strokeLinejoin',
    'stroke-dasharray': 'strokeDasharray',
    'stroke-dashoffset': 'strokeDashoffset',
    'stroke-miterlimit': 'strokeMiterlimit',
    'stroke-opacity': 'strokeOpacity',
    'fill-rule': 'fillRule',
    'fill-opacity': 'fillOpacity',
    'clip-rule': 'clipRule',
    'clip-path': 'clipPath',
    'stop-color': 'stopColor',
    'stop-opacity': 'stopOpacity',
    'font-family': 'fontFamily',
    'font-size': 'fontSize',
    'font-weight': 'fontWeight',
    'text-anchor': 'textAnchor',
    'xlink:href': 'xlinkHref',
  };

  let body = svg.trim();
  for (const [k, v] of Object.entries(attrMap)) {
    body = body.replace(new RegExp(`\\b${k}=`, 'g'), `${v}=`);
  }
  body = body.replace(/<svg\b([^>]*)>/i, '<svg$1 {...props}>');

  return `import type { SVGProps } from 'react';\n\nexport function Icon(props: SVGProps<SVGSVGElement>) {\n  return (\n    ${body}\n  );\n}\n`;
}
