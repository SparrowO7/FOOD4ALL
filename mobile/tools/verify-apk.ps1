# Defaults to the most recently built APK in artifacts/.
param([string]$Apk = ((Get-ChildItem (Join-Path $PSScriptRoot '../../artifacts') -Filter 'Food4All-India-*.apk' |
        Sort-Object LastWriteTime -Descending | Select-Object -First 1).FullName),
      [string]$AndroidSdk = "$env:LOCALAPPDATA\Android\Sdk",
      [string]$JavaHome = 'C:\Program Files\Android\Android Studio\jbr')
$ErrorActionPreference='Stop'
$env:JAVA_HOME=$JavaHome
$Apk=(Resolve-Path -LiteralPath $Apk).Path
$buildTools=Join-Path $AndroidSdk 'build-tools/36.0.0'
& "$buildTools/apksigner.bat" verify --verbose $Apk
if($LASTEXITCODE -ne 0){throw 'APK signature verification failed.'}
$badging=& "$buildTools/aapt.exe" dump badging $Apk
if($LASTEXITCODE -ne 0){throw 'APK manifest could not be read.'}
$badging | Select-String "package:|sdkVersion:|targetSdkVersion:|application-label:|native-code:"
if(!($badging -match "name='org.food4all.pilot'")){throw 'Unexpected application ID.'}
if(!($badging -match "sdkVersion:'26'")){throw 'Unexpected minimum Android version.'}
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zip=[IO.Compression.ZipFile]::OpenRead($Apk)
try {
    $entry=$zip.GetEntry('assets/capacitor.config.json')
    if(!$entry){throw 'Missing bundled Capacitor configuration.'}
    $reader=[IO.StreamReader]::new($entry.Open())
    try{$config=$reader.ReadToEnd() | ConvertFrom-Json}finally{$reader.Dispose()}
    if($config.server.url){throw 'APK is loading a remote development server.'}
    if(!$zip.GetEntry('assets/public/index.html')){throw 'Missing local application screens.'}
    foreach($abi in @('arm64-v8a','armeabi-v7a','x86','x86_64')){
        if(!$zip.GetEntry("lib/$abi/libfood_journey.so")){throw "Missing Rust library for $abi."}
    }
    if(!($zip.Entries.FullName -match '^assets/public/assets/food-journey-60fps-mobile-.*\.mp4$')){
        throw 'Missing 60fps scroll hero film in Android assets.'
    }
    Write-Output 'Bundled screens verified; no remote server.url.'
}finally{$zip.Dispose()}
Get-FileHash -LiteralPath $Apk -Algorithm SHA256 | Format-List
