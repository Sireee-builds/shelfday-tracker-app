# Privacy and compliance review

Reviewed against the source in this repository, December 2026. This is a technical review, not legal advice. Have the final texts reviewed for your country of residence.

## What the app actually does with data

| Platform | Stored where | Leaves the device? | Third-party code that may send data |
| --- | --- | --- | --- |
| Website | Browser `localStorage` key `shelfday.v1` on shelfday.sirebuilds.com | **No.** Only the user's own exports (PDF, JSON backup) | **Vercel (host)** receives standard request data (IP address, user agent, URL, time) when files are downloaded. Vercel's privacy notice says it collects IP addresses and derived city/country ([Vercel](https://vercel.com/legal/privacy-notice)). Tesseract.js is self-hosted and makes no third-party requests. Verified by an automated test that fails on any external request |
| Windows | `%LOCALAPPDATA%\Shelfday\products.json` (plain JSON) | No | Microsoft WebView2 Runtime and Windows OCR (system components under Microsoft's terms) |
| Android | App-private file | App has **no INTERNET permission** | **Google ML Kit** processes images on-device but sends usage and diagnostic metrics to Google (device info, app info, per-installation identifiers, event types, error codes) ([Google](https://developers.google.com/ml-kit/android-data-disclosure), [ML Kit terms](https://developers.google.com/ml-kit/terms)). The app's own manifest removes INTERNET, but **verify the merged manifest**: if Google Play services' transport still has network access, the metrics may be sent |
| iOS | App container | No | Apple Vision (system framework) |

No accounts, ads, analytics, tracking, cookies, cloud sync, push servers or external databases exist on any platform. Keep it that way unless you decide otherwise. Any addition changes everything below.

## In-app legal texts (Settings → Privacy & terms)

Updated in this preparation from "local preview" wording to production wording covering web, Windows, Android, iPhone and iPad. Changes:

- Website storage behaviour: per browser, cleared with site data, separate Safari and Home Screen storage on iOS
- A "Website hosting" section (Vercel request logs, no cookies or analytics, offline cache)
- Web OCR (runs in the browser; reader files downloaded from the same site; photo not uploaded)
- A "Shelfday is free to use" statement and a change-notice sentence
- Effective date 19 December 2026. Contact `sire.builds@zohomail.com`

### Information you still need to provide

1. **Publisher identity:** your legal name or business name, and country. Stores display it, and privacy laws (GDPR, for example) expect the controller to be identified. Add it to the first paragraph of the Privacy Policy and Terms, and set it in the installer (`AppPublisher` in `Shelfday.iss`).
2. **Public URLs:** stores require a privacy policy at a public web address, not only in-app. Recommended: publish `https://shelfday.sirebuilds.com/privacy` and `/support`. This needs a small static page, which I can add when you approve the wording.
3. **Governing law / jurisdiction** for the Terms, if you want one. Ask a lawyer.
4. **Android ML Kit metrics:** decide the Data safety answer after checking the merged manifest (see below).
5. **Translations:** legal documents are English-only, which the app states. Native speakers should review the new interface strings in Filipino, Indonesian, Spanish, French and Portuguese.

## Google Play Data safety (draft answers)

Based on the ML Kit disclosure guidance. Re-verify with the final merged manifest and the current ML Kit page before submitting.

- **Does your app collect or share any of the required user data types?** Yes, because of ML Kit diagnostics, **unless** you confirm no network transport is present.
  - Collected: **App info and performance → Diagnostics** (ML Kit). **Device or other IDs** (per-installation identifier used by ML Kit).
  - Purpose: Analytics / App functionality (diagnostics). Not shared with third parties. Processed ephemerally: No.
  - Encrypted in transit: **Yes** (ML Kit uses HTTPS).
  - Users can request deletion: no account exists. Explain that inventory data is local and removed by uninstalling.
- Photos and camera images: processed on-device only, **not collected**.
- Product names, notes and dates: stored on-device only, **not collected**.
- Also declare: no ads, app not designed for children.

## Apple App Privacy (App Store Connect)

- **Data Not Collected.** Vision runs on-device. The app has no network code of its own. Capacitor core has no telemetry.
- Privacy manifest `PrivacyInfo.xcprivacy` declares no tracking and no collected data. Xcode's *Generate Privacy Report* on the archive should show the same, so check it after archiving.
- Export compliance: `ITSAppUsesNonExemptEncryption = NO`.

## Microsoft Store

- Privacy policy URL required (the app accesses the camera).
- Data collection: none by the app. WebView2 Runtime is a Microsoft system component with its own diagnostic settings.

## Web-specific notes

- Content Security Policy: the inline script is hash-locked. Only same-origin scripts, workers and fetches are allowed. No `unsafe-eval`, except `wasm-unsafe-eval` scoped to `/ocr/` files.
- Permissions-Policy allows the camera only for the site itself.
- Do **not** enable Vercel Web Analytics or Speed Insights without updating the policy and these answers.

## Open-source licenses

The in-app list is generated by `notices.js` from installed packages, and the build fails if a license file is missing. The website build adds Tesseract.js, tesseract.js-core, wasm-feature-detect, idb-keyval, regenerator-runtime, zlibjs, bmp-js and is-url, plus a notice for the English model (Apache-2.0), buffer (MIT) and ieee754 (BSD-3-Clause) (`third-party/web-ocr-NOTICE.txt`). Before each store release, recheck the native dependency trees: Android (`./gradlew :app:dependencies`, including ML Kit and AndroidX) and iOS (the SPM package list).
