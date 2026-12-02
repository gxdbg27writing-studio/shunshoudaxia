# 安卓真机一键安装：只点系统安装器的安全确认，绝不碰应用商店推荐卡片
#
# 背景：荣耀/华为等系统安装器对侧载 APK 会弹风险提示；部分系统安装器页面
# 还会夹带「推荐安装」卡片，按钮文案同样是「安装 / 打开 / 完成」。旧脚本按
# 文案泛化点击，会把推荐软件一起装上。这里改成：
#   1) 只接受系统安装器包名；
#   2) 只点精确的「继续安装 / 仍要安装」，或安装器专属的确认按钮 id；
#   3) 安装前后对比第三方包列表，出现目标包之外的新包直接报错；
#   4) 成功页只按返回键，不点「完成 / 打开」。
#
# 华为/荣耀会连续弹两页：系统安装器的「风险提示」→ 应用市场的「应用备案状态未知」，
# 两页都要点「继续安装」，脚本会自动处理，无需人工。
#
# 实测范围：目前只在华为 KKG-AN00（Android 10 / API 29）上跑过。纯净模式拦截、
# 未知来源被禁、其他 OEM 的按钮 id 兜底都只是预留分支，没有实机验证，不作为验收项。
#
# 用法：
#   pwsh -File scripts\install-android.ps1 -Apk D:\下载\xxx.apk
#   npm run android:install        # 默认装 debug 测试包 io.github.shunshoudaxia.app.p1test
#   可选 -Serial 指定设备、-TimeoutSec 超时秒数、-KeepScreenOn 装完不自动息屏、-DryRun 只打印不安装
#
# 真机屏幕自动化：
#   - 测试前：WAKEUP 开屏 → 尝试解除无密码上滑锁屏 → 检查 USB 常亮是否已开启，
#     未开启才设置，已开启则跳过；
#   - 测试后：只恢复脚本自己改过的常亮设置 → KEYCODE_SLEEP 息屏，减少待机耗电。
#   - 前提：手机已开 USB 调试并授权；当前是无密码的上滑锁屏。设了 PIN/图案锁时
#     脚本无法解锁，请先手动解锁，或加 -KeepScreenOn 后自行处理。

param(
  [Parameter(Mandatory = $true)][string]$Apk,
  [string]$Serial = 'YXDBB20B18205173',
  [int]$TimeoutSec = 180,
  [string]$Package = 'io.github.shunshoudaxia.app',
  [string]$AppLabel = '顺手大匣',
  [switch]$KeepScreenOn,
  [switch]$DryRun
)

$ErrorActionPreference = 'Stop'

$adb = $env:ADB
if (-not $adb) {
  $candidates = @(
    'E:\leidian\LDPlayer9\adb.exe',
    'E:\DevWorkspace\tools\android-sdk\platform-tools\adb.exe',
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

# 部分 ROM 把按钮文案放在子 TextView，按钮节点自身 text 为空，只靠文案会一直找不到。
# 这里用安装器专属 id 兜底；这些 id 只存在于系统安装页，不会出现在推荐卡片上。
$SAFE_CONFIRM_IDS = @(
  'android:id/button1',
  'com.android.packageinstaller:id/button1',
  'com.huawei.appmarket:id/hidden_card_install_button_continue'
)

# 会把流程卡死、点多少次都过不去的拦截页；命中就直接给出处理办法，不空等到超时。
$BLOCKERS = @(
  @{ Pattern = '纯净模式'; Hint = '系统处于「纯净模式」，会拦截侧载安装：设置 → 系统和更新 → 纯净模式 → 退出纯净模式后重试。' },
  @{ Pattern = '禁止安装|已禁止安装|安装被阻止|安装已被阻止|不允许安装|禁止安装未知应用'; Hint = '系统禁止了未知来源安装：设置 → 应用 → 特殊访问权限 → 安装未知应用 → 允许「文件管理」与「adb/系统服务」后重试。' },
  @{ Pattern = '空间不足|存储空间不足'; Hint = '设备存储空间不足，清理后重试。' }
)

function Get-ScreenSize {
  $raw = (& $adb -s $Serial shell wm size) -join "`n"
  $found = [regex]::Matches($raw, '(\d+)x(\d+)')
  if ($found.Count -eq 0) { return $null }
  # 有 Override size 时取最后一条，保证和当前实际分辨率一致。
  $m = $found[$found.Count - 1]
  return @{ Width = [int]$m.Groups[1].Value; Height = [int]$m.Groups[2].Value }
}

function Test-KeyguardShowing {
  $dump = (& $adb -s $Serial shell dumpsys window) -join "`n"
  return ($dump -match 'mShowingLockscreen=true' -or
    $dump -match 'mDreamingLockscreen=true' -or
    $dump -match 'isStatusBarKeyguard=true')
}

function Unlock-TestDevice {
  # 224 = KEYCODE_WAKEUP；先点亮，再尝试解除无密码的滑动锁屏。
  & $adb -s $Serial shell input keyevent 224 | Out-Null
  Start-Sleep -Milliseconds 500
  & $adb -s $Serial shell wm dismiss-keyguard 2>$null | Out-Null
  Start-Sleep -Milliseconds 800

  if (Test-KeyguardShowing) {
    # 82 = KEYCODE_MENU，部分 ROM 会直接解除无密码锁屏。
    & $adb -s $Serial shell input keyevent 82 | Out-Null
    Start-Sleep -Milliseconds 500
  }

  if (Test-KeyguardShowing) {
    # 兜底：从屏幕下四分之三处上滑到四分之一处，不依赖固定分辨率。
    $size = Get-ScreenSize
    if ($size) {
      $x = [int]($size.Width / 2)
      $fromY = [int]($size.Height * 0.82)
      $toY = [int]($size.Height * 0.25)
      & $adb -s $Serial shell input swipe $x $fromY $x $toY 300 | Out-Null
      Start-Sleep -Milliseconds 800
    }
  }

  if (Test-KeyguardShowing) {
    Write-Warning '仍检测到锁屏。若设备设置了 PIN/图案/密码，请手动解锁后再跑安装。'
  }
}

function Start-TestScreen {
  Unlock-TestDevice

  # 记录原来的「充电时保持常亮」设置，测试结束只在脚本改动过时恢复。
  $oldStay = ((& $adb -s $Serial shell settings get global stay_on_while_plugged_in) -join '').Trim()
  $oldMask = if ($oldStay -match '^\d+$') { [int]$oldStay } else { 0 }
  $changed = $false

  # bit 2 = USB 充电常亮。USB 调试场景下已经包含这一位就没必要再设一次。
  if (($oldMask -band 2) -eq 0) {
    & $adb -s $Serial shell svc power stayon true | Out-Null
    $changed = $true
    Write-Host '真机屏幕已点亮，已开启测试期间常亮'
  } else {
    Write-Host '真机屏幕已点亮，已设置 USB 充电常亮，跳过重复开启'
  }

  return @{ OldStay = $oldStay; Changed = $changed }
}

function Stop-TestScreen([hashtable]$Session) {
  if (-not $Session) { return }

  if ($Session.Changed) {
    # 只恢复脚本自己改过的设置，避免把用户原本的常亮策略关掉。
    & $adb -s $Serial shell svc power stayon false 2>$null | Out-Null
    if ($Session.OldStay -match '^\d+$') {
      & $adb -s $Serial shell settings put global stay_on_while_plugged_in $Session.OldStay 2>$null | Out-Null
    }
  }

  if ($KeepScreenOn) {
    Write-Host '已保留当前屏幕（-KeepScreenOn）；测试完请手动息屏'
    return
  }

  & $adb -s $Serial shell input keyevent 223 | Out-Null
  Write-Host '真机测试结束，屏幕已熄灭'
}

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

function Get-UiDump {
  # 先删旧文件：uiautomator 在页面转场时可能 dump 失败，若直接 cat 就会拿到上一页的 XML，
  # 按旧坐标点击可能点到完全不同的按钮（应用市场安装页就夹带推荐卡片）。
  $dumpPath = '/sdcard/ssdx-ui.xml'
  $out = (& $adb -s $Serial shell "rm -f $dumpPath; uiautomator dump $dumpPath 2>&1") -join "`n"
  if ($out -notmatch 'dumped to') { return @{ Ok = $false; Xml = ''; Raw = $out } }

  $xml = (& $adb -s $Serial shell "cat $dumpPath") -join "`n"
  if (-not $xml -or $xml -notmatch '<hierarchy') { return @{ Ok = $false; Xml = ''; Raw = $out } }

  return @{ Ok = $true; Xml = $xml; Raw = $out }
}

function Get-BlockHint([string]$xml) {
  foreach ($b in $BLOCKERS) {
    if ($xml -match $b.Pattern) { return $b.Hint }
  }
  return $null
}

function Tap-SafeConfirm([string]$xml) {
  if (-not $xml) { return $null }
  foreach ($node in [regex]::Matches($xml, '<node\b[^>]*/>')) {
    $tag = $node.Value
    $text = [regex]::Match($tag, 'text="([^"]*)"').Groups[1].Value
    $rid = [regex]::Match($tag, 'resource-id="([^"]*)"').Groups[1].Value
    if (($SAFE_CONFIRM -notcontains $text) -and ($SAFE_CONFIRM_IDS -notcontains $rid)) { continue }

    $pkg = [regex]::Match($tag, 'package="([^"]*)"').Groups[1].Value
    if ($INSTALLER_PACKAGES -notcontains $pkg) { continue }
    # appmarket 安装页可能夹带推荐卡片；必须确认当前页面就是目标应用的「系统服务」安装页。
    if ($pkg -eq 'com.huawei.appmarket') {
      if ($xml -notmatch [regex]::Escape($AppLabel)) { continue }
      if ($xml -notmatch '安装来源：系统服务') { continue }
    }

    $m = [regex]::Match($tag, 'bounds="\[(\d+),(\d+)\]\[(\d+),(\d+)\]"')
    if (-not $m.Success) { continue }
    if ([regex]::Match($tag, 'enabled="false"').Success) { continue }

    $x = [int](([int]$m.Groups[1].Value + [int]$m.Groups[3].Value) / 2)
    $y = [int](([int]$m.Groups[2].Value + [int]$m.Groups[4].Value) / 2)
    & $adb -s $Serial shell input tap $x $y | Out-Null
    $label = if ($text) { $text } else { $rid }
    Write-Host "已点击系统安装器「$label」($x,$y)，来源 $pkg"
    return $label
  }
  return $null
}

function Save-InstallDiagnostics([string]$Reason) {
  # 超时/拦截时把最后一屏留下来，事后能判断是弹窗没点、被别的窗口挡住，还是 ROM 拦截。
  $dir = Join-Path $env:TEMP ('ssdx-install-diag-' + (Get-Date -Format 'yyyyMMdd-HHmmss'))
  New-Item -ItemType Directory -Path $dir -Force | Out-Null
  $dump = Get-UiDump
  if ($dump.Ok) { Set-Content -LiteralPath (Join-Path $dir 'ui.xml') -Value $dump.Xml -Encoding utf8 }
  try {
    # 二进制截图不能走 PowerShell 重定向，否则会被当文本写坏。
    & cmd /c "`"$adb`" -s $Serial exec-out screencap -p > `"$dir\screen.png`"" 2>$null | Out-Null
    if (-not (Test-Path -LiteralPath (Join-Path $dir 'screen.png'))) { Write-Warning '截图未生成' }
  } catch {
    Write-Warning "截图失败：$($_.Exception.Message)"
  }
  $focus = (& $adb -s $Serial shell 'dumpsys window | grep -E "mCurrentFocus"') -join "`n"
  Set-Content -LiteralPath (Join-Path $dir 'focus.txt') -Value "$Reason`n$focus" -Encoding utf8
  return $dir
}

function Close-InstallSession {
  # 取消残留的安装会话：否则下一次 adb install 可能直接报 already in progress。
  & $adb -s $Serial shell input keyevent 4 2>$null | Out-Null
  Start-Sleep -Milliseconds 600
}

$screenSession = $null
$proc = $null
try {
  $screenSession = Start-TestScreen

  $before = Get-ThirdPartyPackages
  Write-Host "安装 $Apk（当前第三方包 $($before.Count) 个）"

  $stdout = Join-Path $env:TEMP 'ssdx-install.out'
  $stderr = Join-Path $env:TEMP 'ssdx-install.err'
  $proc = Start-Process -FilePath $adb -ArgumentList @('-s', $Serial, 'install', '-r', $Apk) `
    -NoNewWindow -PassThru -RedirectStandardOutput $stdout -RedirectStandardError $stderr

  $sw = [System.Diagnostics.Stopwatch]::StartNew()
  $tapped = 0
  $blocked = $null
  while (-not $proc.HasExited -and $sw.Elapsed.TotalSeconds -lt $TimeoutSec) {
    $dump = Get-UiDump
    if ($dump.Ok) {
      $blocked = Get-BlockHint $dump.Xml
      if ($blocked) { break }

      if (Tap-SafeConfirm $dump.Xml) {
        $tapped++
        # 点完等系统换页，避免对着同一页连点。
        Start-Sleep -Milliseconds 1500
        continue
      }
    }
    Start-Sleep -Milliseconds 800
  }

  if ($blocked) {
    $diag = Save-InstallDiagnostics $blocked
    if ($proc -and -not $proc.HasExited) { $proc.Kill() }
    Close-InstallSession
    throw "安装被系统拦截：$blocked`n现场已留存：$diag"
  }

  if (-not $proc.HasExited) {
    $diag = Save-InstallDiagnostics '安装超时'
    $proc.Kill()
    Close-InstallSession
    throw "安装超时（${TimeoutSec}s），已自动点了 $tapped 次确认。`n可能被锁屏、别的弹窗挡住，或这台机型的安装器不在白名单。`n现场已留存：$diag"
  }

  $out = ((Get-Content -LiteralPath $stdout -Raw -ErrorAction SilentlyContinue) + `
          (Get-Content -LiteralPath $stderr -Raw -ErrorAction SilentlyContinue))
  if ($out -notmatch 'Success') {
    Write-Host $out
    if ($out -match 'INSTALL_FAILED_UPDATE_INCOMPATIBLE') {
      throw '签名与已安装的同包名应用不一致：先 adb uninstall 旧的同名包，再重跑安装。'
    }
    if ($out -match 'INSTALL_FAILED_VERSION_DOWNGRADE') {
      throw '目标版本低于已安装版本：加 -d 允许降级，或先卸载旧包。'
    }
    if ($out -match 'INSTALL_FAILED_INSUFFICIENT_STORAGE') {
      throw '设备存储空间不足：清理后重试。'
    }
    if ($out -match 'INSTALL_FAILED_ABORTED|User rejected') {
      throw '安装被判定为用户拒绝（通常是按了返回键或弹窗被关掉）。重新跑一次，期间不要动手机。'
    }
    throw 'adb install 没有返回 Success，看上面的原始输出。'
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
} finally {
  if ($proc -and -not $proc.HasExited) {
    try { $proc.Kill() } catch { }
  }
  Stop-TestScreen $screenSession
}
