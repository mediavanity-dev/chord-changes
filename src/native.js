// Native side of Chord Changes, loaded only inside the iOS app (index.html imports it when Capacitor is native).
// Connects the page to the app's own plugin ("ChordChanges", AppPlugin.swift) for the one-time Pro purchase:
// window.ChordStore { buy(onStep), restore(), price } and window.setPro(...) from StoreKit 2.
import { registerPlugin } from './vendor/capacitor-core.js';

// A Capacitor plugin is a Proxy that answers to every property, `then` included, so awaiting it (or returning
// it from an async function) never settles. Hand it out behind a wrapper with no `then`.
const raw = registerPlugin('ChordChanges');
const app = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : raw[k]) });

// The page applied the cached state at startup; StoreKit's answer here is the source of truth.
const store = {
  price: null,
  // onStep('found') fires once the App Store has the product, before the purchase sheet opens.
  async buy(onStep) {
    let step = null;
    try { step = await app.addListener('proStep', ({ step: s }) => onStep && onStep(s)); } catch {}
    try {
      const r = await app.buyPro();
      if (r.pro) window.setPro(true);
      return r;
    } catch (e) {
      return { pro: false, error: String((e && e.message) || e) };
    } finally {
      try { step && step.remove(); } catch {}
    }
  },
  async restore() {
    try {
      const r = await app.restorePro();
      window.setPro(!!r.pro);
      return r;
    } catch (e) {
      return { pro: false, error: String((e && e.message) || e) };
    }
  },
};
window.ChordStore = store;
app.proStatus().then((r) => { if (r.price) store.price = r.price; window.setPro(!!r.pro); }).catch(() => {});
app.addListener('proChanged', ({ pro }) => window.setPro(!!pro)).catch(() => {});

// Android's back button or gesture: without a handler it closes the app from any screen. Close what's open
// first, then go back a screen, and only then leave (Android keeps the app in the background).
if (globalThis.Capacitor?.getPlatform?.() === 'android') {
  const sys = registerPlugin('App'); // @capacitor/app
  const $ = (id) => document.getElementById(id);
  const shown = (id) => { const e = $(id); return !!e && !e.hidden; };
  sys.addListener('backButton', () => {
    if (shown('pro-sheet')) return $(shown('pro-owned') ? 'pro-done' : 'pro-later').click();
    if (shown('term-card')) { $('term-card').hidden = true; return; }
    if (document.body.classList.contains('detail-open')) return $('back').click(); // to the list (phones)
    sys.minimizeApp();
  }).catch(() => {});
}
