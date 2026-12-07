export type ImageOpKind =
  | { type: 'convert'; from: string; to: 'image/png' | 'image/jpeg' | 'image/webp' | 'image/bmp' | 'image/x-icon'; ext: string }
  | { type: 'filter'; filter: string; cssFilter?: string; pixelOp?: 'sharpen' | 'emboss' | 'edge' | 'threshold' | 'posterize' | 'solarize' | 'pixelate' | 'vignette' | 'noise' | 'duotone' | 'red' | 'green' | 'blue' | 'chroma' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'halftone' | 'sketch' }
  | { type: 'transform'; rotate?: 90 | 180 | 270; flipX?: boolean; flipY?: boolean; roundRadius?: number; circle?: boolean; borderPx?: number; polaroid?: boolean; browserFrame?: boolean }
  | { type: 'crop'; ratioW: number; ratioH: number }
  | { type: 'resize'; width: number; height: number; fit?: 'cover' | 'contain' | 'scale'; scalePct?: number }
  | { type: 'watermark' }
  | { type: 'split'; cols: number; rows: number }
  | { type: 'palette' }
  | { type: 'generator'; mode: 'solid' | 'gradient' | 'placeholder' | 'mesh' | 'grain' };

export interface ImageToolSpec {
  id: string;
  title: string;
  summary: string;
  op: ImageOpKind;
}

export const IMAGE_CATALOG: ImageToolSpec[] = [
  // Pairwise Format Converters (24)
  { id: 'png-to-jpg', title: 'PNG to JPG Converter', summary: 'Convert PNG images to compressed JPEG locally', op: { type: 'convert', from: 'PNG', to: 'image/jpeg', ext: 'jpg' } },
  { id: 'png-to-webp', title: 'PNG to WebP Converter', summary: 'Convert PNG images to smaller WebP files', op: { type: 'convert', from: 'PNG', to: 'image/webp', ext: 'webp' } },
  { id: 'png-to-bmp', title: 'PNG to BMP Converter', summary: 'Convert PNG images to uncompressed BMP', op: { type: 'convert', from: 'PNG', to: 'image/bmp', ext: 'bmp' } },
  { id: 'png-to-ico', title: 'PNG to ICO Favicon', summary: 'Convert PNG into multi-size .ico favicon', op: { type: 'convert', from: 'PNG', to: 'image/x-icon', ext: 'ico' } },
  { id: 'jpg-to-png', title: 'JPG to PNG Converter', summary: 'Convert JPEG photos to lossless PNG', op: { type: 'convert', from: 'JPG', to: 'image/png', ext: 'png' } },
  { id: 'jpg-to-webp', title: 'JPG to WebP Converter', summary: 'Convert JPEG images to modern WebP', op: { type: 'convert', from: 'JPG', to: 'image/webp', ext: 'webp' } },
  { id: 'jpg-to-bmp', title: 'JPG to BMP Converter', summary: 'Convert JPEG images to BMP bitmap', op: { type: 'convert', from: 'JPG', to: 'image/bmp', ext: 'bmp' } },
  { id: 'jpg-to-ico', title: 'JPG to ICO Converter', summary: 'Convert JPEG image into .ico icon', op: { type: 'convert', from: 'JPG', to: 'image/x-icon', ext: 'ico' } },
  { id: 'webp-to-png', title: 'WebP to PNG Converter', summary: 'Convert WebP images to universal PNG', op: { type: 'convert', from: 'WebP', to: 'image/png', ext: 'png' } },
  { id: 'webp-to-jpg', title: 'WebP to JPG Converter', summary: 'Convert WebP images to JPEG', op: { type: 'convert', from: 'WebP', to: 'image/jpeg', ext: 'jpg' } },
  { id: 'webp-to-bmp', title: 'WebP to BMP Converter', summary: 'Convert WebP images to BMP format', op: { type: 'convert', from: 'WebP', to: 'image/bmp', ext: 'bmp' } },
  { id: 'bmp-to-png', title: 'BMP to PNG Converter', summary: 'Compress BMP bitmaps into lossless PNG', op: { type: 'convert', from: 'BMP', to: 'image/png', ext: 'png' } },
  { id: 'bmp-to-jpg', title: 'BMP to JPG Converter', summary: 'Convert BMP images to compact JPEG', op: { type: 'convert', from: 'BMP', to: 'image/jpeg', ext: 'jpg' } },
  { id: 'bmp-to-webp', title: 'BMP to WebP Converter', summary: 'Convert BMP images to WebP', op: { type: 'convert', from: 'BMP', to: 'image/webp', ext: 'webp' } },
  { id: 'gif-to-png', title: 'GIF to PNG Converter', summary: 'Extract GIF first frame as PNG', op: { type: 'convert', from: 'GIF', to: 'image/png', ext: 'png' } },
  { id: 'gif-to-jpg', title: 'GIF to JPG Converter', summary: 'Convert static GIF image to JPEG', op: { type: 'convert', from: 'GIF', to: 'image/jpeg', ext: 'jpg' } },
  { id: 'gif-to-webp', title: 'GIF to WebP Converter', summary: 'Convert GIF frame to WebP', op: { type: 'convert', from: 'GIF', to: 'image/webp', ext: 'webp' } },
  { id: 'avif-to-png', title: 'AVIF to PNG Converter', summary: 'Decode AVIF image to PNG locally', op: { type: 'convert', from: 'AVIF', to: 'image/png', ext: 'png' } },
  { id: 'avif-to-jpg', title: 'AVIF to JPG Converter', summary: 'Decode AVIF image to JPEG locally', op: { type: 'convert', from: 'AVIF', to: 'image/jpeg', ext: 'jpg' } },
  { id: 'avif-to-webp', title: 'AVIF to WebP Converter', summary: 'Convert AVIF image to WebP', op: { type: 'convert', from: 'AVIF', to: 'image/webp', ext: 'webp' } },
  { id: 'ico-to-png', title: 'ICO to PNG Converter', summary: 'Convert Windows .ico icon to PNG', op: { type: 'convert', from: 'ICO', to: 'image/png', ext: 'png' } },
  { id: 'svg-to-jpg', title: 'SVG to JPG Converter', summary: 'Rasterize SVG vector graphics to JPEG', op: { type: 'convert', from: 'SVG', to: 'image/jpeg', ext: 'jpg' } },
  { id: 'svg-to-webp', title: 'SVG to WebP Converter', summary: 'Rasterize SVG vector graphics to WebP', op: { type: 'convert', from: 'SVG', to: 'image/webp', ext: 'webp' } },
  { id: 'image-to-ico', title: 'Favicon .ICO Generator', summary: 'Export crisp 64×64 .ico favicon from any image', op: { type: 'convert', from: 'Image', to: 'image/x-icon', ext: 'ico' } },

  // Filters & Pixel Effects (36)
  { id: 'grayscale-image', title: 'Grayscale Image Filter', summary: 'Convert any photo to crisp monochrome grayscale', op: { type: 'filter', filter: 'grayscale(100%)', cssFilter: 'grayscale(100%)' } },
  { id: 'sepia-image', title: 'Sepia Tone Filter', summary: 'Apply classic warm archival sepia effect', op: { type: 'filter', filter: 'sepia(100%)', cssFilter: 'sepia(100%)' } },
  { id: 'invert-image', title: 'Invert Image Colors', summary: 'Create a negative color inversion of an image', op: { type: 'filter', filter: 'invert(100%)', cssFilter: 'invert(100%)' } },
  { id: 'blur-image', title: 'Gaussian Blur Image', summary: 'Apply adjustable smooth Gaussian blur', op: { type: 'filter', filter: 'blur(6px)', cssFilter: 'blur(6px)' } },
  { id: 'brighten-image', title: 'Brighten Image', summary: 'Boost photo brightness cleanly', op: { type: 'filter', filter: 'brightness(125%)', cssFilter: 'brightness(125%)' } },
  { id: 'darken-image', title: 'Darken Image', summary: 'Reduce image exposure & brightness', op: { type: 'filter', filter: 'brightness(75%)', cssFilter: 'brightness(75%)' } },
  { id: 'increase-contrast', title: 'Boost Image Contrast', summary: 'Sharpen tonal separation with high contrast', op: { type: 'filter', filter: 'contrast(140%)', cssFilter: 'contrast(140%)' } },
  { id: 'low-contrast-image', title: 'Soft Matte Contrast', summary: 'Apply muted matte low-contrast look', op: { type: 'filter', filter: 'contrast(80%) brightness(105%)', cssFilter: 'contrast(80%) brightness(105%)' } },
  { id: 'saturate-image', title: 'Vibrant Saturation Boost', summary: 'Intensify colors with +60% saturation', op: { type: 'filter', filter: 'saturate(160%)', cssFilter: 'saturate(160%)' } },
  { id: 'desaturate-image', title: 'Muted Desaturate Filter', summary: 'Tone down colors with -60% saturation', op: { type: 'filter', filter: 'saturate(40%)', cssFilter: 'saturate(40%)' } },
  { id: 'hue-shift-90', title: 'Hue Rotate +90°', summary: 'Shift all image hues by 90 degrees', op: { type: 'filter', filter: 'hue-rotate(90deg)', cssFilter: 'hue-rotate(90deg)' } },
  { id: 'hue-shift-180', title: 'Hue Rotate +180°', summary: 'Invert hue wheel by 180 degrees', op: { type: 'filter', filter: 'hue-rotate(180deg)', cssFilter: 'hue-rotate(180deg)' } },
  { id: 'warm-filter-image', title: 'Warm Sunset Photo Filter', summary: 'Add warm golden temperature cast', op: { type: 'filter', filter: 'sepia(30%) saturate(130%) brightness(105%)', cssFilter: 'sepia(30%) saturate(130%) brightness(105%)' } },
  { id: 'cool-filter-image', title: 'Cool Nordic Photo Filter', summary: 'Apply crisp cool-toned contrast preset', op: { type: 'filter', filter: 'saturate(85%) contrast(110%) hue-rotate(190deg)', cssFilter: 'saturate(85%) contrast(110%)' } },
  { id: 'vintage-filter-image', title: 'Vintage Film Filter', summary: 'Faded warm film contrast & subtle grain', op: { type: 'filter', filter: 'sepia(45%) contrast(90%) brightness(106%)', cssFilter: 'sepia(45%) contrast(90%) brightness(106%)' } },
  { id: 'noir-filter-image', title: 'High-Contrast Noir B&W', summary: 'Dramatic black-and-white cinema contrast', op: { type: 'filter', filter: 'grayscale(100%) contrast(160%) brightness(95%)', cssFilter: 'grayscale(100%) contrast(160%) brightness(95%)' } },
  { id: 'sharpen-image', title: 'Sharpen Image (Convolution)', summary: 'Enhance edge crispness via 3×3 kernel', op: { type: 'filter', filter: 'sharpen', pixelOp: 'sharpen' } },
  { id: 'emboss-image', title: 'Emboss Relief Filter', summary: 'Apply 3D bas-relief convolution kernel', op: { type: 'filter', filter: 'emboss', pixelOp: 'emboss' } },
  { id: 'edge-detect-image', title: 'Edge Detection Filter', summary: 'Highlight object outlines using Laplacian kernel', op: { type: 'filter', filter: 'edge', pixelOp: 'edge' } },
  { id: 'threshold-bw-image', title: '1-Bit Threshold Black & White', summary: 'Convert photo into stark pure black & white ink', op: { type: 'filter', filter: 'threshold', pixelOp: 'threshold' } },
  { id: 'posterize-image', title: 'Posterize Color Levels', summary: 'Reduce color depth to graphic poster bands', op: { type: 'filter', filter: 'posterize', pixelOp: 'posterize' } },
  { id: 'solarize-image', title: 'Solarize Effect', summary: 'Sabattier-style partial tone inversion', op: { type: 'filter', filter: 'solarize', pixelOp: 'solarize' } },
  { id: 'pixelate-image', title: 'Pixelate / Mosaic Censorship', summary: 'Pixelate image into crisp mosaic blocks', op: { type: 'filter', filter: 'pixelate', pixelOp: 'pixelate' } },
  { id: 'vignette-image', title: 'Radial Vignette Filter', summary: 'Darken corners smoothly to frame the center', op: { type: 'filter', filter: 'vignette', pixelOp: 'vignette' } },
  { id: 'noise-add-image', title: 'Film Grain / Noise Overlay', summary: 'Add subtle organic analog film grain', op: { type: 'filter', filter: 'noise', pixelOp: 'noise' } },
  { id: 'duotone-image', title: 'Duotone Ink Filter', summary: 'Map shadows & highlights to two Swiss ink tones', op: { type: 'filter', filter: 'duotone', pixelOp: 'duotone' } },
  { id: 'red-channel-image', title: 'Isolate Red Channel', summary: 'Extract RGB red color channel view', op: { type: 'filter', filter: 'red', pixelOp: 'red' } },
  { id: 'green-channel-image', title: 'Isolate Green Channel', summary: 'Extract RGB green color channel view', op: { type: 'filter', filter: 'green', pixelOp: 'green' } },
  { id: 'blue-channel-image', title: 'Isolate Blue Channel', summary: 'Extract RGB blue color channel view', op: { type: 'filter', filter: 'blue', pixelOp: 'blue' } },
  { id: 'chroma-key-transparent', title: 'White Background Remover', summary: 'Make near-white image backgrounds transparent PNG', op: { type: 'filter', filter: 'chroma', pixelOp: 'chroma' } },
  { id: 'opacity-adjust-image', title: 'Translucent Image (50% Alpha)', summary: 'Export PNG with reduced alpha transparency', op: { type: 'filter', filter: 'opacity(50%)', cssFilter: 'opacity(50%)' } },
  { id: 'round-corners-image', title: 'Round Image Corners', summary: 'Clip smooth rounded corners with transparent PNG', op: { type: 'transform', roundRadius: 48 } },
  { id: 'circle-avatar-crop', title: 'Circle Avatar Maker', summary: 'Crop any photo into a crisp circular transparent PNG', op: { type: 'transform', circle: true } },
  { id: 'add-border-image', title: 'Add Solid Frame Border', summary: 'Add a clean gallery border around your image', op: { type: 'transform', borderPx: 32 } },
  { id: 'polaroid-frame-image', title: 'Instant Photo Frame', summary: 'Wrap photo in a wide bottom-caption studio frame', op: { type: 'transform', polaroid: true } },
  { id: 'fade-wash-image', title: 'High-Key Washed Print', summary: 'Soft high-key brightness & lifted blacks', op: { type: 'filter', filter: 'brightness(115%) contrast(82%) saturate(80%)', cssFilter: 'brightness(115%) contrast(82%) saturate(80%)' } },

  // Transforms, Crops, Social Presets & Splitters (35)
  { id: 'flip-image-horizontal', title: 'Flip Image Horizontally', summary: 'Mirror photo left-to-right instantly', op: { type: 'transform', flipX: true } },
  { id: 'flip-image-vertical', title: 'Flip Image Vertically', summary: 'Mirror photo top-to-bottom instantly', op: { type: 'transform', flipY: true } },
  { id: 'rotate-image-90', title: 'Rotate Image 90° CW', summary: 'Rotate any image 90 degrees clockwise', op: { type: 'transform', rotate: 90 } },
  { id: 'rotate-image-180', title: 'Rotate Image 180°', summary: 'Flip upside-down image 180 degrees', op: { type: 'transform', rotate: 180 } },
  { id: 'rotate-image-270', title: 'Rotate Image 270° (90° CCW)', summary: 'Rotate image 90 degrees counter-clockwise', op: { type: 'transform', rotate: 270 } },
  { id: 'crop-square-1-1', title: 'Square 1:1 Center Crop', summary: 'Crop image cleanly to 1:1 square aspect ratio', op: { type: 'crop', ratioW: 1, ratioH: 1 } },
  { id: 'crop-16-9', title: 'Widescreen 16:9 Crop', summary: 'Center-crop image to 16:9 widescreen', op: { type: 'crop', ratioW: 16, ratioH: 9 } },
  { id: 'crop-4-3', title: 'Classic 4:3 Crop', summary: 'Center-crop image to 4:3 aspect ratio', op: { type: 'crop', ratioW: 4, ratioH: 3 } },
  { id: 'crop-9-16', title: 'Vertical Story 9:16 Crop', summary: 'Crop photo for vertical Reels / Stories / Shorts', op: { type: 'crop', ratioW: 9, ratioH: 16 } },
  { id: 'crop-3-2', title: '35mm 3:2 Photo Crop', summary: 'Center-crop to DSLR 3:2 aspect ratio', op: { type: 'crop', ratioW: 3, ratioH: 2 } },
  { id: 'crop-2-3', title: 'Portrait 2:3 Crop', summary: 'Center-crop to vertical 2:3 portrait', op: { type: 'crop', ratioW: 2, ratioH: 3 } },
  { id: 'crop-21-9', title: 'Ultrawide 21:9 Cinema Crop', summary: 'Crop image to cinematic 21:9 framing', op: { type: 'crop', ratioW: 21, ratioH: 9 } },
  { id: 'resize-for-instagram', title: 'Instagram Post Resizer (1080×1080)', summary: 'Resize & center-crop to 1080×1080 px', op: { type: 'resize', width: 1080, height: 1080, fit: 'cover' } },
  { id: 'resize-for-instagram-story', title: 'Instagram Story Resizer (1080×1920)', summary: 'Resize & crop to 1080×1920 vertical story', op: { type: 'resize', width: 1080, height: 1920, fit: 'cover' } },
  { id: 'resize-for-youtube-thumb', title: 'YouTube Thumbnail (1280×720)', summary: 'Resize & crop image to 1280×720 HD', op: { type: 'resize', width: 1280, height: 720, fit: 'cover' } },
  { id: 'resize-for-og-image', title: 'OpenGraph Social Card (1200×630)', summary: 'Resize & crop to 1200×630 OG preview size', op: { type: 'resize', width: 1200, height: 630, fit: 'cover' } },
  { id: 'resize-for-twitter-banner', title: 'X / Twitter Header (1500×500)', summary: 'Resize & crop banner to 1500×500 px', op: { type: 'resize', width: 1500, height: 500, fit: 'cover' } },
  { id: 'resize-for-linkedin-banner', title: 'LinkedIn Cover (1584×396)', summary: 'Resize & crop LinkedIn banner to 1584×396 px', op: { type: 'resize', width: 1584, height: 396, fit: 'cover' } },
  { id: 'resize-for-favicon-32', title: '32×32 Icon Resizer', summary: 'Resize image cleanly to 32×32 px PNG', op: { type: 'resize', width: 32, height: 32, fit: 'cover' } },
  { id: 'resize-for-apple-touch-180', title: 'Apple Touch Icon (180×180)', summary: 'Export 180×180 px iOS home screen icon', op: { type: 'resize', width: 180, height: 180, fit: 'cover' } },
  { id: 'resize-for-pwa-512', title: 'PWA App Icon (512×512)', summary: 'Export 512×512 px manifest icon PNG', op: { type: 'resize', width: 512, height: 512, fit: 'cover' } },
  { id: 'resize-half-50', title: 'Downscale Image 50%', summary: 'Shrink image width & height by half', op: { type: 'resize', width: 0, height: 0, fit: 'scale', scalePct: 50 } },
  { id: 'resize-quarter-25', title: 'Thumbnail Scale 25%', summary: 'Downscale image to 25% dimensions', op: { type: 'resize', width: 0, height: 0, fit: 'scale', scalePct: 25 } },
  { id: 'resize-double-200', title: 'Upscale Image 200%', summary: 'Double image canvas dimensions (2×)', op: { type: 'resize', width: 0, height: 0, fit: 'scale', scalePct: 200 } },
  { id: 'pad-image-square', title: 'Pad Image to Square (No Crop)', summary: 'Fit full image inside a 1:1 square canvas', op: { type: 'resize', width: 1080, height: 1080, fit: 'contain' } },
  { id: 'pad-image-16-9', title: 'Letterbox Image to 16:9', summary: 'Pad image cleanly inside 1920×1080 frame', op: { type: 'resize', width: 1920, height: 1080, fit: 'contain' } },
  { id: 'watermark-text-image', title: 'Image Text Watermark', summary: 'Stamp custom diagonal or corner watermark text', op: { type: 'watermark' } },
  { id: 'add-caption-image', title: 'Photo Caption Stamper', summary: 'Add crisp custom text caption overlay to images', op: { type: 'watermark' } },
  { id: 'image-grid-2x2', title: 'Image Grid Splitter (2×2)', summary: 'Slice an image into 4 downloadable quadrants', op: { type: 'split', cols: 2, rows: 2 } },
  { id: 'image-grid-3x3', title: 'Instagram Grid Splitter (3×3)', summary: 'Slice an image into 9 square tiles locally', op: { type: 'split', cols: 3, rows: 3 } },
  { id: 'image-grid-3x1', title: 'Carousel Panorama Splitter (3×1)', summary: 'Slice wide image into 3 seamless slides', op: { type: 'split', cols: 3, rows: 1 } },
  { id: 'image-palette-extractor', title: 'Image Color Palette Extractor', summary: 'Extract top 8 dominant HEX colors from any photo', op: { type: 'palette' } },
  { id: 'solid-color-image-generator', title: 'Solid Color PNG Generator', summary: 'Generate custom-sized solid color PNG wallpaper', op: { type: 'generator', mode: 'solid' } },
  { id: 'gradient-wallpaper-generator', title: 'Gradient Wallpaper PNG Maker', summary: 'Render crisp custom gradient PNG backgrounds', op: { type: 'generator', mode: 'gradient' } },
  { id: 'placeholder-image-generator', title: 'Dummy Placeholder Image Maker', summary: 'Generate labeled dimension placeholder PNGs', op: { type: 'generator', mode: 'placeholder' } },
  { id: 'color-blindness-protanopia', title: 'Protanopia (Red-Blind) Image Sim', summary: 'Preview images under Protanopia color vision deficiency', op: { type: 'filter', filter: 'protanopia', pixelOp: 'protanopia' } },
  { id: 'color-blindness-deuteranopia', title: 'Deuteranopia (Green-Blind) Sim', summary: 'Preview images under Deuteranopia color vision deficiency', op: { type: 'filter', filter: 'deuteranopia', pixelOp: 'deuteranopia' } },
  { id: 'color-blindness-tritanopia', title: 'Tritanopia (Blue-Blind) Sim', summary: 'Preview images under Tritanopia color vision deficiency', op: { type: 'filter', filter: 'tritanopia', pixelOp: 'tritanopia' } },
  { id: 'halftone-dots-image', title: 'Halftone Dot Screen Filter', summary: 'Convert photos into graphic print halftone dots', op: { type: 'filter', filter: 'halftone', pixelOp: 'halftone' } },
  { id: 'photo-to-sketch', title: 'Pencil Sketch Image Filter', summary: 'Turn photos into high-contrast monochrome ink sketches', op: { type: 'filter', filter: 'sketch', pixelOp: 'sketch' } },
  { id: 'browser-frame-mockup', title: 'Browser Window Screenshot Frame', summary: 'Wrap screenshots inside a clean studio browser frame', op: { type: 'transform', browserFrame: true } },
  { id: 'mesh-gradient-png', title: 'Mesh Gradient PNG Wallpaper', summary: 'Generate layered multi-point smooth mesh gradient PNGs', op: { type: 'generator', mode: 'mesh' } },
  { id: 'noise-texture-png', title: 'Noise / Grain Texture PNG Maker', summary: 'Generate seamless subtle film-grain PNG overlays', op: { type: 'generator', mode: 'grain' } },
];
