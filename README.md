# ToolDeck

**592 client-side browser utilities across 12 categories for images, PDFs, developer workflows, data, text, design, security, files, utilities, business, social, and media — 100% local, zero uploads, 8 languages.**

## Key Capabilities

- **Zero Server Uploads**: All image processing, PDF manipulation, ZIP archiving, AES-256-GCM encryption, hashing, and formatting run exclusively inside browser memory via Web APIs, HTML5 Canvas, Web Crypto, `pdf-lib`, `jszip`, and `qrcode`.
- **Universal Drop & Paste Router**: Drop any file or paste text directly on the home workbench to automatically detect its format (magic bytes, MIME type, JSON, JWT, SQL, SVG, URL, Hex color) and jump into the matching tool with your input preloaded.
- **Multilingual & RTL Ready (8 Languages)**: Supports English, Simplified Chinese (`zh-CN`), Japanese (`ja`), Korean (`ko`), Vietnamese (`vi`), Arabic (`ar` with automatic `dir="rtl"`), Spanish (`es`), and Portuguese (`pt`), with cross-language `Ctrl+K` / `Cmd+K` command palette search.
- **Code-Split Architecture**: Every tool module loads lazily on demand (`React.lazy`), keeping the initial bundle lightweight.

## Tool Categories (592 Tools across 12 Categories)

- **Core Dedicated Workbenches (38)**: Full multi-panel utilities across Images, PDF (`pdf-lib`), Developer (JSON/SQL/URL/JWT/Regex/Cron/Timestamp), Data (CSV/YAML/Base/Diff), Text (Counter/Case/Cleaner/Markdown), Design (Color/SVG/Gradient/Shadow), Security (Password/Hash/UUID/AES-256-GCM), Files (ZIP Studio/Magic Bytes), and Utilities (QR/Unit).
- **8 Specialized Parameterized Engines (554 Additional Tools)**: Pairwise unit converters (`UnitEngineTool`), text & cipher transforms (`TextEngineTool`), finance/health/science/math calculators (`CalcEngineTool`), Canvas image filters/converters/crops/resizers (`ImageEngineTool`), `pdf-lib` PDF editors/inspectors (`PdfEngineTool`), developer/CSS/SVG/data generators (`DevEngineTool`), Web Crypto/HMAC/PBKDF2/JWT security tools (`SecurityEngineTool`), and Web Audio/Canvas media & social formatters (`MediaSocialEngineTool`).

## Development

```bash
npm install
npm run dev       # Start Vite dev server
npm run test      # Run Vitest unit tests
npm run typecheck # Run TypeScript type check
npm run build     # Build production static bundle to dist/
```

## License

[MIT](./LICENSE)
