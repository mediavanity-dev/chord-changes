// Headless smoke test (npm run build && npm run smoke): must pass before a build. Runs www/ in the installed Edge:
//  - every change opens and renders chords, the voice grid, sources and an explanation; no page errors
//  - every chord of every change, and every Compare version, spells cleanly in all 12 keys
//  - known spellings and degrees; the key picker; Hear it and Compare playback
//  - glossary terms open their definitions
//  - Quiz and Analyzer (detects keys and finds the changes in known progressions)
//  - the free version (?free): Pro changes, Quiz, Analyze and Notes hidden (not locked), one upgrade row
//  - a simulated iPhone: Pro off until StoreKit says otherwise; buying through the bridge unlocks it
//  - phone layout: list first, back gesture, no sideways scroll, controls in thumb reach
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
let failed = 0;
const check = (ok, msg) => { console.log((ok ? '  ok   ' : '  FAIL ') + msg); if (!ok) failed++; };
async function open(query = '', init) {
  const page = await browser.newPage();
  page.errors = [];
  page.on('pageerror', (e) => page.errors.push(e.message));
  page.on('console', (m) => m.type() === 'error' && page.errors.push(m.text()));
  if (init) {
    await page.addInitScript(init);
    await page.route('**/native.js', (route) => route.fulfill({ contentType: 'text/javascript', body: '' })); // the stand-in plays StoreKit
  }
  await page.goto(url + query);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  return page;
}

console.log('Full version (browser)');
const page = await open();
const ids = await page.$$eval('.item', (bs) => bs.map((b) => b.dataset.id));
const total = await page.evaluate(() => CHANGES.length);
check(ids.length === total && total > 60, `list shows all ${total} changes`);
check(await page.$('.upgrade') === null && !(await page.isVisible('#get-pro')), 'no upgrade row or Get Pro with Pro on');

const renderFail = [];
for (const id of ids) {
  await page.click(`.item[data-id="${id}"]`);
  const r = await page.evaluate(() => {
    const ch = CHANGES.find((c) => c.id === document.querySelector('.item.on').dataset.id);
    return {
      ok: document.querySelectorAll('#prog .chord').length === ch.chords.length
        && document.querySelectorAll('#voices .vhead').length === ch.chords.length
        && document.querySelectorAll('#voices .vcell.bass').length === ch.chords.length
        && [...document.querySelectorAll('#voices .vcell')].every((c) => !c.textContent.includes('?') && !c.textContent.includes('undefined'))
        && document.querySelectorAll('#sources li').length > 0
        && document.querySelector('#d-why').textContent.length > 40,
      compare: !document.querySelector('#compare').hidden === !!COMPARE[ch.id],
    };
  });
  if (!r.ok || !r.compare) renderFail.push(id);
}
check(!renderFail.length, 'every change renders chords, voice grid, sources, explanation, Compare when defined' + (renderFail.length ? ': ' + renderFail.join(', ') : ''));

const bad = await page.evaluate(() => {
  const { spell, MAJOR_KEYS, MINOR_KEYS } = window.__cc;
  const parse = (spec) => spec.trim().split(/\s+/).map((t) => { const m = t.match(/^([b#]*\d):([^/*]*)(?:\/(\d))?(?:\*([\d.]+))?$/); return m && { deg: m[1], q: m[2], bass: m[3] && +m[3], rn: t }; });
  const out = [];
  for (const id of Object.keys(COMPARE)) if (!CHANGES.some((c) => c.id === id)) out.push('COMPARE has unknown id ' + id);
  for (const ch of CHANGES) {
    const extra = COMPARE[ch.id] ? parse(COMPARE[ch.id][1]) : [];
    if (extra.some((x) => !x)) { out.push(ch.id + ': bad compare spec'); continue; }
    for (const k of ch.mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS) for (const c of [...ch.chords, ...extra]) {
      const s = spell(c, k);
      if (s.notes.some((n) => n.includes('?'))) out.push(`${ch.id} ${c.rn} in ${k}: ${s.notes.join(' ')}`);
      if (new Set(s.pcs).size !== s.pcs.length) out.push(`${ch.id} ${c.rn} in ${k}: duplicate pitch`);
    }
  }
  return out;
});
check(!bad.length, 'all chords and Compare versions spell in all 12 keys' + (bad.length ? '\n' + bad.slice(0, 10).join('\n') : ''));

const sp = (id, rn, key) => page.evaluate(([id, rn, key]) => {
  const c = CHANGES.find((x) => x.id === id).chords.find((x) => x.rn === rn);
  const s = window.__cc.spell(c, key); return s.symbol + ': ' + s.notes.join(' ');
}, [id, rn, key]);
check(await sp('v-of-v', 'V7/V', 'C') === 'D7: D F♯ A C', 'V7/V in C is D7: D F♯ A C');
check(await sp('tritone', '♭II7', 'C') === 'D♭7: D♭ F A♭ C♭', '♭II7 in C is D♭7: D♭ F A♭ C♭');
check(await sp('italian6', 'It⁺⁶', 'A') === 'F It+6: F A D♯', 'It+6 in A minor is F A D♯');
check(await sp('neapolitan', '♭II⁶', 'C') === 'D♭/F: D♭ F A♭', 'Neapolitan in C minor is D♭/F');
check(await page.evaluate(() => [['C♭', 'C'], ['A♭', 'C'], ['F♯', 'C'], ['B', 'E♭']].map(([n, k]) => window.__cc.degreeOf(n, k)).join(' ')) === '♭1̂ ♭6̂ ♯4̂ ♯5̂',
  'scale degrees: C♭ ♭1̂, A♭ ♭6̂, F♯ ♯4̂ in C; B is ♯5̂ in E♭');

check(await sp('leading-tone', 'vii°7', 'G♯') === 'F𝄪°7: F𝄪 A♯ C♯ E', 'vii°7 in G♯ minor keeps its root letter: F𝄪°7, not G°7');

// Voice leading as taught: no parallel perfect 5ths or octaves (bass included) in any change, in any key;
// the cadential six-four's 6th and 4th fall, the Phrygian cadence's top voice rises 4̂–5̂ against the bass
const vl = await page.evaluate(() => {
  const { voicesFor, MAJOR_KEYS, MINOR_KEYS, degreeOf } = window.__cc;
  const out = [];
  for (const ch of CHANGES) for (const k of ch.mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS) {
    const vs = voicesFor(ch.chords, k);
    for (let i = 1; i < vs.length; i++) {
      const a = vs[i - 1], b = vs[i];
      if (a.upper.length !== b.upper.length) continue;
      const A = [...a.upper, a.bass], B = [...b.upper, b.bass];
      for (let x = 0; x < A.length; x++) for (let y = x + 1; y < A.length; y++) {
        if (A[x] === B[x] && A[y] === B[y]) continue;
        const i1 = (((A[x] - A[y]) % 12) + 12) % 12, i2 = (((B[x] - B[y]) % 12) + 12) % 12;
        if ((i1 === 7 && i2 === 7) || (i1 === 0 && i2 === 0 && A[x] !== A[y] && B[x] !== B[y])) out.push(`${ch.id} in ${k}: ${ch.chords[i - 1].rn}→${ch.chords[i].rn}`);
      }
    }
  }
  const top = (id, k) => voicesFor(CHANGES.find((c) => c.id === id).chords, k).map((v) => Math.max(...v.upper));
  const ph = top('phrygian-half', 'C'), c64 = voicesFor(CHANGES.find((c) => c.id === 'cadential64').chords, 'C');
  return { par: out, phrygian: ph[1] - ph[0], six4: [...c64[0].upper].sort().join() + '>' + [...c64[1].upper].sort().join() };
});
check(!vl.par.length, 'no parallel 5ths or octaves in any change, any key' + (vl.par.length ? ': ' + vl.par.slice(0, 8).join(', ') : ''));
check(vl.phrygian === 2, 'Phrygian half cadence: the top voice rises 4̂ to 5̂');
check(vl.six4 === '60,64,67>59,62,65', 'cadential six-four in C: C E G over G move to B D F (6th and 4th fall)');

// Play it yourself (Pro): a guitar shape for every chord of every change in every key; both views render
const shapeMiss = await page.evaluate(() => {
  const { spell, MAJOR_KEYS, MINOR_KEYS } = window.__cc, out = [];
  for (const ch of CHANGES) for (const k of ch.mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS) {
    const sp = ch.chords.map((c) => spell(c, k)), pl = Shapes.plan(sp);
    pl.forEach((sh, i) => {
      if (!sh) { out.push(`${ch.id} ${sp[i].symbol}`); return; }
      const lowest = sh.frets.findIndex((f) => f !== null), open = [40, 45, 50, 55, 59, 64];
      if ((open[lowest] + sh.frets[lowest]) % 12 !== sp[i].bassPc) out.push(`${ch.id} ${sp[i].symbol}: wrong bass`);
      if (sh.midi.some((m) => !sp[i].pcs.includes(m % 12))) out.push(`${ch.id} ${sp[i].symbol}: foreign note`);
    });
  }
  return out;
});
check(!shapeMiss.length, 'a playable guitar shape, with the right bass and only chord tones, for every chord in every key' + (shapeMiss.length ? ': ' + shapeMiss.slice(0, 8).join(', ') : ''));
const diag = await page.evaluate(async () => {
  const out = [];
  for (const sound of ['piano', 'guitar']) {
    window.__cc.state.sound = sound;
    for (const ch of CHANGES) {
      window.__cc.select(ch.id, true);
      const n = document.querySelectorAll(sound === 'guitar' ? '#diagrams .dg svg' : '#diagrams .dp svg').length;
      if (document.querySelector('#d-play').hidden || n !== ch.chords.length) out.push(sound + ' ' + ch.id);
    }
  }
  window.__cc.state.sound = 'piano';
  return out;
});
check(!diag.length, 'Play it yourself shows a keyboard or a chord box for every chord of every change' + (diag.length ? ': ' + diag.slice(0, 8).join(', ') : ''));
const fullKeys = await page.evaluate(() => {
  const out = [];
  window.__cc.state.sound = 'piano';
  for (const k of [-1, 3, 8]) {
    window.__cc.state.keyIdx = k;
    for (const ch of CHANGES) {
      window.__cc.select(ch.id, true);
      const tonic = document.querySelector('#play-note').textContent.match(/ in (\S+) (major|minor)/)[1];
      document.querySelectorAll('#diagrams .dp').forEach((b, i) => {
        const s = window.__cc.spell(ch.chords[i], tonic);
        if (s.notes.length > 4) return;
        const shown = new Set(b.getAttribute('aria-label').split(': ')[1].replace(/left hand |right hand |optional |\. Play$/g, '').split(/[ ,]+/).filter(Boolean));
        const miss = s.notes.filter((n) => !shown.has(n));
        if (miss.length) out.push(`${ch.id} ${s.symbol} lacks ${miss.join(' ')}`);
      });
    }
  }
  window.__cc.state.keyIdx = -1;
  window.__cc.select('authentic', true);
  const auth = { rings: document.querySelectorAll('#diagrams .dp')[1].querySelectorAll('.kadd').length, note: !document.querySelector('#play-add').hidden };
  return { out, auth };
});
check(!fullKeys.out.length && fullKeys.auth.rings === 1 && fullKeys.auth.note,
  'piano keyboards show every tone of each triad and seventh chord (left-out tones as open rings; V7–I\'s I has one, with the note below)' + (fullKeys.out.length || fullKeys.auth.rings !== 1 ? ': ' + JSON.stringify(fullKeys).slice(0, 300) : ''));

// "How to type chords": every listed spelling reads as its chord type; C/E keeps its bass
const helpBad = await page.evaluate(() => window.__cc.CHORD_HELP.flatMap(([, q, forms]) =>
  forms.split(' · ').filter((f) => window.__cc.parseChord(f)?.q !== q).map((f) => `${f}→${window.__cc.parseChord(f)?.q}`)));
check(!helpBad.length, 'every spelling in How to type chords parses as listed' + (helpBad.length ? ': ' + helpBad.join(', ') : ''));
check(await page.evaluate(() => { const c = window.__cc.parseChord('C6/9'), e = window.__cc.parseChord('C/E'); return c.q === '6' && c.bassPc === 0 && e.bassPc === 4; }), 'C6/9 is a 6/9 chord, C/E has E in the bass');
check(await page.evaluate(() => window.__cc.parseChord('Csus2') === null), 'Csus2 is reported as unreadable, not misread');

const gerFound = await page.evaluate(() => window.__cc.analyze('Ab7 Cm/G G7 Cm').matches.map((m) => m.ch?.id || m.id || m.change?.id));
check(JSON.stringify(gerFound).includes('german6'), 'the reference tip holds: Ab7 Cm/G G7 finds the German sixth (' + JSON.stringify(gerFound) + ')');

// Guitar: the plucked string is in tune across its range
const worstCents = await page.evaluate(() => { let worst = 0; for (const m of [40, 47, 52, 59, 64, 71, 76]) {
  const sr = 48000, x = window.__cc.renderString(sr, m, 0.5), f = 440 * 2 ** ((m - 69) / 12), P = sr / f, s = x.subarray(4800, 20000);
  const ac = (L) => { let c = 0; for (let i = 0; i < s.length - L; i++) c += s[i] * s[i + L]; return c; };
  let bl = 0, best = -1e9; for (let L = Math.floor(P * 0.95); L <= Math.ceil(P * 1.05); L++) { const c = ac(L); if (c > best) { best = c; bl = L; } }
  const a = ac(bl - 1), b = ac(bl), c = ac(bl + 1); worst = Math.max(worst, Math.abs(1200 * Math.log2(sr / (bl + 0.5 * (a - c) / (a - 2 * b + c)) / f))); } return worst; });
check(worstCents < 3, `guitar strings in tune (worst ${worstCents.toFixed(2)} cents)`);

// Voice grid for V7–I in C: the leading tone resolves 7̂→1̂ by half step
await page.click('.item[data-id="authentic"]');
const grid = await page.$$eval('#voices .vcell', (cs) => cs.map((c) => c.textContent + (c.classList.contains('half') ? '*' : '')));
check(grid.includes('1̂*') && grid.includes('3̂*'), 'V7–I voice grid shows 7̂→1̂ and 4̂→3̂ as half steps: ' + grid.join(' '));
// Each row is one voice: read across, it moves as taught (no row pairs notes that are not the same voice)
const rowsOf = (id) => page.evaluate((id) => {
  const ch = CHANGES.find((c) => c.id === id);
  const tonic = ch.mode === 'minor' ? 'A' : 'C';
  const vs = window.__cc.voicesFor(ch.chords, tonic);
  const deg = (v, m) => window.__cc.degreeOf(v.s.notes[v.s.pcs.indexOf(m % 12)], tonic).normalize('NFD').replace(/̂/g, '');
  return [0, 1, 2].map((r) => vs.map((v) => deg(v, [...v.upper].sort((a, b) => b - a)[r])).join('>')).join(' ');
}, id);
check(await rowsOf('authentic') === '4>3 2>1 7>1', 'authentic cadence voices: 4̂→3̂, 2̂→1̂, 7̂→1̂ (' + await rowsOf('authentic') + ')');
check(await rowsOf('plagal') === '4>3 1>1 6>5', 'plagal cadence voices: 4̂→3̂, 1̂ held, 6̂→5̂ (' + await rowsOf('plagal') + ')');
check(await rowsOf('neapolitan') === '♭6>5>5 4>4>♭3 ♭2>7>1', 'Neapolitan: ♭2̂ falls to 7̂ (' + await rowsOf('neapolitan') + ')');
await page.click('.item[data-id="plagal"]');
const halves = await page.$$eval('#voices .vcell.half', (cs) => cs.map((c) => c.textContent));
check(halves.length === 1 && halves[0] === '3̂', 'plagal: only 3̂ is colored (its own voice came from 4̂)');

// Sheet music (Pro): only with a key; the same voicing, one bar per chord, accidentals against the key signature
check(!(await page.isVisible('#voice-view')), 'Numbers | Notes switch hidden with No key');
await page.click('.item[data-id="truck-driver"]');
await page.selectOption('#key-select', '4');   // E major
await page.click('#voice-view [data-v="notes"]');
const staff = await page.evaluate(() => ({
  bars: document.querySelectorAll('#voices .staff .nchord').length,
  heads: [...document.querySelectorAll('#voices .staff .nchord')].map((g) => g.querySelectorAll('path').length),
  labels: [...document.querySelectorAll('#voices .staff .nlabel')].map((t) => t.textContent).join(' '),
}));
check(staff.bars === 3 && staff.labels === 'I VI7 = V7 II = I', 'Notes: one bar per chord, labelled (' + staff.labels + ')');
// E major has four sharps: I (three voices and the bass) needs no accidentals, C♯7 one (E♯), F♯ one (A♯); the F♯ chord
// is the textbook resolution of V7 (2̂ and 7̂ both to 1̂, 4̂ to 3̂), its doubled root one head in unison
check(staff.heads.join(',') === '4,5,4', 'Notes: accidentals only where the key signature does not cover them (' + staff.heads.join(',') + ')');
await page.click('#play');
await page.waitForTimeout(300);
check(await page.$('#voices .staff .nchord.playing') !== null, 'Hear it lights the bar being played');
await page.click('#play');
await page.waitForTimeout(2800);   // let the audio close before the playback checks below watch for it
await page.click('#voice-view [data-v="numbers"]');
check((await page.$$('#voices .vgrid')).length > 0, 'Numbers switches back to the degree grid');
await page.selectOption('#key-select', '-1');

// Key picker
await page.click('.item[data-id="ii-v-i"]');
check(await page.$$eval('#prog .sym', (x) => x.length) === 0, 'letter names hidden with No key');
await page.selectOption('#key-select', '0');
check((await page.$$eval('#prog .sym', (x) => x.map((e) => e.textContent))).join(' ') === 'Dm7 G7 Cmaj7', 'C major: Dm7 G7 Cmaj7');
await page.selectOption('#key-select', '3');
check((await page.$$eval('#prog .sym', (x) => x.map((e) => e.textContent))).join(' ') === 'Fm7 B♭7 E♭maj7', 'E♭ major: Fm7 B♭7 E♭maj7');
await page.selectOption('#key-select', '-1');

// Playback and Compare (every AudioContext the page makes is watched, to check it gets closed)
await page.evaluate(() => {
  window.__acs = [];
  const A = window.AudioContext;
  window.AudioContext = class extends A { constructor(...x) { super(...x); window.__acs.push(this); } };
});
await page.click('#play');
await page.waitForTimeout(400);
check(await page.$('#prog .chord.playing') !== null && await page.$('#voices .playing') !== null, 'Hear it lights the chord and its voice column');
await page.click('#play');
await page.click('.item[data-id="tritone"]');
await page.click('#compare');
await page.waitForTimeout(400);
check(/^Plain: ii7–V7–Imaj7/.test(await page.textContent('#now')), 'Compare plays the plain version first, labelled');
await page.waitForTimeout(4200);
check(/^The change/.test(await page.textContent('#now')) && await page.$('#prog .chord.playing') !== null, 'then the change itself, lit up');
await page.click('#compare');
await page.waitForTimeout(3000);
check(await page.evaluate(() => window.__acs.length > 0 && window.__acs.every((c) => c.state === 'closed')),
  'audio released after playback stops (no "localhost" on the lock screen)');
await page.click('#play');
await page.waitForTimeout(300);
const bg = await page.evaluate(() => {
  Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
  document.dispatchEvent(new Event('visibilitychange'));
  const r = { closed: window.__acs.every((c) => c.state === 'closed'), button: document.querySelector('#play').textContent };
  delete document.hidden;
  return r;
});
check(bg.closed && /Hear it/.test(bg.button), 'locking the phone or leaving the app stops the sound and releases audio');

// Glossary
const firstTerm = await page.$('#view-changes .term');
check(!!firstTerm, 'terms in the text are tappable');
await firstTerm.click();
check(await page.isVisible('#term-card') && (await page.textContent('#term-card b')).length > 3, 'tapping a term shows its definition');
await page.mouse.click(5, 5);
check(!(await page.isVisible('#term-card')), 'tapping elsewhere closes it');
const termCounts = await page.$$eval('#view-changes .term', (ts) => { const c = {}; ts.forEach((t) => (c[t.dataset.term] = (c[t.dataset.term] || 0) + 1)); return Math.max(...Object.values(c)); });
check(termCounts === 1, 'each term is linked once per page');

// Quiz
await page.click('.tab[data-view="quiz"]');
check(await page.isVisible('#view-quiz') && (await page.$$('#quiz-choices .choice')).length === 4, 'Quiz shows four choices');
const names = await page.$$eval('#quiz-choices .choice', (b) => b.map((x) => x.textContent));
check(new Set(names).size === 4, 'the four choices are different');
await page.click('#quiz-play');
await page.waitForTimeout(300);
const answer = await page.evaluate(() => document.querySelector('#quiz-choices .choice') && null);
await page.click('#quiz-choices .choice');
check(await page.isVisible('#quiz-feedback') && (await page.$$('#quiz-choices .right')).length === 1, 'answering shows the right answer and feedback');
check(/of 1 right/.test(await page.textContent('#quiz-score')), 'score counts the question');
await page.click('#quiz-next');
check(!(await page.isVisible('#quiz-feedback')), 'Next asks a new question');
await page.click('#quiz-play'); // stop

// Analyzer
await page.click('.tab[data-view="analyze"]');
const an = (text, key) => page.evaluate(([t, k]) => { const r = window.__cc.analyze(t, k); return { key: r.key && `${r.key.name} ${r.key.mode}`, romans: (r.romans || []).join(' '), ids: r.matches.map((m) => m.ch.id), unknown: r.unknown }; }, [text, key]);
let r = await an('Dm7 G7 Cmaj7');
check(r.key === 'C major' && r.romans === 'ii7 V7 Imaj7' && r.ids.includes('ii-v-i'), 'Dm7 G7 Cmaj7: C major, ii7 V7 Imaj7, finds ii–V–I');
r = await an('Am7 D7 Gmaj7 Cmaj7 F#m7b5 B7 Em');
check(r.key === 'E minor' && r.romans === 'iv7 ♭VII7 ♭IIImaj7 ♭VImaj7 ii⌀7 V7 i' && r.ids.includes('minor-ii-v-i') && !r.ids.includes('aug-dominant') && !r.ids.includes('sus-dominant'), 'Autumn Leaves: E minor, finds the minor ii–V–i, no false 7♯5/sus matches');
for (const [text, key] of [['Am F C G', 'A minor'], ['Cm Ab Bb Cm', 'C minor'], ['C D/F# G', 'G major'], ['E7 A7 D7 G7 C', 'C major'], ['C Cmaj7 C7 F', 'C major']]) {
  r = await an(text);
  check(r.key === key, `${text}: ${key} (got ${r.key})`);
}
r = await an('C F C G7 C');
check(!r.ids.includes('cadential64'), 'I–V7–I in root position is not a cadential six-four (inversions must match)');
r = await an('C/G G7 C');
check(r.romans === 'I⁶₄ V7 I' && r.ids.includes('cadential64'), 'C/G G7 C: I⁶₄ figure from the slash bass, cadential six-four found');
r = await an('Cm Ab7 G7 Cm');
check(!r.ids.includes('italian6') && !r.ids.includes('french6'), 'A♭7–G7 is not read as an Italian or French sixth');
r = await an('Cmaj7 C°7 Cmaj7');
check(r.ids.includes('ct-dim'), 'C°7 between Cmaj7s: common-tone diminished (any spelling of the °7)');
r = await an('C Cmaj7 C7 F');
check(r.ids.includes('major-cliche-down'), 'C Cmaj7 C7 F: descending line cliché');
r = await an('Am G F E7');
check(r.key === 'A minor' && r.ids.includes('andalusian'), 'Am G F E7: A minor, Andalusian cadence');
r = await an('Cmaj7 Ebmaj7 Abmaj7 Dbmaj7 Cmaj7');
check(r.key === 'C major' && r.romans === 'Imaj7 ♭IIImaj7 ♭VImaj7 ♭IImaj7 Imaj7' && r.ids.includes('dameron'), 'Lady Bird ending: Tadd Dameron turnaround');
r = await an('C7 F7 C7 C7 F7 F7 C7 C7 G7 F7 C7 G7');
check(r.key === 'C major' && r.ids.includes('blues-turnaround'), '12-bar in C: finds the blues turnaround');
r = await an('Bbmaj7 Gm7 Cm7 F7 xyz');
check(r.key === 'B♭ major' && r.romans === 'Imaj7 vi7 ii7 V7' && r.unknown[0] === 'xyz', 'B♭ turnaround read with ♭ input; unknown token reported');
await page.fill('#an-input', 'Dm7 G7 Cmaj7');
check((await page.textContent('#an-key-line')) === 'In C major' && (await page.$$('#an-matches .an-match')).length >= 1, 'Analyzer screen shows the key and matches');
await page.click('#an-matches .an-match');
check(await page.isVisible('#view-changes'), 'a match opens its change');
check(!page.errors.length, 'no page errors' + (page.errors.length ? ': ' + page.errors.join(' | ') : ''));

console.log('Free version (?free)');
const free = await open('?free');
const freeIds = await free.$$eval('.item', (bs) => bs.map((b) => b.dataset.id));
const proIds = await free.evaluate(() => CHANGES.filter((c) => ['sub', 'borrowed', 'chromatic', 'mediant', 'line', 'modulation'].includes(c.cat)).map((c) => c.id));
check(freeIds.length + proIds.length === total && !freeIds.some((i) => proIds.includes(i)), `free shows ${freeIds.length} core changes, hides ${proIds.length} Pro ones`);
check((await free.$$('.upgrade')).length === 1 && (await free.textContent('.upgrade')).startsWith(`${proIds.length} more changes in Pro`), 'one upgrade row with the count');
await free.fill('#search', 'tritone');
check(/more in Pro match/.test(await free.textContent('.upgrade')), 'search says how many Pro changes match');
await free.fill('#search', '');
check(!(await free.isVisible('.tab[data-view="quiz"]')) && !(await free.isVisible('.tab[data-view="analyze"]')) && (await free.$$('.pro-mark')).length === 0,
  'free: Quiz and Analyze hidden, no PRO tags');
check(/Quiz and the Analyzer/.test(await free.textContent('.upgrade')), 'the upgrade row names the Pro features');
await free.click('.item[data-id="authentic"]');
await free.selectOption('#key-select', '0');
check(!(await free.isVisible('#voice-view')) && (await free.$$('#voices .staff')).length === 0, 'free: no Numbers | Notes switch, no staff shown');
check(await free.evaluate(() => document.querySelector('#d-play').hidden), 'free: Play it yourself is hidden (Pro)');
await free.selectOption('#key-select', '-1');
await free.click('.upgrade');
check((await free.textContent('#pro-count')) === String(proIds.length), 'Pro sheet states the exact count');
await free.click('#pro-later');
await free.click('.upgrade');
await free.click('#pro-buy');
check(await free.isVisible('#pro-owned') && (await free.$$('.item')).length === total, 'unlocking (browser preview) shows Pro is unlocked and every change');
check(!free.errors.length, 'no page errors' + (free.errors.length ? ': ' + free.errors.join(' | ') : ''));

console.log('Simulated iPhone');
// Capacitor present, StoreKit answers through a stand-in bridge.
const sim = await open('', () => {
  window.Capacitor = { isNativePlatform: () => true };
  window.__owned = false;
  window.ChordStore = { price: '$4.99', async buy(onStep) { onStep('found'); window.__owned = true; window.setPro(true); return { pro: true }; }, async restore() { window.setPro(window.__owned); return { pro: window.__owned }; } };
});
check((await sim.$$('.item')).length === freeIds.length, 'app starts free until StoreKit says otherwise');
await sim.click('#get-pro');
check((await sim.textContent('#pro-buy')) === 'Unlock Pro · $4.99', 'buy button shows the App Store price');
await sim.click('#pro-buy');
check(await sim.isVisible('#pro-owned') && (await sim.$$('.item')).length === total, 'buying unlocks Pro');
await sim.reload();
check((await sim.$$('.item')).length === total, 'Pro remembered after a relaunch (until StoreKit answers)');
await sim.evaluate(() => window.setPro(false));
check((await sim.$$('.item')).length === freeIds.length, 'losing Pro (refund) hides Pro changes again');

console.log('Phone layout');
await page.setViewportSize({ width: 390, height: 844 });
await page.reload();
check(await page.isVisible('#list') && !(await page.isVisible('#detail')), 'phone: list first');
await page.click('.item[data-id="tritone"]');
check(await page.isVisible('#detail') && await page.isVisible('#back'), 'phone: detail opens with back button');
const playBox = await page.locator('#play').boundingBox();
check(playBox && playBox.y + playBox.height <= 844 && playBox.height >= 40, 'phone: Hear it pinned in thumb reach');
await page.selectOption('#key-select', '0');
const spill = await page.evaluate(() => {
  const bad = [];
  for (const ch of CHANGES) {
    window.__cc.select(ch.id, false);
    document.querySelectorAll('#prog .chord').forEach((c) => {
      const o = c.getBoundingClientRect(), i = c.querySelector('.chord-in').getBoundingClientRect();
      if (i.bottom > o.bottom + 0.5 || i.top < o.top - 0.5) bad.push(ch.id);
    });
  }
  return bad;
});
check(spill.length === 0, 'phone: chord text stays inside its card' + (spill.length ? ' (' + spill.slice(0, 5).join(', ') + ')' : ''));
const crowded = await page.evaluate(() => {
  const bad = [];
  for (const ch of CHANGES) {
    window.__cc.select(ch.id, false);
    const box = document.querySelector('#voices');
    if (box.scrollWidth > box.clientWidth + 1) bad.push(ch.id + ' voices scroll');
    document.querySelectorAll('#prog .rn').forEach((r) => { if (r.scrollWidth > r.clientWidth + 1) bad.push(ch.id + ' label ' + r.textContent); });
    if (document.querySelectorAll('#voices .vhead').length !== ch.chords.length) bad.push(ch.id + ' missing columns');
  }
  return bad;
});
const wideStaff = await page.evaluate(() => {
  const bad = [];
  window.__cc.state.voiceView = 'notes';
  for (const k of [6, 1, 11]) {   // F♯ major, D♭ major, B major (and C♯, F♯, B minor)
    window.__cc.state.keyIdx = k;
    for (const ch of CHANGES) {
      window.__cc.select(ch.id, false);
      const box = document.querySelector('#voices');
      const svgs = box.querySelectorAll('svg.staff');
      if (!svgs.length) { bad.push(ch.id + ' no staff'); continue; }
      if ([...svgs].some((s) => s.getBoundingClientRect().width > box.clientWidth + 1)) bad.push(ch.id + ' in key ' + k);
      if (box.querySelectorAll('.nchord').length !== ch.chords.length) bad.push(ch.id + ' missing bars');
    }
  }
  window.__cc.state.voiceView = 'numbers'; window.__cc.state.keyIdx = 0;
  return bad;
});
check(wideStaff.length === 0, 'phone: sheet music wraps to the screen in sharp and flat keys' + (wideStaff.length ? ' (' + wideStaff.slice(0, 5).join(', ') + ')' : ''));
check(crowded.length === 0, 'phone: every voice grid wraps instead of scrolling, and no chord label overflows' + (crowded.length ? ' (' + crowded.slice(0, 5).join(', ') + ')' : ''));
const widest = await page.evaluate(() => {
  let worst = 0;
  for (const ch of CHANGES) { window.__cc.select(ch.id, false); worst = Math.max(worst, document.documentElement.scrollWidth); }
  return worst;
});
check(widest <= 390, 'phone: no change overflows the screen with keys shown (voice grids scroll inside their box)');
await page.goBack();
check(await page.isVisible('#list') && !(await page.isVisible('#detail')), 'phone: back gesture returns to the list');
await page.click('.tab[data-view="analyze"]');
check(await page.isVisible('#view-analyze') && await page.isVisible('#back'), 'phone: Analyze opens full screen');
await page.goBack();
check(await page.isVisible('#list'), 'phone: back returns to the list');

check(!page.errors.length && !sim.errors.length, 'no page errors' + ([...page.errors, ...sim.errors].length ? ': ' + [...page.errors, ...sim.errors].join(' | ') : ''));
await browser.close();
server.close();
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed');
process.exit(failed ? 1 : 0);
