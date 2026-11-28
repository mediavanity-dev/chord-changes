// Chord Changes: the browser for the catalogue in changes.js.
// Theory first: scale degrees and sources are always shown; letter names appear only when "Show in a key" is on.

(() => {
  // ── Chord qualities: each tone is [letter steps above the root, semitones above the root]
  const QUALITIES = {
    '':     { name: 'major', sym: '', tones: [[0, 0], [2, 4], [4, 7]] },
    m:      { name: 'minor', sym: 'm', tones: [[0, 0], [2, 3], [4, 7]] },
    dim:    { name: 'diminished', sym: '°', tones: [[0, 0], [2, 3], [4, 6]] },
    aug:    { name: 'augmented', sym: '+', tones: [[0, 0], [2, 4], [4, 8]] },
    '6':    { name: 'major 6', sym: '6', tones: [[0, 0], [2, 4], [4, 7], [5, 9]] },
    m6:     { name: 'minor 6', sym: 'm6', tones: [[0, 0], [2, 3], [4, 7], [5, 9]] },
    '7':    { name: 'dominant 7', sym: '7', tones: [[0, 0], [2, 4], [4, 7], [6, 10]] },
    maj7:   { name: 'major 7', sym: 'maj7', tones: [[0, 0], [2, 4], [4, 7], [6, 11]] },
    m7:     { name: 'minor 7', sym: 'm7', tones: [[0, 0], [2, 3], [4, 7], [6, 10]] },
    mMaj7:  { name: 'minor-major 7', sym: 'm(maj7)', tones: [[0, 0], [2, 3], [4, 7], [6, 11]] },
    m7b5:   { name: 'half-diminished', sym: 'm7♭5', tones: [[0, 0], [2, 3], [4, 6], [6, 10]] },
    dim7:   { name: 'diminished 7', sym: '°7', tones: [[0, 0], [2, 3], [4, 6], [6, 9]] },
    '7sus4':{ name: 'dominant 7 sus4', sym: '7sus4', tones: [[0, 0], [3, 5], [4, 7], [6, 10]] },
    '7b9':  { name: 'dominant 7♭9', sym: '7♭9', tones: [[0, 0], [2, 4], [4, 7], [6, 10], [1, 13]] },
    '7#5':  { name: 'augmented 7', sym: '7♯5', tones: [[0, 0], [2, 4], [4, 8], [6, 10]] },
    It6:    { name: 'Italian +6', sym: ' It+6', tones: [[0, 0], [2, 4], [5, 10]] },
    Ger6:   { name: 'German +6', sym: ' Ger+6', tones: [[0, 0], [2, 4], [4, 7], [5, 10]] },
    Fr6:    { name: 'French +6', sym: ' Fr+6', tones: [[0, 0], [2, 4], [3, 6], [5, 10]] },
  };
  const FUNCTIONS = { T: 'tonic', PD: 'pre-dominant', D: 'dominant', C: 'color' };
  const MOTION = ['same root', '↑ half step', '↑ whole step', '↑ minor 3rd', '↑ major 3rd', '↓ 5th',
    'tritone', '↑ 5th', '↓ major 3rd', '↓ minor 3rd', '↓ whole step', '↓ half step'];

  // ── Spelling
  const LETTERS = 'CDEFGAB';
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const ACC = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
  const MAJOR_KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const MINOR_KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];

  const parseNote = (s) => {
    const l = LETTERS.indexOf(s[0]);
    const acc = (s.match(/♯/g) || []).length - (s.match(/♭/g) || []).length;
    return { l, pc: (NATURAL[l] + acc + 12) % 12 };
  };
  const noteName = (l, pc) => {
    const acc = ((pc - NATURAL[l]) % 12 + 18) % 12 - 6;
    return LETTERS[l] + (ACC[acc] ?? '?');
  };

  // Spell one chord in a key. Returns { root, symbol, notes: [names], pcs: [pitch classes], bassPc }
  function spell(chord, tonicName) {
    const t = parseNote(tonicName);
    const m = chord.deg.match(/^([b#]*)(\d)$/);
    const acc = [...m[1]].reduce((a, ch) => a + (ch === '#' ? 1 : -1), 0);
    const n = +m[2] - 1;
    const rl = (t.l + n) % 7;
    const rpc = (t.pc + NATURAL[n] + acc + 12) % 12;
    const q = QUALITIES[chord.q];
    // Diminished sevenths are symmetrical, so double accidentals in them are respelled to the simpler enharmonic
    // (as jazz charts write them); any chord with a triple accidental is respelled too.
    const limit = chord.q === 'dim7' ? 1 : 2;
    const tones = q.tones.map(([steps, semis]) => {
      const pc = (rpc + semis) % 12;
      let l = (rl + steps) % 7;
      const accOf = (l) => ((pc - NATURAL[l]) % 12 + 18) % 12 - 6;
      if (Math.abs(accOf(l)) > limit) l = (l + (accOf(l) > 0 ? 1 : 6)) % 7;
      return { pc, name: noteName(l, pc) };
    });
    const root = tones[0].name;
    const bass = chord.bass != null ? tones[chord.bass] : tones[0];
    return {
      root, rootPc: rpc,
      symbol: root + q.sym + (chord.bass != null ? '/' + bass.name : ''),
      notes: tones.map((x) => x.name),
      pcs: tones.map((x) => x.pc),
      bassPc: bass.pc,
    };
  }

  // ── State (per-viewer conveniences only)
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('chordchanges') || '{}'); } catch { return {}; } },
    set(v) { try { localStorage.setItem('chordchanges', JSON.stringify(v)); } catch {} },
  };
  const saved = store.get();
  const state = {
    id: CHANGES.some((x) => x.id === saved.id) ? saved.id : CHANGES[0].id,
    showKey: !!saved.showKey,
    key: Number.isInteger(saved.key) ? saved.key : 0,
    query: '',
  };
  const persist = () => store.set({ id: state.id, showKey: state.showKey, key: state.key });

  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const current = () => CHANGES.find((x) => x.id === state.id);
  const tonicFor = (ch) => (ch.mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS)[state.key];

  // ── List
  function renderList() {
    const list = $('#list');
    list.textContent = '';
    const q = state.query.trim().toLowerCase();
    const match = (ch) => !q || [ch.name, ch.aka, ch.summary, ...ch.chords.map((c) => c.rn)].join(' ').toLowerCase().includes(q);
    let shown = 0;
    for (const cat of CATEGORIES) {
      const items = CHANGES.filter((ch) => ch.cat === cat.id && match(ch));
      if (!items.length) continue;
      list.append(el('h2', 'cat', cat.name));
      for (const ch of items) {
        const b = el('button', 'item' + (ch.id === state.id ? ' on' : ''));
        b.dataset.id = ch.id;
        b.append(el('span', 'item-name', ch.name), el('span', 'item-aka', ch.aka));
        b.addEventListener('click', () => select(ch.id, true));
        list.append(b);
        shown++;
      }
    }
    if (!shown) list.append(el('p', 'empty', 'No changes match.'));
  }

  // ── Detail
  function renderDetail() {
    const ch = current();
    const cat = CATEGORIES.find((c) => c.id === ch.cat);
    const tonic = tonicFor(ch);
    const spelled = ch.chords.map((c) => spell(c, tonic));

    $('#d-cat').textContent = cat.name;
    $('#d-name').textContent = ch.name;
    $('#d-aka').textContent = ch.aka;
    $('#d-summary').textContent = ch.summary;
    $('#d-why').textContent = ch.why;
    document.title = ch.name + ' · Chord Changes';

    // Key controls
    $('#key-toggle').setAttribute('aria-pressed', state.showKey);
    $('#key-toggle').textContent = state.showKey ? 'Hide key' : 'Show in a key';
    const sel = $('#key-select');
    sel.hidden = !state.showKey;
    sel.textContent = '';
    (ch.mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS).forEach((k, i) => {
      const o = el('option', null, k + (ch.mode === 'minor' ? ' minor' : ' major'));
      o.value = i; if (i === state.key) o.selected = true; sel.append(o);
    });

    // Progression
    const prog = $('#prog');
    prog.textContent = '';
    ch.chords.forEach((c, i) => {
      if (i > 0) {
        const diff = (spelled[i].rootPc - spelled[i - 1].rootPc + 12) % 12;
        prog.append(el('span', 'motion', MOTION[diff]));
      }
      const b = el('button', 'chord');
      b.dataset.i = i;
      b.title = 'Play this chord';
      b.append(el('span', 'rn', c.rn));
      b.append(el('span', 'quality', QUALITIES[c.q].name));
      if (state.showKey) {
        b.append(el('span', 'sym', spelled[i].symbol));
        b.append(el('span', 'notes', spelled[i].notes.join(' ')));
      }
      const meta = el('span', 'fn fn-' + c.fn, FUNCTIONS[c.fn]);
      b.append(meta);
      if (c.bars && c.bars !== 1) b.append(el('span', 'bars', c.bars < 1 ? '½ bar' : c.bars + ' bars'));
      b.addEventListener('click', () => play(ch, [i]));
      prog.append(b);
    });

    // Sources
    const src = $('#sources');
    src.textContent = '';
    const seen = new Set();
    ch.chords.forEach((c, i) => {
      const k = c.rn + '|' + c.src;
      if (seen.has(k)) return;
      seen.add(k);
      const row = el('li', 'src');
      row.append(el('span', 'src-rn', c.rn));
      const body = el('span', 'src-body');
      body.append(el('span', null, c.src));
      if (state.showKey) body.append(el('span', 'src-key', spelled[i].symbol + ' · ' + spelled[i].notes.join(' ')));
      row.append(body);
      src.append(row);
    });

    $('#d-heard').hidden = !ch.heard;
    $('#d-heard-text').textContent = ch.heard || '';
  }

  function select(id, openDetail) {
    stop();
    state.id = id;
    persist();
    document.querySelectorAll('.item').forEach((b) => b.classList.toggle('on', b.dataset.id === id));
    renderDetail();
    if (openDetail) {
      $('#detail').scrollTop = 0;
      if (isPhone() && !document.body.classList.contains('detail-open')) {
        listScroll = window.scrollY;
        history.pushState({ detail: true }, ''); // so the phone's back gesture returns to the list
        document.body.classList.add('detail-open');
        window.scrollTo(0, 0);
      }
    }
  }
  const isPhone = () => window.matchMedia('(max-width: 760px)').matches;
  let listScroll = 0;
  function closeDetail() {
    stop();
    document.body.classList.remove('detail-open');
    window.scrollTo(0, listScroll);
  }
  window.addEventListener('popstate', () => { if (document.body.classList.contains('detail-open')) closeDetail(); });

  // ── Audio: a soft electric-piano-ish synth with smooth voice leading
  let ctx = null, timers = [], voices = [];
  function audio() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function voice(pcs, bassPc, prev) {
    // Upper voices: chord tones (root dropped when there are 4+ tones and the root is in the bass),
    // in close position between E3 and A4, choosing the inversion nearest the previous voicing.
    let tones = [...pcs];
    if (tones.length >= 4 && tones[0] === bassPc) tones = tones.slice(1);
    const options = [];
    for (let k = 0; k < tones.length; k++) {
      const order = tones.slice(k).concat(tones.slice(0, k));
      for (const start of [52, 55, 58]) {
        const out = [];
        let last = start - 1;
        for (const pc of order) { let m = last + 1; while (m % 12 !== pc) m++; out.push(m); last = m; }
        options.push(out);
      }
    }
    const score = (v) => prev
      ? v.reduce((s, m) => s + Math.min(...prev.map((p) => Math.abs(p - m))), 0)
      : Math.abs(v.reduce((a, b) => a + b, 0) / v.length - 62);
    options.sort((a, b) => score(a) - score(b));
    let bass = 36 + ((bassPc - 0 + 12) % 12); if (bass > 45) bass -= 12;
    return { bass, upper: options[0] };
  }
  function note(midi, t, dur, gainVal) {
    const a = audio();
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = a.createGain();
    const lp = a.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 2200;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gainVal, t + 0.02);
    g.gain.exponentialRampToValueAtTime(gainVal * 0.35, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.25);
    for (const [type, mult, lvl] of [['triangle', 1, 1], ['sine', 2, 0.25]]) {
      const o = a.createOscillator(); const og = a.createGain();
      o.type = type; o.frequency.value = f * mult; og.gain.value = lvl;
      o.connect(og).connect(lp); o.start(t); o.stop(t + dur + 0.3);
      voices.push(o);
    }
    lp.connect(g).connect(a.destination);
  }
  function stop() {
    timers.forEach(clearTimeout); timers = [];
    voices.forEach((o) => { try { o.stop(); } catch {} }); voices = [];
    document.querySelectorAll('.chord.playing').forEach((b) => b.classList.remove('playing'));
    $('#play').textContent = '▶ Hear it';
    $('#play').dataset.playing = '';
  }
  function play(ch, only) {
    stop();
    const a = audio();
    const tonic = tonicFor(ch);
    const idx = only || ch.chords.map((_, i) => i);
    const beat = ch.chords.length > 8 ? 0.75 : 1.05;
    let t = a.currentTime + 0.05, prev = null, ms = 50;
    for (const i of idx) {
      const c = ch.chords[i];
      const s = spell(c, tonic);
      const v = voice(s.pcs, s.bassPc, prev); prev = v.upper;
      const dur = beat * (only ? 1.4 : (c.bars || 1));
      note(v.bass, t, dur, 0.16);
      v.upper.forEach((m) => note(m, t, dur, 0.09));
      timers.push(setTimeout(() => {
        document.querySelectorAll('.chord.playing').forEach((b) => b.classList.remove('playing'));
        document.querySelector(`.chord[data-i="${i}"]`)?.classList.add('playing');
      }, ms));
      t += dur; ms += dur * 1000;
    }
    timers.push(setTimeout(stop, ms + 300));
    if (!only) { $('#play').textContent = '■ Stop'; $('#play').dataset.playing = '1'; }
  }

  // ── Wiring
  $('#search').addEventListener('input', (e) => { state.query = e.target.value; renderList(); });
  $('#key-toggle').addEventListener('click', () => { state.showKey = !state.showKey; persist(); renderDetail(); });
  $('#key-select').addEventListener('change', (e) => { state.key = +e.target.value; persist(); renderDetail(); });
  $('#play').addEventListener('click', () => ($('#play').dataset.playing ? stop() : play(current())));
  $('#back').addEventListener('click', () => (history.state?.detail ? history.back() : closeDetail()));
  document.addEventListener('keydown', (e) => {
    if (e.target.matches('input, select')) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...document.querySelectorAll('.item')];
      const i = items.findIndex((b) => b.dataset.id === state.id);
      const next = items[i + (e.key === 'ArrowDown' ? 1 : -1)];
      if (next) { e.preventDefault(); select(next.dataset.id, false); next.scrollIntoView({ block: 'nearest' }); }
    } else if (e.key === ' ') { e.preventDefault(); $('#play').click(); }
  });

  renderList();
  renderDetail();

  // For the smoke test
  window.__cc = { spell, QUALITIES, MAJOR_KEYS, MINOR_KEYS, select };
})();
