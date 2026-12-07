# ToolDeck

**691 privacy-first browser utilities across 12 categories — 100% client-side processing, zero server uploads, kinetic motion UI, Light & Dark modes, and 8 languages with RTL support.**

---

## Why ToolDeck

- **Zero Server Uploads:** Every image filter, PDF merge/split/compress/organize/edit/sign/redact/compare/stamp/invoice operation, animated GIF synthesis, ZIP archive operation, AES-256-GCM encryption, TOTP 2FA calculation, ECDSA/RSA key pair generation, audio DSP waveform export, and code conversion executes directly in browser memory via Web Crypto, HTML5 Canvas, Web Audio API, `pdf-lib`, `pdfjs-dist` (bundled local worker), `jszip`, and `qrcode`.
- **Smart Auto-Router Dropzone:** Drop any local file (`.pdf`, `.png`, `.jpg`, `.webp`, `.svg`, `.zip`, binary magic bytes) or paste raw text (JSON, JWT, SQL, CSV, YAML, URL, Hex color) directly on the home workbench to detect its format and jump straight into matching tools with your payload preloaded.
- **Kinetic UI & Collapsible Category Navigation:** Built with `motion/react` (`prefers-reduced-motion` compliant), tight-tracked editorial display typography, a slide-out **Categories Drawer** that auto-closes when a tool is selected, and instant `Ctrl+K` / `Cmd+K` cross-language fuzzy command search.
- **Responsive Light & Dark Themes:** Engineered with WCAG AA+ high-contrast surface tokens across Desktop (`1440px+`), Tablet (`768px+`), and Mobile (`390px+`), supporting seamless Light & Dark theme switching.
- **Multilingual & RTL Ready (8 Languages):** Full UI & category localization in **English**, **Simplified Chinese (`zh-CN`)**, **Japanese (`ja`)**, **Korean (`ko`)**, **Vietnamese (`vi`)**, **Arabic (`ar` with `dir="rtl"`)**, **Spanish (`es`)**, and **Portuguese (`pt`)**.
- **Code-Split Performance:** Every tool workbench and specialized engine loads lazily on demand (`React.lazy`) with separated vendor chunks for React, Motion, Icons, `pdf-lib`, `jszip`, and `qrcode`.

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
- **Styling & Motion:** Tailwind CSS v4 + custom design tokens (`src/styles/theme.css`) + `motion` (`motion/react`) + `lucide-react`
- **Client-Side Libraries:** `pdf-lib`, `pdfjs-dist` (local worker), `@pdfsmaller/pdf-encrypt-lite`, `tesseract.js` (WASM OCR), `jszip`, `qrcode`
- **Testing:** Vitest + headless Chrome E2E verification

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

# Build optimized production bundle into dist/
npm run build

# Preview production bundle locally
npm run preview
```

---

## Project Structure

```text
tooldeck/
├── public/                        # App icon & web manifest
├── src/
│   ├── components/                # TopNav, CategoryDrawer, HomeView, ToolShell, SearchModal, Dropzones
│   ├── hooks/                     # Theme/favorites/recent preferences & drop-router pending payload
│   ├── i18n/                      # 8 locale packs (including AR RTL) & fallback copy resolver
│   ├── lib/                       # Pure client-side codecs, crypto, cron, diff, search, SQL & SVG utils
│   ├── styles/theme.css           # Light/Dark semantic tokens & typography primitives
│   └── tools/
│       ├── catalog/               # Typed tool specifications across 10 catalogs
│       ├── engines/               # Lazy-loaded multi-tool workbench engines
│       └── <category>/            # 38 dedicated single-purpose interactive workbenches
└── vite.config.ts                 # Code-split Vite rollup configuration
```

## Keyboard Shortcuts

- **`Ctrl + K` / `Cmd + K`** — Open global command search across all 691 tools and 8 languages
- **`Escape`** — Close active modal or Category Sidebar drawer

## License

Released under the [MIT License](LICENSE).
