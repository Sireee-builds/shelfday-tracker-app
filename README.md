# Shelfday

Shelfday is a private, offline expiry tracker for food, drinks, perfume, cosmetics, medicine and household products. Your shelf stays on your device. There are no accounts, ads, analytics or cloud sync.

- **Web app:** https://shelfday.sirebuilds.com. Open it on a phone and choose **Add to Home Screen** to install it.
- **Version:** 1.4.1

## Repository layout

| Path | Contents |
| --- | --- |
| `source/` | The application: shared TypeScript/CSS/HTML interface, Windows WebView2 host (C#), Capacitor Android and iOS projects, tests |
| `source/web.ts`, `source/sw.ts`, `source/web-build.js` | Website-only code: on-device OCR, offline service worker, install guidance, PWA output |
| `source/vercel.json` | Vercel build settings and security headers for the website |
| `Shelfday-Release/` | Release documentation for web, Windows, Android and iOS, store listings, privacy compliance, QA and the release checklist |
| `CLAUDE.md`, `QA.md` | Developer handoff and the 1.4.1 QA report |
| `checks/` | Evidence from the 1.4.1 browser and Windows test runs |

## Technology

| Layer | Language | Where |
| --- | --- | --- |
| Interface and app logic (all platforms) | **TypeScript** (strict, no framework), CSS, an HTML template | `source/*.ts`, `source/*.css`, `source/index.html` |
| Website extras | TypeScript (service worker, in-browser OCR via Tesseract.js / WebAssembly) | `source/web.ts`, `source/sw.ts` |
| Windows host | **C#** (.NET Framework 4.8, WinForms, WebView2) | `source/*.cs` |
| Android bridge | **Java** (Capacitor 8, Google ML Kit OCR) | `source/android/app/src/main/java/` |
| iPhone/iPad bridge | **Swift** (Capacitor 8, Apple Vision OCR) | `source/ios/App/App/ShelfStore.swift` |
| Build and tests | JavaScript on Node.js 22.18+, Playwright | `source/bundle.js`, `source/web-build.js`, `source/*-test.js` |

The TypeScript is type-checked with `tsc` in strict mode (`npm run typecheck`, also part of `npm test`). The build erases the type annotations with [amaro](https://github.com/nodejs/amaro), the type stripper Node.js itself uses, so the shipped JavaScript is the code as written, minus its types. Shared types such as `Product` and `Shelf` live in `source/types.d.ts`.

`source/www/index.html` is a **generated** single-file bundle of the code above. It is marked as generated in `.gitattributes`, so GitHub's language bar reflects the hand-written source.

## Build

Use Node.js 22.18 or newer.

```sh
cd source
npm ci
npm test          # type check, date rules, version and app ID checks
npm run build     # shared app for Windows/Android/iOS -> www/index.html
npm run build:web # installable website -> dist/
```

See [Shelfday-Release/DEPLOYMENT.md](Shelfday-Release/DEPLOYMENT.md) for every platform.

## Data and privacy

Inventory data never leaves the device unless you export a PDF or a backup yourself. On the website, label photos are read in the browser by a self-hosted copy of Tesseract.js. See [PRIVACY-COMPLIANCE.md](Shelfday-Release/Documentation/PRIVACY-COMPLIANCE.md).

Never commit signing keys, keystores, provisioning profiles, passwords, real inventories or backups to this repository.
