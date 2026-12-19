; Shelfday Windows installer (Inno Setup 6.x). Status: prepared, not yet compiled.
; Build on Windows from this folder:
;   1. In source\ run:  .\build.ps1 -Versioned   -> outputs\Shelfday-<version>.exe
;   2. Download Microsoft's "Evergreen Bootstrapper" (MicrosoftEdgeWebview2Setup.exe) from
;      https://developer.microsoft.com/microsoft-edge/webview2/ into this folder.
;   3. Run:  "C:\Program Files (x86)\Inno Setup 6\ISCC.exe" /DAppVersion=1.4.1 Shelfday.iss
; Output: Output\Shelfday-Setup-<version>.exe
;
; User data lives in %LOCALAPPDATA%\Shelfday (products.json and the WebView2 profile).
; This installer never writes to or deletes that folder, so upgrades and uninstalls keep
; the user's shelf. The program itself installs to %LOCALAPPDATA%\Programs\Shelfday.

#ifndef AppVersion
  #define AppVersion "1.4.1"
#endif
#define AppExe "Shelfday.exe"
#define SourceExe "..\..\outputs\Shelfday-" + AppVersion + ".exe"

[Setup]
; Keep this AppId forever. Changing it makes Windows treat upgrades as a different app.
AppId={{636712AD-A164-4F4A-9C81-4B4695CC63EB}
AppName=Shelfday
AppVersion={#AppVersion}
AppVerName=Shelfday {#AppVersion}
VersionInfoVersion={#AppVersion}.0
AppPublisher=Sire Builds
AppPublisherURL=https://shelfday.sirebuilds.com
AppSupportURL=https://shelfday.sirebuilds.com
AppContact=sire.builds@zohomail.com
DefaultDirName={localappdata}\Programs\Shelfday
DefaultGroupName=Shelfday
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible
MinVersion=10.0.17763
OutputDir=Output
OutputBaseFilename=Shelfday-Setup-{#AppVersion}
SetupIconFile=..\..\source\shelf.ico
UninstallDisplayIcon={app}\{#AppExe}
UninstallDisplayName=Shelfday
WizardStyle=modern
Compression=lzma2/max
SolidCompression=yes
; Ask a running Shelfday (including the tray icon) to close before files are replaced.
AppMutex=Shelfday_1
CloseApplications=yes
RestartApplications=no
; Code signing: define a sign tool named "shelfsign" in the Inno Setup IDE (Tools > Configure Sign Tools),
; for example:  signtool sign /fd SHA256 /tr http://timestamp.digicert.com /td SHA256 /a $f
; then uncomment the next two lines. Sign Shelfday.exe itself before running ISCC as well.
; SignTool=shelfsign
; SignedUninstaller=yes

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "{#SourceExe}"; DestDir: "{app}"; DestName: "{#AppExe}"; Flags: ignoreversion
Source: "..\..\source\third-party\WebView2-LICENSE.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "..\..\source\third-party\WebView2-NOTICE.txt"; DestDir: "{app}\licenses"; Flags: ignoreversion
Source: "MicrosoftEdgeWebview2Setup.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall; Check: NeedsWebView2

[Icons]
Name: "{autoprograms}\Shelfday"; Filename: "{app}\{#AppExe}"
Name: "{autodesktop}\Shelfday"; Filename: "{app}\{#AppExe}"; Tasks: desktopicon

[Run]
Filename: "{tmp}\MicrosoftEdgeWebview2Setup.exe"; Parameters: "/silent /install"; StatusMsg: "Installing Microsoft Edge WebView2 Runtime..."; Check: NeedsWebView2; Flags: waituntilterminated
Filename: "{app}\{#AppExe}"; Description: "{cm:LaunchProgram,Shelfday}"; Flags: nowait postinstall skipifsilent

[UninstallDelete]
; Intentionally empty: %LOCALAPPDATA%\Shelfday (the user's shelf) is kept after uninstall.

[Code]
const
  WebView2Key = '{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}';

function HasWebView2(Root: Integer; Key: String): Boolean;
var
  Version: String;
begin
  Result := RegQueryStringValue(Root, Key, 'pv', Version) and (Version <> '') and (Version <> '0.0.0.0');
end;

function NeedsWebView2: Boolean;
begin
  Result := not (
    HasWebView2(HKLM, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\' + WebView2Key) or
    HasWebView2(HKLM, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\' + WebView2Key) or
    HasWebView2(HKCU, 'Software\Microsoft\EdgeUpdate\Clients\' + WebView2Key));
end;
