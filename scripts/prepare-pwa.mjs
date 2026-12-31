import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import zlib from 'node:zlib';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const publicDir = path.join(rootDir, 'public');

if (!fs.existsSync(distDir)) {
  console.error('dist/ does not exist. Run expo export --platform web first.');
  process.exit(1);
}

// --- 1. Generate branded CineLingo PNG icons (192x192 & 512x512) ---
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function generateIconPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.36;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0; // filter type 0
    for (let x = 0; x < size; x++) {
      const px = rowStart + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      // Deep space background #0b013c with subtle violet gradient
      const tBg = (x + y) / (size * 2);
      let r = Math.round(11 + tBg * 26);
      let g = Math.round(1 + tBg * 18);
      let b = Math.round(60 + tBg * 45);

      // Glowing ocean-to-cyan ring / circle (#478ac9 -> #24d9ea)
      if (dist <= rOuter) {
        const t = (x - (cx - rOuter)) / (rOuter * 2);
        r = Math.round(71 + t * (36 - 71));
        g = Math.round(138 + t * (217 - 138));
        b = Math.round(201 + t * (234 - 201));

        // Inner dark indigo lens
        if (dist <= rOuter * 0.82) {
          r = 18;
          g = 11;
          b = 58;
        }
      }

      // Peach-gold play triangle (#f8cb8a) in center
      const nx = (x - cx) / (size * 0.19);
      const ny = (y - cy) / (size * 0.19);
      if (nx >= -0.42 && nx <= 0.68) {
        const halfH = (0.68 - nx) * 0.62;
        if (Math.abs(ny) <= halfH) {
          r = 248;
          g = 203;
          b = 138;
        }
      }

      raw[px] = r;
      raw[px + 1] = g;
      raw[px + 2] = b;
      raw[px + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    sig,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

const distIconsDir = path.join(distDir, 'icons');
fs.mkdirSync(distIconsDir, { recursive: true });
fs.writeFileSync(path.join(distIconsDir, 'pwa-192.png'), generateIconPng(192));
fs.writeFileSync(path.join(distIconsDir, 'pwa-512.png'), generateIconPng(512));

// Copy manifest.webmanifest
const manifestSrc = path.join(publicDir, 'manifest.webmanifest');
if (fs.existsSync(manifestSrc)) {
  fs.copyFileSync(manifestSrc, path.join(distDir, 'manifest.webmanifest'));
}

// --- 2. Patch dist/index.html for GitHub Pages subpath + PWA install ---
const indexPath = path.join(distDir, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');

// Make root-relative Expo asset URLs relative so GitHub Pages subpath (/CineLingo/) works
html = html.replace(/src="\/_expo\//g, 'src="./_expo/');
html = html.replace(/href="\/_expo\//g, 'href="./_expo/');
html = html.replace(/href="\/favicon\.ico"/g, 'href="./favicon.ico"');

const pwaHead = `
  <meta name="theme-color" content="#0b013c" />
  <meta name="mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
  <link rel="manifest" href="./manifest.webmanifest" />
  <link rel="apple-touch-icon" sizes="192x192" href="./icons/pwa-192.png" />
`;

if (!html.includes('manifest.webmanifest')) {
  html = html.replace('</head>', `${pwaHead}</head>`);
}

const swRegisterScript = `
  <script>
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('./sw.js').catch(function () {});
      });
    }
  </script>
`;

if (!html.includes('serviceWorker.register')) {
  html = html.replace('</body>', `${swRegisterScript}</body>`);
}

fs.writeFileSync(indexPath, html, 'utf8');

// Rewrite root-relative /assets/ paths inside web JS bundle so GitHub Pages subpath (/CineLingo/) loads icon fonts properly
const webJsDir = path.join(distDir, '_expo', 'static', 'js', 'web');
if (fs.existsSync(webJsDir)) {
  for (const file of fs.readdirSync(webJsDir)) {
    if (!file.endsWith('.js')) continue;
    const jsPath = path.join(webJsDir, file);
    const jsContent = fs.readFileSync(jsPath, 'utf8');
    const patched = jsContent.replace(/"\/assets\//g, '"./assets/');
    if (patched !== jsContent) {
      fs.writeFileSync(jsPath, patched, 'utf8');
    }
  }
}

// --- 3. Generate Offline-First Service Worker (dist/sw.js) ---
function walk(dir, relPrefix = '') {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      results.push(...walk(full, rel));
    } else if (entry.name !== 'sw.js') {
      results.push(`./${rel}`);
    }
  }
  return results;
}

const files = walk(distDir).sort();
const hash = crypto.createHash('sha256');
for (const rel of files) {
  const full = path.join(distDir, rel.slice(2));
  const stat = fs.statSync(full);
  hash.update(`${rel}:${stat.size}:${stat.mtimeMs}`);
}
const version = hash.digest('hex').slice(0, 12);
const cacheName = `cinelingo-${version}`;

const swSource = `// CineLingo Offline-First Service Worker (auto-generated)
const CACHE_NAME = '${cacheName}';
const PRECACHE_URLS = ${JSON.stringify(['./', ...files], null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await Promise.allSettled(
        PRECACHE_URLS.map(async (url) => {
          try {
            const req = new Request(url, { cache: 'reload' });
            const res = await fetch(req);
            if (res.ok) await cache.put(url, res);
          } catch {}
        })
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith('cinelingo-') && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE_NAME).then((c) => c.put('./index.html', copy));
          }
          return res;
        })
        .catch(async () => {
          const cached = await caches.match('./index.html');
          return cached || caches.match('./');
        })
    );
    return;
  }

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((res) => {
        if (res.ok) {
          const copy = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(request, copy));
        }
        return res;
      });
    })
  );
});
`;

fs.writeFileSync(path.join(distDir, 'sw.js'), swSource, 'utf8');
console.log(`Prepared CineLingo PWA (${cacheName}) with ${files.length} precached files.`);
