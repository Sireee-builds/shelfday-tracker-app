# Android deployment (Google Play)

**Status:** ⛔ Not compiled in this preparation. The cloud environment used here blocks Google's Android SDK and Maven hosts (`dl.google.com`, `maven.google.com`), so no APK or AAB could be produced. Everything below is ready to run on your PC (Windows, macOS or Linux) with Android Studio.

## Project facts (verified in source)

| Item | Value |
| --- | --- |
| Capacitor | 8.7.1 (Capacitor 9 is available. Stay on 8 for the first store release, then upgrade with a full device retest) |
| compileSdk / targetSdk / minSdk | 36 / 36 / 24 |
| Play target API requirement | New apps and updates must target **API 36** from 31 Aug 2026 ([Google](https://support.google.com/googleplay/android-developer/answer/11926878)). ✅ Already met |
| Gradle wrapper | 8.14.3. Use JDK 21 (Android Studio's bundled JBR) |
| Application ID | `app.shelfday.local` (**development only, must change before upload**) |
| versionCode / versionName | 6 / 1.4.1 |
| OCR | Google ML Kit Text Recognition (Latin), bundled model `com.google.mlkit:text-recognition:16.0.1` |
| Permissions | CAMERA (optional hardware). INTERNET and SCHEDULE_EXACT_ALARM are **removed** in the manifest. POST_NOTIFICATIONS is added by the Local Notifications plugin |
| Storage | App-private file via the custom `ShelfStore` bridge (`android/app/src/main/java/app/shelfday/local/`). `allowBackup="false"`, so use Shelfday's own Full backup |
| Release signing | Reads `android/keystore.properties` or `SHELFDAY_*` environment variables (added in this preparation). Unsigned if absent |

## 1. Set the production application ID (decision needed)

Choose a permanent ID you control, for example `com.sirebuilds.shelfday`. Once published it can never change. Then:

1. `source/capacitor.config.json`: set `"appId"`.
2. `source/android/app/build.gradle`: set `applicationId` only. Leave `namespace = "app.shelfday.local"` and the Java package as they are. Android allows the namespace (code package) to differ from the application ID, which avoids moving `MainActivity` and `ShelfStore`.
3. `source/android/app/src/main/res/values/strings.xml`: set `package_name` and `custom_url_scheme`.
4. Run `npm run mobile`.

The file provider authority uses `${applicationId}` and follows automatically.

## 2. Build a debug APK

```sh
cd source
npm ci
npm test
npm run mobile              # rebuilds web assets + icons, runs cap sync
npx cap open android        # or build from the command line:
# Windows:  .\android\gradlew.bat -p android assembleDebug
# macOS/Linux: sh android/gradlew -p android assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`. Install it with `adb install -r app-debug.apk`.

## 3. Create the upload key (once, keep it safe)

```sh
keytool -genkeypair -v -keystore shelfday-upload.jks -alias shelfday-upload \
  -keyalg RSA -keysize 4096 -validity 10000
```

Store the `.jks` file and passwords in a password manager plus an offline backup, **outside the repository**. Use **Play App Signing**, which is the default for new apps. Google holds the app signing key, and your upload key can be reset if lost.

Copy `android/keystore.properties.example` to `android/keystore.properties` (git-ignored) and fill it in, or set environment variables:

```sh
export SHELFDAY_KEYSTORE=/secure/path/shelfday-upload.jks
export SHELFDAY_KEYSTORE_PASSWORD=...
export SHELFDAY_KEY_ALIAS=shelfday-upload
export SHELFDAY_KEY_PASSWORD=...
```

## 4. Build the signed release bundle

```sh
sh android/gradlew -p android bundleRelease      # .\android\gradlew.bat on Windows
```

Output: `android/app/build/outputs/bundle/release/app-release.aab`. Check it with `jarsigner -verify -verbose -certs app-release.aab`. Also inspect the merged manifest (Android Studio → app/src/main/AndroidManifest.xml → *Merged Manifest*). It should contain only CAMERA and POST_NOTIFICATIONS, plus the notification plugin's RECEIVE_BOOT_COMPLETED and WAKE_LOCK if present. Record the final list in PRIVACY-COMPLIANCE.md.

Before each upload, increase `versionCode` in `android/app/build.gradle`. Play rejects a versionCode that was already used.

## 5. Device tests (required before production)

Use a small phone, a large phone and a tablet. Record the model, Android version and build in `QA/QA-REPORT.md`.

- [ ] Cold start, rotate, split screen, large font size, TalkBack
- [ ] Camera permission: allow, deny, deny then allow from Settings. Photo picker
- [ ] OCR with `source/label.png` printed or on another screen, an unreadable label and manual correction
- [ ] Add, edit, archive and restore. Force-stop and reopen: data persists
- [ ] Full backup: share to Files/Drive, restore on a fresh install. PDF share and cancel
- [ ] Reminders: grant and deny POST_NOTIFICATIONS, a daily summary delivered at the set time, after a reboot, Privacy mode hides names
- [ ] System Back closes dialogs first, then returns to My shelf, then minimises
- [ ] Airplane mode: everything except sharing to online destinations works

## 6. Google Play Console

1. Create the developer account (US$25 one-time, identity verification) ([Google](https://support.google.com/googleplay/android-developer/answer/6112435)).
2. **New personal accounts:** run a **closed test with at least 12 testers opted in for 14 consecutive days** before applying for production access ([Google](https://support.google.com/googleplay/android-developer/answer/14151465)). Recruit a few extra testers as a buffer.
3. Create the app. Complete **App content**: privacy policy URL, Data safety ([PRIVACY-COMPLIANCE.md](PRIVACY-COMPLIANCE.md)), content rating (IARC questionnaire), target audience (not designed for children), ads = **No**.
4. **Internal testing** (up to 100 testers, no review wait): Testing → Internal testing → Create release, upload the AAB, add testers by email list, and share the opt-in link. Testers install from the Play Store link.
5. Closed testing (12+ testers, 14 days), then apply for production, then staged rollout (for example 20% → 100%).
6. Store listing: see [STORE-LISTINGS.md](STORE-LISTINGS.md).
