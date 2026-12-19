# Shelfday 1.4.1 · release handoff

Shelfday is an offline product expiry tracker for the web, Windows, Android, iPhone and iPad. This repository (GitHub `Sireee-builds/shelfday-tracker-app`) holds the source. The installable website is deployed on Vercel from `source/` to https://shelfday.sirebuilds.com. There is no signing credential or submitted store release here. Release documentation is in `Shelfday-Release/`. Follow the owner's instructions for the intended publisher account and distribution channel. Keep all inventory, reports, signing keys, backups and account credentials outside the repository.

## Start here

1. Read [QA.md](QA.md) for the exact test boundary and remaining device checks. Read [source/README.md](source/README.md) for product behavior, storage and development commands.
2. The owner can try `Shelfday-1.4.1.exe` on Windows x64. Exit the old instance through its tray menu before starting this build. Versions use the same local inventory. Make a private JSON backup before testing an upgrade with real data.
3. The website build is `npm run build:web` (output `dist/`). It adds in-browser OCR, an offline service worker and PWA metadata through `web.ts`, `web-build.js` and `sw.ts`. Do not deploy `www/index.html` directly: it lacks those parts. Run `npm run test:web` before each deploy.
4. Open the handoff folder as the workspace so this file is visible. Run build commands from `source/`. The application source is there. The surrounding folder contains the binary and QA evidence for the owner.

## Build the shared app

Use Node.js 22.18 or newer and npm. Dependency installation and native build tools may require a network connection. Preserve the lockfile. See the [Capacitor environment guide](https://capacitorjs.com/docs/getting-started/environment-setup) for platform tools.

```sh
cd source
npm ci
npm test
npm run build
npm run mobile
```

The app code is TypeScript (`*.ts`, strict). `npm test` type-checks it with `tsc` (`tsconfig.json`, plus `tsconfig.sw.json` for the service worker). Shared types are in `types.d.ts`. Build tools and tests stay JavaScript. `bundle.js` erases the types with amaro (`strip-types.js`) and assembles HTML, CSS, the resulting JavaScript, the local font, PDF support, icons, artwork, translations and license notices. Change the files in `source/`. Rebuilding replaces `www/index.html`, `app.html` and the public files copied into native targets. The mobile command also regenerates icons and runs Capacitor sync. Always resync after edits. Preserve the custom native bridges when updating Capacitor.

| Area | Files to start with |
| --- | --- |
| Storage, expiry logic and upgrades | `data.ts`, `dates.ts`, `app.ts`, `restore.ts`, `types.d.ts` |
| Layout, categories, gestures | `index.html`, `controls.ts`, `categories.ts`, `motion.ts`, `categories.css`, `responsive.css` |
| Artwork, preferences and language | `art.ts`, `drawings.ts`, `packs.js` (icon generator), `language.ts`, `languages.txt` |
| Scanner, reports, reminders and archive | `scan.ts`, `scanner.css`, `scan-bench.js`, `report.ts`, `alerts.ts`, `restock.ts`, `insights.ts` |
| Windows host | `Shelfday.cs`, `Reader.cs`, `WindowsShare.cs`, `Reminders.cs` |
| Android bridge | `android/app/src/main/java/app/shelfday/local/` |
| iOS bridge | `ios/App/App/ShelfStore.swift`, `Base.lproj/Main.storyboard` under the same App folder |
| Notices | `notices.js`, `third-party/`, in-app Settings → Privacy & terms |

## Prepare the intended release

- Application version is **1.4.1**. Current Android version code and iOS build number are **6**. Check for already-used build numbers in the owner's store accounts before choosing a release number. Change version fields together in package metadata, Windows assembly and build output, the About panel and native projects.
- The production app ID and bundle ID is `com.sirebuilds.shelfday`, chosen by the owner. The Java package and Android namespace remain `app.shelfday.local`. Match any existing released identifiers and signing identity for upgrades. Keep `capacitor.config.json`, Android application ID, resource strings, URL scheme and Xcode bundle settings consistent. If changing the Android namespace, also update Java packages, paths and activity references. Changing an installed app's identity can separate it from its old data.
- The app reads backup formats 1–4 and writes format 4. Category order is significant. Preserve active, archived and restock references in every migration. Archive insights describe the current archive. Privacy mode hides names in new reminders only. The PDF is a readable report. The private JSON backup contains the full shelf and is unencrypted.

### Android

1. Open `npx cap open android` from `source/`. The checked-in project uses Android SDK 36, min SDK 24 and Gradle wrapper 8.14.3. Configure the SDK and compatible JDK locally. On Windows the debug build command is `.\android\gradlew.bat -p android assembleDebug`. On macOS or Linux use `sh android/gradlew -p android assembleDebug`.
2. Inspect the merged release manifest. Preserve the private file store, bundled Latin ML Kit reader, optional camera and file provider. The source manifest removes Internet and exact-alarm permissions. Exercise permissions, cold start, OCR, scheduled alerts and sharing on real hardware.
3. Review [ML Kit's Android disclosure guidance](https://developers.google.com/ml-kit/android-data-disclosure) for SDK diagnostics. Check actual packaged SDK behavior before completing Data safety. Build a signed AAB with the owner's upload key and use an internal testing track when authorized. Follow the [Capacitor Google Play guide](https://capacitorjs.com/docs/android/deploying-to-google-play).

### iPhone and iPad

1. On a Mac run `npm ci`, `npm run mobile` and `npx cap open ios`. Allow Xcode to resolve Swift Package Manager dependencies. Select the owner's team, bundle ID and provisioning. The app targets iPhone and iPad. Its minimum deployment target is now 15.4 because the interface depends on [WebKit's native dialog support](https://webkit.org/blog/12445/new-webkit-features-in-safari-15-4/).
2. Keep `ShelfController` in the main storyboard and `ShelfStore.swift` in Compile Sources. Verify Vision OCR, camera and photo usage descriptions, native share sheets on iPad and the privacy manifest in the built archive.
3. Test on devices. Archive and validate in Xcode. Use TestFlight for a pilot once distribution is authorized. Follow the [Capacitor App Store guide](https://capacitorjs.com/docs/ios/deploying-to-app-store).

### Windows

Run `.\build.ps1 -Versioned` in PowerShell from `source/`. It builds `..\outputs\Shelfday-1.4.1.exe` for x64 using .NET Framework, Windows metadata and the pinned WebView2 SDK. The supplied build is unsigned. Test the signed release on a clean machine before distributing. See [QA.md](QA.md) for the separate test build.

## Before public release

- Complete the hardware checklist in [QA.md](QA.md). Check the [local notifications plugin guide](https://capacitorjs.com/docs/apis/local-notifications) while testing permission states and delivery after a restart.
- Review the current publisher, support and legal text with the owner. The supplied contact is `sire.builds@zohomail.com`. Prepare the publisher's public privacy and support URLs, disclosures, age rating, localized copy, real-device screenshots and app listing. Recheck notices against the final native dependency graphs.
- Use synthetic data for screenshots and demos. Exclude local device files and build artifacts from version control. Keep signing material in the owner's secure storage. Record build numbers, test devices, release notes and outstanding issues before promoting a release.

