# Changelog

## 1.4.1 · web release and store preparation (19 December 2026)

### Added
- **Full-screen camera scanner.** Use camera now fills the screen in portrait and landscape, with a guide frame, a Flashlight button where the camera has a torch, and continuous autofocus where supported. The capture is cropped to the guide.
- **Stronger label reading on every platform.** Straightens tilted photos, then reads up to four cleaned-up copies (contrast, local black-and-white threshold for glare, joined dot-matrix print). Fixes common OCR slips inside numbers (O→0, I→1, …), accepts "EXP 05 2027", and ignores impossible years. On the synthetic benchmark (`npm run bench:scan`) the camera path finds 29/33 dates, against 17/33 before. See [SCANNER-REPORT.md](SCANNER-REPORT.md).
- **Installable website** at shelfday.sirebuilds.com (`npm run build:web`, deployed on Vercel from GitHub `main`).
  - On-device label scanning in the browser with a self-hosted Tesseract.js 7 (English model). No image upload, and no third-party requests.
  - Offline start via a service worker, plus an in-app "A new version is ready · Reload" prompt.
  - Web manifest, icons (any and maskable), iOS Home Screen metadata, and a status-bar colour that follows the theme.
  - Install guidance in Settings → My shelf, with an Install button where the browser supports it. Explains that Safari and Home Screen storage are separate on iOS.
  - Asks the browser for persistent storage, so the shelf is less likely to be evicted.
  - Web-specific storage and reminder text in all six languages (9 new strings).
  - Security headers and a hash-locked content security policy.
  - `npm run test:web`: an end-to-end check of the built site with production headers (load, OCR, save, reload, offline, licenses, no external requests).
- `version-check.js` (part of `npm test`): the version must match in package.json, the Windows assembly, the About label, Android and iOS.
- Android release signing via a git-ignored `keystore.properties` or environment variables. Template: `android/keystore.properties.example`.
- Windows Inno Setup installer script (per-user, keeps `%LOCALAPPDATA%\Shelfday`, installs WebView2 only if missing).
- Release documentation, store listing drafts, store icons and draft screenshots in `Shelfday-Release/`.

### Changed
- **The app code is now TypeScript.** The 17 runtime files (`*.js` → `*.ts`) are type-checked in strict mode by `tsc` as part of `npm test`, with shared data types (`Product`, `Shelf`, `Category`, …) in `types.d.ts`. The build erases the types with amaro, Node.js's own type stripper, so the shipped code is the same. Build scripts and tests stay JavaScript. Requires Node.js 22.18 or newer.
- Privacy Policy and Terms now cover the public website and native apps instead of a "local preview". They add hosting, browser storage and web OCR disclosures.
- `build.ps1 -Versioned` names the output from `package.json` instead of a hard-coded version.
- iOS `Info.plist` declares `ITSAppUsesNonExemptEncryption = NO`.
- Production app ID and bundle ID set to `com.sirebuilds.shelfday` (Android `applicationId`, iOS bundle ID, Capacitor config). The Android namespace and Java package are unchanged. `npm test` now also checks ID consistency.
- Android and iOS web copies regenerated from the current shared source.

### Unchanged on purpose
- Windows host code (OCR, tray, reminders, sharing), the Android and iOS native bridges (`ShelfStore`, `ShelfController`), storage formats (reads 1–4, writes 4), artwork, themes and branding.
- Capacitor 8.7.1. Version 9 exists, but upgrading needs native device testing.

## 1.4.1 (handoff)

See [source/README.md](../../source/README.md#whats-new-in-141) and [QA.md](../../QA.md): landscape phone navigation rail, tablet Add category icon, swipe and drag fixes, future-date validation, and restore counts.
