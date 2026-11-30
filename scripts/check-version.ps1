# 版本一致性检查：应用版本六处同源，PWA 缓存版本单独格式。
param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$ErrorActionPreference = 'Stop'
$pkg = Get-Content -LiteralPath (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json
$appMeta = (Get-Content -LiteralPath (Join-Path $Root 'src/ui/app-meta.ts') -Raw)
$tauri = Get-Content -LiteralPath (Join-Path $Root 'src-tauri/tauri.conf.json') -Raw | ConvertFrom-Json
$cargo = Get-Content -LiteralPath (Join-Path $Root 'src-tauri/Cargo.toml') -Raw
$gradle = Get-Content -LiteralPath (Join-Path $Root 'android/app/build.gradle') -Raw
$sw = Get-Content -LiteralPath (Join-Path $Root 'public/sw.js') -Raw

$appVersion = [regex]::Match($appMeta, "APP_VERSION\s*=\s*'([^']+)'").Groups[1].Value
$cargoVersion = [regex]::Match($cargo, '(?m)^version\s*=\s*"([^"]+)"').Groups[1].Value
$gradleName = [regex]::Match($gradle, 'versionName\s+"([^"]+)"').Groups[1].Value
$gradleCode = [regex]::Match($gradle, 'versionCode\s+(\d+)').Groups[1].Value
$pwaVersion = [regex]::Match($sw, "const VERSION = '([^']+)'").Groups[1].Value

$rows = @(
  [pscustomobject]@{ Place = 'package.json'; Version = $pkg.version },
  [pscustomobject]@{ Place = 'src/ui/app-meta.ts'; Version = $appVersion },
  [pscustomobject]@{ Place = 'src-tauri/tauri.conf.json'; Version = $tauri.version },
  [pscustomobject]@{ Place = 'src-tauri/Cargo.toml'; Version = $cargoVersion },
  [pscustomobject]@{ Place = 'android/app/build.gradle'; Version = $gradleName },
  [pscustomobject]@{ Place = 'android versionCode'; Version = $gradleCode },
  [pscustomobject]@{ Place = 'public/sw.js'; Version = $pwaVersion }
)
$rows | Format-Table -AutoSize | Out-String | Write-Host

if ((@($pkg.version, $appVersion, $tauri.version, $cargoVersion, $gradleName) | Select-Object -Unique).Count -ne 1) {
  throw '应用版本号不一致：package.json / app-meta.ts / tauri.conf.json / Cargo.toml / build.gradle'
}
if ($pwaVersion -notmatch ('^' + [regex]::Escape($pkg.version) + '\.\d+$')) {
  throw "PWA 缓存版本 $pwaVersion 必须以 $($pkg.version). 开头"
}
if ([int]$gradleCode -lt 1) { throw 'android versionCode 必须为正整数' }

Write-Host "版本检查通过：$($pkg.version) / versionCode $gradleCode / PWA $pwaVersion"
