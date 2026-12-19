# Windows deployment

**Status:** `Shelfday-1.4.1.exe` (x64, unsigned) exists from the 1.4.1 handoff. Its Windows OCR, tray, reminders and sharing were tested there (see [../../QA.md](../../QA.md)). The installer script [../Windows/Shelfday.iss](../Windows/Shelfday.iss) is prepared but **not compiled**: it needs a Windows PC. Nothing in this preparation changed the Windows host code (`Shelfday.cs`, `Reader.cs`, `WindowsShare.cs`, `Reminders.cs`).

## How the app is built

The Windows app is a single self-contained .NET Framework 4.8 WinForms executable. It embeds:

- the bundled interface (`app.html`)
- the pinned WebView2 SDK 1.0.2903.40 (hash-checked in `build.ps1`)
- the WebView2 loader

At first run it extracts the loader to `%LOCALAPPDATA%\Shelfday`, keeps its WebView2 profile in `%LOCALAPPDATA%\Shelfday\View`, and stores the shelf in `%LOCALAPPDATA%\Shelfday\products.json`.

On a Windows 11 x64 PC with .NET Framework 4.8, WebView2 Runtime, Node.js 22+ and a Windows OCR language installed:

```powershell
cd source
npm ci
npm test
.\build.ps1 -Versioned        # -> ..\outputs\Shelfday-<version>.exe (version read from package.json)
.\build.ps1 -Check; .\CheckShelf.exe   # isolated smoke test, writes result.json
```

## Installer: EXE (Inno Setup) now, MSIX for the Store later

| | EXE installer (Inno Setup) | MSIX |
| --- | --- | --- |
| Direct download from your site | ✅ Simple. Per-user install, no admin needed | Possible, but users must trust your certificate, and App Installer UX varies |
| Microsoft Store | ✅ Accepted as a Win32 EXE/MSI listing. **You** must sign it with a CA-issued certificate, host it at a stable HTTPS URL, and ship updates yourself ([Microsoft](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements)) | ✅ Microsoft signs it during certification, and the Store delivers updates |
| User data | Uses the existing `%LOCALAPPDATA%\Shelfday`, so the same shelf as today's EXE | AppData writes are **virtualized per package**, so an MSIX install would *not* see data from the EXE version unless migrated |
| Tray, balloon reminders, OCR, sharing | Unchanged | Should work. Needs testing in a packaged context |

**Recommendation:** Distribute the **Inno Setup EXE** directly now, because it preserves today's data location exactly. For the Microsoft Store, choose between submitting the same signed EXE (simplest for data continuity, but you need a paid code-signing certificate) or building an MSIX (free signing by the Store, but plan a data hand-off: users export a Full backup from the EXE version and restore it in the Store version).

## Build the installer

1. `.\build.ps1 -Versioned` (above).
2. Download Microsoft's **WebView2 Evergreen Bootstrapper** (`MicrosoftEdgeWebview2Setup.exe`) from <https://developer.microsoft.com/microsoft-edge/webview2/> into `Shelfday-Release\Windows\`. Microsoft permits redistributing it. The installer runs it only if WebView2 is missing. Windows 11 normally already has WebView2.
3. Install Inno Setup 6, then:

   ```powershell
   cd Shelfday-Release\Windows
   & "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" /DAppVersion=1.4.1 Shelfday.iss
   ```

   Output: `Shelfday-Release\Windows\Output\Shelfday-Setup-1.4.1.exe`.

What the installer does:

- Installs per user to `%LOCALAPPDATA%\Programs\Shelfday`
- Adds a Start Menu shortcut and an optional desktop shortcut
- Closes a running Shelfday, including the tray instance (mutex `Shelfday_1`), before upgrading
- Adds an uninstaller in Settings → Apps
- **Never touches `%LOCALAPPDATA%\Shelfday`**, so upgrades and uninstalls keep the shelf

The `AppId` GUID in the script is permanent. Never change it.

## Code signing

Unsigned EXEs trigger Microsoft Defender SmartScreen warnings. To sign:

1. Get a certificate. Options are Microsoft's cloud signing service (Artifact/Trusted Signing; check current eligibility for individuals in your country) or an OV code-signing certificate from a CA in the Microsoft Trusted Root Program. Self-signed certificates are not accepted by the Store.
2. Sign the app, then the installer:

   ```powershell
   signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /a ..\..\outputs\Shelfday-1.4.1.exe
   ```

   Configure the same command as an Inno Setup sign tool named `shelfsign`, and uncomment `SignTool=` and `SignedUninstaller=` in `Shelfday.iss`.
3. Keep the certificate and its password out of the repository.

## Test before distributing (clean Windows 11 VM)

- [ ] Fresh install with no WebView2 (Windows 10 VM) and with WebView2 present
- [ ] Shortcuts launch. Tray hide on close, tray reopen, tray Quit
- [ ] Upgrade over 1.4.1 with a synthetic shelf: data still present
- [ ] Uninstall: app removed, `%LOCALAPPDATA%\Shelfday\products.json` still present
- [ ] OCR with `source\label.png`, PDF save, backup save and restore, Save & share
- [ ] SmartScreen behaviour of the signed build

## Future update process

1. Bump the version (see [RELEASE-CHECKLIST.md](RELEASE-CHECKLIST.md)), then build, sign, compile the installer and sign it.
2. Upload `Shelfday-Setup-<version>.exe` as a GitHub Release asset or on your download page. Keep old versions available.
3. Users run the new installer over the old one. Data is kept.
4. For a Store EXE listing, update the package URL in Partner Center (the binary at a URL must never change, so use a new versioned URL). For an MSIX listing, upload the new package.

## Microsoft Store requirements (summary)

- **Account:** register free as an individual at storedeveloper.microsoft.com (ID and selfie verification) ([Microsoft](https://learn.microsoft.com/en-us/windows/apps/publish/whats-new-individual-developer)).
- **EXE/MSI listing:** the installer must be offline-capable, signed with a trusted CA certificate, hosted by you at a versioned HTTPS URL, and must install only Shelfday ([Microsoft](https://learn.microsoft.com/en-us/windows/apps/publish/publish-your-app/msi/app-package-requirements)).
- **Listing:** a privacy policy URL, screenshots (check Partner Center's current size rules when creating the listing; drafts at 1920×1080 are in Store-Assets), store logo, description and an age rating questionnaire (IARC). See [STORE-LISTINGS.md](STORE-LISTINGS.md).
