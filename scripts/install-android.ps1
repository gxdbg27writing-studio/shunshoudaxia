# 安卓真机一键安装：装 + 自动点掉系统那两道确认
#
# 背景：荣耀/华为系的系统安装器对侧载 APK 会弹两次确认
#   1) 风险提示 → 继续安装
#   2) 未查询到 ICP 备案 → 继续安装
# 这两道是系统级拦截，App 代码绕不过；adb install 同样会被拦在"等待用户确认"。
# 所以这里用 uiautomator dump 找按钮坐标，替用户点掉，实现命令行全程无人值守。
#
# 用法：
#   pwsh -File scripts\install-android.ps1 -Apk D:\下载\xxx.apk
#   可选 -Serial 指定设备，-TimeoutSec 超时秒数
#
# 前提：手机已开 USB 调试并授权、屏幕点亮且解锁（锁屏状态下点不了按钮）。

param(
  [Parameter(Mandatory = $true)][string]$Apk,
  [string]$Serial = 'YXDBB20B18205173',
  [int]$TimeoutSec = 180,
  [string]$Package = 'io.github.shunshoudaxia.app'
)

$ErrorActionPreference = 'Stop'

# 雷电自带 adb 与本机 PATH 里的 adb 都能用，优先用环境变量里的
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

& $adb -s $Serial get-state | Out-Null
if ($LASTEXITCODE -ne 0) { throw "设备 $Serial 未连接（adb devices 看一下）" }

# 系统安装器上值得替用户点的按钮（按优先级）
$CONFIRM = @('继续安装', '仍要安装', '允许', '安装', '完成', '确定', '打开')

function Get-Nodes {
  $xml = & $adb -s $Serial shell "uiautomator dump /sdcard/ssdx-ui.xml >/dev/null 2>&1; cat /sdcard/ssdx-ui.xml"
  return $xml
}

function Tap-Confirm([string]$xml) {
  foreach ($word in $CONFIRM) {
    $m = [regex]::Match($xml, ('text="{0}"[^>]*bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]' -f [regex]::Escape($word)))
    if ($m.Success) {
      $x = ([int]$m.Groups[1].Value + [int]$m.Groups[3].Value) / 2
      $y = ([int]$m.Groups[2].Value + [int]$m.Groups[4].Value) / 2
      & $adb -s $Serial shell input tap $x $y | Out-Null
      Write-Host "已点击「$word」($x,$y)"
      return $true
    }
  }
  return $false
}

Write-Host "安装 $Apk"
$proc = Start-Process -FilePath $adb -ArgumentList @('-s', $Serial, 'install', '-r', $Apk) `
  -NoNewWindow -PassThru -RedirectStandardOutput "$env:TEMP\ssdx-install.out" -RedirectStandardError "$env:TEMP\ssdx-install.err"

$sw = [System.Diagnostics.Stopwatch]::StartNew()
$tapped = 0
while (-not $proc.HasExited -and $sw.Elapsed.TotalSeconds -lt $TimeoutSec) {
  if (Tap-Confirm (Get-Nodes)) { $tapped++ }
  Start-Sleep -Seconds 2
}
if (-not $proc.HasExited) { $proc.Kill(); throw "安装超时（${TimeoutSec}s），可能被锁屏或另一个弹窗挡住" }

$out = (Get-Content "$env:TEMP\ssdx-install.out" -Raw) + (Get-Content "$env:TEMP\ssdx-install.err" -Raw)
if ($out -notmatch 'Success') {
  Write-Host $out
  throw 'adb install 没有返回 Success，看上面的原始输出'
}

# 装成功后会停在「安装成功 / 完成」页，顺手关掉
Start-Sleep -Milliseconds 800
Tap-Confirm (Get-Nodes) | Out-Null

$ver = & $adb -s $Serial shell "dumpsys package $Package" | Select-String 'versionName=' | Select-Object -First 1
Write-Host ("安装完成：{0}（自动点掉 {1} 次确认）" -f ($ver -replace '\s', ''), $tapped)
