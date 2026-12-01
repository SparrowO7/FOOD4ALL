$ErrorActionPreference = 'Stop'
$mobileRoot = Split-Path $PSScriptRoot -Parent
$rustup = Get-Command rustup.exe -ErrorAction SilentlyContinue
if ($rustup) { $rustupExe = $rustup.Source }
else { $rustupExe = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.cargo/bin/rustup.exe' }
if (!(Test-Path $rustupExe)) { throw 'Install Rustup and the Android Rust targets first.' }
$projectRustup = Join-Path $mobileRoot '.tools/rustup/settings.toml'
if (!$env:RUSTUP_HOME -and (Test-Path $projectRustup)) {
    $env:RUSTUP_HOME = Split-Path $projectRustup -Parent
}
$sysroot = & $rustupExe run stable rustc --print sysroot
if ($LASTEXITCODE -ne 0) { throw 'Rust stable toolchain is unavailable.' }
$hostLine = (& $rustupExe run stable rustc -vV | Select-String '^host: ').Line
$linker = Join-Path $sysroot ('lib/rustlib/' + $hostLine.Substring(6) + '/bin/rust-lld.exe')
$source = Join-Path $mobileRoot 'rust/journey.rs'
$targets = @{
    'arm64-v8a' = 'aarch64-linux-android'
    'armeabi-v7a' = 'armv7-linux-androideabi'
    'x86' = 'i686-linux-android'
    'x86_64' = 'x86_64-linux-android'
}
foreach ($abi in $targets.Keys) {
    $destination = Join-Path $mobileRoot "android/app/src/main/jniLibs/$abi"
    New-Item -ItemType Directory -Force $destination | Out-Null
    $object = Join-Path $mobileRoot ".tools/journey-$abi.o"
    & $rustupExe run stable rustc $source --target $targets[$abi] --crate-type lib --emit obj -C relocation-model=pic -C opt-level=2 -C panic=abort -o $object
    if ($LASTEXITCODE -ne 0) { throw "Rust compilation failed for $abi." }
    & $linker -flavor gnu -shared --no-undefined --gc-sections -z max-page-size=16384 -soname libfood_journey.so -o (Join-Path $destination 'libfood_journey.so') $object
    if ($LASTEXITCODE -ne 0) { throw "Rust library linking failed for $abi." }
}
