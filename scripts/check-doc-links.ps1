# 文档本地链接检查：扫描 README 与 docs 中的相对链接/图片，确认目标存在。
# 用法：pwsh -NoProfile -File scripts/check-doc-links.ps1
param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$ErrorActionPreference = 'Stop'
$Root = (Resolve-Path -LiteralPath $Root).Path
$files = @(Join-Path $Root 'README.md')
$files += Get-ChildItem -LiteralPath (Join-Path $Root 'docs') -Recurse -File -Include '*.md', '*.html' |
  Select-Object -ExpandProperty FullName
$files = $files | Where-Object { Test-Path -LiteralPath $_ }

$failures = @()
$checked = 0

function Test-LocalTarget([string]$sourceFile, [string]$rawTarget) {
  $target = $rawTarget.Trim()
  if (-not $target) { return $null }
  if ($target -match '^(?:[a-z][a-z0-9+.-]*:|//|#|\\)') { return $null }
  if ($target -match '^[A-Za-z]:') { return $null }
  if ($target -match '[\{\}\<\>\*]') { return $null }
  if ($target -notmatch '(\.|/)') { return $null }

  $target = ($target -split '#', 2)[0]
  $target = ($target -split '\?', 2)[0]
  if (-not $target) { return $null }

  try {
    $decoded = [System.Uri]::UnescapeDataString($target)
  } catch {
    $decoded = $target
  }
  $base = Split-Path -Parent $sourceFile
  $full = [System.IO.Path]::GetFullPath((Join-Path $base $decoded))
  return $full
}

foreach ($file in $files) {
  $text = Get-Content -LiteralPath $file -Raw
  $targets = @()
  $targets += [regex]::Matches($text, '\]\(([^)\s]+)(?:\s+"[^"]*")?\)') | ForEach-Object { $_.Groups[1].Value }
  $targets += [regex]::Matches($text, '(?:src|href)="([^"]+)"') | ForEach-Object { $_.Groups[1].Value }

  foreach ($raw in $targets) {
    $full = Test-LocalTarget $file $raw
    if (-not $full) { continue }
    $checked += 1
    if (-not (Test-Path -LiteralPath $full)) {
      $rel = [System.IO.Path]::GetRelativePath($Root, $file)
      $failures += "$rel -> $raw"
    }
  }
}

if ($failures.Count -gt 0) {
  Write-Host "发现 $($failures.Count) 个失效本地链接（共检查 $checked 个）："
  $failures | ForEach-Object { Write-Host "  $_" }
  exit 1
}

Write-Host "文档本地链接检查通过：$checked 个链接，0 个失效。"
