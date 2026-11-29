// The in-app purchase review screenshot: the Pro sheet as a free user sees it, at iPhone size, with the price.
// npm run build && node scripts/review-shot.mjs  →  fastlane/review/pro-review.png (1170×2532)
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
const b = await chromium.launch({ channel: process.platform === 'win32' ? 'msedge' : 'chrome' });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, colorScheme: 'light' });
await p.addInitScript(() => { window.ChordStore = { price: '$4.99', buy: async () => ({}), restore: async () => ({}) }; });
await p.goto(pathToFileURL('www/index.html').href + '?free');
await p.click('#get-pro');
await p.screenshot({ path: 'fastlane/review/pro-review.png' });
await b.close();
console.log('Wrote fastlane/review/pro-review.png');
