# 安卓真机一键安装：只点系统安装器的安全确认，绝不碰应用商店推荐卡片
#
# 背景：荣耀/华为等系统安装器对侧载 APK 会弹风险提示；部分系统安装器页面
# 还会夹带「推荐安装」卡片，按钮文案同样是「安装 / 打开 / 完成」。旧脚本按
# 文案泛化点击，会把推荐软件一起装上。这里改成：
#   1) 只接受系统安装器包名；
#   2) 只点精确的「继续安装 / 仍要安装」；
#   3) 安装前后对比第三方包列表，出现目标包之外的新包直接报错；
#   4) 成功页只按返回键，不点「完成 / 打开」。
#
# 用法：
#   pwsh -File scripts\install-android.ps1 -Apk D:\下载\xxx.apk
#   可选 -Serial 指定设备、-TimeoutSec 超时秒数、-DryRun 只打印不安装
#
# 前提：手机已开 USB 调试并授权、屏幕点亮且解锁（锁屏状态下点不了按钮）。

param(
  [Parameter(Mandatory = $true)][string]$Apk,
  [string]$Serial = 'YXDBB20B18205173',
  [int]$TimeoutSec = 180,
  [string]$Package = 'io.github.shunshoudaxia.app',
  [string]$AppLabel = '顺手大匣',
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

$adb = $env:ADB
if (-not $adb) {
  $candidates = @(
    'E:\leidian\LDPlayer9\adb.exe',
    "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe"
  )
  foreach ($c in $candidates) { if (Test-Path -LiteralPath $c) { $adb = $c; break } }
}
if (-not $adb) { throw '找不到 adb.exe，请用 -Env:ADB 指定，或把 platform-tools 加进 PATH' }
if (-not (Test-Path -LiteralPath $Apk)) { throw "APK 不存在：$Apk" }

# 系统安装器包名：不同 OEM 会换壳，但都在这张白名单里。
$INSTALLER_PACKAGES = @(
  'com.android.packageinstaller',
  'com.google.android.packageinstaller',
  'com.hihonor.packageinstaller',
  'com.huawei.packageinstaller',
  # 华为/荣耀部分机型把侧载安装页托管给应用市场，包名是 appmarket 而不是 packageinstaller。
  # 仅凭包名放行不安全，下面还会校验页面必须显示目标应用名与「安装来源：系统服务」。
  'com.huawei.appmarket',
  'com.miui.packageinstaller',
  'com.samsung.android.packageinstaller',
  'com.oplus.packageinstaller',
  'com.coloros.packageinstaller',
  'com.vivo.packageinstaller',
  'com.transsion.packageinstaller'
)

# 只点这两句；「安装 / 完成 / 打开 / 确定」一律不点。
$SAFE_CONFIRM = @('继续安装', '仍要安装')

# DryRun 只做参数校验，不要求手机在线
if ($DryRun) {
  Write-Host "DryRun：APK=$Apk，设备=$Serial，包名=$Package"
  Write-Host ("系统安装器白名单：{0}" -f ($INSTALLER_PACKAGES -join ', '))
  exit 0
}

& $adb -s $Serial get-state | Out-Null
if ($LASTEXITCODE -ne 0) { throw "设备 $Serial 未连接（adb devices 看一下）" }

function Get-ThirdPartyPackages {
  $raw = (& $adb -s $Serial shell 'pm list packages -3') -join "`n"
  return @($raw -split "`r?`n" | ForEach-Object { $_.Trim() } | Where-Object { $_ -like 'package:*' } | ForEach-Object { $_.Substring(8) })
}

function Get-Nodes {
  $xml = (& $adb -s $Serial shell 'uiautomator dump /sdcard/ssdx-ui.xml >/dev/null 2>&1; cat /sdcard/ssdx-ui.xml') -join "`n"
  if (-not $xml -or $xml -notmatch '<hierarchy') { return $null }
  return $xml
}

function Tap-SafeConfirm([string]$xml) {
  if (-not $xml) { return $false }
  foreach ($node in [regex]::Matches($xml, '<node\b[^>]*/>')) {
    $tag = $node.Value
    $text = [regex]::Match($tag, 'text="([^"]*)"').Groups[1].Value
    if ($SAFE_CONFIRM -notcontains $text) { continue }

    $pkg = [regex]::Match($tag, 'package="([^"]*)"').Groups[1].Value
    if ($INSTALLER_PACKAGES -notcontains $pkg) { continue }
    # appmarket 安装页可能夹带推荐卡片；必须确认当前页面就是目标应用的「系统服务」安装页。
    if ($pkg -eq 'com.huawei.appmarket') {
      if ($xml -notmatch [regex]::Escape($AppLabel)) { continue }
      if ($xml -notmatch '安装来源：系统服务') { continue }
    }

    $m = [regex]::Match($tag, 'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"')
    if (-not $m.Success) { continue }

    $x = ([int]$m.Groups[1].Value + [int]$m.Groups[3].Value) / 2
    $y = ([int]$m.Groups[2].Value + [int]$m.Groups[4].Value) / 2
    & $adb -s $Serial shell input tap $x $y | Out-Null
    Write-Host "已点击系统安装器「$text」($x,$y)，来源 $pkg"
    return $true
  }
  return $false
}

$before = Get-ThirdPartyPackages
Write-Host "安装 $Apk（当前第三方包 $($before.Count) 个）"

$stdout = Join-Path $env:TEMP 'ssdx-install.out'
$stderr = Join-Path $env:TEMP 'ssdx-install.err'
$proc = Start-Process -FilePath $adb -ArgumentList @('-s', $Serial, 'install', '-r', $Apk) `
  -NoNewWindow -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr

$sw = [System.Diagnostics.Stopwatch]::StartNew()
$tapped = 0
while (-not $proc.HasExited -and $sw.Elapsed.TotalSeconds -lt $TimeoutSec) {
  if (Tap-SafeConfirm (Get-Nodes)) { $tapped++ }
  Start-Sleep -Seconds 2
}
if (-not $proc.HasExited) {
  $proc.Kill()
  throw "安装超时（${TimeoutSec}s），可能被锁屏、另一个弹窗挡住，或安装器不在白名单。请手动看屏幕。"
}

$out = ((Get-Content -LiteralPath $stdout -Raw -ErrorAction SilentlyContinue) + `
        (Get-Content -LiteralPath $stderr -Raw -ErrorAction SilentlyContinue))
if ($out -notmatch 'Success') {
  Write-Host $out
  throw 'adb install 没有返回 Success，看上面的原始输出'
}

# 安装成功页只按返回键：不点「完成 / 打开」，更不点推荐卡片。
Start-Sleep -Milliseconds 800
& $adb -s $Serial shell input keyevent 4 | Out-Null

$after = Get-ThirdPartyPackages
$newPackages = @($after | Where-Object { $before -notcontains $_ })
$unexpected = @($newPackages | Where-Object { $_ -ne $Package })
if ($unexpected.Count -gt 0) {
  throw ("检测到目标包之外的新安装：{0}。请卸载后重试，不要继续自动点安装器。" -f ($unexpected -join ', '))
}

$ver = & $adb -s $Serial shell "dumpsys package $Package" | Select-String 'versionName=' | Select-Object -First 1
Write-Host ("安装完成：{0}（自动点掉 {1} 次确认，新增第三方包：{2}）" -f `
    ($ver -replace '\s', ''), $tapped, ($newPackages -join ', '))
