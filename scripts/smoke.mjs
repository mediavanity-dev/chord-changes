// Headless smoke test (npm run smoke): must pass before a build. Runs www/ in the installed Edge and checks:
//  - the page loads with no errors and every change opens and renders its progression and sources
//  - every chord of every change spells cleanly in all 12 keys (no unknown accidentals)
//  - known spellings: V7/V in C, the tritone sub in C, the Italian sixth in A minor, the Neapolitan in C minor
//  - the key toggle shows and hides letter names
import { createServer } from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname, extname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', 'www');
const types = { '.html': 'text/html', '.js': 'text/javascript' };
const server = createServer((req, res) => {
  const p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\\/]+/, '');
  const f = join(root, p || 'index.html');
  if (!f.startsWith(root) || !existsSync(f) || statSync(f).isDirectory()) { res.writeHead(404); res.end(); return; }
  res.writeHead(200, { 'content-type': types[extname(f)] || 'application/octet-stream' }); res.end(readFileSync(f));
});
await new Promise((r) => server.listen(0, r));
const url = `http://127.0.0.1:${server.address().port}/`;

const browser = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };

await page.goto(url);
await page.evaluate(() => localStorage.clear());
await page.reload();

const ids = await page.$$eval('.item', (bs) => bs.map((b) => b.dataset.id));
const total = await page.evaluate(() => CHANGES.length);
check(ids.length === total && total > 60, `list shows all ${total} changes`);

// Every change opens and renders
let renderFail = [];
for (const id of ids) {
  await page.click(`.item[data-id="${id}"]`);
  const r = await page.evaluate(() => ({
    chords: document.querySelectorAll('#prog .chord').length,
    expected: CHANGES.find((c) => c.id === document.querySelector('.item.on').dataset.id).chords.length,
    sources: document.querySelectorAll('#sources li').length,
    why: document.querySelector('#d-why').textContent.length,
  }));
  if (r.chords !== r.expected || !r.sources || r.why < 40) renderFail.push(id);
}
check(!renderFail.length, 'every change renders chords, sources and an explanation' + (renderFail.length ? ': ' + renderFail.join(', ') : ''));

// Spelling in every key
const bad = await page.evaluate(() => {
  const { spell, MAJOR_KEYS, MINOR_KEYS } = window.__cc;
  const out = [];
  for (const ch of CHANGES) for (const keys of [ch.mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS]) for (const k of keys)
    for (const c of ch.chords) {
      const s = spell(c, k);
      if (s.notes.some((n) => n.includes('?'))) out.push(`${ch.id} ${c.rn} in ${k}: ${s.notes.join(' ')}`);
      if (new Set(s.pcs).size !== s.pcs.length) out.push(`${ch.id} ${c.rn} in ${k}: duplicate pitch`);
    }
  return out;
});
check(!bad.length, 'all chords spell in all 12 keys' + (bad.length ? '\n' + bad.slice(0, 10).join('\n') : ''));

const sp = (id, rn, key) => page.evaluate(([id, rn, key]) => {
  const c = CHANGES.find((x) => x.id === id).chords.find((x) => x.rn === rn);
  const s = window.__cc.spell(c, key); return s.symbol + ': ' + s.notes.join(' ');
}, [id, rn, key]);
check(await sp('v-of-v', 'V7/V', 'C') === 'D7: D F♯ A C', 'V7/V in C is D7: D F♯ A C');
check(await sp('tritone', '♭II7', 'C') === 'D♭7: D♭ F A♭ C♭', '♭II7 in C is D♭7: D♭ F A♭ C♭');
check(await sp('italian6', 'It⁺⁶', 'A') === 'F It+6: F A D♯', 'It+6 in A minor is F A D♯');
check(await sp('neapolitan', '♭II⁶', 'C') === 'D♭/F: D♭ F A♭', 'Neapolitan in C minor is D♭/F');
check(await sp('minor-ii-v-i', 'ii⌀7', 'C') === 'Dm7♭5: D F A♭ C', 'ii⌀7 in C minor is Dm7♭5');

// Key toggle
await page.click('.item[data-id="ii-v-i"]');
check(await page.$$eval('#prog .sym', (x) => x.length) === 0, 'letter names hidden by default');
await page.click('#key-toggle');
check((await page.$$eval('#prog .sym', (x) => x.map((e) => e.textContent))).join(' ') === 'Dm7 G7 Cmaj7', 'Show in a key: Dm7 G7 Cmaj7');
await page.selectOption('#key-select', '3');
check((await page.$$eval('#prog .sym', (x) => x.map((e) => e.textContent))).join(' ') === 'Fm7 B♭7 E♭maj7', 'E♭ major: Fm7 B♭7 E♭maj7');

// Playback starts without errors
await page.click('#play');
await page.waitForTimeout(400);
check(await page.$('.chord.playing') !== null, 'playback highlights the sounding chord');
await page.click('#play');

// Phone layout
await page.setViewportSize({ width: 390, height: 844 });
await page.reload();
check(await page.isVisible('#list') && !(await page.isVisible('#detail')), 'phone: list first');
await page.click('.item[data-id="tritone"]');
check(await page.isVisible('#detail') && await page.isVisible('#back'), 'phone: detail opens with back button');
const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
check(!overflow, 'phone: no horizontal scroll');
const playBox = await page.locator('#play').boundingBox();
check(playBox && playBox.y + playBox.height <= 844 && playBox.height >= 40, 'phone: Hear it pinned in thumb reach');
await page.click('#key-toggle');
const narrowest = await page.evaluate(() => {
  let worst = 0;
  for (const ch of CHANGES) { window.__cc.select(ch.id, false); worst = Math.max(worst, document.documentElement.scrollWidth); }
  return worst;
});
check(narrowest <= 390, 'phone: no change overflows the screen with keys shown');
await page.goBack();
check(await page.isVisible('#list') && !(await page.isVisible('#detail')), 'phone: back gesture returns to the list');

check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
