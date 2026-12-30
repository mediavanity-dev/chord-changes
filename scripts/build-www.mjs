// Builds www/, the copy of the app that Capacitor bundles into the iOS app.
//  - Copies src/ as it is (there is no bundler) and vendors @capacitor/core for native.js.
//  - Fails if anything remote or any analytics slipped in: the app makes no network requests,
//    which keeps the App Store privacy label at "Data Not Collected".
import { cpSync, copyFileSync, mkdirSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = join(root, 'src');
const out = join(root, 'www');

rmSync(out, { recursive: true, force: true });
cpSync(src, out, { recursive: true });
// native.js reaches the app's plugin through @capacitor/core, vendored because there is no bundler
mkdirSync(join(out, 'vendor'), { recursive: true });
copyFileSync(join(root, 'node_modules', '@capacitor', 'core', 'dist', 'index.js'), join(out, 'vendor', 'capacitor-core.js'));

const html = readFileSync(join(src, 'index.html'), 'utf8');
// Pinch-zoom stays on (low vision); double-tap zoom is off on controls through touch-action: manipulation
if (/user-scalable=no|maximum-scale=1\b/.test(html) || !/touch-action: manipulation/.test(html)) throw new Error('index.html: keep pinch-zoom on and double-tap zoom off on controls');
if (!/connect-src 'none'/.test(html)) throw new Error("index.html: the content security policy must keep connect-src 'none'");
if (/<(script|link|img)[^>]+(src|href)="https?:/i.test(html)) throw new Error('index.html loads something remote; the app must work offline');
for (const f of readdirSync(src).filter((f) => /\.(js|html|css)$/.test(f))) {
  const text = readFileSync(join(src, f), 'utf8');
  if (/googletagmanager|google-analytics|gtag\(|fonts\.googleapis/.test(text)) throw new Error(`${f}: analytics or a remote font; refusing to build`);
  if (/\bfetch\(|XMLHttpRequest|sendBeacon|new WebSocket/.test(text)) throw new Error(`${f}: a network call; the app sends nothing`);
}
console.log('Built www/');
