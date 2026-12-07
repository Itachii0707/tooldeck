/**
 * Pure TypeScript animated GIF89a encoder with 6x7x6 uniform-plus-grayscale
 * 256-color palette quantization and standard variable-width LZW compression.
 * Runs completely locally with zero external dependencies.
 */

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  delayMs: number;
}

function buildWebPalette(): { table: Uint8Array; mapColor: (r: number, g: number, b: number) => number } {
  const table = new Uint8Array(256 * 3);
  let idx = 0;
  // 216 web-safe RGB cube (6 * 6 * 6 = 216 entries)
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        table[idx * 3] = Math.round((r * 255) / 5);
        table[idx * 3 + 1] = Math.round((g * 255) / 5);
        table[idx * 3 + 2] = Math.round((b * 255) / 5);
        idx++;
      }
    }
  }
  // 40 extra neutral grays for smoother grayscale / gradients (indices 216..255)
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i * 255) / 39);
    table[(216 + i) * 3] = v;
    table[(216 + i) * 3 + 1] = v;
    table[(216 + i) * 3 + 2] = v;
  }

  const mapColor = (r: number, g: number, b: number): number => {
    const maxCh = Math.max(r, g, b);
    const minCh = Math.min(r, g, b);
    if (maxCh - minCh < 8) {
      const gray = Math.round(((r + g + b) / 3 / 255) * 39);
      return 216 + Math.max(0, Math.min(39, gray));
    }
    const qr = Math.min(5, Math.round((r / 255) * 5));
    const qg = Math.min(5, Math.round((g / 255) * 5));
    const qb = Math.min(5, Math.round((b / 255) * 5));
    return qr * 36 + qg * 6 + qb;
  };

  return { table, mapColor };
}

function lzwEncode(indices: Uint8Array, minCodeSize = 8): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  const out: number[] = [];

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map<string, number>();

  const resetDict = () => {
    dict = new Map<string, number>();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  let bitBuf = 0;
  let bitCount = 0;
  const writeBits = (code: number, size: number) => {
    bitBuf |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      out.push(bitBuf & 0xff);
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  writeBits(clearCode, codeSize);
  resetDict();

  if (indices.length > 0) {
    let prefix = String(indices[0]);
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const nextKey = `${prefix},${k}`;
      if (dict.has(nextKey)) {
        prefix = nextKey;
      } else {
        const prefixCode = prefix.includes(',') ? dict.get(prefix)! : Number(prefix);
        writeBits(prefixCode, codeSize);

        if (nextCode < 4096) {
          dict.set(nextKey, nextCode++);
          if (nextCode > (1 << codeSize) && codeSize < 12) {
            codeSize++;
          }
        } else {
          writeBits(clearCode, codeSize);
          resetDict();
        }
        prefix = String(k);
      }
    }
    const lastCode = prefix.includes(',') ? dict.get(prefix)! : Number(prefix);
    writeBits(lastCode, codeSize);
  }

  writeBits(eoiCode, codeSize);
  if (bitCount > 0) {
    out.push(bitBuf & 0xff);
  }

  // Pack LZW bitstream into sub-blocks of at most 255 bytes
  const blocks: number[] = [minCodeSize];
  for (let i = 0; i < out.length; i += 255) {
    const slice = out.slice(i, i + 255);
    blocks.push(slice.length, ...slice);
  }
  blocks.push(0); // block terminator
  return new Uint8Array(blocks);
}

export function encodeAnimatedGif(
  frames: GifFrameInput[],
  width: number,
  height: number,
  loopCount = 0,
): Uint8Array {
  if (frames.length === 0) {
    throw new Error('At least one frame is required to encode GIF');
  }

  const bytes: number[] = [];
  const pushStr = (s: string) => {
    for (let i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
  };
  const pushU16 = (n: number) => {
    bytes.push(n & 0xff, (n >> 8) & 0xff);
  };

  const { table, mapColor } = buildWebPalette();

  // Header
  pushStr('GIF89a');
  // Logical Screen Descriptor (Global Color Table 256 colors -> 0xF7)
  pushU16(width);
  pushU16(height);
  bytes.push(0xf7, 0x00, 0x00);
  for (let i = 0; i < table.length; i++) bytes.push(table[i]);

  // NETSCAPE2.0 Application Extension for looping
  bytes.push(0x21, 0xff, 0x0b);
  pushStr('NETSCAPE2.0');
  bytes.push(0x03, 0x01);
  pushU16(Math.max(0, loopCount));
  bytes.push(0x00);

  for (const frame of frames) {
    const delayCs = Math.max(2, Math.round(frame.delayMs / 10));
    // Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04, 0x04);
    pushU16(delayCs);
    bytes.push(0x00, 0x00);

    // Image Descriptor
    bytes.push(0x2c);
    pushU16(0);
    pushU16(0);
    pushU16(frame.width);
    pushU16(frame.height);
    bytes.push(0x00); // No local color table

    // Quantize RGBA frame to palette indices (white matte over alpha)
    const pixelCount = frame.width * frame.height;
    const indices = new Uint8Array(pixelCount);
    for (let i = 0; i < pixelCount; i++) {
      const o = i * 4;
      const a = frame.rgba[o + 3] / 255;
      const r = Math.round(frame.rgba[o] * a + 255 * (1 - a));
      const g = Math.round(frame.rgba[o + 1] * a + 255 * (1 - a));
      const b = Math.round(frame.rgba[o + 2] * a + 255 * (1 - a));
      indices[i] = mapColor(r, g, b);
    }

    const compressed = lzwEncode(indices, 8);
    for (let i = 0; i < compressed.length; i++) bytes.push(compressed[i]);
  }

  bytes.push(0x3b); // Trailer
  return new Uint8Array(bytes);
}
