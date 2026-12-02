# 发布前同步检查：版本、文档、PWA 缓存、交付说明与发布边界必须全部同源。
# 用法：
#   npm run check:release
#   npm run check:release -- -ReleaseKind pwa   # 仅明确指定的 PWA 热修
#   npm run check:release:post -- -RunId 46637990430
param(
  [ValidateSet('pwa', 'full')][string]$ReleaseKind = 'full',
  [string]$Root = (Split-Path -Parent $PSScriptRoot),
  [switch]$PostDeploy,
  [string]$RunId
)

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path -LiteralPath $Root).Path

if ($PostDeploy -and $RunId -notmatch '^\d+$') {
  throw '发布后复核必须传 Pages run id，例如：npm run check:release:post -- -RunId 46637990430'
}

$failures = [System.Collections.Generic.List[string]]::new()
function Fail([string]$message) { $failures.Add($message) }

function Read-Text([string]$relativePath) {
  $path = Join-Path $Root $relativePath
  if (-not (Test-Path -LiteralPath $path)) {
    Fail "缺少文件：$relativePath"
    return ''
  }
  return (Get-Content -LiteralPath $path -Raw)
}

function Need-Contains([string]$relativePath, [string]$needle, [string]$label) {
  $text = Read-Text $relativePath
  if ($text -and $text -notmatch [regex]::Escape($needle)) {
    Fail "$label：$relativePath 缺少「$needle」"
  }
}

function Need-Any([string]$relativePath, [string[]]$needles, [string]$label) {
  $text = Read-Text $relativePath
  if (-not $text) { return }
  foreach ($needle in $needles) {
    if ($text -match [regex]::Escape($needle)) { return }
  }
  Fail "$label：$relativePath 缺少以下任一内容（$($needles -join ' / ')）"
}

# ---------- 1. 版本与锁文件 ----------
Write-Host '==> 版本一致性（含 package-lock / Cargo.lock / BUILD）' -ForegroundColor Cyan
& pwsh -NoProfile -File (Join-Path $Root 'scripts/check-version.ps1') -Root $Root
if ($LASTEXITCODE -ne 0) { throw '版本一致性检查失败，发布同步检查终止' }

$pkg = Get-Content -LiteralPath (Join-Path $Root 'package.json') -Raw | ConvertFrom-Json
$sw = Get-Content -LiteralPath (Join-Path $Root 'public/sw.js') -Raw
$appVersion = $pkg.version
$pwaVersion = [regex]::Match($sw, "const VERSION = '([^']+)'").Groups[1].Value
$pwaBuild = [regex]::Match($sw, "const BUILD = '([^']+)'").Groups[1].Value
$releaseDir = "docs/release/$appVersion"
$releaseNote = "$releaseDir/发布说明-$appVersion.md"
$deliveryNote = "$releaseDir/交付包说明-$appVersion.md"

# ---------- 2. 文档同步 ----------
Write-Host '==> 发布文档同步项' -ForegroundColor Cyan
Need-Contains 'README.md' "**$appVersion**" 'README 应用版本'
Need-Contains 'README.md' "PWA 已热修到 ``$pwaVersion``" 'README PWA 版本'
Need-Contains 'README.md' "BUILD=$pwaBuild" 'README PWA 缓存构建号'
Need-Contains 'CHANGELOG.md' "[PWA $pwaVersion]" 'CHANGELOG PWA 段'
Need-Contains $releaseNote $pwaVersion '发布说明 PWA 版本'
Need-Contains $releaseNote "BUILD=$pwaBuild" '发布说明 PWA 构建号'
Need-Contains 'docs/release/交付记录.md' "PWA $pwaVersion" '交付记录 PWA 版本'
Need-Contains 'docs/release/交付记录.md' "BUILD=$pwaBuild" '交付记录 PWA 构建号'
Need-Contains 'docs/dev/网页与PWA.md' "PWA 热修 ``$pwaVersion``" '网页与PWA PWA 版本'
Need-Contains 'docs/dev/网页与PWA.md' "BUILD=$pwaBuild" '网页与PWA PWA 构建号'
Need-Contains 'docs/product/排期.md' $pwaVersion '排期 PWA 版本'
Need-Contains 'docs/product/排期.md' "BUILD=$pwaBuild" '排期 PWA 构建号'
Need-Contains 'docs/product/功能清单.md' "PWA $pwaVersion" '功能清单 PWA 版本'
Need-Contains $deliveryNote $pwaVersion '交付包说明 PWA 版本'
Need-Contains $deliveryNote "BUILD=$pwaBuild" '交付包说明 PWA 构建号'
Need-Contains 'docs/dev/版本与分支.md' $pwaVersion '版本与分支 PWA 版本'
Need-Contains 'docs/dev/版本与分支.md' "BUILD=$pwaBuild" '版本与分支 PWA 构建号'
Need-Contains 'docs/product/需求文档.txt' $pwaVersion '需求文档 PWA 版本'

$plans = Get-ChildItem -LiteralPath (Join-Path $Root 'docs/plans') -Recurse -Filter '计划-*.md' -File
$planMatch = @($plans | Where-Object {
    $content = Get-Content -LiteralPath $_.FullName -Raw
    $content -match [regex]::Escape($pwaVersion) -and $content -match [regex]::Escape("BUILD=$pwaBuild")
  })
if ($planMatch.Count -eq 0) {
  Fail "本轮计划：没有找到同时包含 $pwaVersion 与 BUILD=$pwaBuild 的 docs/plans/**/计划-*.md"
}

# ---------- 3. 当前版本不得残留旧 BUILD ----------
Write-Host '==> 当前版本 BUILD 残留扫描' -ForegroundColor Cyan
$scanRoots = @(
  (Join-Path $Root 'README.md'),
  (Join-Path $Root 'CHANGELOG.md')
)
$scanRoots += Get-ChildItem -LiteralPath (Join-Path $Root 'docs') -File -Include '*.md', '*.txt' -Recurse | Select-Object -ExpandProperty FullName
$buildPattern = 'BUILD\s*=\s*(\d+)'
$staleHits = @()
foreach ($file in ($scanRoots | Where-Object { Test-Path -LiteralPath $_ })) {
  $lineNo = 0
  Get-Content -LiteralPath $file | ForEach-Object {
    $lineNo++
    if ($_ -match [regex]::Escape($pwaVersion)) {
      $m = [regex]::Match($_, $buildPattern)
      if ($m.Success -and $m.Groups[1].Value -ne $pwaBuild) {
        $staleHits += "$($file):$lineNo 当前版本仍写 BUILD=$($m.Groups[1].Value)，应为 BUILD=$pwaBuild"
      }
    }
  }
}
foreach ($hit in $staleHits) { Fail $hit }

# ---------- 4. 占位与豁免 ----------
Write-Host '==> 占位与豁免项' -ForegroundColor Cyan
$placeholderFiles = @(
  (Join-Path $Root 'README.md'),
  (Join-Path $Root 'CHANGELOG.md'),
  (Join-Path $Root $releaseNote),
  (Join-Path $Root 'docs/release/交付记录.md'),
  (Join-Path $Root 'docs/dev/网页与PWA.md'),
  (Join-Path $Root 'docs/product/排期.md'),
  (Join-Path $Root $deliveryNote),
  (Join-Path $Root 'docs/dev/版本与分支.md')
)
foreach ($file in $placeholderFiles | Where-Object { Test-Path -LiteralPath $_ }) {
  if ((Get-Content -LiteralPath $file -Raw) -match '待补|待部署|TBD|TODO') {
    Fail "发布文档仍有占位：$file"
  }
}

if ($ReleaseKind -eq 'pwa') {
  Need-Contains $releaseNote '不重出' 'PWA-only 豁免说明'
  Need-Contains $releaseNote '手册' 'PWA-only 手册豁免说明'
  Need-Contains $deliveryNote '未重出' '交付包说明 PWA-only 豁免'
} else {
  $manual = Join-Path $Root "docs/user/用户使用手册-$appVersion.pdf"
  if (-not (Test-Path -LiteralPath $manual)) {
    Fail "正式发布缺少用户手册：docs/user/用户使用手册-$appVersion.pdf"
  }
}

# ---------- 5. 发布后线上复核 ----------
if ($PostDeploy) {
  Write-Host '==> 发布后线上回填与线上缓存' -ForegroundColor Cyan
  $runPattern = "run ``$RunId``"
  Need-Contains 'docs/dev/网页与PWA.md' $runPattern '网页与PWA Pages run'
  Need-Contains 'docs/release/交付记录.md' $runPattern '交付记录 Pages run'
  Need-Contains $releaseNote $runPattern '发布说明 Pages run'
  Need-Contains 'docs/product/排期.md' $runPattern '排期 Pages run'

  $onlineUrl = "https://gxdbg27writing-studio.github.io/shunshoudaxia/sw.js?cb=releasecheck-$RunId"
  try {
    $onlineSw = (Invoke-WebRequest -UseBasicParsing -Uri $onlineUrl -TimeoutSec 20).Content
    $onlineVersion = [regex]::Match($onlineSw, "const VERSION = '([^']+)'").Groups[1].Value
    $onlineBuild = [regex]::Match($onlineSw, "const BUILD = '([^']+)'").Groups[1].Value
    if ($onlineVersion -ne $pwaVersion) { Fail "线上 PWA VERSION=$onlineVersion，仓库=$pwaVersion" }
    if ($onlineBuild -ne $pwaBuild) { Fail "线上 PWA BUILD=$onlineBuild，仓库=$pwaBuild" }
  } catch {
    Fail "线上 sw.js 读取失败：$($_.Exception.Message)"
  }
}

# ---------- 6. 文档链接 ----------
Write-Host '==> 文档链接' -ForegroundColor Cyan
& pwsh -NoProfile -File (Join-Path $Root 'scripts/check-doc-links.ps1') -Root $Root
if ($LASTEXITCODE -ne 0) { Fail '文档本地链接检查失败' }

# ---------- 汇总 ----------
if ($failures.Count -gt 0) {
  Write-Host ''
  Write-Host "发布同步检查失败（$($failures.Count) 项）：" -ForegroundColor Red
  foreach ($message in $failures) { Write-Host " - $message" -ForegroundColor Red }
  throw '发布同步检查未通过，禁止部署或出包'
}

Write-Host ''
Write-Host "发布同步检查通过：应用 $appVersion / PWA $pwaVersion / BUILD=$pwaBuild / 类型 $ReleaseKind" -ForegroundColor Green
