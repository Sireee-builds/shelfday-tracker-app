# iPhone and iPad deployment (App Store)

**Status:** ⛔ Not compiled. This preparation ran on Linux, and iOS builds need macOS with Xcode. **No iOS build has been compiled or verified.** Source-level preparation is done (below).

## Project facts (verified in source)

| Item | Value |
| --- | --- |
| Capacitor | 8.7.1, Swift Package Manager (no CocoaPods) |
| Devices | iPhone and iPad (`TARGETED_DEVICE_FAMILY = 1,2`) |
| Minimum iOS | 15.4. The interface needs WebKit's native `<dialog>`. Apple requires 13 or later from 9 Sept 2026, so this is fine |
| Bundle ID | `app.shelfday.local` (**development only, must change**) |
| Version / build | 1.4.1 / 6 |
| OCR | Apple Vision (on-device) via `ShelfStore.swift` |
| Custom code to preserve | `ios/App/App/ShelfStore.swift` (in Compile Sources) and `ShelfController` set as the main view controller in `Base.lproj/Main.storyboard` |
| Permissions | `NSCameraUsageDescription`, `NSPhotoLibraryUsageDescription` |
| Privacy manifest | `PrivacyInfo.xcprivacy`: no tracking, no collected data, FileTimestamp reason C617.1. Capacitor's packages ship their own manifests |
| Export compliance | `ITSAppUsesNonExemptEncryption = NO` **added in this preparation**. The app makes no network connections of its own, so TestFlight no longer asks on every upload |
| Upload toolchain | Apple requires **Xcode 26 or later with the iOS 26 SDK** for uploads since 28 Apr 2026 ([Apple](https://developer.apple.com/support/upcoming-requirements/)) |

## Finish on a Mac

1. Install Xcode 26+ from the App Store, Node.js 22+, and Git.
2. Clone and build the web layer:

   ```sh
   git clone https://github.com/Sireee-builds/shelfday-tracker-app.git
   cd shelfday-tracker-app/source
   npm ci
   npm test
   npm run mobile        # bundles the UI, regenerates icons/splash, runs cap sync
   npx cap open ios
   ```

3. In Xcode, select target **App** → *Signing & Capabilities*:
   - Team: your Apple Developer team
   - Bundle Identifier: your production ID (for example `com.sirebuilds.shelfday`). Also set `appId` in `source/capacitor.config.json` to the same value, then rerun `npm run mobile`
   - Automatically manage signing: on
4. Let Swift Package Manager resolve. Build and run on a simulator, then on a physical iPhone and iPad.
5. Confirm `ShelfStore.swift` is under *Build Phases → Compile Sources*, and that the storyboard's initial view controller class is `ShelfController`.

## Device tests (required)

- [ ] Compact iPhone (SE-size), large iPhone, iPad (portrait, landscape, Split View, Stage Manager)
- [ ] Safe areas: notch and Dynamic Island, home indicator, keyboard covering inputs, rotation while editing
- [ ] Camera: allow, deny, re-enable in Settings. Photo picker. Vision OCR on `source/label.png`
- [ ] Notifications: permission prompt, daily summary delivery, Privacy mode on the lock screen, after a reboot
- [ ] Share sheet for PDF and Full backup. **On iPad the share popover must anchor correctly.** Save to Files, restore from Files
- [ ] VoiceOver on main flows, Dynamic Type larger sizes, dark mode
- [ ] Kill and relaunch: data persists. Low-storage behaviour

## Archive, TestFlight and submission

1. Increase the build number (`CURRENT_PROJECT_VERSION`) for every upload. `npm test` checks that both configurations match.
2. Product → **Archive** → Organizer → **Validate App** → **Distribute App** → App Store Connect.
3. In App Store Connect, create the app with the same bundle ID. Add internal TestFlight testers (no review). External testers need a short Beta App Review.
4. Complete:
   - **App Privacy:** "Data Not Collected". See [PRIVACY-COMPLIANCE.md](PRIVACY-COMPLIANCE.md)
   - **Age rating** questionnaire
   - Privacy Policy URL and Support URL
   - Screenshots (iPhone 6.9" **1320×2868**, iPad 13" **2064×2752**; one of each is the minimum) ([Apple](https://developer.apple.com/help/app-store-connect/reference/screenshot-specifications/))
   - Description and keywords from [STORE-LISTINGS.md](STORE-LISTINGS.md)
5. Submit for review. Provide review notes: "No login required. Tap 'Preview a sample shelf' on first launch to see example data. Scanning: Scan label → Choose photo."

## Without a Mac

Cloud Mac services or CI with macOS runners (for example GitHub Actions `macos` runners, Xcode Cloud, Codemagic) can build and upload. Signing certificates and an App Store Connect API key are then stored as CI secrets. Ask before setting this up: it needs your Apple credentials and may cost money.
