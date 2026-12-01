# 版本一致性检查：应用版本六处同源（含 iOS 工程与锁文件），PWA 缓存版本单独格式。
param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$ErrorActionPreference = 'Stop'
$pkg = Get-Content -LiteralPath (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json
$pkgLock = Get-Content -LiteralPath (Join-Path $Root 'package-lock.json') -Raw | ConvertFrom-Json -AsHashtable
$pkgLockRoot = $pkgLock.packages['']
$pkgLockVersion = $pkgLock.version
$pkgLockPackageVersion = if ($pkgLockRoot) { $pkgLockRoot.version } else { '' }
$appMeta = (Get-Content -LiteralPath (Join-Path $Root 'src/ui/app-meta.ts') -Raw)
$tauri = Get-Content -LiteralPath (Join-Path $Root 'src-tauri/tauri.conf.json') -Raw | ConvertFrom-Json
$cargo = Get-Content -LiteralPath (Join-Path $Root 'src-tauri/Cargo.toml') -Raw
$cargoLock = Get-Content -LiteralPath (Join-Path $Root 'src-tauri/Cargo.lock') -Raw
$gradle = Get-Content -LiteralPath (Join-Path $Root 'android/app/build.gradle') -Raw
$iosProjPath = Join-Path $Root 'ios/App/App.xcodeproj/project.pbxproj'
$sw = Get-Content -LiteralPath (Join-Path $Root 'public/sw.js') -Raw

if (-not (Test-Path -LiteralPath $iosProjPath)) { throw 'iOS 工程缺失：ios/App/App.xcodeproj/project.pbxproj' }
$iosProj = Get-Content -LiteralPath $iosProjPath -Raw

$appVersion = [regex]::Match($appMeta, "APP_VERSION\s*=\s*'([^']+)'").Groups[1].Value
$cargoVersion = [regex]::Match($cargo, '(?m)^version\s*=\s*"([^"]+)"').Groups[1].Value
$cargoLockVersion = [regex]::Match($cargoLock, '(?ms)name\s*=\s*"shunshoudaxia"\s*\nversion\s*=\s*"([^"]+)"').Groups[1].Value
$gradleName = [regex]::Match($gradle, 'versionName\s+"([^"]+)"').Groups[1].Value
$gradleCode = [regex]::Match($gradle, 'versionCode\s+(\d+)').Groups[1].Value
$pwaVersion = [regex]::Match($sw, "const VERSION = '([^']+)'").Groups[1].Value
$pwaBuild = [regex]::Match($sw, "const BUILD = '([^']+)'").Groups[1].Value
$iosMarketing = @([regex]::Matches($iosProj, 'MARKETING_VERSION = ([^;]+);') | ForEach-Object { $_.Groups[1].Value.Trim() } | Select-Object -Unique)
$iosBuild = @([regex]::Matches($iosProj, 'CURRENT_PROJECT_VERSION = ([^;]+);') | ForEach-Object { $_.Groups[1].Value.Trim() } | Select-Object -Unique)

if ($iosMarketing.Count -ne 1) { throw "iOS MARKETING_VERSION 不唯一：$($iosMarketing -join ', ')" }
if ($iosBuild.Count -ne 1) { throw "iOS CURRENT_PROJECT_VERSION 不唯一：$($iosBuild -join ', ')" }

$rows = @(
  [pscustomobject]@{ Place = 'package.json'; Version = $pkg.version },
  [pscustomobject]@{ Place = 'package-lock.json'; Version = $pkgLockVersion },
  [pscustomobject]@{ Place = 'package-lock.json packages[""]'; Version = $pkgLockPackageVersion },
  [pscustomobject]@{ Place = 'src/ui/app-meta.ts'; Version = $appVersion },
  [pscustomobject]@{ Place = 'src-tauri/tauri.conf.json'; Version = $tauri.version },
  [pscustomobject]@{ Place = 'src-tauri/Cargo.toml'; Version = $cargoVersion },
  [pscustomobject]@{ Place = 'src-tauri/Cargo.lock'; Version = $cargoLockVersion },
  [pscustomobject]@{ Place = 'android/app/build.gradle'; Version = $gradleName },
  [pscustomobject]@{ Place = 'android versionCode'; Version = $gradleCode },
  [pscustomobject]@{ Place = 'ios MARKETING_VERSION'; Version = $iosMarketing[0] },
  [pscustomobject]@{ Place = 'ios CURRENT_PROJECT_VERSION'; Version = $iosBuild[0] },
  [pscustomobject]@{ Place = 'public/sw.js'; Version = $pwaVersion },
  [pscustomobject]@{ Place = 'public/sw.js BUILD'; Version = $pwaBuild }
)
$rows | Format-Table -AutoSize | Out-String | Write-Host

if ((@($pkg.version, $pkgLockVersion, $pkgLockPackageVersion, $appVersion, $tauri.version, $cargoVersion, $cargoLockVersion, $gradleName, $iosMarketing[0]) | Select-Object -Unique).Count -ne 1) {
  throw '应用版本号不一致：package.json / package-lock.json / app-meta.ts / tauri.conf.json / Cargo.toml / Cargo.lock / build.gradle / iOS MARKETING_VERSION'
}
if ($pwaVersion -notmatch ('^' + [regex]::Escape($pkg.version) + '\.\d+$')) {
  throw "PWA 缓存版本 $pwaVersion 必须以 $($pkg.version). 开头"
}
if ($pwaBuild -notmatch '^\d+$' -or [int]$pwaBuild -lt 1) { throw "PWA BUILD 必须为正整数，当前：$pwaBuild" }
if ([int]$gradleCode -lt 1) { throw 'android versionCode 必须为正整数' }
if ([int]$iosBuild[0] -ne [int]$gradleCode) { throw "iOS CURRENT_PROJECT_VERSION $($iosBuild[0]) 必须与 android versionCode $gradleCode 一致" }

Write-Host "版本检查通过：$($pkg.version) / versionCode $gradleCode / iOS build $($iosBuild[0]) / PWA $pwaVersion BUILD=$pwaBuild"
