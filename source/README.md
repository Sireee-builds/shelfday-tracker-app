# Shelfday

A local expiry tracker for groceries, perfume, cosmetics, health products, household supplies and anything else with a date. Windows has a working executable. The Android and iOS folders contain Capacitor projects for local development. No server, remote repository or store account is configured.

## Try the Windows app

1. Exit any earlier Shelfday instance, including its tray icon, and open `Shelfday-1.4.1.exe` from the handoff folder. It uses the WebView2 runtime and the installed Windows OCR language.
2. Try **Preview a sample shelf** while your shelf is empty. Sample changes disappear as soon as you leave the preview. Open any row to edit it. Exit the preview before adding your own products.
3. Choose **Scan label** and **Choose photo**. Select `label.png` in this source folder or use a well-lit photo of the printed date. The example has two dates. Choose **24 Sept 2028**, type a name, select a category and save. You can also use a camera or paste an image.
4. To enter a date yourself, select **Add product**. For a cream marked 12M choose **After opening**, then enter the opening date and 12 months. **Both** compares the opening limit with the printed date and tracks the earlier one.
5. Open **Settings → My shelf** and choose **Phone layout** to try the narrow screen. Use **Desktop layout** to switch back. The same inventory and Windows camera are used in either size.

## What's new in 1.4.1

Landscape phones have a compact navigation rail. The tablet rail shows the Add category icon. A swipe leaves the removal dialog ready for the next tap. The editor rejects future opening and archive dates across engines. Restoring a shelf with fewer categories now gives a meaningful count.

- Drag a category by its dotted handle in the sidebar, in the phone category picker or in Settings → My shelf → Manage categories. Tap the handle to edit its position directly. A focused category also accepts Alt + Up or Down and Delete.
- Swipe a category left to request removal. Choose **No** to cancel, or **Yes, delete** to confirm. If it contains products or restock items, choose where to keep them. To preserve duplicate restock entries, categories with conflicting restock names are omitted from the choices. If no suitable destination remains, a new uncategorized group keeps those entries together. Your category order is stored in full backups. Sample changes stay in the sample shelf.
- **Settings → My shelf → Privacy mode** hides names in new reminders. It starts off. It does not remove delivered notifications or change PDFs or backups.
- Under **Archive → Monthly insights**, choose entries or units, a month, and an outcome. Select **Undated** to add dates to older records. The chart follows current archived products and excludes records that have been restored or deleted.

## Other features

See [QA results](../QA.md) for the checks performed on this version and [the release handoff](../CLAUDE.md) for build instructions and outstanding device checks.

- **Settings → My shelf → Daily reminders** enables a single daily summary. Enable Privacy mode to hide product names. Choose the time there and select the lead time on individual products. Use **Off** to exclude an item. Only active products are eligible, up to and including the expiry date. Notifications may appear on your lock screen. Use **Test reminder** to check your device.
- When enabled, the Windows close button hides the window. Open Shelfday again by double-clicking its tray icon. Right-click it to quit. Reopen after restarting Windows. Nothing is added to Windows startup. Mobile devices are set to queue the next 60 eligible daily summaries and refresh them when the app resumes. The browser preview only shows in-app reminders while open.
- **Restock** stores an offline shopping list. Enter an item manually, use **Add to restock** on a saved product or select **Buy again** on the archive confirmation screen. Tick an item to move it into the cart. **Add to shelf** asks for the new date and removes the list item only after saving. Saving a separate new batch with the same name and category also clears the matching item.
- Tap a saved location under the filter controls to narrow your shelf. Select it again or choose **All locations** to clear it. Spices, Supplements, Batteries and Sun care are available with custom illustrations. The original six categories remain in place.
- The plus sign on the empty category button now matches the label. Dropdowns have theme colors, checkmarks and a border on supported WebViews. Other devices use their platform picker.

## Other controls

- In **Settings → Appearance → Language**, choose English, Filipino, Bahasa Indonesia, Español, Français or Português (Brasil). English is the default. The selection persists locally, including after resetting appearance. Your own text, theme names, legal documents, platform dialogs and the scanner language are separate. Before release, have native speakers review the interface and reports.
- Translation strings are in `languages.txt` in that order, one line per English key. The build checks for missing translations and duplicate keys. Use `language.ts` for date formatting, dynamic text and the list of supported locales.
- Switch categories, tabs, calendar months and settings with short, interruptible transitions. Change **Settings → Appearance → Smooth transitions** to disable them. The device’s reduced-motion preference takes priority.
- Add a **Storage location** such as "Bathroom cabinet" to a product. The search box can find it again. Additional batches start with that same location.
- In **Calendar**, select the month heading, then enter a year, choose a month or go straight to **Next expiry**. The counts include active products.
- Use **Share your shelf** near Scan or **Settings → My shelf → Share & back up**. Choose a readable PDF or a full backup. See [Data and backups](#data-and-backups).

## Personalization and categories

- The new Shelfday mark and 20 original category illustrations are also available as SVG and PNG files in `artwork`. Run `node export-art.js` to regenerate them.
- Select the plus beside **Categories**, choose **Add category** in the product form, or open the **Categories** menu on a phone. Edit names and artwork in **Settings → My shelf → Manage categories**. You can move or remove any category, including the built-in ones.
- **Settings → Appearance** includes Juniper, Lagoon, Iris, Rosewood, Honey and Slate. Choose light or dark independently. Switch among Outline, Duotone, Bold and Solid icon styles. Expand **Customize navigation icons** for three alternatives for each main destination. Choose Soft, Pill or Square buttons and List or Cards.
- Add a quantity for a group sharing one expiry. Open an existing item and choose **Add another batch** to reuse its name, category and notes. Enter a new date, then save as a separate entry. The original product is unchanged.
- **Settings → Privacy & terms** contains the local preview Privacy Policy, Terms & Conditions, licenses and the provided legal contact. The texts describe the local build and need publisher review before a store release.
- Appearance choices persist when using the sample shelf. Sample products and category edits are temporary. Sample shelves can produce a sample PDF. Leave the preview to save or restore real backups.
- Older records receive the default illustrations and quantity one. The updated app reads inventory versions 1–4 and writes the version 4 format on the next save. Do not open the updated inventory in the previous app. Restoring onto a populated shelf merges categories by ID, then name, and preserves local preferences and existing records.


## How dates work

- The scanner reads printed text in a photo. It does not decode a barcode, check a batch database or infer a shelf life. The name and category are entered separately.
- Compare each suggestion with the physical label. Numeric dates such as 03/04/27 may have two readings. Two-digit years are interpreted as 20xx. Month-only dates suggest the last calendar day of the month, marked as such. Review the date in the form before saving.
- An opening period adds calendar months and clamps to the final day of the target month if needed. January 31 plus one month becomes February 28 or 29. If both dates are entered, the earlier date appears on the shelf.
- **Due soon** includes today and the next 14 days by default. Change that period in Settings. Yesterday and earlier appear under **Expired**. These are calendar reminders. The app cannot determine whether a product is safe.
- The app updates while open and when brought back into view. Optional reminders depend on device settings. There is no cross-device synchronization.

## Data and backups

Windows stores plain JSON in `%LOCALAPPDATA%\Shelfday\products.json` for the current Windows user. The executable also extracts the Microsoft WebView2 loader and keeps its browser profile in that folder. Scanning sends image data only to the local reader. The application saves the selected dates and product details, without storing label photographs in the inventory.

Each phone uses its own app-private file. Save a **Full backup** before uninstalling, resetting app data or switching devices.

- **PDF report** includes the active products you select. You can choose all, expired and due soon, or one category. It omits notes, locations, archived entries and preferences. Use it for reading or printing. Some characters are drawn as images to preserve their appearance.
- **Full backup** contains the complete inventory and preferences in plain JSON, including notes and locations. Keep this file private. Only a full backup can restore your shelf.
- On Windows, choose **Save PDF** or **Save backup** for a local file. **Save & share** saves a copy first, then opens the Windows sharing panel. Canceling that panel leaves the saved copy. On phones, **Share** opens the system menu. Choose a local destination if you want the file to stay on the device.
- To restore, open **Share your shelf → Full backup → Restore from an existing backup** and review the count before confirming. If the shelf has no products and only the original categories, the backup restores its preferences as well, except for the on/off reminder switch. Restock entries are included in full backups. Otherwise Shelfday adds missing records and keeps existing IDs unchanged, including any local edits.

## Continue from a different account

Copy the whole source folder or its ZIP to your other workspace. No login or account-specific path is needed by the app. The source contains no live inventory, signing key, developer account or access token. To move your inventory separately use the backup workflow above.

### Shared interface

Use Node.js 22.18 or newer with npm. From the project folder run

```sh
npm ci
npm test
npm run build
```

The app code is strict TypeScript (`*.ts`), with shared types in `types.d.ts`. `npm test` runs the type check (`npm run typecheck`), the date rules and the version and app ID checks. The build erases the type annotations with amaro, the type stripper Node.js uses, and inlines the resulting JavaScript. Build scripts and tests are plain JavaScript.

Open `www/index.html` to inspect the shared interface. This browser-only preview has separate browser storage. Native OCR is available in the installed apps. The HTML, CSS, artwork, date logic, scanner and interaction source live at the top level. Edit these files, then rebuild. The generated copies inside each platform are replaced on sync.

The optional development test `npm run test:ui` requires Playwright and a local Chromium test runtime. If needed, run `npm install --no-save playwright` and `npx playwright install chromium` on your development machine. It exercises the web UI with fake media and a phone bridge stub. It does not use your webcam or inventory.

### Label scanner

**Use camera** opens a full-screen camera with a guide frame. The capture is cropped to the frame. A Flashlight button appears when the camera supports a torch. `scan.ts` straightens the picture and reads up to four cleaned copies, stopping at the first expiry date. `npm run bench:scan` measures the reader on synthetic package photos. See [SCANNER-REPORT.md](../Shelfday-Release/Documentation/SCANNER-REPORT.md).

### Website (installable web app)

`npm run build:web` writes the website to `dist/`. It is the same interface as the native apps, with:

- **Label scanning in the browser.** A self-hosted copy of Tesseract.js (English model) reads the photo on the device. The reader's files are downloaded from the same site on the first scan, then kept for offline use. No image is uploaded.
- **Offline start.** The service worker (`sw.ts`, built to `sw.js`) caches Shelfday's own files. Inventory data stays in the browser's local storage (`shelfday.v1`) and never passes through the service worker.
- **Install guidance and app metadata.** There is a web manifest, icons, an iOS Home Screen title and a status-bar colour that follows the theme. Settings → My shelf explains how to install.
- **A strict content security policy.** The inline app script is locked to its SHA-256 hash, and only same-origin files can load.

Reminders on the website appear only while Shelfday is open. Background reminders need the native apps. `npm run test:web` serves `dist/` locally with the `vercel.json` headers and checks loading, OCR on `label.png`, saving, reload, offline start and the license list.

Vercel builds from `source/` with `vercel.json`: `npm ci`, then `node bundle.js web`, which outputs `dist`.

### Windows

Use a 64-bit Windows 11 PC with Windows PowerShell or PowerShell 7, .NET Framework 4.8, WebView2 and an installed Windows OCR language. Run `.\build.ps1` from PowerShell. The first build downloads a hash-checked Microsoft WebView2 SDK into the project folder. It writes `..\outputs\Shelfday.exe`. No local HTTP service is required.

For a separate Windows smoke test, run `.\build.ps1 -Check` and launch `.\CheckShelf.exe`. It uses `qa-profile` next to the test binary, reads the supplied test photo, saves a test record, switches window size and writes `result.json` and `host.png` to the working directory. The test build also saves a sample PDF in qa-profile and prepares a Windows share without sending it. The test build closes itself. To check the output of both test suites, install pypdf for Python 3 and run python verify_pdf.py after the Windows smoke test and UI tests finish.

### Android and iPhone

Run `npm run mobile` after editing the shared interface. This rebuilds the packaged UI and icons and synchronizes the two native projects. The production app ID and bundle ID is `com.sirebuilds.shelfday`. It is permanent once published. The Java package stays `app.shelfday.local`.

- **Android** uses Android Studio, Android SDK platform 36 and an appropriate Gradle JDK such as JDK 21. Run `npx cap open android`. For a local debug APK use `android\gradlew.bat -p android assembleDebug` from Windows with your Android SDK configured. The native reader uses bundled ML Kit Latin text recognition. The app manifest removes the Internet permission.
- **iPhone** needs a Mac with Xcode compatible with Capacitor 8. Run `npm ci` and `npm run mobile` on the Mac, then `npx cap open ios`. Allow Swift Package Manager to resolve dependencies. Select a local signing team for physical device testing. The iPhone reader uses Apple Vision.

The first developer build may need network access to fetch dependencies. The app has no backend. Neither mobile target has been compiled or exercised on hardware yet. Check camera permissions, photo selection, offline recognition, cold start, saving, sharing and restoring backups, safe areas and keyboard behavior on real devices before release. Review third-party SDK behavior, platform privacy declarations, signing and store requirements before publishing.

## Design and dependencies

Original Shelfday illustration and mark. Interface review guided by [Taste Skill](https://github.com/Leonxlnx/taste-skill) and [Unslop by Damir Sokolovsky](https://github.com/heydamir/unslop) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Their scripts are not required to run the app. The interface includes Plus Jakarta Sans, [Lucide](https://github.com/lucide-icons/lucide) and [Phosphor](https://github.com/phosphor-icons/core). The in-app license section includes the compiled list from notices.js. It covers the interface assets, PDF libraries, Capacitor components and Microsoft WebView2 SDK. The previous mobile filesystem plugin and its disputed dependency are removed. The native ShelfStore bridge prepares share files in each device’s local cache, and the notification plugin is listed with its MIT license. Check the final native dependency trees and SDK terms after the signed builds.


