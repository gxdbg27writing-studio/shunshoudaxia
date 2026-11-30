# 生成顺手大匣应用图标（1024×1024，透明圆角）
# 用法：pwsh -File scripts\make-icon.ps1
#   源文件是 assets\app-icon.svg（品牌赭石底 + 奶白框标），
#   用 Chrome 无头渲染成 assets\app-icon.png，再 `npx tauri icon assets/app-icon.png` 派生各尺寸。

$ErrorActionPreference = 'Stop'
$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$svg = Join-Path $root 'assets\app-icon.svg'
$out = Join-Path $root 'assets\app-icon.png'

$chromeCandidates = @(
  'C:\Program Files\Google\Chrome\Application\chrome.exe',
  'C:\Program Files (x86)\Google\Chrome\Application\chrome.exe',
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)
$chrome = $chromeCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $chrome) { throw '没找到 Chrome，无法把 SVG 渲染成 PNG' }

$uri = 'file:///' + ($svg -replace '\\', '/')
& $chrome --headless=new --disable-gpu --hide-scrollbars --default-background-color=00000000 `
  --window-size=1024,1024 --force-device-scale-factor=1 --screenshot=$out $uri | Out-Null
if (-not (Test-Path -LiteralPath $out)) { throw "图标没生成：$out" }

Write-Host "已生成 $out，接着跑 npx tauri icon 派生各端尺寸" -ForegroundColor Green
