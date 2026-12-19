# Shelfday 1.4.1 QA report

**19 December 2026 · Windows x64 · synthetic inventory only**

The shared interface passed the checks below. The Windows host ran in an isolated test profile. Physical phones and tablets, Android emulators, iOS simulators and signed native mobile builds were unavailable here. The browser results describe the tested viewport sizes and interactions. They cannot certify every button on every OS, device or keyboard.

## Results

| Check | Result | What was measured |
| --- | --- | --- |
| Responsive layouts | 1,560 passed | 13 sizes × 2 orientations × 20 screen states × 3 browser engines. Each state was inspected for relevant overflow, clipped navigation and dialog bounds. |
| Touch navigation | 16 complete runs | 646 simulated taps in Chromium and 646 in WebKit across eight layouts each. Repeated taps are included. Inputs, selectors and saved data were checked separately. |
| Localized layouts | 960 passed | 6 languages × 8 sizes × 10 states × 2 engines, including a 36-character category without spaces. |
| Category management | 7 scenarios per engine | Chromium touch gestures and WebKit mouse drags, with taps and keyboard operations. |
| Windows host | Passed | Windows OCR returned 24 September 2028 from the supplied test label. A saved item was read back. The viewport switched from 390 to 1,216 CSS pixels. PDF generation, share preparation and reminder logic passed. |
| Reports | 12 passed | Sample and Windows reports, due and category filters, private-field exclusions, a 60-entry six-page report, and a PDF in each language. |
| Mobile packaging | Web sync passed | Capacitor copied the same production HTML to both projects and registered App, Local Notifications and Share. Neither native app was compiled or installed. |

**Browser engines** were Chromium 151.0.7922.34, WebKit 26.5 and Firefox 153.0 via Playwright 1.62.1. Chromium and WebKit used mobile viewport and touch settings. Firefox provided a resizable viewport with touch support. The screen measurements use CSS pixels with a scale factor of one. The WebKit runtime on Windows is a browser test engine. Actual Safari and iOS WebViews require device testing.

| Viewport family | Portrait dimensions, also tested rotated |
| --- | --- |
| Compact and regular phones | 320 × 568, 360 × 800, 375 × 667, 390 × 844, 412 × 915, 430 × 932 |
| Small tablets and foldable layouts | 600 × 960, 673 × 841, 768 × 1024 |
| Larger tablets | 800 × 1280, 820 × 1180, 834 × 1194, 1024 × 1366 |

The 20 layout states cover shelf, appearance, icon preferences, shelf settings, category manager, category editor, removal prompt, legal menu, license screen, report panel, product creation, scanner, product edit, archive prompt, calendar, month jump, archive, insights, restock and purchase editor. These are automated layout inspections. They are separate from the tap flows and screenshot review.

The touch flows ran at 320 × 568, 390 × 844, 667 × 375, 844 × 390, 768 × 1024, 1024 × 768, 820 × 1180 and 1280 × 800. They exercised date filters, location, layout and sorting, category selection, search, scanner to manual entry, future-date rejection, leap-year calculation, quantity, save, edit, reload, calendar controls, archive and restore, insights, restock, privacy, theme, legal links, category cancellation and backup options.

## Problems found and changes made

| Observed problem | Change and evidence |
| --- | --- |
| Short landscape sidebars clipped Settings and the storage indicator. | Compact navigation keeps all five destinations reachable and moves category selection to the filter control. The initial Chromium and WebKit matrices each recorded 52 repeated overflow or off-screen findings. Both finished with zero. |
| Tablet sidebar had a blank category button. | Restored the plus icon and enlarged the touch area. See [tablet](checks/chromium-ipad-mini.png). |
| The next tap could be consumed following a left swipe. | The app now cancels the browser's scroll gesture once a category gesture is active. Both No and Yes completed on the first tap in the touch regression. Normal vertical movement on the row remains available to the list. |
| A position could lag the last pointer movement. | The release position is calculated again before the drag ends. The first category moved to the last position via auto-scroll and persisted after reload. |
| Backups with fewer categories could display a negative restore count. | Fresh restore counts the incoming categories. Restoring nine categories preserved the saved records and ordering. |
| A future opening date could be saved in WebKit. | Added an application check for future opening and archive dates, localized in all six languages. Both touch suites rejected a future opening date. A valid 49-month period from 31 January 2024 yielded 29 February 2028. |
| Firefox reported overflow on the two insights month arrows. | Reserved space for the controls and sized their icons explicitly. The Firefox matrix finished with zero layout findings. |
| The iOS project originally allowed 15.0 despite depending on native HTML dialogs. | Raised the iPhone and iPad deployment target to 15.4 based on [WebKit's feature notes](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/). This is a source configuration change awaiting a native build. |

## Other regression checks

- `test-dates.js`, `ui-test.js`, `qa.js`, `update-test.js`, `language-test.js`, `features-test.js` and `insights-test.js` passed. Additional coverage included the keyboard skip link, file chooser, camera back and capture with simulated media, delete confirmation, undo, legacy inventory migration, backup restore and merge, localization persistence, motion, reminders and opt-out.
- Tested six themes in light and dark, primary button text contrast for those 12 combinations and 48 combinations of palette, mode and icon pack for the empty-category Add product button. These checks do not constitute a complete accessibility audit.
- Category checks included an insufficient swipe, cancellation, conflicting restock names, first-to-last drag, direct position entry, reassignment with active and archived records, saved quantities, restore, keyboard shortcuts and removal of the last category.
- Full reports omit the private test notes and locations. Windows sharing stopped at the preparation step. Mobile plugin and permission scenarios used test doubles. No real notification delivery or external sharing was performed.
- The final Windows resource input, browser preview and both native web bundles matched. The Windows version is 1.4.1.0. [Build details](checks/build.json) and the individual JSON results are in `checks/`.

## Screenshots

[Phone portrait](checks/chromium-iphone.png) · [Small landscape phone](checks/chromium-iphone-se-wide.png) · [WebKit landscape](checks/webkit-iphone-wide.png) · [Tablet portrait](checks/chromium-ipad-mini.png) · [Tablet landscape](checks/webkit-ipad-air-wide.png) · [Reassignment](checks/chromium-reassign.png) · [Monthly insights](checks/chromium-390-insights.png) · [Dark mode](checks/webkit-390-night.png)

## Reproduce locally

Run from `source/`. The browser test runtime is a development tool installed separately from the app. The device scripts use temporary loopback servers and fresh browser contexts. The test runner creates synthetic records, browser screenshots, reports and JSON files locally. Run it in a working copy.

```sh
npm ci
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install chromium webkit firefox
npm test
npm run test:ui
npm run test:devices
```

If the exact browser runner is unavailable, use a compatible Playwright release and record the new engine versions. For the Windows integration check, run `.\build.ps1 -Check` in PowerShell, then `.\CheckShelf.exe` and wait for `result.json`. The test uses `qa-profile/`. After the UI and Windows runs, install `pypdf` in a Python environment and run `python verify_pdf.py` to parse the reports.

## Remaining hardware checks before release

- [ ] Build the Android and iOS projects. Test a small Android phone, large Android phone, Android tablet, compact iPhone, large iPhone and iPad. Record hardware, OS, app build and browser runtime.
- [ ] Exercise portrait, landscape, split view, keyboard open and closed, safe areas, larger text, VoiceOver and TalkBack. Check every action with each platform's pickers and system Back behavior.
- [ ] Confirm camera permission allow, deny and retry. Test photo selection, device rotation, offline OCR, unreadable labels, and manual correction before saving.
- [ ] Check cold launch, force quit, restart, updates, storage failure, backup restore and archived data on both mobile platforms. Try repeated quick gestures, ordinary scrolling, a cancelled drag and category reassignment.
- [ ] Verify real reminder delivery with permission changes, lock-screen privacy, time-zone changes, a reboot, and a cancelled schedule. Test the Windows tray and system notification behavior interactively.
- [ ] Share and cancel a PDF and JSON backup using actual OS share sheets. Confirm file access on the receiving device, especially iPad popovers. Use synthetic records.
- [ ] Validate signing, production IDs, store disclosures and native licenses. See [CLAUDE.md](CLAUDE.md).

