// Chord Changes: the browser for the catalogue in changes.js, plus Quiz and Analyzer.
// Theory first: scale degrees and sources are always shown; letter names appear only when a key is chosen.
//
// Free and Pro: the core categories are free; PRO_CATEGORIES, the Quiz and the Analyzer need Pro.
// Pro items are hidden in the free version (never listed with a lock); one quiet row says how many more there are.
// In a plain browser everything is on (?free previews the free version); only the native app asks StoreKit.

(() => {
  // ── Chord qualities: each tone is [letter steps above the root, semitones above the root]
  const QUALITIES = {
    '':     { name: 'major', sym: '', rn: '', fam: 'maj', tones: [[0, 0], [2, 4], [4, 7]] },
    m:      { name: 'minor', sym: 'm', rn: '', fam: 'min', tones: [[0, 0], [2, 3], [4, 7]] },
    dim:    { name: 'diminished', sym: '°', rn: '°', fam: 'dim', tones: [[0, 0], [2, 3], [4, 6]] },
    aug:    { name: 'augmented', sym: '+', rn: '+', fam: 'aug', tones: [[0, 0], [2, 4], [4, 8]] },
    '6':    { name: 'major 6', sym: '6', rn: '6', fam: 'maj', tones: [[0, 0], [2, 4], [4, 7], [5, 9]] },
    m6:     { name: 'minor 6', sym: 'm6', rn: '6', fam: 'min', tones: [[0, 0], [2, 3], [4, 7], [5, 9]] },
    '7':    { name: 'dominant 7', sym: '7', rn: '7', fam: 'dom', tones: [[0, 0], [2, 4], [4, 7], [6, 10]] },
    maj7:   { name: 'major 7', sym: 'maj7', rn: 'maj7', fam: 'maj', tones: [[0, 0], [2, 4], [4, 7], [6, 11]] },
    m7:     { name: 'minor 7', sym: 'm7', rn: '7', fam: 'min', tones: [[0, 0], [2, 3], [4, 7], [6, 10]] },
    mMaj7:  { name: 'minor-major 7', sym: 'm(maj7)', rn: '(maj7)', fam: 'min', tones: [[0, 0], [2, 3], [4, 7], [6, 11]] },
    m7b5:   { name: 'half-diminished', sym: 'm7♭5', rn: '⌀7', fam: 'hdim', tones: [[0, 0], [2, 3], [4, 6], [6, 10]] },
    dim7:   { name: 'diminished 7', sym: '°7', rn: '°7', fam: 'dim', tones: [[0, 0], [2, 3], [4, 6], [6, 9]] },
    '7sus4':{ name: 'dominant 7 sus4', sym: '7sus4', rn: '7sus4', fam: 'sus', tones: [[0, 0], [3, 5], [4, 7], [6, 10]] },
    '7b9':  { name: 'dominant 7♭9', sym: '7♭9', rn: '7♭9', fam: 'dom', tones: [[0, 0], [2, 4], [4, 7], [6, 10], [1, 13]] },
    '7#5':  { name: 'augmented 7', sym: '7♯5', rn: '+7', fam: 'dom', tones: [[0, 0], [2, 4], [4, 8], [6, 10]] },
    It6:    { name: 'Italian +6', sym: ' It+6', rn: 'It+6', fam: 'dom', tones: [[0, 0], [2, 4], [5, 10]] },
    Ger6:   { name: 'German +6', sym: ' Ger+6', rn: 'Ger+6', fam: 'dom', tones: [[0, 0], [2, 4], [4, 7], [5, 10]] },
    Fr6:    { name: 'French +6', sym: ' Fr+6', rn: 'Fr+6', fam: 'dom', tones: [[0, 0], [2, 4], [3, 6], [5, 10]] },
  };
  const FUNCTIONS = { T: 'tonic', PD: 'pre-dominant', D: 'dominant', C: 'color' };
  const MOTION = ['same root', '↑ half step', '↑ whole step', '↑ minor 3rd', '↑ major 3rd', '↓ 5th',
    'tritone', '↑ 5th', '↓ major 3rd', '↓ minor 3rd', '↓ whole step', '↓ half step'];
  const PRO_CATEGORIES = new Set(['sub', 'borrowed', 'chromatic', 'mediant', 'line', 'modulation']);

  // ── Spelling
  const LETTERS = 'CDEFGAB';
  const NATURAL = [0, 2, 4, 5, 7, 9, 11];
  const ACC = { '-2': '𝄫', '-1': '♭', '0': '', '1': '♯', '2': '𝄪' };
  const ACC_VALUE = { '♯': 1, '#': 1, '♭': -1, b: -1, '𝄪': 2, '𝄫': -2 };
  const MAJOR_KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];
  const MINOR_KEYS = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
  const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  const norm = (x) => ((x % 12) + 18) % 12 - 6;

  const parseNote = (s) => {
    const l = LETTERS.indexOf(s[0]);
    let acc = 0;
    for (const ch of s.slice(1)) acc += ACC_VALUE[ch] || 0;
    return { l, pc: (NATURAL[l] + acc + 120) % 12 };
  };
  const noteName = (l, pc) => LETTERS[l] + (ACC[norm(pc - NATURAL[l])] ?? '?');
  const degreeOffset = (deg) => {
    const m = deg.match(/^([b#]*)(\d)$/);
    const acc = [...m[1]].reduce((a, ch) => a + (ch === '#' ? 1 : -1), 0);
    return { n: +m[2] - 1, acc, pc: (NATURAL[+m[2] - 1] + acc + 12) % 12 };
  };
  // The scale degree of a spelled note in a key, e.g. "♭6̂"
  function degreeOf(name, tonicName) {
    const t = parseNote(tonicName), n = parseNote(name);
    const d = (n.l - t.l + 7) % 7;
    return (ACC[norm(n.pc - t.pc - NATURAL[d])] ?? '') + (d + 1) + '̂';
  }

  // Spell one chord in a key. Returns { root, rootPc, symbol, notes, pcs, bassPc, bassName }
  function spell(chord, tonicName) {
    const t = parseNote(tonicName);
    const { n, pc } = degreeOffset(chord.deg);
    const rl = (t.l + n) % 7;
    const rpc = (t.pc + pc) % 12;
    const q = QUALITIES[chord.q];
    // Diminished sevenths are symmetrical, so double accidentals in them are respelled to the simpler enharmonic
    // (as jazz charts write them); any chord with a triple accidental is respelled too.
    const limit = chord.q === 'dim7' ? 1 : 2;
    const tones = q.tones.map(([steps, semis]) => {
      const p = (rpc + semis) % 12;
      let l = (rl + steps) % 7;
      if (Math.abs(norm(p - NATURAL[l])) > limit) l = (l + (norm(p - NATURAL[l]) > 0 ? 1 : 6)) % 7;
      return { pc: p, name: noteName(l, p) };
    });
    const bass = chord.bass != null ? tones[chord.bass] : tones[0];
    return {
      root: tones[0].name, rootPc: rpc,
      symbol: tones[0].name + q.sym + (chord.bass != null ? '/' + bass.name : ''),
      notes: tones.map((x) => x.name),
      pcs: tones.map((x) => x.pc),
      bassPc: bass.pc, bassName: bass.name,
    };
  }

  // "2:m7 5:7 1:maj7/2*2" → chord objects (used by COMPARE)
  const parseSpec = (spec) => spec.trim().split(/\s+/).map((tok) => {
    const m = tok.match(/^([b#]*\d):([^/*]*)(?:\/(\d))?(?:\*([\d.]+))?$/);
    return { deg: m[1], q: m[2], bass: m[3] != null ? +m[3] : undefined, bars: m[4] != null ? +m[4] : undefined };
  });

  // ── State (per-viewer conveniences only)
  const store = {
    get() { try { return JSON.parse(localStorage.getItem('chordchanges') || '{}'); } catch { return {}; } },
    set(v) { try { localStorage.setItem('chordchanges', JSON.stringify(Object.assign(store.get(), v))); } catch {} },
  };
  const saved = store.get();
  const isNative = !!window.Capacitor?.isNativePlatform?.();
  const freePreview = /[?&]free\b/.test(location.search);
  const state = {
    id: CHANGES.some((x) => x.id === saved.id) ? saved.id : CHANGES[0].id,
    keyIdx: Number.isInteger(saved.keyIdx) ? saved.keyIdx : -1,   // -1: degrees only
    view: 'changes',
    query: '',
    pro: isNative ? saved.pro === true : !freePreview,
    quizPool: 'all',
    sound: saved.sound === 'guitar' ? 'guitar' : 'piano',
    voiceView: saved.voiceView === 'notes' ? 'notes' : 'numbers',   // "How the voices move": degrees or the staff (Pro)
  };
  const persist = () => store.set({ id: state.id, keyIdx: state.keyIdx, sound: state.sound, voiceView: state.voiceView });

  const isProChange = (ch) => PRO_CATEGORIES.has(ch.cat);
  const usable = (ch) => state.pro || !isProChange(ch);
  const visibleChanges = () => CHANGES.filter(usable);
  const proCount = () => CHANGES.filter(isProChange).length;

  const $ = (s) => document.querySelector(s);
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const current = () => CHANGES.find((x) => x.id === state.id);
  const keysFor = (mode) => (mode === 'minor' ? MINOR_KEYS : MAJOR_KEYS);
  const tonicFor = (ch, idx = state.keyIdx) => keysFor(ch.mode)[idx < 0 ? 0 : idx];
  const isPhone = () => window.matchMedia('(max-width: 760px)').matches;

  // ── Glossary: the first use of each term on a page becomes a quiet link
  const TERM_RE = new RegExp(
    '([♭♯]?[1-7]̂)|' + GLOSSARY.filter((g) => !g.special).map((g) => `\\b(${g.words.join('|')})\\b`).join('|'), 'gi');
  const TERM_IDS = [null, ...GLOSSARY.filter((g) => !g.special).map((g) => g.id)];
  function rich(target, text, used) {
    target.textContent = '';
    let last = 0;
    for (const m of text.matchAll(TERM_RE)) {
      const gi = m.slice(1).findIndex((x) => x != null);
      const id = gi === 0 ? 'degree' : TERM_IDS[gi];
      if (used.has(id)) continue;
      used.add(id);
      target.append(text.slice(last, m.index));
      const b = el('button', 'term', m[0]);
      b.dataset.term = id;
      last = m.index + m[0].length;
      // Keep punctuation right after a term on the same line as the term
      const punct = /^[.,;:!?)’”]+/.exec(text.slice(last));
      if (punct) { const w = el('span', 'nowrap'); w.append(b, punct[0]); target.append(w); last += punct[0].length; }
      else target.append(b);
    }
    target.append(text.slice(last));
  }
  function showTerm(btn) {
    const g = GLOSSARY.find((x) => x.id === btn.dataset.term);
    const card = $('#term-card');
    card.querySelector('b').textContent = g.title;
    card.querySelector('p').textContent = g.text;
    card.hidden = false;
    const r = btn.getBoundingClientRect();
    const w = Math.min(340, window.innerWidth - 32);
    card.style.width = w + 'px';
    card.style.left = Math.max(16, Math.min(r.left, window.innerWidth - w - 16)) + 'px';
    const below = r.bottom + 8;
    const h = card.offsetHeight;
    card.style.top = (below + h < window.innerHeight - 90 ? below : Math.max(16, r.top - h - 8)) + 'px';
  }
  const hideTerm = () => { $('#term-card').hidden = true; };

  // ── List
  function renderList() {
    const list = $('#list');
    list.textContent = '';
    const q = state.query.trim().toLowerCase();
    const match = (ch) => !q || [ch.name, ch.aka, ch.summary, ...ch.chords.map((c) => c.rn)].join(' ').toLowerCase().includes(q);
    let shown = 0;
    for (const cat of CATEGORIES) {
      const items = CHANGES.filter((ch) => ch.cat === cat.id && usable(ch) && match(ch));
      if (!items.length) continue;
      list.append(el('h2', 'cat', cat.name));
      for (const ch of items) {
        const b = el('button', 'item' + (ch.id === state.id && state.view === 'changes' ? ' on' : ''));
        b.dataset.id = ch.id;
        b.append(el('span', 'item-name', ch.name), el('span', 'item-aka', ch.aka));
        b.addEventListener('click', () => select(ch.id, true));
        list.append(b);
        shown++;
      }
    }
    if (!state.pro) {
      const hidden = CHANGES.filter((ch) => isProChange(ch) && match(ch)).length;
      if (hidden) {
        const up = el('button', 'upgrade', q ? `${hidden} more in Pro match` : `${hidden} more changes in Pro: substitutions, borrowed chords, augmented sixths, mediants, line clichés, modulations`);
        up.addEventListener('click', openPro);
        list.append(up);
      }
    }
    if (!shown && state.pro) list.append(el('p', 'empty', 'No changes match.'));
    if (!q) {
      const foot = el('p', 'list-foot');
      for (const [href, text] of [['https://apps.apple.com/app/id6840470261?action=write-review', 'Rate Chord Changes'], ['https://apps.apple.com/developer/id6834088122', 'More apps from the maker'], ['https://mediavanity-dev.github.io/chord-changes-support/', 'Help & privacy']]) {
        const a = el('a', '', text); a.href = href; a.target = '_blank'; a.rel = 'noopener'; foot.append(a);
      }
      list.append(foot);
    }
    document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('on', t.dataset.view === state.view));
    document.querySelectorAll('.pro-mark').forEach((m) => (m.hidden = state.pro));
    $('#get-pro').hidden = state.pro;
  }

  // ── Detail
  function voicesFor(chords, tonic) {
    // The voicing the player uses, so what is shown is what is heard.
    const spelled = chords.map((c) => spell(c, tonic));
    let prev = null, tend = null;
    return spelled.map((s) => {
      const v = voice(s.pcs, s.bassPc, prev, tend);
      prev = v.upper; tend = tendencies(v.upper, s, tonic);
      return { ...v, s };
    });
  }

  // How the voices move: one row per voice, top first, then the bass under a line. Long progressions wrap onto
  // further lines (like systems of music) instead of scrolling sideways, every line with the same column widths.
  function renderVoices(ch, tonic) {
    const box = $('#voices');
    const vs = voicesFor(ch.chords, tonic);
    // With a key chosen, Pro can show the same voicing on the staff
    const keyed = state.keyIdx >= 0;
    const notes = keyed && state.pro && state.voiceView === 'notes';
    $('#voice-view').hidden = !keyed;
    document.querySelectorAll('#voice-view button').forEach((b) => b.classList.toggle('on', b.dataset.v === (notes ? 'notes' : 'numbers')));
    $('#voices-note').textContent = notes
      ? 'The voicing you hear, on the treble and bass staves: one chord to a bar, accidentals against the key signature.'
      : 'Each column is a chord as you hear it: its notes from the top down, then the bass under the line. Each row is one voice, so read across to follow it. Notes in color have moved a half step; faint notes are held over.';
    if (notes) {
      const chords = vs.map((v, i) => ({
        label: ch.chords[i].rn,
        notes: [...v.upper.map((m) => ({ midi: m, name: v.s.notes[v.s.pcs.indexOf(m % 12)] })), { midi: v.bass, name: v.s.bassName, bass: true }],
      }));
      const width = box.clientWidth || (isPhone() ? window.innerWidth - 32 : Math.min(window.innerWidth - 396, 664));
      const wrap = el('div', 'staves');
      wrap.append(...Notation.render({ chords, tonic, mode: ch.mode, width }));
      box.replaceChildren(wrap);
      return;
    }
    const rows = Math.max(...vs.map((v) => v.upper.length));
    const GUTTER = 38, COL = 50;
    // Hidden (the phone list is showing): estimate from the window, as laid out by the stylesheet.
    const width = box.clientWidth || (isPhone() ? window.innerWidth - 32 : Math.min(window.innerWidth - 396, 664));
    const fit = Math.max(2, Math.floor((width - GUTTER) / COL));
    const lines = Math.ceil(vs.length / fit);
    const per = Math.ceil(vs.length / lines);
    const cell = (i, midi, name, from) => {
      const x = el('span', 'vcell', name ? degreeOf(name, tonic) : '');
      x.dataset.i = i;
      if (name && from && from.length) {
        const d = Math.min(...from.map((p) => Math.abs(p - midi)));
        x.classList.add(d === 0 ? 'held' : d === 1 ? 'half' : 'step');
      }
      return x;
    };
    const grids = [];
    for (let a = 0; a < vs.length; a += per) {
      const idx = vs.map((_, i) => i).slice(a, a + per);
      const grid = el('div', 'vgrid');
      grid.style.gridTemplateColumns = `${GUTTER}px repeat(${per}, minmax(46px, 88px))`;
      grid.append(el('span', 'vlabel'));
      idx.forEach((i) => { const h = el('span', 'vhead', ch.chords[i].rn); h.dataset.i = i; grid.append(h); });
      for (let k = idx.length; k < per; k++) grid.append(el('span'));
      for (let r = 0; r < rows; r++) {
        grid.append(el('span', 'vlabel'));
        idx.forEach((i) => {
          const v = vs[i], top = [...v.upper].sort((x, y) => y - x);
          const midi = top[r];
          const name = midi == null ? null : v.s.notes[v.s.pcs.indexOf(midi % 12)];
          // Same number of voices: compare with this voice's own previous note (the one to its left).
          const p = i > 0 ? vs[i - 1].upper : null;
          const from = !p ? null : p.length === v.upper.length ? [[...p].sort((x, y) => y - x)[r]] : p;
          grid.append(cell(i, midi, name, from));
        });
        for (let k = idx.length; k < per; k++) grid.append(el('span'));
      }
      const lab = el('span', 'vlabel vlabel-bass', 'bass');
      grid.append(lab);
      idx.forEach((i) => {
        const c = cell(i, vs[i].bass, vs[i].s.bassName, i > 0 ? [vs[i - 1].bass] : null);
        c.classList.add('bass');
        grid.append(c);
      });
      grids.push(grid);
    }
    box.dataset.per = per;
    box.replaceChildren(...grids);
  }
  let voicesWidth = 0;
  window.addEventListener('resize', () => {
    const box = $('#voices');
    if (!box || !box.clientWidth || box.clientWidth === voicesWidth) return;
    voicesWidth = box.clientWidth;
    const ch = current();
    if (ch && document.querySelector('#view-changes:not([hidden])')) renderVoices(ch, tonicFor(ch));
  });

  function renderDetail() {
    const ch = current();
    if (!usable(ch)) { state.id = visibleChanges()[0].id; return renderDetail(); }
    const cat = CATEGORIES.find((c) => c.id === ch.cat);
    const tonic = tonicFor(ch);
    const showKey = state.keyIdx >= 0;
    const spelled = ch.chords.map((c) => spell(c, tonic));
    const used = new Set();

    $('#d-cat').textContent = cat.name;
    $('#d-name').textContent = ch.name;
    $('#d-aka').textContent = ch.aka;
    rich($('#d-summary'), ch.summary, used);
    rich($('#d-why'), ch.why, used);
    document.title = ch.name + ' · Chord Changes';

    const sel = $('#key-select');
    sel.textContent = '';
    sel.append(new Option('No key', -1));
    keysFor(ch.mode).forEach((k, i) => sel.append(new Option(k + (ch.mode === 'minor' ? ' minor' : ' major'), i)));
    sel.value = String(state.keyIdx);
    $('#compare').hidden = !COMPARE[ch.id];

    // Progression
    const prog = $('#prog');
    prog.textContent = '';
    ch.chords.forEach((c, i) => {
      if (i > 0) prog.append(el('span', 'motion', MOTION[(spelled[i].rootPc - spelled[i - 1].rootPc + 12) % 12]));
      const b = el('button', 'chord');
      b.dataset.i = i;
      b.title = 'Play this chord';
      // The layout lives on an inner span: older WebKit (iOS 16) mis-sizes a <button> that is itself a grid or
      // flex box, drawing its text below the card, over the page.
      const card = el('span', 'chord-in');
      card.append(el('span', 'rn', c.rn), el('span', 'quality', QUALITIES[c.q].name));
      if (showKey) card.append(el('span', 'sym', spelled[i].symbol), el('span', 'notes', spelled[i].notes.join(' ')));
      card.append(el('span', 'fn fn-' + c.fn, FUNCTIONS[c.fn]));
      if (c.bars && c.bars !== 1) card.append(el('span', 'bars', c.bars < 1 ? '½ bar' : c.bars + ' bars'));
      b.append(card);
      b.addEventListener('click', () => playChange(ch, [i]));
      prog.append(b);
    });

    // How the voices move: one row per voice, top first, the bass last
    renderVoices(ch, tonic);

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
      const t = el('span');
      rich(t, c.src, used);
      body.append(t);
      if (showKey) body.append(el('span', 'src-key', spelled[i].symbol + ' · ' + spelled[i].notes.join(' ')));
      row.append(body);
      src.append(row);
    });

    $('#d-heard').hidden = !ch.heard;
    $('#d-heard-text').textContent = ch.heard || '';
  }

  // ── Views
  function setView(view, open = true) {
    stop(); hideTerm();
    if ((view === 'quiz' || view === 'analyze') && !state.pro) { openPro(); return; }
    state.view = view;
    for (const v of ['changes', 'quiz', 'analyze']) $('#view-' + v).hidden = v !== view;
    $('#back').textContent = '‹ ' + (view === 'changes' ? 'All changes' : 'Back');
    if (view === 'changes') renderDetail();
    if (view === 'quiz') renderQuiz();
    if (view === 'analyze') renderAnalyze();
    renderList();
    if (open) openMain();
  }
  function select(id, openDetail) {
    state.id = id;
    persist();
    setView('changes', openDetail);
  }
  let listScroll = 0;
  function openMain() {
    $('#detail').scrollTop = 0;
    if (isPhone() && !document.body.classList.contains('detail-open')) {
      listScroll = window.scrollY;
      history.pushState({ detail: true }, ''); // so the phone's back gesture returns to the list
      document.body.classList.add('detail-open');
      window.scrollTo(0, 0);
    }
  }
  function closeMain() {
    stop(); hideTerm();
    document.body.classList.remove('detail-open');
    window.scrollTo(0, listScroll);
  }
  window.addEventListener('popstate', () => { if (document.body.classList.contains('detail-open')) closeMain(); });

  // ── Audio: a soft electric-piano-ish synth with smooth voice leading
  let ctx = null, timers = [], oscs = [], closeTimer = null;
  function audio() {
    clearTimeout(closeTimer); closeTimer = null;
    // iOS 17+: without this the web view plays Web Audio as "ambient", which the silent switch mutes.
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older WebKit */ }
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state !== 'running') ctx.resume();
    return ctx;
  }
  // A running AudioContext keeps the app in iOS's Now Playing (lock screen and Control Center, titled
  // "localhost"). Close it once the sound has died away, and at once when the app goes to the background.
  function releaseAudio(now) {
    clearTimeout(closeTimer); closeTimer = null;
    const done = () => {
      closeTimer = null;
      if (!ctx) return;
      const c = ctx; ctx = null; guitarIn = null;
      try { c.close(); } catch {}
      try { if (navigator.audioSession) navigator.audioSession.type = 'auto'; } catch {}
    };
    if (now) done(); else closeTimer = setTimeout(done, 2500);   // room and string tails
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) { stop(); releaseAudio(true); } });
  window.addEventListener('pagehide', () => { stop(); releaseAudio(true); });
  // ♭2̂ and ♭6̂ lean down (the Neapolitan's ♭2̂ falls to 7̂): -1 for those voices, else 0. The blue notes ♭3̂ and ♭7̂
  // and the sharps are left free, since jazz and blues guide tones move either way.
  function tendencies(upper, s, tonic) {
    if (!s.notes || !tonic) return null;
    return upper.map((m) => {
      const name = s.notes[s.pcs.indexOf(m % 12)];
      const d = name ? degreeOf(name, tonic).normalize('NFD').replace(/̂/g, '') : '';
      return d === '♭2' || d === '♭6' ? -1 : 0;
    });
  }
  function voice(pcs, bassPc, prev, tend) {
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
    const centre = (v) => Math.abs(v.reduce((a, b) => a + b, 0) / v.length - 62);
    let best = null;
    if (prev) {
      // Voice leading as taught: the same number of voices as before, each moving to the note in its own place
      // (lowest to lowest...), so every row of "How the voices move" is one real voice. A voice a half step from a
      // note of the new chord resolves to it (7̂ to 1̂, 4̂ to 3̂); the 5th may be left out and a note doubled, even in
      // unison, when that lets the voices move like that.
      const n = prev.length;
      const fifth = pcs.length >= 3 && [6, 7, 8].includes((pcs[2] - pcs[0] + 12) % 12) ? pcs[2] : -1;   // not the +6 of It+6
      const required = pcs.filter((pc) => pc !== bassPc && pc !== fifth);
      if (required.length <= n) {
        const pool = [];
        for (let m = 52; m <= 74; m++) if (pcs.includes(m % 12)) pool.push(m);
        const cost = (v) => {
          let c = 0;
          v.forEach((m, i) => {
            const p = prev[i], move = Math.abs(m - p);
            c += move;
            const pulled = !pcs.includes(p % 12) && (pcs.includes((p + 1) % 12) || pcs.includes((p + 11) % 12));
            if (pulled && move !== 1) c += 3;
            if (tend && tend[i] < 0 && m - p === 1) c += 3;   // ♭2̂ does not rise to 2̂
          });
          const have = new Set(v.map((m) => m % 12));
          if (required.some((pc) => !have.has(pc))) return Infinity;
          pcs.forEach((pc) => { if (!have.has(pc)) c += pc === bassPc ? 0.5 : 1.5; });
          c += 1.5 * (n - have.size);
          if (pcs.length >= 4 && v.filter((m) => m % 12 === pcs[3]).length > 1) c += 4;   // never double the 7th
          // Nor a major 3rd, unless every voice reaching it came by half step (as in V7♯5–I), and never in a dominant 7th
          const third = v.map((m, i) => i).filter((i) => v[i] % 12 === pcs[1]);
          const dom = pcs.length >= 4 && (pcs[3] - pcs[0] + 12) % 12 === 10;
          if ((pcs[1] - pcs[0] + 12) % 12 === 4 && third.length > 1 && (dom || !third.every((i) => Math.abs(v[i] - prev[i]) === 1))) c += 3;
          for (let i = 1; i < n; i++) if (v[i] === v[i - 1]) c += 0.5;
          return c;
        };
        const pick = (from, v) => {
          if (v.length === n) {
            const c = cost(v);
            if (!best || c < best.c || (c === best.c && centre(v) < centre(best.v))) best = { c, v: [...v] };
            return;
          }
          for (let j = from; j < pool.length; j++) { v.push(pool[j]); pick(j, v); v.pop(); }
        };
        pick(0, []);
        if (best && best.c === Infinity) best = null;
      }
    }
    // First chord, or a change in the number of voices: close position between E3 and A4, the inversion nearest
    // the previous chord.
    const score = (v) => prev ? v.reduce((s, m) => s + Math.min(...prev.map((p) => Math.abs(p - m))), 0) : centre(v);
    options.sort((a, b) => score(a) - score(b) || centre(a) - centre(b));
    if (best) options.unshift(best.v);
    let bass = 36 + bassPc; if (bass > 45) bass -= 12;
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
      oscs.push(o);
    }
    lp.connect(g).connect(a.destination);
  }
  // Guitar: a plucked string (Karplus-Strong), rendered once per note into a buffer, then strummed
  // low to high, spread a little across the stereo field, through a wooden body and a small room.
  // No samples: the string, the body's resonances and the room are all computed.
  //
  // renderString is pure (sample rate, MIDI note → samples) so its tuning can be tested.
  function renderString(sr, midi, seconds = 4) {
    const f = 440 * Math.pow(2, (midi - 69) / 12), w = 2 * Math.PI * f / sr;
    // Inside the loop: the classic two-point average, then a one-pole low-pass that takes the edge off
    // the highs as the note rings (the warmth of a nylon or worn string). Low strings get the darkest filter.
    const g = Math.min(0.88, 0.6 + (midi - 40) * 0.008);
    const lpDelay = Math.atan2((1 - g) * Math.sin(w), 1 - (1 - g) * Math.cos(w)) / w;
    const lpGain = g / Math.hypot(1 - (1 - g) * Math.cos(w), (1 - g) * Math.sin(w));
    const P = sr / f - 0.5 - lpDelay;               // what's left for the delay line and the tuning allpass
    const N = Math.floor(P - 0.1), d = P - N, C = (1 - d) / (1 + d);
    const t60 = Math.max(1.4, 4.6 - (midi - 40) * 0.075);   // low strings ring longer
    const rho = Math.min(0.99995, Math.pow(10, -3 / (t60 * f)) / (lpGain * Math.cos(w / 2)));
    const len = Math.floor(sr * seconds), out = new Float32Array(len);
    // Excitation: soft noise (the flesh of a finger, not a pick), combed at the plucking point.
    const line = new Float32Array(N), pos = Math.max(1, Math.round(N * 0.18));
    let e = 0;
    for (let i = 0; i < N; i++) { e += 0.28 * ((Math.random() * 2 - 1) - e); line[i] = e; }
    for (let i = N - 1; i >= pos; i--) line[i] -= line[i - pos];
    let idx = 0, prev = 0, lp = 0, apX = 0, apY = 0, peak = 0;
    for (let n = 0; n < len; n++) {
      const y = line[idx];
      out[n] = y;
      const avg = 0.5 * (y + prev); prev = y;
      lp += g * (avg - lp);
      const v = rho * lp;
      const ap = C * v + apX - C * apY; apX = v; apY = ap;
      line[idx] = ap;
      if (++idx === N) idx = 0;
      if (n < sr * 0.1) peak = Math.max(peak, Math.abs(y));
    }
    if (peak) for (let n = 0; n < len; n++) out[n] *= 0.9 / peak;
    return out;
  }
  const strings = new Map();
  function pluck(midi) {
    const a = audio(), key = midi + '@' + a.sampleRate;
    if (!strings.has(key)) {
      const data = renderString(a.sampleRate, midi);
      const buf = a.createBuffer(1, data.length, a.sampleRate);
      buf.getChannelData(0).set(data);
      strings.set(key, buf);
    }
    return strings.get(key);
  }
  // The body and room as one impulse response: the guitar's main wood and air resonances (decaying
  // sines), then a short, soft room tail that differs left and right for width.
  function bodyResponse(a) {
    const sr = a.sampleRate, len = Math.floor(sr * 1.6), ir = a.createBuffer(2, len, sr);
    const modes = [[98, 1, 0.09], [204, 0.85, 0.07], [252, 0.5, 0.05], [395, 0.38, 0.035], [520, 0.3, 0.03],
      [690, 0.2, 0.022], [980, 0.12, 0.016], [1450, 0.06, 0.01]];
    for (let ch = 0; ch < 2; ch++) {
      const x = ir.getChannelData(ch);
      for (const [f, amp, tau] of modes) {
        const ff = f * (1 + (ch ? 0.012 : -0.012)), end = Math.min(len, Math.floor(sr * tau * 7));
        for (let n = 0; n < end; n++) x[n] += amp * Math.exp(-n / (sr * tau)) * Math.sin(2 * Math.PI * ff * n / sr);
      }
      let r = 0;
      const start = Math.floor(sr * (ch ? 0.014 : 0.011));
      for (let n = start; n < len; n++) {
        r += 0.3 * ((Math.random() * 2 - 1) - r);
        const t = (n - start) / sr;
        x[n] += 0.9 * r * Math.exp(-t / 0.32) * Math.min(1, t / 0.02);
      }
      let energy = 0;
      for (let n = 0; n < len; n++) energy += x[n] * x[n];
      const k = 1 / Math.sqrt(energy);
      for (let n = 0; n < len; n++) x[n] *= k;
    }
    return ir;
  }
  let guitarIn = null;
  function guitarBus() {
    const a = audio();
    if (guitarIn && guitarIn.context === a) return guitarIn;
    const bus = a.createGain();
    const out = a.createDynamicsCompressor();
    out.threshold.value = -16; out.ratio.value = 3; out.attack.value = 0.01; out.release.value = 0.25;
    out.connect(a.destination);
    // Dry: the string as heard close up, with the very top rolled off.
    const hp = a.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 70;
    const warm = a.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 250; warm.gain.value = 4;
    const lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; lp.Q.value = 0.5;
    const dry = a.createGain(); dry.gain.value = 0.75;
    bus.connect(hp).connect(warm).connect(lp).connect(dry).connect(out);
    // Wet: through the body and the room.
    const conv = a.createConvolver(); conv.normalize = false; conv.buffer = bodyResponse(a);
    const wet = a.createGain(); wet.gain.value = 0.55;
    hp.connect(conv).connect(wet).connect(out);
    guitarIn = bus;
    return bus;
  }
  function string(midi, t, dur, gainVal, pan) {
    const a = audio();
    const src = a.createBufferSource(); src.buffer = pluck(midi);
    const g = a.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.setValueAtTime(gainVal, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);   // fingers damp the strings
    let node = src.connect(g);
    if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.value = pan; node = node.connect(p); }
    node.connect(guitarBus());
    src.start(t); src.stop(t + dur + 0.2);
    oscs.push(src);
  }
  function strum(v, t, dur) {
    // Guitar range: low E (E2) upward. A guitar chord rings on five or six strings, so the root is
    // doubled an octave up when there's room. Down-strum, string by string, a little uneven like a hand.
    let bass = v.bass; while (bass < 40) bass += 12;
    const upper = [...new Set(v.upper)].filter((m) => m !== bass);
    const notes = [bass, ...upper];
    if (notes.length < 6 && bass + 12 < Math.min(...upper) && !upper.includes(bass + 12)) notes.push(bass + 12);
    notes.sort((x, y) => x - y);
    const lvl = 0.2 * Math.sqrt(4 / notes.length);
    notes.forEach((m, i) => {
      const at = t + i * 0.018 + Math.random() * 0.005;
      const pan = -0.3 + 0.6 * (i / Math.max(1, notes.length - 1));
      string(m, at, Math.max(0.1, dur - (at - t)), lvl * (i === 0 ? 1.2 : 1) * (0.9 + Math.random() * 0.2), pan);
    });
  }
  function chordAt(v, t, dur) {
    if (state.sound === 'guitar') return strum(v, t, dur);
    note(v.bass, t, dur, 0.16);
    [...new Set(v.upper)].forEach((m) => note(m, t, dur, 0.09));   // a unison doubling sounds once
  }
  const clearMarks = () => document.querySelectorAll('.playing').forEach((b) => b.classList.remove('playing'));
  function stop() {
    timers.forEach(clearTimeout); timers = [];
    oscs.forEach((o) => { try { o.stop(); } catch {} }); oscs = [];
    clearMarks();
    $('#play').textContent = '▶ Hear it'; $('#play').dataset.playing = '';
    $('#compare').textContent = 'Compare'; $('#compare').dataset.playing = '';
    $('#now').hidden = true;
    $('#an-play').textContent = '▶ Hear it';
    $('#quiz-play').dataset.playing = '';
    if (ctx) releaseAudio(false);
  }
  // segments: [{ chords, tonic, beat, onStep(i) }], separated by a short gap. Returns nothing; calls done at the end.
  function playSegments(segments, done) {
    stop();
    const a = audio();
    let t = a.currentTime + 0.05, ms = 50;
    segments.forEach((seg, si) => {
      if (si > 0) { t += 0.6; ms += 600; }
      let prev = null, tend = null;
      seg.chords.forEach((c, i) => {
        const s = c.pcs ? c : spell(c, seg.tonic);
        const v = voice(s.pcs, s.bassPc, prev, tend); prev = v.upper; tend = tendencies(v.upper, s, seg.tonic);
        const dur = seg.beat * (seg.single ? 1.4 : (c.bars || 1));
        chordAt(v, t, dur);
        if (seg.onStep) timers.push(setTimeout(() => seg.onStep(i), ms));
        t += dur; ms += dur * 1000;
      });
    });
    timers.push(setTimeout(() => { stop(); done && done(); }, ms + 300));
  }
  const beatFor = (n) => (n > 8 ? 0.75 : 1.05);
  const markChord = (i) => {
    clearMarks();
    document.querySelectorAll(`#prog .chord[data-i="${i}"], #voices [data-i="${i}"]`).forEach((x) => x.classList.add('playing'));
  };
  function playChange(ch, only) {
    const chords = only ? only.map((i) => ch.chords[i]) : ch.chords;
    playSegments([{ chords, tonic: tonicFor(ch), beat: beatFor(ch.chords.length), single: !!only,
      onStep: (i) => markChord(only ? only[i] : i) }]);
    if (!only) { $('#play').textContent = '■ Stop'; $('#play').dataset.playing = '1'; }
  }
  function playCompare(ch) {
    if (!COMPARE[ch.id]) return;
    const [label, spec] = COMPARE[ch.id];
    const plain = parseSpec(spec);
    const now = $('#now');
    playSegments([
      { chords: plain, tonic: tonicFor(ch), beat: beatFor(plain.length), onStep: () => { clearMarks(); now.hidden = false; now.textContent = 'Plain: ' + label; } },
      { chords: ch.chords, tonic: tonicFor(ch), beat: beatFor(ch.chords.length), onStep: (i) => { markChord(i); now.textContent = 'The change: ' + ch.aka; } },
    ]);
    $('#compare').textContent = '■ Stop'; $('#compare').dataset.playing = '1';
  }

  // ── Quiz (Pro): hear a change in a random key, pick its name
  const quiz = { q: null, right: 0, total: 0 };
  const signature = (ch) => ch.chords.map((c) => c.deg + c.q).join(' ');
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function newQuestion() {
    const all = visibleChanges();
    const pool = state.quizPool === 'all' ? all : all.filter((c) => c.cat === state.quizPool);
    const answer = pool[Math.floor(Math.random() * pool.length)];
    const others = shuffle((pool.length >= 4 ? pool : all).filter((c) => c !== answer && signature(c) !== signature(answer)));
    const choices = [answer];
    for (const o of others) if (choices.length < 4 && !choices.some((c) => signature(c) === signature(o))) choices.push(o);
    quiz.q = { answer, choices: shuffle(choices), keyIdx: Math.floor(Math.random() * 12), picked: null };
  }
  function playQuestion() {
    const { answer, keyIdx } = quiz.q;
    const tonic = keysFor(answer.mode)[keyIdx];
    const segs = [];
    if (answer.chords[0].deg !== '1') segs.push({ chords: [{ deg: '1', q: answer.mode === 'minor' ? 'm' : '' }], tonic, beat: 0.9 });
    segs.push({ chords: answer.chords, tonic, beat: beatFor(answer.chords.length) });
    playSegments(segs);
  }
  function renderQuiz() {
    const pool = $('#quiz-pool');
    if (!pool.options.length) {
      pool.append(new Option('All changes', 'all'));
      CATEGORIES.forEach((c) => pool.append(new Option(c.name, c.id)));
    }
    [...pool.options].forEach((o) => (o.hidden = o.value !== 'all' && !visibleChanges().some((c) => c.cat === o.value)));
    pool.value = state.quizPool;
    if (!quiz.q) newQuestion();
    const { answer, choices, picked, keyIdx } = quiz.q;
    const list = $('#quiz-choices');
    list.textContent = '';
    choices.forEach((c) => {
      const b = el('button', 'choice', c.name);
      if (picked) {
        b.disabled = true;
        if (c === answer) b.classList.add('right');
        else if (c === picked) b.classList.add('wrong');
      }
      b.addEventListener('click', () => {
        quiz.q.picked = c; quiz.total++; if (c === answer) quiz.right++;
        renderQuiz();
      });
      list.append(b);
    });
    const fb = $('#quiz-feedback');
    fb.hidden = !picked;
    if (picked) {
      $('#quiz-verdict').textContent = picked === answer ? 'Right.' : 'Not quite.';
      $('#quiz-answer').textContent = `${answer.name} (${answer.aka}), in ${keysFor(answer.mode)[keyIdx]} ${answer.mode}. ${answer.summary}`;
    }
    $('#quiz-score').textContent = quiz.total ? `${quiz.right} of ${quiz.total} right` : 'Each question is in a random key.';
  }

  // ── Analyzer (Pro): chord symbols → key, Roman numerals, and the changes inside
  const SUFFIX = [
    [/^(maj7|maj9|maj13|ma7|M7|M9|Δ7?|Δ9)$/, 'maj7'], [/^(|M|maj|add9|add2)$/, ''], [/^(6|69|6\/9)$/, '6'],
    [/^(m|min|-)$/, 'm'], [/^(m|min|-)(7|9|11|13)$/, 'm7'], [/^(m|min|-)(6|69)$/, 'm6'],
    [/^(m|min|-)\(?(maj7|M7|Δ7?)\)?$/, 'mMaj7'], [/^(m7b5|m7♭5|m7\((b5|♭5)\)|ø7?|-7b5|-7♭5|min7b5|⌀7?)$/, 'm7b5'],
    [/^(dim|°|o)$/, 'dim'], [/^(dim7|°7|o7)$/, 'dim7'], [/^(aug|\+)$/, 'aug'], [/^(7#5|7♯5|\+7|aug7|7\+)$/, '7#5'],
    [/^(7sus4?|9sus4?|13sus4?|sus4?)$/, '7sus4'], [/^(7|9|11|13).*(b9|♭9).*$/, '7b9'], [/^(7|9|11|13)(.*)$/, '7'],
  ];
  function parseChord(tok) {
    tok = tok.replace(/6\/9$/, '69');   // C6/9 is a chord name, not a slash chord
    const m = tok.match(/^([A-Ga-g])([#b♯♭]*)([^/]*)(?:\/([A-Ga-g][#b♯♭]*))?$/);
    if (!m) return null;
    const q = (SUFFIX.find(([re]) => re.test(m[3])) || [])[1];
    if (q == null) return null;
    const name = m[1].toUpperCase() + m[2].replace(/#/g, '♯').replace(/b/g, '♭');
    const root = parseNote(name);
    const chord = { deg: '1', q, name, rootPc: root.pc, text: tok };
    // pcs for playback: spell the chord as if its root were the tonic
    const s = spell({ deg: '1', q }, name);
    chord.pcs = s.pcs; chord.bassPc = s.pcs[0]; chord.symbol = tok;
    if (m[4]) chord.bassPc = parseNote(m[4][0].toUpperCase() + m[4].slice(1).replace(/#/g, '♯').replace(/b/g, '♭')).pc;
    return chord;
  }
  function romanOf(chord, tonic) {
    const d = degreeOf(chord.name, tonic);
    const n = +d.match(/\d/)[0];
    const acc = d.replace(/\d.*/, '');
    const fam = QUALITIES[chord.q].fam;
    const num = ['min', 'dim', 'hdim'].includes(fam) ? ROMAN[n - 1].toLowerCase() : ROMAN[n - 1];
    return acc + num + QUALITIES[chord.q].rn;
  }
  const DIATONIC = {
    major: { 0: ['maj'], 2: ['min'], 4: ['min'], 5: ['maj'], 7: ['maj', 'dom', 'sus'], 9: ['min'], 11: ['dim', 'hdim'] },
    minor: { 0: ['min'], 2: ['dim', 'hdim'], 3: ['maj'], 5: ['min'], 7: ['maj', 'dom', 'min', 'sus'], 8: ['maj'], 10: ['maj', 'dom'] },
  };
  // Chord types that define a change must be written as such (a plain D7 isn't an augmented dominant)
  const DISTINCT = new Set(['7#5', '7sus4', 'aug', 'mMaj7', 'm6', '6']);
  function fits(entryChord, input) {
    if (DISTINCT.has(entryChord.q)) return input.q === entryChord.q;
    const ef = QUALITIES[entryChord.q].fam, inFam = QUALITIES[input.q].fam;
    return ef === inFam || (entryChord.q === '' && inFam === 'dom');
  }
  function findChanges(chords, tonicPc, mode) {
    const found = [];
    for (const ch of CHANGES) {
      if (ch.mode !== mode || ch.chords.length > chords.length) continue;
      const sig = ch.chords.map((c) => ({ off: degreeOffset(c.deg).pc, c }));
      for (let s = 0; s + sig.length <= chords.length; s++) {
        if (sig.every((e, k) => {
          const off = (chords[s + k].rootPc - tonicPc + 12) % 12;
          // a diminished seventh is symmetrical: any of its four notes can be written as the root
          const same = e.c.q === 'dim7' ? (off - e.off + 12) % 3 === 0 : off === e.off;
          return same && fits(e.c, chords[s + k]);
        })) {
          found.push({ ch, start: s, end: s + sig.length - 1 });
        }
      }
    }
    return found.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  }
  function analyze(text, keyChoice = 'detect') {
    const tokens = text.split(/[\s,|]+/).filter(Boolean);
    const chords = [], unknown = [];
    for (const t of tokens) { const c = parseChord(t); if (c) chords.push(c); else unknown.push(t); }
    if (!chords.length) return { chords, unknown, matches: [] };
    const candidates = [];
    for (const mode of ['major', 'minor']) keysFor(mode).forEach((name, i) => candidates.push({ mode, i, name, pc: parseNote(name).pc }));
    const scored = (keyChoice === 'detect' ? candidates : candidates.filter((k) => `${k.mode}:${k.i}` === keyChoice)).map((k) => {
      const matches = findChanges(chords, k.pc, k.mode);
      const covered = new Set(matches.flatMap((m) => Array.from({ length: m.end - m.start + 1 }, (_, j) => m.start + j)));
      const dia = chords.filter((c) => (DIATONIC[k.mode][(c.rootPc - k.pc + 12) % 12] || []).includes(QUALITIES[c.q].fam)).length;
      const ends = [chords[0], chords[chords.length - 1]].filter((c) => (c.rootPc - k.pc + 12) % 12 === 0).length;
      return { k, matches, score: covered.size * 3 + dia + ends * 2 };
    });
    const best = scored.reduce((a, b) => (b.score > a.score ? b : a));
    return { chords, unknown, key: best.k, matches: best.matches, romans: chords.map((c) => romanOf(c, best.k.name)) };
  }
  const EXAMPLES = [
    ['Autumn Leaves', 'Am7 D7 Gmaj7 Cmaj7 F#m7b5 B7 Em'],
    ['Rhythm bridge', 'E7 A7 D7 G7 C'],
    ['Hit the Road Jack', 'Am G F E7'],
    ['Lady Bird ending', 'Cmaj7 Ebmaj7 Abmaj7 Dbmaj7 Cmaj7'],
  ];
  // "How to type chords": every spelling here is checked against parseChord by the smoke test.
  const CHORD_HELP = [
    ['major', '', 'C · CM · Cmaj'],
    ['minor', 'm', 'Cm · Cmin · C-'],
    ['diminished', 'dim', 'Cdim · C° · Co'],
    ['augmented', 'aug', 'Caug · C+'],
    ['major 6', '6', 'C6 · C69 · C6/9'],
    ['minor 6', 'm6', 'Cm6 · Cm69'],
    ['dominant 7', '7', 'C7 · C9 · C11 · C13 · C7#9 · C7alt'],
    ['dominant 7♭9', '7b9', 'C7b9 · C7(b9) · C13b9'],
    ['augmented 7', '7#5', 'C7#5 · C+7 · Caug7'],
    ['7sus4', '7sus4', 'C7sus4 · C9sus4 · Csus4 · Csus'],
    ['major 7', 'maj7', 'Cmaj7 · CM7 · CΔ7 · Cmaj9'],
    ['minor 7', 'm7', 'Cm7 · C-7 · Cmin7 · Cm9 · Cm11'],
    ['minor-major 7', 'mMaj7', 'Cm(maj7) · CmM7 · C-Δ7'],
    ['half-diminished', 'm7b5', 'Cm7b5 · Cm7(b5) · Cø · C-7b5'],
    ['diminished 7', 'dim7', 'Cdim7 · C°7 · Co7'],
  ];
  function renderChordHelp() {
    const body = $('#an-help-rows');
    if (body.childNodes.length) return;
    for (const [name, , forms] of CHORD_HELP) {
      const tr = el('tr');
      tr.append(el('td', null, name), el('td', 'an-forms', forms));
      body.append(tr);
    }
  }
  function renderAnalyze() {
    renderChordHelp();
    const ex = $('#an-examples');
    if (!ex.childNodes.length) {
      ex.append('Try: ');
      EXAMPLES.forEach(([name, text], i) => {
        const b = el('button', 'term', name);
        b.addEventListener('click', () => { $('#an-input').value = text; $('#an-key').value = 'detect'; renderAnalyze(); });
        ex.append(b, i < EXAMPLES.length - 1 ? ' · ' : '');
      });
      const k = $('#an-key');
      k.append(new Option('Detect key', 'detect'));
      for (const mode of ['major', 'minor']) keysFor(mode).forEach((n, i) => k.append(new Option(`${n} ${mode}`, `${mode}:${i}`)));
    }
    const r = analyze($('#an-input').value, $('#an-key').value);
    const out = $('#an-result');
    out.hidden = !r.chords.length;
    $('#an-unknown').hidden = !r.unknown.length;
    $('#an-unknown').textContent = r.unknown.length ? `Couldn't read: ${r.unknown.join(', ')}. See how to type chords below.` : '';
    if (r.unknown.length) $('#an-help').open = true;
    if (!r.chords.length) return;
    $('#an-key-line').textContent = `In ${r.key.name} ${r.key.mode}`;
    const row = $('#an-chords');
    row.textContent = '';
    r.chords.forEach((c, i) => {
      const b = el('span', 'an-chord');
      b.dataset.i = i;
      b.append(el('span', 'an-rn', r.romans[i]), el('span', 'an-sym', c.symbol));
      row.append(b);
    });
    const list = $('#an-matches');
    list.textContent = '';
    if (!r.matches.length) list.append(el('li', 'empty', 'No changes from the catalogue found in this key. Try choosing the key yourself.'));
    for (const m of r.matches) {
      const li = el('li');
      const b = el('button', 'an-match');
      b.append(el('span', 'item-name', m.ch.name),
        el('span', 'item-aka', `${m.ch.aka} · chord${m.end > m.start ? `s ${m.start + 1}–${m.end + 1}` : ` ${m.start + 1}`}`));
      b.addEventListener('mouseenter', () => markRange(m.start, m.end));
      b.addEventListener('mouseleave', clearMarks);
      b.addEventListener('click', () => select(m.ch.id, true));
      li.append(b);
      list.append(li);
    }
    out._chords = r.chords;
  }
  const markRange = (a, b) => { clearMarks(); for (let i = a; i <= b; i++) document.querySelector(`#an-chords [data-i="${i}"]`)?.classList.add('playing'); };

  // ── Pro
  function openPro() {
    stop(); hideTerm();
    renderPro();
    $('#pro-sheet').hidden = false;
  }
  const closePro = () => { $('#pro-sheet').hidden = true; };
  function renderPro(message) {
    const owned = state.pro;
    $('#pro-offer').hidden = owned;
    $('#pro-owned').hidden = !owned;
    $('#pro-count').textContent = proCount();
    const price = window.ChordStore?.price;
    $('#pro-buy').textContent = price ? `Unlock Pro · ${price}` : 'Unlock Pro';
    $('#pro-buy').disabled = false;
    $('#pro-msg').textContent = message || '';
    $('#pro-msg').hidden = !message;
  }
  window.setPro = (on) => {
    on = !!on;
    store.set({ pro: on });
    if (on === state.pro) return;
    state.pro = on;
    if (!on && state.view !== 'changes') setView('changes', false);
    renderList();
    if (state.view === 'changes') renderDetail();
    if (!$('#pro-sheet').hidden) renderPro();
  };
  async function buyPro() {
    const b = $('#pro-buy');
    if (!window.ChordStore) { window.setPro(true); renderPro(); return; } // browser: preview only
    b.disabled = true;
    b.textContent = 'Connecting to the App Store…';
    const r = await window.ChordStore.buy((s) => { if (s === 'found') b.textContent = 'Opening the purchase sheet…'; });
    if (r.pro) renderPro();
    else if (r.cancelled) renderPro();
    else if (r.pending) renderPro('Waiting for approval. Pro unlocks as soon as the purchase is approved.');
    else if (r.error === 'unavailable') renderPro(`Pro isn't available right now. (${r.detail || 'no detail'})`);
    else renderPro(`The purchase didn't go through. (${r.error || 'unknown error'})`);
  }
  async function restorePro() {
    if (!window.ChordStore) return;
    $('#pro-msg').hidden = false;
    $('#pro-msg').textContent = 'Checking your purchases…';
    const r = await window.ChordStore.restore();
    renderPro(r.pro ? null : r.error ? `Couldn't reach the App Store. (${r.error})` : 'No Pro purchase was found for this Apple ID.');
  }

  // ── Wiring
  $('#search').addEventListener('input', (e) => { state.query = e.target.value; renderList(); });
  document.querySelectorAll('#voice-view button').forEach((b) => b.addEventListener('click', () => {
    if (b.dataset.v === 'notes' && !state.pro) { openPro(); return; }
    state.voiceView = b.dataset.v; persist();
    const ch = current(); renderVoices(ch, tonicFor(ch));
  }));
  $('#key-select').addEventListener('change', (e) => { stop(); state.keyIdx = +e.target.value; persist(); renderDetail(); });
  $('#sound-select').value = state.sound;
  $('#sound-select').addEventListener('change', (e) => { stop(); state.sound = e.target.value === 'guitar' ? 'guitar' : 'piano'; persist(); });
  $('#play').addEventListener('click', () => ($('#play').dataset.playing ? stop() : playChange(current())));
  $('#compare').addEventListener('click', () => ($('#compare').dataset.playing ? stop() : playCompare(current())));
  $('#back').addEventListener('click', () => (history.state?.detail ? history.back() : closeMain()));
  document.querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => setView(t.dataset.view)));
  $('#get-pro').addEventListener('click', openPro);
  $('#pro-buy').addEventListener('click', buyPro);
  $('#pro-restore').addEventListener('click', restorePro);
  $('#pro-later').addEventListener('click', closePro);
  $('#pro-done').addEventListener('click', closePro);
  $('#pro-sheet').addEventListener('click', (e) => { if (e.target.id === 'pro-sheet') closePro(); });
  $('#quiz-play').addEventListener('click', playQuestion);
  $('#quiz-next').addEventListener('click', () => { newQuestion(); renderQuiz(); playQuestion(); });
  $('#quiz-open').addEventListener('click', () => select(quiz.q.answer.id, true));
  $('#quiz-pool').addEventListener('change', (e) => { state.quizPool = e.target.value; newQuestion(); renderQuiz(); });
  $('#an-input').addEventListener('input', renderAnalyze);
  $('#an-key').addEventListener('change', renderAnalyze);
  $('#an-play').addEventListener('click', () => {
    const chords = $('#an-result')._chords;
    if (!chords?.length) return;
    playSegments([{ chords, beat: beatFor(chords.length), onStep: (i) => markRange(i, i) }]);
    $('#an-play').textContent = '■ Stop';
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest('.term[data-term]');
    if (t) { e.stopPropagation(); showTerm(t); return; }
    if (!e.target.closest('#term-card')) hideTerm();
  });
  window.addEventListener('scroll', hideTerm, true);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { hideTerm(); closePro(); return; }
    if (e.target.matches('input, select') || state.view !== 'changes') return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      const items = [...document.querySelectorAll('.item')];
      const i = items.findIndex((b) => b.dataset.id === state.id);
      const next = items[i + (e.key === 'ArrowDown' ? 1 : -1)];
      if (next) { e.preventDefault(); select(next.dataset.id, false); next.scrollIntoView({ block: 'nearest' }); }
    } else if (e.key === ' ') { e.preventDefault(); $('#play').click(); }
  });

  setView('changes', false);

  // For the smoke test
  window.__cc = { spell, degreeOf, parseChord, analyze, select, setView, MAJOR_KEYS, MINOR_KEYS, QUALITIES, state, voicesFor, quiz, renderString, CHORD_HELP };
})();
