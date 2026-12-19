param([switch]$Check,[switch]$Versioned)
Set-Location $PSScriptRoot
. ./refs.ps1
if(!(Test-Path 'webview/lib/net462/Microsoft.Web.WebView2.Core.dll')){
    Invoke-WebRequest 'https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg' -OutFile webview.zip
    if((Get-FileHash webview.zip).Hash -ne 'EF128016DD1E51C59178C827ED5B8AA3322C57AFA8675D930F8109505542AD74'){throw 'WebView2 SDK checksum mismatch'}
    Expand-Archive -Path webview.zip -DestinationPath webview -Force
}
if(!(Test-Path 'node_modules')){ npm ci --ignore-scripts --no-audit --no-fund; if($LASTEXITCODE){throw 'Dependency installation failed'} }
if($Check){node bundle.js check}else{node bundle.js}
if($LASTEXITCODE){throw 'Bundle failed'}
$refs += @('/target:winexe','/r:System.Windows.Forms.dll','/r:System.Web.Extensions.dll','/r:System.Net.Http.dll','/optimize+','/resource:app.html,app','/resource:webview\runtimes\win-x64\native\WebView2Loader.dll,loader','/win32icon:shelf.ico')
foreach($name in 'Microsoft.Web.WebView2.Core','Microsoft.Web.WebView2.WinForms') {
    $refs+="/r:webview\lib\net462\$name.dll"
    $refs+="/resource:webview\lib\net462\$name.dll,$name"
}
if($Check){ $refs+='/define:CHECK';$refs+='/out:CheckShelf.exe' }else{
    if(!(Test-Path '../outputs')){New-Item -ItemType Directory '../outputs' | Out-Null}
    $version=(Get-Content package.json -Raw | ConvertFrom-Json).version
    if($Versioned){$refs+="/out:..\outputs\Shelfday-$version.exe"}else{$refs+='/out:..\outputs\Shelfday.exe'}
}
& "$fw\csc.exe" @refs Shelfday.cs Reader.cs WindowsShare.cs Reminders.cs
if($LASTEXITCODE){throw 'Build failed'}

