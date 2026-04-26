param(
  [ValidateSet("lan", "localhost", "tunnel")]
  [string]$Mode = "lan"
)

$ErrorActionPreference = "Stop"

$root = Resolve-Path (Join-Path $PSScriptRoot "..")

$env:USERPROFILE = $root.Path
$env:HOME = $root.Path
$env:LOCALAPPDATA = Join-Path $root ".local"
$env:APPDATA = Join-Path $root ".appdata"
$env:npm_config_cache = Join-Path $root ".npm-cache"
$sessionTemp = Join-Path (Join-Path $root ".tmp") ("expo-" + $PID)
$env:TEMP = $sessionTemp
$env:TMP = $sessionTemp

New-Item -ItemType Directory -Force -Path `
  (Join-Path $root ".expo"), `
  (Join-Path $root ".local"), `
  (Join-Path $root ".appdata"), `
  (Join-Path $root ".npm-cache"), `
  $sessionTemp | Out-Null

Set-Location $root
npx.cmd expo start --go "--$Mode" --port 8081 --max-workers 1
