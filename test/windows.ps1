# Installs a Setup the way a player would, then has the app test itself (electron/smoke.cjs). Runs on GitHub's Windows machines.
#   -Kind start: opens the app and measures the sand.   -Kind update: finds and downloads the newest release.
#   -Install: this Setup is an older version, so let it update itself all the way and check the new one is in place.
param([string]$Setup, [string]$Kind = 'start', [string]$Want = '', [switch]$Install)
$ErrorActionPreference = 'Stop'
function Sand { Get-ChildItem "$env:LOCALAPPDATA\Programs" -Recurse -Filter '3D Sand.exe' -ErrorAction SilentlyContinue | Select-Object -First 1 }

$p = Start-Process $Setup -ArgumentList '/S' -Wait -PassThru
if ($p.ExitCode -ne 0) { throw "Setup ended with code $($p.ExitCode)" }
$exe = Sand
if (-not $exe) { throw 'Setup ran, but the app is not there' }
Write-Host "Installed $($exe.FullName), version $($exe.VersionInfo.ProductVersion)"

New-Item -ItemType Directory -Force smoke | Out-Null
$out = Join-Path (Resolve-Path smoke) "$Kind$(if ($Install) { '-install' }).json"
$env:SAND_SMOKE = $Kind
$env:SAND_SMOKE_OUT = $out
$env:SAND_SMOKE_WANT = $Want
$env:SAND_SMOKE_INSTALL = $(if ($Install) { '1' } else { '' })
$p = Start-Process $exe.FullName -PassThru
if (-not $p.WaitForExit(600000)) { $p.Kill(); throw 'The app did not finish its test in 10 minutes' }
if (Test-Path $out) { Get-Content $out } else { throw "The app closed without an answer (code $($p.ExitCode))" }
if (-not (Get-Content $out -Raw | ConvertFrom-Json).ok) { throw 'The app says something is wrong (above)' }

if ($Install) {
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep 3
    $exe = Sand
    if ($exe -and $exe.VersionInfo.ProductVersion -like "$Want*") { Write-Host "It updated itself to $($exe.VersionInfo.ProductVersion)"; exit 0 }
  }
  throw "It should be $Want by now, but it is $((Sand).VersionInfo.ProductVersion)"
}
