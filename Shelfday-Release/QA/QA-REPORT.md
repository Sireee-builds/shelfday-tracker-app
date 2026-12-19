# QA report · 1.4.1 web release and store preparation

**19 December 2026 · Linux cloud workspace · Chromium 158 (Playwright) · synthetic data only**

This report covers the work done in this preparation. The earlier 1.4.1 matrix (1,560 responsive layouts across Chromium, WebKit and Firefox, plus the Windows host integration) is in [../../QA.md](../../QA.md) and still applies to the shared interface.

## Results

| Check | Result | Evidence |
| --- | --- | --- |
| TypeScript type check (strict, `tsc` 7) | ✅ 0 errors in the app code and the service worker | `npm run typecheck`, part of `npm test` |
| TypeScript conversion leaves behaviour unchanged | ✅ Built `www/index.html`, `app.html`, `dist/index.html` and `dist/sw.js` compared against the pre-conversion builds after whitespace normalisation. The only differences are erased types, added grouping parentheses and explicit `String()`/`+` conversions where the value was already converted | Manual diff review |
| Date rules (`test-dates.js`) | ✅ Passed, including new OCR-slip and "EXP 05 2027" cases | `npm test` |
| Label scanner benchmark (new) | ✅ 33 synthetic package photos: camera crop finds 29 (was 17 with the old reader), whole photo 23. Chromium, desktop CPU, synthetic images only | [scan-bench.txt](scan-bench.txt) |
| Full-screen camera (new) | ✅ Portrait 390×844, landscape 844×390 and desktop 1280×800 with a fake camera: video fills the screen, guide crop maps to the frame, capture returns to the dialog, no page errors | Playwright screenshots |
| Version consistency (new) | ✅ 1.4.1 everywhere · Android versionCode 6 · iOS build 6 | `npm test` |
| UI regression: `ui-test`, `qa`, `update-test`, `language-test`, `features-test`, `insights-test` | ✅ All passed after the shared-code changes. Covers migration, backup merge and restore, privacy, 48 buttons, six locales, sharing, reminders and insights | `npm run test:ui`, exit 0, issue lists empty |
| Website end-to-end (new) | ✅ Passed | [web-test-chromium.txt](web-test-chromium.txt) |
| · Loads under the production CSP and headers, no console errors | ✅ | |
| · **No external network requests** (asserted) | ✅ | |
| · On-device OCR reads `label.png`: **24 Sept 2028** found, plus two dates correctly flagged as likely manufacture dates | ✅ | |
| · Save, reload, data persists | ✅ | |
| · Service worker controls the page. **Offline reload** opens the app with the data | ✅ | |
| · Manifest and all icons resolve. Install guidance visible. Web OCR licenses listed | ✅ | |
| Vercel production build | ✅ READY. Byte-identical output to the local build (build id `bf87cfabbf`) | Vercel deployment `dpl_6pZSQjq9muvmsfebNVrQMtK451KU` |
| **Live production test** (https://shelfday.vercel.app) | ✅ Same end-to-end test passed against production. Live headers confirmed: HSTS, CSP on `/ocr/`, Permissions-Policy, nosniff, frame denial. OCR in 1.2 s | [web-test-production.txt](web-test-production.txt) |
| **Custom domain** (https://shelfday.sirebuilds.com) | ✅ Cloudflare CNAME (DNS only) verified by Vercel. HTTPS 200. The same end-to-end test passed on the domain, OCR in 1.4 s | [web-test-production-domain.txt](web-test-production-domain.txt) |
| Store screenshots | ✅ Rendered at exact sizes: 1080×1920, 1320×2868, 2064×2752, 1920×1080 | `../Store-Assets/screenshots-draft/` |
| Dependency audit | ✅ `npm audit --omit=dev`: 0 vulnerabilities | |

## Problems found and fixed

| Problem | Fix |
| --- | --- |
| A plain static upload of the app would label itself "Browser preview", and scanning would fail ("Open the Windows, Android or iPhone app…") | Added a real web build: in-browser OCR, production wording, install guidance |
| The inline-script CSP hash mismatched in the browser (CRLF inside the bundled PDF library) | The web build normalises line endings before hashing. Caught by the new test |
| Privacy Policy and Terms described a "local preview" and did not mention website hosting | Updated for the public release (see PRIVACY-COMPLIANCE.md) |
| Windows output name hard-coded `1.4.1`, and nothing checked the six places a version appears | `build.ps1` reads `package.json`. `version-check.js` added to `npm test` |
| No secure Android release-signing path | Signing from a git-ignored properties file or environment variables |
| iOS uploads would ask the export-compliance question every time | `ITSAppUsesNonExemptEncryption = NO` |
| Apple keyword draft was over 100 characters | Trimmed to 98 |

## Not verified in this preparation (needs hardware, accounts or network access)

- **Real browsers on devices:** Safari on iPhone/iPad (Home Screen install, storage separation, camera in standalone mode, OCR speed on a phone), Chrome on Android (install prompt), Firefox. Only Chromium was available here, and WebKit/Firefox engines were not installed.
- **OCR quality** on varied real labels (curved, glossy, small print). Only the supplied test label was used. Tesseract's English model on the web is expected to be weaker than ML Kit or Apple Vision. Users can always type the date.
- **Android:** not compiled (SDK hosts blocked). No APK or AAB.
- **iOS:** not compiled (needs macOS and Xcode).
- **Windows:** not rebuilt here. The existing 1.4.1 EXE was tested in the handoff. The installer script is not compiled.
- Real notification delivery, OS share sheets, VoiceOver and TalkBack. See the hardware checklist in ../../QA.md.

## Reproduce

```sh
cd source
npm ci
npm test
npm run test:ui        # needs Playwright + Chromium
npm run test:web       # WEB_ENGINES=chromium,webkit,firefox to add engines if installed
```
