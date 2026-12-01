# 校验用户手册 PDF：存在、非空、页数、A4 横向
param(
  [string]$Pdf = (Join-Path $PSScriptRoot '..\docs\user\用户使用手册-1.0.4.pdf'),
  [int]$MinPages = 14,
  [int]$MaxPages = 20
)

$ErrorActionPreference = 'Stop'
if (-not (Test-Path -LiteralPath $Pdf)) { throw "找不到 PDF：$Pdf" }
$item = Get-Item -LiteralPath $Pdf
if ($item.Length -lt 300KB) { throw "PDF 太小，可能没生成完整：$($item.Length) 字节" }

$bytes = [System.IO.File]::ReadAllBytes($Pdf)
$raw = [System.Text.Encoding]::ASCII.GetString($bytes)
if (-not $raw.StartsWith('%PDF')) { throw '文件头不是 %PDF，可能不是有效 PDF' }

$pageCount = ([regex]::Matches($raw, '/Type\s*/Page\s')).Count
$mediaBox = [regex]::Match($raw, '/MediaBox\s*\[([^\]]+)\]')
if ($pageCount -lt $MinPages -or $pageCount -gt $MaxPages) {
  throw "页数 $pageCount 不在 $MinPages-$MaxPages 范围"
}
if (-not $mediaBox.Success) { throw '找不到 MediaBox，无法确认纸张方向' }
$parts = $mediaBox.Groups[1].Value.Trim() -split '\s+'
$w = [double]$parts[2]
$h = [double]$parts[3]
if ($w -le $h) { throw "不是横向页面：MediaBox $w x $h" }
if ([math]::Abs($w - 841.9) -gt 3 -or [math]::Abs($h - 595) -gt 3) {
  throw "不是 A4 横向：MediaBox $w x $h"
}

Write-Host ("手册检查通过：{0} 页，A4 横向 {1:N2} x {2:N2} pt，{3:N2} MB" -f $pageCount, $w, $h, ($item.Length / 1MB))
