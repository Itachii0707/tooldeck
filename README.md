<div align="center">
  <a href="https://tooldeck.vercel.app/">
    <img src="./public/favicon.svg" alt="ToolDeck Icon" width="76" height="76" />
  </a>
  <h1>ToolDeck</h1>
  <p>
    <strong>691 privacy-first browser utilities across 12 categories — 100% client-side, offline-ready PWA, 11 languages, zero uploads.</strong>
  </p>
  <p>
    <a href="https://tooldeck.vercel.app/"><strong>Live App on Vercel</strong></a> ·
    <a href="https://tooldeck.vercel.app/sitemap.xml">Sitemap</a> ·
    <a href="#complete-tool-directory-691-tools-across-12-categories">Tool Directory</a> ·
    <a href="#local-development--verification">Run Locally</a>
  </p>
</div>

---

## Why ToolDeck

- **Zero Server Uploads:** Every image filter, PDF merge/split/compress/organize/edit/sign/redact/compare/stamp/OCR/OOXML conversion, animated GIF synthesis, ZIP archive action, AES-256-GCM encryption, TOTP 2FA calculation, ECDSA/RSA key pair generation, audio DSP waveform export, and code transform runs directly in browser memory via Web Crypto, HTML5 Canvas, Web Audio API, `pdf-lib`, `pdfjs-dist` (bundled local worker), `@pdfsmaller/pdf-encrypt-lite`, `jszip`, `tesseract.js`, and `qrcode`.
- **Offline PWA & Self-Hosted Fonts:** Bundles self-hosted `@fontsource/inter`, `@fontsource/archivo`, and `@fontsource/jetbrains-mono` (`0` external font requests on load) with a postbuild-generated Service Worker (`sw.js`) and `manifest.webmanifest` so core tools work offline and install cleanly.
- **Smart Auto-Router Dropzone & Task Chaining:** Drop any local file (`.pdf`, `.docx`, `.xlsx`, `.pptx`, `.png`, `.jpg`, `.webp`, `.svg`, `.zip`, binary hex) or paste raw text (JSON, JWT, SQL, CSV, YAML, URL, Color) on `/` to route straight into matching tools with payload preloaded, then chain outputs across consecutive tools.
- **Responsive Multi-Device UI (`360px`–`1440px+`):** Kinetic `motion/react` interface (`prefers-reduced-motion` compliant), Light & Dark WCAG AA+ themes, touch-friendly controls (`44px+` coarse-pointer targets, `100dvh`), collapsible **Categories Drawer**, semantic icons across all 691 tools, and `Ctrl+K` / `Cmd+K` cross-language search.
- **Global Multilingual & RTL Support (11 Languages):** **English (`en`)**, **Simplified Chinese (`zh-CN`)**, **Spanish (`es`)**, **French (`fr`)**, **German (`de`)**, **Portuguese (`pt`)**, **Hindi (`hi`)**, **Arabic (`ar` with `dir="rtl"`)**, **Japanese (`ja`)**, **Korean (`ko`)**, and **Vietnamese (`vi`)** with lazy-loaded UI phrase translations.
- **Hardened Security & Recovery:** `Content-Security-Policy`, `X-Frame-Options: DENY`, `HSTS preload`, `nosniff`, scoped `Permissions-Policy`, XML/SVG output escaping, isolated `ErrorBoundary` crash recovery, and built-in **Privacy, Terms & Offline PWA** documentation modal.
- **SEO-Ready Clean Routing:** History API URLs (`/tool/<id>`, `/category/<id>`) with automatic legacy `#/` redirects, dynamic `<title>` / `<meta>` / `<link rel="canonical">`, `public/og-image.png` (`1200×630`), `robots.txt`, and auto-generated `sitemap.xml` (`704` URLs).

---

## Complete Tool Directory (691 Tools Across 12 Categories)

| Category | Count | Highlights |
| --- | ---: | --- |
| **Images** | 120 | Batch Image Compressor, Interactive Photo Editor Studio, Smart Flood-Fill Background Remover, Face & Privacy Censor Blur/Mosaic, HD Detail Upscaler (`2×`–`4×` + Unsharp + Split Compare), Animated GIF Maker, Meme Generator, Logo/Text Watermark Studio, Interactive Drag Cropper, PNG/JPG/WebP/BMP/ICO/AVIF/SVG/HTML-to-Image converters, EXIF/GPS stripper, Image-to-ASCII, Mesh & Grain generators |
| **PDF** | 46 | Visual PDF Page Organizer, Compress PDF (DPI & Lossless Stream), OCR Scanned PDF (10+ Languages via Tesseract WASM), Protect PDF (RC4 128-bit Encryption), Word/Excel/PowerPoint ↔ PDF (`.docx`/`.xlsx`/`.pptx`), PDF to JPG/PNG (+ ZIP), Edit & Annotate PDF, Electronic PDF Signer, Permanent PDF Redactor (+ PII Auto-Detect), Visual & Text Compare PDF, Offline PDF Summarizer & On-Device Translator, PDF to Markdown & CSV Table Extractor, Scan Camera to PDF, HTML to PDF, Unlock/Repair PDF, PDF/A Packaging, Merge, Split (with Page Thumbnails), Rotate, Bates/Page Numbering, Watermark |
| **Developer** | 94 | JSON Formatter & TypeScript/Go/Rust/Python/Zod/Schema generators, SQL Formatter/Minifier/IN Clause, cURL to `fetch()`/`axios`/Python, Regex Tester & Match Extractor, JWT Decoder & Payload Builder, HTML/CSS/JS Sandboxed Playground, Code-to-PNG Studio, Keyboard Event Tester, Browser Capabilities Inspector, CIDR Subnet & IPv4 tools |
| **Data** | 29 | CSV ↔ JSON ↔ Markdown ↔ SQL INSERT, YAML ↔ JSON, NDJSON, BigInt Base Converter, Line Diff Checker, Synthetic Mock Data Generator (JSON/CSV/SQL), Descriptive Statistics Calculator, CSV-to-SVG Bar Chart |
| **Text** | 85 | Word & CJK Counter, Flesch Readability, Case Converters, Line Cleaners/Sorters, Markdown Preview/TOC/Link Extractor, PII Text Redactor (Email/Phone/IP/Card/JWT), Whitespace Visualizer, Duplicate Word Finder, ROT13/Caesar/Morse/NATO/Unicode stylers |
| **Design** | 32 | Color Converter & WCAG Contrast Checker, SVG Optimizer & React JSX, CSS Grid/Flexbox/Gradient/Box-Shadow/Glassmorphism/Neumorphism/Hard-Offset Builders, Modular Type Scale, Fluid `clamp()` Calculator, Color Harmonies & Nearest Tailwind Token |
| **Security** | 32 | Password & Diceware Generators, Live RFC 6238 TOTP 2FA Authenticator, Web Crypto ECDSA P-256 & RSA-2048 Key Pair PEM Generator, AES-256-GCM Text & Binary File Encryption (`.tdenc`), HMAC-SHA256/512, PBKDF2, SHA-1/256/384/512, MD5, CRC32, UUID v4/v7 & ULID |
| **Files** | 10 | In-Memory ZIP Archive Studio, Binary Magic-Bytes & Hex Header Inspector, File Checksums (SHA-256/MD5), Local JSON/CSV Previewers, Base64-to-File Downloader |
| **Utilities** | 152 | QR Code, Wi-Fi QR & vCard QR Builders, Code 128B Barcode SVG Generator, Safe Scientific Expression Calculator, Stopwatch & Laps, 140+ Pairwise Unit Converters across 15 measurement families |
| **Business** | 45 | Watermark-Free Vector PDF Builders (Invoice, Payment Receipt, Quote, Purchase Order, Credit Note, Packing Slip, Expense Report) + 38 Finance, EMI, Mortgage, ROI, CAGR, Margin & SaaS Metric Calculators |
| **Social** | 24 | UTM URL Builder, Tracking Parameter Stripper, X/LinkedIn/IG/TikTok Character Counters, Thread Splitter, WhatsApp/Mailto/Tel/SMS Link Builders, `.ics` Calendar & `.vcf` Contact Cards, Fancy Unicode Styler, Podcast Runtime Calculator |
| **Media** | 22 | Voice Microphone Recorder (WebM), Web Audio Tone/Metronome/Binaural Beats/Frequency Sweep Synths, White/Pink/Brown Noise Generators, Local Audio Waveform/Trim/Reverse/Gain/Normalize/Fade/Mono WAV DSP, Video Frame Grabber & Webcam Snapshot |

---

## Tech Stack

- **Framework:** React 19 + TypeScript 5.7 + Vite 7
- **Styling, Fonts & Motion:** Tailwind CSS v4 + `@fontsource/inter`, `@fontsource/archivo`, `@fontsource/jetbrains-mono` + `motion` (`motion/react`) + `lucide-react`
- **Client-Side Libraries:** `pdf-lib`, `pdfjs-dist` (local worker), `@pdfsmaller/pdf-encrypt-lite`, `tesseract.js` (WASM OCR), `jszip`, `qrcode`
- **Testing & QA:** Vitest 5 (`vitest run`), TypeScript (`tsc --noEmit`), Brave DevTools CDP live QA

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Start development server (http://localhost:5173/)
npm run dev

# Type-check TypeScript
npm run typecheck

# Run unit & catalog integrity tests
npm run test

# Build optimized production bundle, sitemap.xml & sw.js into dist/
npm run build

# Preview production bundle locally
npm run preview
```

---

## Project Structure

```text
tooldeck/
├── .github/workflows/ci.yml       # GitHub Actions CI (typecheck, vitest, build)
├── public/                        # Brand favicon.svg, og-image.png, manifest.webmanifest, robots.txt
├── scripts/postbuild.mjs          # Generates dist/sitemap.xml (704 URLs) & offline PWA dist/sw.js
├── src/
│   ├── components/                # BrandMark, TopNav, CategoryDrawer, HomeView, ToolShell, LegalModal, ErrorBoundary
│   ├── hooks/                     # Theme/favorites/recent preferences & drop-router pending payload
│   ├── i18n/                      # 11 locale packs (including AR RTL) & lazy UI phrase translations
│   ├── lib/                       # Client-side codecs, crypto, cron, diff, search, SQL & SVG utils
│   ├── styles/theme.css           # Light/Dark semantic tokens, responsive media rules & Lucide stroke weights
│   └── tools/
│       ├── iconResolver.ts        # Semantic Lucide icon mapper across all 691 tools
│       ├── catalog/               # Typed tool specifications across 10 catalogs
│       ├── engines/               # Lazy-loaded multi-tool workbench engines
│       └── <category>/            # Dedicated single-purpose interactive workbenches
├── vercel.json                    # Security headers (CSP, DENY, HSTS, Permissions-Policy) & SPA rewrites
└── vite.config.ts                 # Code-split Vite rollup configuration
```

## Keyboard Shortcuts

- **`Ctrl + K` / `Cmd + K`** — Open global command search across all 691 tools and 11 languages
- **`Escape`** — Close active modal, Legal dialog, or Category Sidebar drawer

## License

Released under the [MIT License](LICENSE).
