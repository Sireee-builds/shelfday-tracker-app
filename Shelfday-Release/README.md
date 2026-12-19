# Shelfday release package · 1.4.1

This folder collects the release documentation, installer configuration and store assets for every platform. Application source is in [`../source`](../source). Binaries are not committed to git. Attach them to a GitHub Release or keep them in private storage.

## Build status

| Platform | Status | Where |
| --- | --- | --- |
| **Website / installable web app** | ✅ **Built, deployed and tested live** on Vercel production. Chromium with mobile emulation. Safari, Firefox and real phones are not yet tested | https://shelfday.sirebuilds.com (needs one DNS record, see [DEPLOYMENT.md](Documentation/DEPLOYMENT.md#website)) · https://shelfday.vercel.app |
| Windows executable | ⚠️ **Built, unsigned.** `Shelfday-1.4.1.exe` from the 1.4.1 handoff. Not rebuilt here: needs Windows and .NET Framework 4.8 | Owner's copy of the handoff folder |
| Windows installer | 🛠 **Prepared, not compiled.** Inno Setup script ready | [Windows/Shelfday.iss](Windows/Shelfday.iss) |
| Android debug APK | ⛔ **Not built.** This environment cannot reach Google's Android SDK and Maven servers | [ANDROID-DEPLOYMENT.md](Documentation/ANDROID-DEPLOYMENT.md) |
| Android release AAB | ⛔ **Not built.** Needs the production app ID and your upload key | same |
| iOS / iPadOS | ⛔ **Not built.** Needs a Mac with Xcode 26 and an Apple Developer account | [IOS-DEPLOYMENT.md](Documentation/IOS-DEPLOYMENT.md) |

## Folder map

| Folder | Contents |
| --- | --- |
| `Documentation/` | DEPLOYMENT, WINDOWS-, ANDROID- and IOS-DEPLOYMENT, STORE-LISTINGS, PRIVACY-COMPLIANCE, CHANGELOG and RELEASE-CHECKLIST |
| `QA/` | QA-REPORT.md for this release preparation (the 1.4.1 device-matrix report is [../QA.md](../QA.md)) |
| `Windows/` | Inno Setup installer script and Windows notes |
| `Android/` | Notes. Signing template is at `source/android/keystore.properties.example` |
| `iOS/` | Notes |
| `Store-Assets/` | Store icons at required sizes and draft screenshots rendered from the sample shelf |
| `Source/` | Pointer to the source tree |

## Decisions needed from the owner

1. **Production app ID / bundle ID** for Android and iOS. It replaces the development ID `app.shelfday.local` and is permanent once published. The suggested form is `com.sirebuilds.shelfday`.
2. **Publisher name** shown in stores, the installer and legal text. The installer currently uses "Sire Builds". Use your legal or registered business name.
3. **Developer accounts** (Google Play, Apple, Microsoft) and **code-signing** choices. See [DEPLOYMENT.md](Documentation/DEPLOYMENT.md#accounts-and-costs).
