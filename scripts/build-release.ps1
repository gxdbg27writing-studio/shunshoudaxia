<#
.SYNOPSIS
  一次产出正式交付包：清空旧产物 → 校版本 → 同步图标 → 前端 → 桌面 → 安卓 → 校验新鲜度 → 出清单。

.DESCRIPTION
  正式包一律「先删后建」：先整目录删掉 release/{版本}、dist、安卓 apk 输出、桌面 bundle，
  再重新构建。避免旧图标、旧 dist、旧签名包留在目录里，导致产物和源码对不上。
  构建完逐个校验文件存在、非空、修改时间晚于本次开始时间；不符直接报错，不出半成品。

.PARAMETER Version
  版本号，默认取 package.json，且必须与 tauri.conf.json、android/app/build.gradle 的 versionName 一致。

.PARAMETER SkipDesktop
  跳过桌面（Tauri）构建，只出网页包 + APK。

.PARAMETER SkipAndroid
  跳过安卓构建。

.PARAMETER SkipWeb
  跳过网页通用包。

.PARAMETER Publish
  构建完成后把正式包复制到 D:\下载\顺手大匣-{版本}\build-{yyyyMMdd-HHmm}\，供直接交付。
  正式包文件名固定不带时间戳，靠这层时间戳文件夹区分每次迭代；版本根目录不再直接放散包。

.PARAMETER KeystorePass
  安卓签名库密码，默认 ssdx2026。

.EXAMPLE
  pwsh -File scripts\build-release.ps1
  pwsh -File scripts\build-release.ps1 -SkipDesktop
  pwsh -File scripts\build-release.ps1 -Publish
#>
[CmdletBinding()]
param(
  [string]$Version,
  [switch]$SkipDesktop,
  [switch]$SkipAndroid,
  [switch]$SkipWeb,
  [switch]$Publish,
  [string]$KeystorePass = 'ssdx2026'
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$startedAt = Get-Date

# ---------- 工具链 ----------
$env:JAVA_HOME = 'E:\DevWorkspace\tools\jdk\jdk-21'
$env:ANDROID_HOME = 'E:\DevWorkspace\tools\android-sdk'
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:GRADLE_USER_HOME = 'E:\DevWorkspace\cache\gradle'
$env:CARGO_HOME = 'E:\DevWorkspace\tools\cargo'
$env:Path = @(
  'E:\DevWorkspace\tools\rust\bin',
  'E:\DevWorkspace\tools\node',
  "$env:JAVA_HOME\bin",
  "$env:ANDROID_HOME\platform-tools",
  $env:Path
) -join ';'

function Invoke-Step([string]$title, [scriptblock]$body) {
  Write-Host "==> $title" -ForegroundColor Cyan
  $global:LASTEXITCODE = 0
  & $body
  if ($LASTEXITCODE -and $LASTEXITCODE -ne 0) { throw "$title 失败（exit $LASTEXITCODE）" }
}

function Assert-Artifact([string]$path) {
  if (-not (Test-Path -LiteralPath $path)) { throw "产物缺失：$path" }
  $f = Get-Item -LiteralPath $path
  if ($f.Length -le 0) { throw "产物为空：$path" }
  if ($f.LastWriteTime -lt $startedAt) {
    throw "产物未更新（修改时间早于本次构建开始，疑似复用了旧文件）：$path → $($f.LastWriteTime)"
  }
  Write-Host ("   ok  {0}  {1:N2} MB  {2:HH:mm:ss}" -f $f.Name, ($f.Length / 1MB), $f.LastWriteTime)
}

# ---------- 版本一致性 ----------
$pkgVersion = (Get-Content 'package.json' -Raw | ConvertFrom-Json).version
$tauriVersion = (Get-Content 'src-tauri\tauri.conf.json' -Raw | ConvertFrom-Json).version
$gradleRaw = Get-Content 'android\app\build.gradle' -Raw
$gradleVersion = if ($gradleRaw -match 'versionName\s+"([^"]+)"') { $Matches[1] } else { $null }

if ($PSBoundParameters.ContainsKey('Version') -and $Version -ne $pkgVersion) {
  throw "传入版本 $Version 与 package.json 的 $pkgVersion 不一致；请先统一版本号"
}
if ($pkgVersion -ne $tauriVersion -or $pkgVersion -ne $gradleVersion) {
  throw "版本号不一致：package.json=$pkgVersion / tauri=$tauriVersion / android=$gradleVersion。三处必须先统一，否则产物对不上实际"
}
Invoke-Step "发布前同步检查（版本/文档/PWA缓存/交付说明）" {
  & pwsh -NoProfile -File 'scripts\check-release-sync.ps1' -ReleaseKind full -Root $root
}
$Version = $pkgVersion

$outDir = Join-Path $root "release\$Version"
Write-Host "版本 $Version，输出目录 $outDir"

# ---------- 先删后建 ----------
if (Test-Path -LiteralPath $outDir) {
  Invoke-Step "删除旧发布目录（避免残留旧包）" { Remove-Item -LiteralPath $outDir -Recurse -Force }
}
New-Item -ItemType Directory -Force -Path "$outDir\windows", "$outDir\android", "$outDir\web" | Out-Null

Invoke-Step "清空 dist / 安卓 apk 输出 / 桌面 bundle" {
  Remove-Item 'dist' -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item 'android\app\build\outputs\apk' -Recurse -Force -ErrorAction SilentlyContinue
  Remove-Item 'src-tauri\target\release\bundle' -Recurse -Force -ErrorAction SilentlyContinue
  Get-ChildItem 'src-tauri\target\release' -Filter '*.msi' -ErrorAction SilentlyContinue | ForEach-Object {
    try { Remove-Item $_.FullName -Force } catch { throw "删不掉 $($_.Name)，桌面程序可能正在运行，先退出再构建" }
  }
}

# ---------- 图标新鲜度 ----------
$iconSrc = Get-Item 'assets\app-icon.png'
$iconTargets = @(
  'public\icon-512.png',
  'public\icon-192.png',
  'public\icon-maskable-512.png',
  'public\favicon-32.png',
  'public\apple-touch-icon-180.png',
  'src-tauri\icons\icon.ico',
  'android\app\src\main\res\mipmap-xxxhdpi\ic_launcher.png'
)
$staleIcons = $iconTargets | Where-Object {
  -not (Test-Path -LiteralPath $_) -or (Get-Item -LiteralPath $_).LastWriteTime -lt $iconSrc.LastWriteTime
}
if ($staleIcons) {
  Write-Host "图标比源图旧，先重出：$($staleIcons -join ', ')" -ForegroundColor Yellow
  Invoke-Step "重出 PWA 图标" { & pwsh -NoProfile -File 'scripts\make-pwa-icons.ps1' }
  Invoke-Step "重出安卓图标与启动图" { & pwsh -NoProfile -File 'scripts\make-android-icons.ps1' }
  if (-not $SkipDesktop) {
    Invoke-Step "重出桌面图标" { & pwsh -NoProfile -File 'scripts\make-icon.ps1' }
  }
} else {
  Write-Host "图标已是新版本，跳过重出" -ForegroundColor DarkGray
}

# ---------- 网页 ----------
if (-not $SkipWeb) {
  Invoke-Step "构建前端（vue-tsc + vite）" { & npm run build }
  Invoke-Step "打包网页通用包" {
    $zip = "$outDir\web\shunshoudaxia-web-$Version.zip"
    Compress-Archive -Path 'dist\*' -DestinationPath $zip -Force
  }
}

# ---------- 安卓 ----------
if (-not $SkipAndroid) {
  Invoke-Step "同步 dist 到安卓工程" { & npx cap sync android }

  Push-Location 'android'
  try {
    Invoke-Step "构建安卓 release（未签名）" { & .\gradlew.bat assembleRelease --no-daemon }
  } finally {
    Pop-Location
  }

  $unsigned = 'android\app\build\outputs\apk\release\app-release-unsigned.apk'
  $aligned = Join-Path $env:TEMP "ssdx-$Version-aligned.apk"
  $bt = Join-Path $env:ANDROID_HOME 'build-tools\35.0.0'
  $apkOut = "$outDir\android\shunshoudaxia-$Version.apk"

  Invoke-Step "zipalign" {
    Remove-Item $aligned -Force -ErrorAction SilentlyContinue
    & "$bt\zipalign.exe" -p 4 $unsigned $aligned
  }
  Invoke-Step "apksigner 签名" {
    & "$env:JAVA_HOME\bin\java.exe" -jar "$bt\lib\apksigner.jar" sign `
      --ks 'android\keystore\ssdx-release.jks' --ks-key-alias ssdx `
      --ks-pass "pass:$KeystorePass" --key-pass "pass:$KeystorePass" `
      --out $apkOut $aligned
  }
  Invoke-Step "校验签名" {
    & "$env:JAVA_HOME\bin\java.exe" -jar "$bt\lib\apksigner.jar" verify $apkOut
  }
  # apksigner 会顺带写出 v4 签名 .idsig，侧载用不到，别混进交付目录
  Remove-Item "$apkOut.idsig" -Force -ErrorAction SilentlyContinue
  Remove-Item $aligned -Force -ErrorAction SilentlyContinue
  Assert-Artifact $apkOut
}

# ---------- 桌面 ----------
if (-not $SkipDesktop) {
  # tauri-build 只在 build.rs 变更时才重跑，换了 icon.ico 后 exe 里仍会留着上次生成的图标资源。
  # 每次构建前戳一下时间戳，逼它重新生成本地资源，避免便携版/安装包装着旧图标。
  (Get-Item 'src-tauri\build.rs').LastWriteTime = Get-Date

  Invoke-Step "构建桌面（Tauri，msi + exe）" { & npx tauri build }

  $msi = Get-ChildItem 'src-tauri\target\release\bundle\msi' -Filter '*.msi' |
    Sort-Object LastWriteTime -Descending | Select-Object -First 1
  if (-not $msi) { throw "没找到桌面 msi 产物" }
  $exe = 'src-tauri\target\release\shunshoudaxia.exe'
  $msiOut = "$outDir\windows\ShunshouDaxia_${Version}_x64.msi"
  # 便携版故意用中文名：同名文件被覆盖时资源管理器常按旧路径沿用图标缓存，换个文件名能直接显示新图标
  $exeOut = "$outDir\windows\顺手大匣-${Version}-便携版.exe"

  Copy-Item -LiteralPath $msi.FullName -Destination $msiOut -Force
  Copy-Item -LiteralPath $exe -Destination $exeOut -Force
  Assert-Artifact $msiOut
  Assert-Artifact $exeOut
}

# ---------- 清单 ----------
Invoke-Step "生成 SHA256SUMS 与构建信息" {
  $lines = Get-ChildItem $outDir -Recurse -File | ForEach-Object {
    "{0}  {1}" -f (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower(), $_.FullName.Replace("$outDir\", '')
  }
  Set-Content -LiteralPath "$outDir\SHA256SUMS.txt" -Value $lines -Encoding utf8

  $platforms = @('web', 'android', 'windows') |
    Where-Object {
      ($_ -ne 'web' -or -not $SkipWeb) -and
      ($_ -ne 'android' -or -not $SkipAndroid) -and
      ($_ -ne 'windows' -or -not $SkipDesktop)
    }
  $info = @(
    "version: $Version",
    "build-start: $($startedAt.ToString('yyyy-MM-dd HH:mm:ss'))",
    "build-end: $(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')",
    "platforms: $($platforms -join ', ')",
    "signing: release keystore (android/keystore/ssdx-release.jks)"
  )
  Set-Content -LiteralPath "$outDir\BUILD-INFO.txt" -Value $info -Encoding utf8
}

# ---------- 交付副本 ----------
if ($Publish) {
  # 包名不带时间戳，就用一层时间戳文件夹区分每次迭代，避免跟上一版混在一起
  $verDir = "D:\下载\顺手大匣-$Version"
  $stamp = $startedAt.ToString('yyyyMMdd-HHmm')
  $pubDir = Join-Path $verDir "build-$stamp"
  Invoke-Step "同步到交付目录 $pubDir" {
    # 同一分钟重跑：先删掉这个时间戳文件夹，保证里面只有本次产物
    if (Test-Path -LiteralPath $pubDir) { Remove-Item -LiteralPath $pubDir -Recurse -Force }
    New-Item -ItemType Directory -Force -Path $pubDir | Out-Null
    # 版本根目录不再放散包：清掉以前直接铺在这里的旧文件（历史 build-* 文件夹保留）
    Get-ChildItem -LiteralPath $verDir -File -ErrorAction SilentlyContinue | Remove-Item -Force

    if (Test-Path "$outDir\windows\ShunshouDaxia_${Version}_x64.msi") {
      Copy-Item "$outDir\windows\ShunshouDaxia_${Version}_x64.msi" "$pubDir\ShunshouDaxia_${Version}_x64.msi" -Force
      Copy-Item "$outDir\windows\顺手大匣-${Version}-便携版.exe" "$pubDir\顺手大匣-${Version}-便携版.exe" -Force
    }
    if (Test-Path "$outDir\android\shunshoudaxia-$Version.apk") {
      Copy-Item "$outDir\android\shunshoudaxia-$Version.apk" "$pubDir\顺手大匣-$Version.apk" -Force
    }
    if (Test-Path "$outDir\web\shunshoudaxia-web-$Version.zip") {
      Copy-Item "$outDir\web\shunshoudaxia-web-$Version.zip" "$pubDir\顺手大匣-手机端-通用版-$Version.zip" -Force
    }
    # 横向用户手册是交付物的一部分，跟版本 PDF 一起进交付目录；缺失不阻塞出包，但会提示。
    $manualPdf = Join-Path $root "docs\user\用户使用手册-$Version.pdf"
    if (Test-Path -LiteralPath $manualPdf) {
      Copy-Item -LiteralPath $manualPdf -Destination "$pubDir\用户使用手册-$Version.pdf" -Force
    } else {
      Write-Host "提示：未找到 $manualPdf，本次交付不含用户手册" -ForegroundColor Yellow
    }
    # 交付目录是扁平的，校验和也必须按实际文件名重写，不能带 release 子目录
    $pubLines = Get-ChildItem -LiteralPath $pubDir -File | Where-Object { $_.Name -ne 'SHA256SUMS.txt' } |
      ForEach-Object {
        "{0}  {1}" -f (Get-FileHash -LiteralPath $_.FullName -Algorithm SHA256).Hash.ToLower(), $_.Name
      }
    Set-Content -LiteralPath "$pubDir\SHA256SUMS.txt" -Value $pubLines -Encoding utf8
  }
  Write-Host "本次交付目录：$pubDir" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "构建完成：$outDir" -ForegroundColor Green
Get-ChildItem $outDir -Recurse -File | Where-Object { $_.Name -notmatch 'SHA256SUMS|BUILD-INFO' } |
  Select-Object @{n = '产物'; e = { $_.FullName.Replace("$outDir\", '') } }, @{n = '大小MB'; e = { '{0:N2}' -f ($_.Length / 1MB) } }, LastWriteTime |
  Format-Table -AutoSize
