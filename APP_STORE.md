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
| Business model | Not decided yet (free for now; no in-app purchase) |

## Layout

    src/                      the web app (no bundler): index.html, changes.js (the catalogue), app.js (UI, spelling, audio)
    scripts/build-www.mjs     src/ -> www/ (refuses anything remote or any network call)
    scripts/smoke.mjs         headless check of www/: every change renders, spelling in all keys, phone layout
    scripts/setup-ios.mjs     one-time template edits: audio plays with the silent switch on, page-coloured web view, no zoom
    scripts/patch-capacitor-ios.cjs   iOS 16, arm64, encryption flag, privacy manifest
    scripts/make-icons.mjs    icon and launch images from icons/icon.svg
    .github/workflows/ios-testflight.yml   build, sign, upload to TestFlight

There is no native record: the app only remembers the last change and key, in web storage, which is fine to lose.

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
from `../Alchemy_AppStoreData/`.

## App Store Connect

- App record: https://appstoreconnect.apple.com/apps/6840470261 (SKU `chordchanges`), created 2026-11-28
- TestFlight: https://appstoreconnect.apple.com/apps/6840470261/testflight/ios

## Still to do before submission

Business model (free / Pro), support and privacy pages, listing text, iPhone 6.3" and iPad 13" screenshots,
App Privacy, age rating, review notes.
