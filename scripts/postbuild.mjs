import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { createServer } from 'vite';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const ASSETS_DIR = path.join(DIST_DIR, 'assets');
const SITE_URL = 'https://tooldeck.vercel.app';
const LOCALE_CHUNK_PREFIXES = [
  'ar-',
  'de-',
  'es-',
  'fr-',
  'hi-',
  'ja-',
  'ko-',
  'pt-',
  'vi-',
  'zh-CN-',
  'phrases-',
];
const SHELL_CHUNK_PREFIXES = [
  'CategoryDrawer-',
  'LegalModal-',
  'SearchModal-',
  'ToolShell-',
  'WelcomeView-',
];

async function generateSitemapAndServiceWorker() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('dist/ directory not found; run vite build first');
  }

  // 1. Load live registry via Vite SSR loader so every category & tool ID matches 1:1
  const vite = await createServer({
    root: ROOT,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
  });

  let categoryIds = [];
  let toolIds = [];
  try {
    const reg = await vite.ssrLoadModule('/src/tools/registry.ts');
    categoryIds = reg.CATEGORIES.map((c) => c.id);
    toolIds = reg.TOOLS.map((t) => t.id);
  } finally {
    await vite.close();
  }

  // 2. Write clean XML Sitemap into dist/sitemap.xml & public/sitemap.xml
  const today = new Date().toISOString().slice(0, 10);
  const urls = [
    { loc: `${SITE_URL}/`, priority: '1.0', changefreq: 'weekly' },
    ...categoryIds.map((id) => ({
      loc: `${SITE_URL}/category/${id}`,
      priority: '0.85',
      changefreq: 'weekly',
    })),
    ...toolIds.map((id) => ({
      loc: `${SITE_URL}/tool/${id}`,
      priority: '0.75',
      changefreq: 'monthly',
    })),
  ];

  const sitemapXml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map(
      (u) =>
        `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>${u.changefreq}</changefreq><priority>${u.priority}</priority></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf8');

  // 3. Collect lightweight core shell + self-hosted font assets for PWA precache
  const assetFiles = fs.existsSync(ASSETS_DIR) ? fs.readdirSync(ASSETS_DIR) : [];
  const missingShellChunks = SHELL_CHUNK_PREFIXES.filter(
    (prefix) => !assetFiles.some((file) => file.startsWith(prefix) && file.endsWith('.js')),
  );
  if (missingShellChunks.length > 0) {
    throw new Error(`Missing offline shell chunks: ${missingShellChunks.join(', ')}`);
  }

  const coreAssets = assetFiles
    .filter((f) => {
      if (f.endsWith('.woff2')) return f.includes('latin-');
      if (f.endsWith('.css')) return f.startsWith('index-');
      if (f.endsWith('.js')) {
        return (
          f.startsWith('index-') ||
          f.startsWith('vendor-react-') ||
          f.startsWith('vendor-icons-') ||
          f.startsWith('vendor-motion-') ||
          LOCALE_CHUNK_PREFIXES.some((prefix) => f.startsWith(prefix)) ||
          SHELL_CHUNK_PREFIXES.some((prefix) => f.startsWith(prefix))
        );
      }
      return false;
    })
    .map((f) => `/assets/${f}`);

  const precacheList = [
    '/',
    '/index.html',
    '/manifest.webmanifest',
    '/favicon.svg',
    ...coreAssets,
  ];

  const buildHash = crypto
    .createHash('sha1')
    .update(precacheList.join('|') + String(toolIds.length))
    .digest('hex')
    .slice(0, 10);

  const swSource = `/* ToolDeck Offline PWA Service Worker (${toolIds.length} tools · build ${buildHash}) */
const CACHE_NAME = 'tooldeck-shell-${buildHash}';
const RUNTIME_CACHE = 'tooldeck-runtime-${buildHash}';
const PRECACHE_URLS = ${JSON.stringify(precacheList, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k !== CACHE_NAME && k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // SPA clean-path navigation fallback for offline use (/tool/*, /category/*, etc.)
  if (req.mode === 'navigate' && url.origin === self.location.origin) {
    event.respondWith(
      fetch(req)
        .then((res) => {
          if (res && res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('/index.html', copy));
          }
          return res;
        })
        .catch(() => caches.match('/index.html').then((r) => r || caches.match('/'))),
    );
    return;
  }

  // Cache-first for hashed build assets & optional CDN OCR language weights
  const isSameOriginAsset =
    url.origin === self.location.origin &&
    (url.pathname.startsWith('/assets/') ||
      url.pathname === '/favicon.svg' ||
      url.pathname === '/manifest.webmanifest' ||
      url.pathname === '/og-image.png');
  const isOcrAsset =
    url.hostname.includes('jsdelivr.net') || url.hostname.includes('tessdata');

  if (isSameOriginAsset || isOcrAsset) {
    event.respondWith(
      caches.match(req).then((cached) => {
        if (cached) return cached;
        return fetch(req).then((res) => {
          if (res && (res.ok || res.type === 'opaque')) {
            const copy = res.clone();
            caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy));
          }
          return res;
        });
      }),
    );
  }
});
`;

  fs.writeFileSync(path.join(DIST_DIR, 'sw.js'), swSource, 'utf8');
  console.log(
    `[postbuild] Generated sitemap.xml (${urls.length} URLs) and sw.js (${precacheList.length} precached shell assets, cache ${buildHash})`,
  );
}

generateSitemapAndServiceWorker().catch((err) => {
  console.error('[postbuild] Failed:', err);
  process.exit(1);
});
