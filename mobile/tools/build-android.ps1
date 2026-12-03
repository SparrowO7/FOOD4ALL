param([string]$JavaHome = 'C:\Program Files\Android\Android Studio\jbr',
      [string]$AndroidSdk = "$env:LOCALAPPDATA\Android\Sdk",
      # -Release signs with the key named in android/keystore.properties.
      # Without it the build stays a debug build, as before.
      [switch]$Release,
      # The Rust library rarely changes; skip it when only the app changed.
      [switch]$SkipRust)
$ErrorActionPreference = 'Stop'
$mobileRoot = Split-Path $PSScriptRoot -Parent
$repoRoot = Split-Path $mobileRoot -Parent
if (!(Test-Path "$JavaHome\bin\java.exe")) { throw 'Java 21 is required. Pass -JavaHome.' }
if (!(Test-Path $AndroidSdk)) { throw 'Android SDK is required. Pass -AndroidSdk.' }
if (!(Test-Path "$mobileRoot\.env.local")) { throw 'Configure mobile/.env.local from .env.example first.' }

$keystoreProps = Join-Path $mobileRoot 'android\keystore.properties'
if ($Release -and !(Test-Path $keystoreProps)) {
    throw "A release build needs android/keystore.properties. Copy keystore.properties.example to keystore.properties and fill it in."
}

$env:JAVA_HOME = $JavaHome
$env:ANDROID_HOME = $AndroidSdk
$env:GRADLE_USER_HOME = Join-Path $mobileRoot '.tools/gradle'
$buildTemp = Join-Path $mobileRoot '.tools/tmp'
New-Item -ItemType Directory -Force $buildTemp | Out-Null
# Windows Unix-domain sockets fail when the inherited sandbox TEMP path is too long.
$env:JAVA_TOOL_OPTIONS = '-Djdk.net.unixdomain.tmpdir="' + $buildTemp + '" -Djava.io.tmpdir="' + $buildTemp + '"'
Set-Content "$mobileRoot\android\local.properties" ('sdk.dir=' + $AndroidSdk.Replace('\','/'))

# The APK filename follows the version in build.gradle, so builds never overwrite
# each other and the file always says which version it holds.
$gradleFile = Get-Content "$mobileRoot\android\app\build.gradle" -Raw
$versionName = if ($gradleFile -match 'versionName\s+"([^"]+)"') { $matches[1] } else { 'unknown' }

Push-Location $mobileRoot
try {
    if (-not $SkipRust) { & "$PSScriptRoot/build-rust-journey.ps1" }
    & npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw 'Mobile web build failed.' }
    & npx.cmd --no-install cap sync android
    if ($LASTEXITCODE -ne 0) { throw 'Native sync failed.' }

    $task = if ($Release) { ':app:assembleRelease' } else { ':app:assembleDebug' }
    Push-Location android
    try {
        & .\gradlew.bat $task --console=plain --max-workers=4
        if ($LASTEXITCODE -ne 0) { throw 'Android build failed.' }
    } finally { Pop-Location }

    $builtApk = if ($Release) {
        'android/app/build/outputs/apk/release/app-release.apk'
    } else {
        'android/app/build/outputs/apk/debug/app-debug.apk'
    }
    if (!(Test-Path $builtApk)) { throw "Gradle produced no APK at $builtApk." }

    $suffix = if ($Release) { 'release' } else { 'debug' }
    $artifactDir = Join-Path $repoRoot 'artifacts'
    New-Item -ItemType Directory -Force $artifactDir | Out-Null
    $apk = Join-Path $artifactDir "Food4All-India-Rust-$versionName-$suffix.apk"
    Copy-Item $builtApk $apk -Force
    Get-FileHash $apk -Algorithm SHA256 | Format-List
    Write-Host "APK: $apk"
    if (-not $Release) {
        Write-Host 'This is a debug build: it is debuggable and signed with the Android debug key. Use -Release to ship.'
    }
} finally { Pop-Location }
