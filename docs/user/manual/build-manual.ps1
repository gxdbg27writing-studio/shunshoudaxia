# 生成 A4 横向用户手册 PDF（Chrome headless）
param(
  [string]$Output = (Join-Path $PSScriptRoot '..\..\user\用户使用手册-1.0.3.pdf'),
  [string]$Chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
)

$ErrorActionPreference = 'Stop'
$here = $PSScriptRoot
$html = Join-Path $here '用户使用手册.html'
if (-not (Test-Path -LiteralPath $html)) { throw "找不到手册源文件：$html" }
if (-not (Test-Path -LiteralPath $Chrome)) { throw "找不到 Chrome：$Chrome" }

$Output = [System.IO.Path]::GetFullPath($Output)
$outDir = Split-Path -Parent $Output
New-Item -ItemType Directory -Force -Path $outDir | Out-Null

# Chrome 的 print-to-pdf 只接受绝对 file URI；中文路径由 Uri 负责转义。
$uri = ([System.Uri]$html).AbsoluteUri
if (Test-Path -LiteralPath $Output) { Remove-Item -LiteralPath $Output -Force }

& $Chrome `
  --headless=new `
  --disable-gpu `
  --no-pdf-header-footer `
  --run-all-compositor-stages-before-draw `
  --virtual-time-budget=10000 `
  "--print-to-pdf=$Output" `
  $uri | Out-Null

if ($LASTEXITCODE -ne 0) { throw "Chrome 生成 PDF 失败，退出码 $LASTEXITCODE" }
Start-Sleep -Milliseconds 300
if (-not (Test-Path -LiteralPath $Output)) { throw "PDF 没有生成：$Output" }

$item = Get-Item -LiteralPath $Output
Write-Host "已生成：$($item.FullName)（$([math]::Round($item.Length / 1MB, 2)) MB）"
