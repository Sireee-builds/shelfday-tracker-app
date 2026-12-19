# Shelfday deployment overview

Shelfday ships one shared interface, built from `source/`, to four targets:

| Target | Build command (from `source/`) | Output | Host |
| --- | --- | --- | --- |
| Website / PWA | `npm run build:web` | `dist/` | Vercel, from GitHub `main` |
| Windows | `.\build.ps1 -Versioned` (PowerShell) | `outputs\Shelfday-<version>.exe` | Direct download, later the Microsoft Store |
| Android | `npm run mobile`, then Gradle | APK / AAB | Google Play |
| iOS / iPadOS | `npm run mobile`, then Xcode | Archive / IPA | App Store via TestFlight |

Always run `npm ci` and `npm test` first. `npm test` checks the date rules and that the version number matches in every platform file.

## Website

**Live:** https://shelfday.vercel.app (production). The custom domain https://shelfday.sirebuilds.com is attached in Vercel and works once DNS is set:

### One-time DNS step (Cloudflare)

`sirebuilds.com` uses Cloudflare DNS. In Cloudflare → `sirebuilds.com` → DNS → Records, add:

| Type | Name | Target | Proxy status |
| --- | --- | --- | --- |
| CNAME | `shelfday` | `1138c0c11f8c98c3.vercel-dns-017.com` | **DNS only** (grey cloud) |

This matches how `misty.sirebuilds.com` is set up. Vercel issues the HTTPS certificate automatically within a few minutes. Check progress in Vercel → project `shelfday` → Settings → Domains.

### How it is built and deployed

- Vercel project **`shelfday`** (team *kim-ian's projects*) is linked to GitHub **Sireee-builds/shelfday-tracker-app**. Root directory is `source`. Settings come from `source/vercel.json`: install with `npm ci`, build with `node bundle.js web`, output to `dist`.
- **Every push to `main` deploys to production.** Other branches get preview URLs.
- `dist/` contains:
  - `index.html`: the whole app, inlined, with a hash-locked content security policy
  - `sw.js`: the offline cache
  - `manifest.webmanifest` and `icons/`
  - `ocr/`: the self-hosted Tesseract.js reader, about 7 MB downloaded on the first scan only
- Security headers (HSTS, nosniff, frame denial, a Permissions-Policy allowing only the camera, no referrer) are set in `vercel.json`.
- No analytics, Speed Insights, Web Analytics, cookies or server functions are enabled. **Keep them off.** Turning them on would change the Privacy Policy and store disclosures.

### Release a website update

1. Change files in `source/`. Bump the version in every platform file if it is a versioned release (see [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)).
2. Run `npm test`, `npm run test:ui` and `npm run test:web`. All must pass.
3. Commit and push to `main`. Vercel builds and promotes it automatically.
4. Open the site. Installed copies show **"A new version is ready · Reload"** the next time they open. Data in local storage is untouched.

**Rollback:** In Vercel → Deployments, open the previous deployment and choose **Promote to Production**, or revert the commit and push.

### What users should know about the web version

- Data lives only in that browser, on that device. On iPhone and iPad, **install first** (Share → Add to Home Screen), then add products. Safari and the Home Screen app keep separate storage. Settings → My shelf says this in all six languages.
- Reminders appear only while the app is open. Background notifications need the native apps.
- Full backups and PDF reports work through download or the system share sheet.

## Accounts and costs

Verified against official pages in December 2026. Fees can change, so check before paying.

| Item | Cost | Notes |
| --- | --- | --- |
| Vercel Hobby (current) | Free | Hobby is for non-commercial use. If Shelfday becomes commercial, Vercel's terms require Pro (paid). |
| Domain `sirebuilds.com` | Already owned | — |
| Google Play Console | **US$25 one-time** ([Google](https://support.google.com/googleplay/android-developer/answer/6112435)) | Government ID verification. New personal accounts need a closed test with 12 testers for 14 consecutive days before production ([Google](https://support.google.com/googleplay/android-developer/answer/14151465)). |
| Apple Developer Program | **US$99 per year** ([Apple](https://developer.apple.com/programs/enroll/)) | Individuals cannot get a fee waiver. Needs a Mac with Xcode 26 or later for uploads ([Apple](https://developer.apple.com/support/upcoming-requirements/)). |
| Microsoft Store (individual) | **Free registration** ([Microsoft](https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer)) | Sign up at storedeveloper.microsoft.com. MSIX packages are re-signed by Microsoft. EXE/MSI submissions must be signed by you. |
| Windows code-signing certificate (direct download or Store EXE) | Paid, varies by provider | Microsoft Artifact/Trusted Signing (subscription) or an OV certificate from a CA. Optional for MSIX in the Store. |
| Mac for iOS builds | Owned hardware or a cloud Mac service | Required for Xcode. |

## Platform guides

- [WINDOWS-DEPLOYMENT.md](WINDOWS-DEPLOYMENT.md)
- [ANDROID-DEPLOYMENT.md](ANDROID-DEPLOYMENT.md)
- [IOS-DEPLOYMENT.md](IOS-DEPLOYMENT.md)
- [STORE-LISTINGS.md](STORE-LISTINGS.md)
- [PRIVACY-COMPLIANCE.md](PRIVACY-COMPLIANCE.md)
- [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)
