// App Store screenshots: the real app (www/) in the installed browser, captioned and framed.
// Writes six opaque PNGs per device to fastlane/screenshots/en-US:
//   iPhone 6.3" 1206×2622 (402×874 points at 3×) and iPad 13" 2064×2752 (1032×1376 points at 2×),
// plus fastlane/review/contact-sheet-*.png to look at them all at once.
//   npm run build && node scripts/store-screenshots.mjs
// With --play: Google Play phone screenshots instead, 1080×2400 (360×800 points at 3×) in a plain phone frame, to
// fastlane/metadata/android/en-US/images/phoneScreenshots (the App Store set is left alone).
// Look at every image before uploading. Captions must match the build: Pro features say "with Pro".
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import sharp from 'sharp';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const www = join(root, 'www');
const PLAY = process.argv.includes('--play');
const outDir = PLAY ? join(root, 'fastlane', 'metadata', 'android', 'en-US', 'images', 'phoneScreenshots') : join(root, 'fastlane', 'screenshots', 'en-US');
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
mkdirSync(join(root, 'fastlane', 'review'), { recursive: true });

const DEVICES = PLAY ? { Play: { w: 360, h: 800, dpr: 3, s: 0.76, capTop: 42, devTop: 182, pad: 20, h1: 27, sub: 14, r: 26, bezel: 6, mobile: true } } : {
  iPhone: { w: 402, h: 874, dpr: 3, s: 0.75, capTop: 46, devTop: 214, pad: 22, h1: 29, sub: 15, r: 42, bezel: 7, mobile: true },
  iPad: { w: 1032, h: 1376, dpr: 2, s: 0.78, capTop: 64, devTop: 236, pad: 60, h1: 46, sub: 21, r: 34, bezel: 10, mobile: false },
};

const wait = 'const wait = (ms) => new Promise((r) => setTimeout(r, ms));';
const SCENES = [
  { file: '1-why', h: 'Know <em>why</em> the chords move', p: 'Every change in scale degrees, function and sound',
    run: `${wait} __cc.select('backdoor', true); await wait(150); const k = document.querySelector('#key-select'); k.value = '0'; k.dispatchEvent(new Event('change')); await wait(150);` },
  { file: '2-voices', h: 'See the notes <em>resolve</em>', p: 'Every chord in scale degrees, half steps highlighted',
    run: `${wait} __cc.select('ii-v-i', true); await wait(150); document.querySelector('#play').click(); await wait(1400); const h = document.querySelector('#voices').previousElementSibling.previousElementSibling; const det = document.querySelector('#detail'); const y = h.getBoundingClientRect().top - 16; if (det.scrollHeight > det.clientHeight) det.scrollTop += y; else window.scrollTo(0, window.scrollY + y);` },
  { file: '3-play', h: 'Play it on <em>piano or guitar</em>', p: 'Keyboards and chord shapes for every change. With Pro',
    run: `${wait} __cc.select('andalusian', true); await wait(150); const k = document.querySelector('#key-select'); k.value = '9'; k.dispatchEvent(new Event('change')); const so = document.querySelector('#sound-select'); so.value = 'guitar'; so.dispatchEvent(new Event('change')); await wait(150); const h = document.querySelector('#d-play'); const det = document.querySelector('#detail'); const y = h.getBoundingClientRect().top - 16; if (det.scrollHeight > det.clientHeight) det.scrollTop += y; else window.scrollTo(0, window.scrollY + y);` },
  { file: '4-compare', h: 'Hear <em>what the change adds</em>', p: 'Compare plays the plain version, then the change',
    run: `${wait} __cc.select('deceptive', true); await wait(150); document.querySelector('#compare').click(); await wait(3300);` },
  { file: '5-library', h: 'From cadences to <em>Coltrane</em>', p: '44 changes free, 27 more with Pro',
    run: `${wait} await wait(100);` },
  { file: '6-quiz', h: 'Train <em>your ear</em>', p: 'Name the change by ear, in any key. With Pro',
    run: `${wait} __cc.setView('quiz', true); await wait(150); const name = __cc.quiz.q.answer.name; [...document.querySelectorAll('#quiz-choices .choice')].find((b) => b.textContent === name).click(); await wait(150);` },
  { file: '7-analyze', h: 'Find the changes <em>in any song</em>', p: 'Type the chords: key, numerals and changes. With Pro',
    run: `${wait} __cc.setView('analyze', true); await wait(150); document.querySelector('#an-examples .term').click(); await wait(150); document.activeElement.blur();` },
];

const framePage = (d, cap, base) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>
html,body{margin:0;width:${d.w}px;height:${d.h}px;overflow:hidden;background:radial-gradient(120% 70% at 50% 0%,#b45a30 0%,#3a1a0c 66%);font-family:system-ui,sans-serif;color:#f7f1e6}
.cap{position:absolute;left:0;right:0;top:${d.capTop}px;text-align:center;padding:0 ${d.pad}px}
h1{margin:0;font:400 ${d.h1}px/1.1 Georgia,'Times New Roman',serif;letter-spacing:-.01em;text-wrap:balance}
h1 em{font-style:italic;color:#f6c38a}
p{margin:${d.h1 * 0.34}px 0 0;font-size:${d.sub}px;line-height:1.3;color:#ead8c8;text-wrap:balance}
.dev{position:absolute;left:50%;top:${d.devTop}px;width:${d.w * d.s}px;height:${d.h * d.s}px;transform:translateX(-50%);
border-radius:${d.r}px;overflow:hidden;box-shadow:0 0 0 ${d.bezel}px #120804,0 0 0 ${d.bezel + 2}px #8a5a3e,0 30px 80px rgba(0,0,0,.5)}
iframe{border:0;width:${d.w}px;height:${d.h}px;transform:scale(${d.s});transform-origin:0 0;display:block;background:#f7f5f0}
</style><div class="cap"><h1>${cap.h}</h1><p>${cap.p}</p></div><div class="dev"><iframe src="${base}/index.html"></iframe></div>`;

let current = null;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '');
  if (p.startsWith('frame')) return void res.writeHead(200, { 'content-type': 'text/html' }).end(current);
  if (p === 'favicon.ico') return void res.writeHead(204).end();
  const f = join(www, p || 'index.html');
  if (!f.startsWith(www) || !existsSync(f) || statSync(f).isDirectory()) return void res.writeHead(404).end();
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }).end(readFileSync(f));
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;

const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome', headless: true });
for (const [name, d] of Object.entries(DEVICES)) {
  const files = [];
  for (const scene of SCENES) {
    current = framePage(d, scene, base);
    const ctx = await browser.newContext({ viewport: { width: d.w, height: d.h }, deviceScaleFactor: d.dpr, colorScheme: 'light', isMobile: d.mobile, hasTouch: true, locale: 'en-US' });
    const page = await ctx.newPage();
    await page.addInitScript(() => { try { if (location.pathname.endsWith('/index.html')) localStorage.clear(); } catch {} });
    await page.goto(`${base}/frame`, { waitUntil: 'load' });
    const frame = page.frames().find((f) => f.url().includes('/index.html'));
    await frame.waitForSelector('#list .item');
    await frame.evaluate(`(async () => { ${scene.run} })()`);
    await page.waitForTimeout(300);
    const out = join(outDir, `${name}-${scene.file}.png`);
    await sharp(await page.screenshot({ type: 'png' })).removeAlpha().png().toFile(out);
    files.push(out);
    await ctx.close();
    console.log(out);
  }
  const tw = 330, th = Math.round((tw * d.h) / d.w);
  const thumbs = await Promise.all(files.map((f) => sharp(f).resize(tw).toBuffer()));
  await sharp({ create: { width: (tw + 10) * files.length + 10, height: th + 20, channels: 3, background: '#222' } })
    .composite(thumbs.map((input, i) => ({ input, left: 10 + i * (tw + 10), top: 10 })))
    .png().toFile(join(root, 'fastlane', 'review', `contact-sheet-${name}.png`));
}
await browser.close();
server.close();
console.log('contact sheets written');
