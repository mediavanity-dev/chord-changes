// Guitar shapes for a change (Pro): one playable, common shape per chord, chosen so the hand moves as little as
// possible from chord to chord. Adapted from Guitar Progressions' voicing search and planner.
//
// Shapes.plan(chords) takes [{ rootPc, pcs, bassPc }] (as spell() in app.js returns them) and gives
// [{ frets: [low E .. high E, null = not played], fingers: [...], midi: [...] }].
// Rules for a shape: standard tuning, the chord's bass on the lowest string played (string 6, 5 or 4), every chord tone
// present (the perfect 5th may be left out of a chord with four or more notes), nothing else, a reach of four frets,
// at most four fingers (a barre counts as one), at most one string skipped inside the shape, and open strings only in
// open position (every fretted note at fret 4 or below).
(() => {
  const OPEN = [40, 45, 50, 55, 59, 64];

  // The barre: one finger flat across two or more strings at the lowest fret, over the run with the most notes there.
  function barreOf(fr) {
    const f = fr.filter((x) => x > 0); if (f.length < 2) return null;
    const mn = Math.min(...f); let best = null, lo = -1, hi = -1, c = 0;
    for (let i = 0; i <= 6; i++) {
      const x = i < 6 ? fr[i] : null;
      if (x !== null && x >= mn) { if (x === mn) { if (lo < 0) lo = i; hi = i; c++; } continue; }
      if (c >= 2 && (!best || c > best.c)) best = { lo, hi, c, fret: mn };
      lo = -1; hi = -1; c = 0;
    }
    return best;
  }
  // A second flat finger, only when a shape would otherwise need five (as in C9, x32333).
  function partial(fr) {
    const mn = Math.min(...fr.filter((x) => x > 0)); let best = null;
    for (let i = 0; i < 5; i++) {
      if (!(fr[i] > mn) || (i && fr[i - 1] === fr[i])) continue;
      let j = i; while (j < 5 && fr[j + 1] === fr[i]) j++;
      const t = j < 5 ? fr[j + 1] : null;
      if (j > i && (t === null || t > fr[i]) && (!best || j - i > best.hi - best.lo)) best = { lo: i, hi: j, c: j - i + 1 };
    }
    return best;
  }
  function fingerCount(fr) {
    const n = fr.filter((x) => x > 0).length, b = barreOf(fr), k = b ? n - b.c + 1 : n;
    if (k <= 4) return k;
    const p = partial(fr); return p ? k - p.c + 1 : k;
  }
  // A finger (1 to 4) for each string; 0 open, null not played. Fingers rise with the frets, then from low string to high.
  function fingering(fr) {
    const notes = fr.flatMap((f, i) => (f > 0 ? [{ f, s: [i] }] : [])).sort((a, b) => a.f - b.f || a.s[0] - b.s[0]);
    if (!notes.length) return fr.map((f) => (f === null ? null : 0));
    const mn = notes[0].f, mx = notes.at(-1).f, b = barreOf(fr); let best = null;
    const attempt = (units, extra) => {
      if (units.length > 4) {
        const p = partial(fr); if (!p) return;
        const inP = (u) => u.s.length === 1 && u.s[0] >= p.lo && u.s[0] <= p.hi;
        units = [...units.filter((u) => !inP(u)), { f: fr[p.lo], s: units.filter(inP).map((u) => u.s[0]) }].sort((x, y) => x.f - y.f || x.s[0] - y.s[0]);
      }
      const n = units.length; if (n > 4) return;
      for (let m = 1; m < 16; m++) {
        const fs = [1, 2, 3, 4].filter((x) => (m >> (x - 1)) & 1); if (fs.length !== n) continue;
        let c = extra;
        units.forEach((u, i) => { c += Math.abs(fs[i] - 1 - (u.f - mn)) - fs[i] * 0.01; if (u.s.length > 1 && fs[i] % 2 === 0) c += 3; });
        if (!best || c < best.c) best = { c, units, fs };
      }
    };
    attempt(notes, 0);
    if (b) {
      const on = []; for (let i = b.lo; i <= b.hi; i++) if (fr[i] === mn) on.push(i);
      const units = [{ f: mn, s: on }, ...notes.filter((n) => !(n.f === mn && on.includes(n.s[0])))].sort((x, y) => x.f - y.f || x.s[0] - y.s[0]);
      attempt(units, (fr.some((f, i) => f === 0 && i > b.hi) ? 20 : 0) + (b.c === 2 && b.hi - b.lo > 1 && mx - mn === 1 ? 4 : 0));
    }
    const out = fr.map((f) => (f === null ? null : 0));
    if (best) best.units.forEach((u, i) => u.s.forEach((s) => (out[s] = best.fs[i])));
    return out;
  }

  const cache = new Map();
  // Every playable shape of one chord.
  function shapes({ rootPc, pcs, bassPc }) {
    const key = pcs.join() + '/' + bassPc;
    if (cache.has(key)) return cache.get(key);
    const allowed = new Set(pcs);
    const fifth = (rootPc + 7) % 12;
    const required = pcs.filter((pc) => !(pcs.length >= 4 && pc === fifth && pc !== bassPc));
    const out = [], fr = Array(6).fill(null);
    const leaf = () => {
      const ix = []; fr.forEach((x, i) => { if (x !== null) ix.push(i); });
      const n = ix.length; if (n < 3) return;
      const lo = ix[0], hi = ix[n - 1];
      if (lo > 2 || hi - lo + 1 - n > 1) return;
      if ((OPEN[lo] + fr[lo]) % 12 !== bassPc) return;
      const have = new Set(ix.map((i) => (OPEN[i] + fr[i]) % 12));
      if (!required.every((pc) => have.has(pc))) return;
      const fretted = fr.filter((x) => x > 0);
      const open = fr.includes(0);
      if (open && fretted.length && Math.max(...fretted) > 4) return;
      if (fingerCount(fr) > 4) return;
      const midi = ix.map((i) => OPEN[i] + fr[i]);
      out.push({ frets: fr.slice(), n, open, pos: fretted.length ? Math.min(...fretted) : 0, skip: hi - lo + 1 - n, midi, lo, hi,
        doubled: n - have.size });
    };
    const rec = (i, mn, mx) => {
      if (i === 6) return leaf();
      fr[i] = null; rec(i + 1, mn, mx);
      for (let f = 0; f <= 14; f++) {
        if (!allowed.has((OPEN[i] + f) % 12)) continue;
        const a = f > 0 ? Math.min(mn, f) : mn, b = f > 0 ? Math.max(mx, f) : mx;
        if (f > 0 && b - a > 3) continue;
        fr[i] = f; rec(i + 1, a, b);
      }
      fr[i] = null;
    };
    rec(0, 99, -1);
    cache.set(key, out);
    return out;
  }

  const centre = (v) => { const f = v.frets.filter((x) => x > 0); return f.length ? f.reduce((s, x) => s + x, 0) / f.length : 1.5; };
  // How common and comfortable one shape is on its own. Triads ring on five or six strings (open chords and barre
  // chords); chords of four or more notes take four or five strings with little doubling, as jazz grips do.
  function alone(v, size) {
    const fg = fingerCount(v.frets);
    let u = (size <= 3 ? Math.max(0, 5 - v.n) * 1.3 : Math.max(0, 4 - v.n) * 1.3 + Math.max(0, v.n - 5) * 0.4)
      + v.skip * 1.2 + Math.max(0, fg - 3) * 0.5 + centre(v) * 0.12;
    if (v.open && v.hi < 5) u += 0.8;                                              // an open chord rings to the top string
    if (v.open && Math.max(...v.frets.filter((x) => x !== null)) > 3) u += 0.7;      // open chords sit in the first three frets
    // The lowest fret on strings one finger can't cover together (split by an open string or a higher fret)
    const low = v.frets.filter((x) => x > 0); const mn = Math.min(...low);
    const atLow = v.frets.map((f, i) => (f === mn ? i : -1)).filter((i) => i >= 0);
    if (atLow.length > 1) {
      const b = barreOf(v.frets);
      if (!b || atLow.some((i) => i < b.lo || i > b.hi)) u += 3;
    }
    if (size >= 4) u += Math.max(0, v.doubled - 1) * 0.6;
    if (v.n === 6 && size <= 3 && !v.open && barreOf(v.frets)?.c === 6) u -= 0.4;   // the full barre chord is standard
    if (v.open) u -= 1.2;                                                          // open chords are the first ones learned
    if (v.frets.some((f, i) => f === null && i > v.lo && i < v.hi)) u += 0.3;
    return u;
  }
  // How far the hand moves between two shapes, and how smoothly the notes connect.
  function move(a, b) {
    const d = Math.abs(centre(a) - centre(b));
    let held = 0, vl = 0;
    for (let i = 0; i < 6; i++) if (a.frets[i] !== null && a.frets[i] === b.frets[i]) held++;
    for (const x of b.midi) vl += Math.min(...a.midi.map((y) => Math.abs(x - y)));
    return d * 1.4 + Math.max(0, d - 3) * 2 - held * 1.0 + (vl / b.midi.length) * 1.0 + Math.abs(a.lo - b.lo) * 0.3 + Math.abs(a.hi - b.hi) * 0.2;
  }

  function plan(chords) {
    const C = chords.map((ch) => shapes(ch).map((v) => ({ v, u: alone(v, ch.pcs.length) })).sort((a, b) => a.u - b.u).slice(0, 80));
    // A chord with no playable shape (none in the catalog, but kept safe) splits the plan around it.
    const gap = C.findIndex((c) => !c.length);
    if (gap >= 0) return [...(gap ? plan(chords.slice(0, gap)) : []), null, ...(gap < chords.length - 1 ? plan(chords.slice(gap + 1)) : [])];
    let prev = C[0].map((c) => c.u); const back = [];
    for (let i = 1; i < C.length; i++) {
      const bk = [];
      prev = C[i].map((c) => {
        let best = Infinity, bi = 0;
        C[i - 1].forEach((p, k) => { const x = prev[k] + move(p.v, c.v); if (x < best) { best = x; bi = k; } });
        bk.push(bi); return best + c.u;
      });
      back.push(bk);
    }
    let j = prev.indexOf(Math.min(...prev)); const out = [];
    for (let i = C.length - 1; i >= 0; i--) { const v = C[i][j].v; out[i] = { frets: v.frets, fingers: fingering(v.frets), midi: v.midi }; if (i) j = back[i - 1][j]; }
    return out;
  }

  window.Shapes = { plan, shapes, fingering, barreOf };
})();
