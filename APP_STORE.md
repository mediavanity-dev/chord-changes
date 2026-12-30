# App Store runbook

How Chord Changes gets from this folder to the App Store, from Windows with no Mac.
Same pipeline as the other apps in `../` (see `../CLAUDE.md`).

## Fixed facts

| | |
|---|---|
| App Store name | Chord Changes: Harmony Guide (changeable until submission) |
| Name under the icon | Chord Changes |
| Bundle ID (permanent) | `com.mediavanity.chordchanges`, registered 2026-11-28 |
| Devices | iPhone and iPad, iOS 16 or later |
| Code repo | `mediavanity-dev/chord-changes` (private) |
| Privacy | No account, no network requests at all (CSP `connect-src 'none'`), "Data Not Collected" |
| Pro product (permanent) | `com.mediavanity.chordchanges.pro`, non-consumable, $4.99, Family Sharing on (permanent), created 2026-11-28 |
| Free | 44 core changes (cadences, dominant motion, turnarounds, blues, modal & pop), each page complete: Hear it, Compare, voice-leading grid, term definitions, all keys |
| Pro | 27 more changes (substitutions, borrowed, chromatic pre-dominants, mediants, line clichés, modulations), sheet music (from 1.3), Quiz, Analyzer |

## Layout

    src/                      the web app (no bundler)
    src/changes.js            the catalog (71 changes); PRO_CATEGORIES in app.js decides which are Pro
    src/compare.js            the plain version each change is compared with
    src/glossary.js           the tap-to-explain terms
    src/app.js                UI, spelling, voice leading, audio, Quiz, Analyzer, Pro gating (window.setPro)
    src/notation.js           Pro sheet music: the played voicing on a grand staff as SVG; clef and accidental
                              outlines from Bravura (SIL OFL 1.1, src/licenses/Bravura-OFL.txt), no font file shipped
    src/boot.js, native.js    iPhone only: loads the StoreKit bridge (window.ChordStore)
    ios/App/App/AppPlugin.swift   the app's own plugin (JS name ChordChanges): proStatus, buyPro, restorePro
    scripts/review-shot.mjs   the in-app purchase review screenshot -> fastlane/review/pro-review.png
    scripts/build-www.mjs     src/ -> www/ (refuses anything remote or any network call)
    scripts/smoke.mjs         headless check of www/: every change renders, spelling in all keys, phone layout
    scripts/setup-ios.mjs     one-time template edits: audio plays with the silent switch on, page-colored web view, no zoom
    scripts/patch-capacitor-ios.cjs   iOS 16, arm64, encryption flag, privacy manifest
    scripts/make-icons.mjs    icon and launch images from icons/icon.svg
    .github/workflows/ios-testflight.yml   build, sign, upload to TestFlight

There is no native record: the app only remembers the last change, key and cached Pro state in web storage, which is
fine to lose (StoreKit restores Pro by itself). In a browser everything is unlocked; `?free` previews the free version.
Pro items are hidden in free, with one upgrade row at the end of the list; Quiz and Analyze tabs open the Pro sheet.

## Everyday commands

    npm start           serve src/ at http://127.0.0.1:8769
    npm run phone       serve to phones on the same Wi-Fi
    npm run build       src/ -> www/
    npm run smoke       after npm run build
    npm run ios:sync    build and copy into the iOS project

## A TestFlight build

1. `npm run build && npm run smoke && npx cap sync ios`
2. Commit and push.
3. `gh workflow run ios-testflight.yml -f runner=macos-26-intel` (the `xcode-27` runner often sits queued; Xcode 26
   builds are accepted until April 2027), then `gh run watch <id> --exit-status`.
   The run number is the build number. About $0.30 of the $12.00 monthly Actions allowance.
4. The build appears in TestFlight 5 to 30 minutes after "Upload succeeded".

Secrets `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`: set 2026-11-28 with `gh secret set`
from `../_AppStoreData/`.

## App Store Connect

- App record: https://appstoreconnect.apple.com/apps/6840470261 (SKU `chordchanges`), created 2026-11-28
- TestFlight: https://appstoreconnect.apple.com/apps/6840470261/testflight/ios (internal group "Team", automatic distribution)
- In-app purchase: https://appstoreconnect.apple.com/apps/6840470261/distribution/iaps/6840479564 (price, availability,
  localization, review screenshot and note entered)
- 1.2 (build 9, 2026-12-03): chord cards no longer spill over the text on iOS 16, audio released so the lock screen
  stops showing "localhost", status-bar strip, iPad 44pt buttons, notch padding. Phone-tested; submitted 2026-12-03, Waiting for Review, automatic release.
- 1.3 (2026-12-04, user's notes): voicing search keeps real voices (rows = voices, half-step neighbors resolve, ♭2̂/♭6̂
  fall, no doubled 7ths or dominant 3rds); voice grid wraps and labels the bass; modulation labels as numerals
  (VI7 = V7); authentic cadence says the 7th is optional; Pro sheet music (Numbers | Notes switch, key chosen).
  The user chose to let 1.2 through review and ship this as 1.3. 1.2 went live by 2026-12-04; 1.3 (build 10) was
  phone-tested and submitted 2026-12-04 with the Pro description changed to "All 71 changes, sheet music, Quiz and
  Analyzer" (the old one stays live until approved), Waiting for Review, automatic release. Review notes are entered
  on the website (the listing workflow leaves them out): paste fastlane/metadata/review_information/notes.txt there.
- Free Pro codes (2026-12-03): offer "Free Pro gift" on the Pro purchase, Offer Codes section, free, every customer,
  175 regions; 500 one-time codes (Apple's minimum batch) expiring 2027-05-31, CSV from the Download link there.
  Redeem at https://apps.apple.com/redeem?ctx=offercodes&id=6840470261&code=CODE or App Store > account > Redeem Gift
  Card or Code. No app change needed: AppPlugin's Transaction.updates / currentEntitlements turn Pro on.
- 1.5 (2026-12-29, from the user's QC notes and two reviewer agents): Pro "Play it yourself" (piano keyboards or guitar
  shapes per change, following the Sound choice; src/shapes.js plans the least hand movement); voicing engine follows
  the texts (7ths and dominant 4̂ fall, six-four falls, no parallel 5ths/8ves, no doubled tendency tones; smoke checks
  every key); Analyzer key scoring, inversion figures and matching fixed; added sixths written (add6); cards name
  inversions; root-motion glossary entry; free version hides Quiz/Analyze/Notes instead of PRO tags; pinch-zoom on.
  Pro description to become "All 71 changes, sheet music, diagrams, Quiz, Analyzer" (53 of 55 characters): the API
  refuses to edit the approved text, so change it on the purchase page when 1.5 is submitted (`node scripts/iap-description.mjs` checks).
- Submitted 2026-11-28 as 1.0 (build 3); removed from review 2026-11-29, renamed to 1.1 (allowed before the first
  release) and resubmitted with build 6 (guitar sound, chord-typing guide, silent-switch fix) and Pro. Automatic release.
- The guitar is synthesized (Karplus-Strong string, body resonances and room as a convolver); its tuning is checked by
  the smoke test. Phone control row is tight at 375 points: Hear it, Compare, key menu, sound menu.
- The listing upload stops with "No data" until the App Review contact is saved on the version page; after that,
  `gh workflow run store-listing.yml -f screenshots_only=true` uploads the screenshots.
- Next version: bump MARKETING_VERSION (twice in project.pbxproj, now 1.5) before the next upload; a train closes on approval.

## Store listing

- Text: `fastlane/metadata/` (categories Music + Education, copyright "© 2026 Daniel Jarvis"); review notes in
  `fastlane/metadata/review_information/notes.txt` are entered on the website with the App Review contact.
- Screenshots: `npm run build && node scripts/store-screenshots.mjs` writes six iPhone 6.3" (1206×2622) and six
  iPad 13" (2064×2752) images; check `fastlane/review/contact-sheet-*.png`. Pro features are captioned "with Pro".
- Upload: `gh workflow run store-listing.yml` (Linux runner, text + screenshots; doesn't submit).
- Support site: public repo `mediavanity-dev/chord-changes-support` (GitHub Pages,
  https://mediavanity-dev.github.io/chord-changes-support/), copy in `site/` with SUPPORT_EMAIL as a placeholder.
- Availability: all countries except China mainland. Release: automatic after approval.
