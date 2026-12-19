# Release checklist

## Every release

- [ ] Bump the version in **all** of these, then run `npm test` (the version check fails if any differ):
  - `source/package.json` → `version`
  - `source/Shelfday.cs` → `AssemblyVersion("x.y.z.0")`
  - `source/index.html` → `<small>x.y.z</small>` in Settings
  - `source/android/app/build.gradle` → `versionName`, **and increase `versionCode`**
  - `source/ios/App/App.xcodeproj/project.pbxproj` → `MARKETING_VERSION` and `CURRENT_PROJECT_VERSION` (both configurations)
  - `source/package-lock.json` (`npm install --package-lock-only`)
- [ ] `npm ci && npm test && npm run test:ui && npm run test:web` all pass
- [ ] `npm run mobile` run, and native web copies committed
- [ ] CHANGELOG updated. Release notes prepared in each store's language
- [ ] Backup compatibility: restore a backup from the previous version into the new one, using synthetic data
- [ ] No secrets in git: `git ls-files | grep -Ei 'jks|keystore|p12|mobileprovision|\.env'` returns nothing

## Website

- [ ] Push to `main`, then confirm the Vercel deployment is READY
- [ ] Open shelfday.sirebuilds.com: loads, scan works, Settings shows the new version
- [ ] An installed copy shows the update prompt and keeps its data after Reload
- [ ] Rollback plan: Vercel → Deployments → previous → Promote to Production

## One-time before the first store release

- [ ] **Production app ID / bundle ID** decided and applied (see ANDROID- and IOS-DEPLOYMENT)
- [ ] Publisher legal name added to the policy, terms, installer and store accounts
- [ ] Public Privacy Policy and Support pages live
- [ ] Developer accounts created: Google Play (US$25), Apple (US$99/yr), Microsoft (free individual)
- [ ] Upload keystore created and backed up offline. Play App Signing enabled
- [ ] Windows code-signing certificate obtained (direct EXE or Store EXE)
- [ ] Native-speaker review of the five translations
- [ ] Final screenshots from real devices (synthetic data, no preview banner)
- [ ] Feature graphic (Play) designed

## Windows

- [ ] `.\build.ps1 -Versioned`, then sign the EXE, compile `Shelfday.iss`, then sign the installer
- [ ] Clean-VM tests in WINDOWS-DEPLOYMENT.md
- [ ] Upload installer (GitHub Release / site). Update the Store package URL if listed

## Android

- [ ] `bundleRelease` signed with the upload key, and the merged manifest reviewed
- [ ] Device tests in ANDROID-DEPLOYMENT.md
- [ ] Internal testing → closed testing (12 testers × 14 days for new personal accounts) → production with a staged rollout
- [ ] Data safety form matches PRIVACY-COMPLIANCE.md

## iOS / iPadOS

- [ ] Archive with Xcode 26+, then Validate
- [ ] Device tests in IOS-DEPLOYMENT.md, including the iPad share popover
- [ ] TestFlight internal, then external if wanted
- [ ] App Privacy = Data Not Collected. Age rating, URLs and screenshots done
- [ ] Submit with review notes
