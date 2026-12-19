$ErrorActionPreference='Stop'
$fw = "$env:windir\Microsoft.NET\Framework64\v4.0.30319"
$refs = @('/nologo','/platform:x64','/r:System.Runtime.dll','/r:System.Runtime.WindowsRuntime.dll','/r:System.Runtime.InteropServices.WindowsRuntime.dll','/r:System.Drawing.dll','/r:System.Threading.Tasks.dll','/r:System.Runtime.InteropServices.dll')
foreach ($name in 'Foundation','ApplicationModel','System','Globalization','Media','Graphics','Storage') { $refs+="/r:$env:windir\System32\WinMetadata\Windows.$name.winmd" }

