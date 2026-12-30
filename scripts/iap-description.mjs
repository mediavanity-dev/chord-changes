// The Pro purchase's App Store description (55 characters at most). The API refuses to edit an APPROVED (live)
// localization (409 UNMODIFIABLE, checked 2026-12-29): change it on the purchase's page in App Store Connect when the
// next version is submitted, as was done for 1.3; this script then shows whether it took.
// node scripts/iap-description.mjs            shows the current text
// node scripts/iap-description.mjs --set      writes DESC
import { createPrivateKey, sign } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const DESC = 'All 71 changes, sheet music, diagrams, Quiz, Analyzer';   // 1.5 (2026-12-29)
const IAP = '6840479564';
if (DESC.length > 55) throw Error(`description is ${DESC.length} characters; the limit is 55`);

const dir = new URL('../../_AppStoreData/', import.meta.url), kf = readdirSync(dir).find((f) => /^AuthKey_[A-Z0-9]{10}\.p8$/.test(f));
const iss = /issuer id:\s*([0-9a-f-]{36})/i.exec(readFileSync(new URL('AppStoreData.txt', dir), 'utf8'))[1], key = createPrivateKey(readFileSync(new URL(kf, dir)));
const b = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const token = () => { const now = Math.floor(Date.now() / 1000), h = `${b({ alg: 'ES256', kid: kf.slice(8, 18), typ: 'JWT' })}.${b({ iss, iat: now, exp: now + 900, aud: 'appstoreconnect-v1' })}`;
  return `${h}.${sign('sha256', Buffer.from(h), { key, dsaEncoding: 'ieee-p1363' }).toString('base64url')}`; };
const api = async (method, path, data) => {
  const r = await fetch(`https://api.appstoreconnect.apple.com${path}`, { method, headers: { Authorization: `Bearer ${token()}`, 'content-type': 'application/json' }, body: data && JSON.stringify({ data }) });
  const t = await r.text(); if (!r.ok) throw Error(`${method} ${path}: ${r.status} ${t}`); return t ? JSON.parse(t) : null; };

const locs = (await api('GET', `/v2/inAppPurchases/${IAP}/inAppPurchaseLocalizations`)).data;
for (const l of locs) {
  console.log(`${l.attributes.locale}: "${l.attributes.description}" (${l.attributes.state})`);
  if (process.argv.includes('--set') && l.attributes.description !== DESC) {
    await api('PATCH', `/v1/inAppPurchaseLocalizations/${l.id}`, { type: 'inAppPurchaseLocalizations', id: l.id, attributes: { description: DESC } });
    console.log(`  now "${DESC}"`);
  }
}
