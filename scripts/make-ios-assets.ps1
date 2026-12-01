# 生成 iOS 应用图标与启动图：从 assets/app-icon.png 派生，避免 Capacitor 默认蓝标。
# 图标必须不透明：iOS 会自己做圆角遮罩，透明角会被压成黑边。
param([string]$Root = (Split-Path -Parent $PSScriptRoot))

$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$rootAbs = (Resolve-Path -LiteralPath $Root).Path
$srcPath = Join-Path $rootAbs 'assets\app-icon.png'
$iconDir = Join-Path $rootAbs 'ios\App\App\Assets.xcassets\AppIcon.appiconset'
$splashDir = Join-Path $rootAbs 'ios\App\App\Assets.xcassets\Splash.imageset'
if (-not (Test-Path -LiteralPath $srcPath)) { throw "缺少源图标：$srcPath" }
foreach ($dir in @($iconDir, $splashDir)) {
  if (-not (Test-Path -LiteralPath $dir)) { throw "缺少 iOS 资源目录：$dir" }
}

function New-OpaqueBitmap([int]$width, [int]$height, [string]$background) {
  $bmp = New-Object System.Drawing.Bitmap($width, $height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.ColorTranslator]::FromHtml($background))
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  return @{ Bitmap = $bmp; Graphics = $g }
}

function Assert-Opaque([string]$path) {
  $bmp = [System.Drawing.Bitmap]::FromFile($path)
  try {
    for ($x = 0; $x -lt $bmp.Width; $x += 32) {
      for ($y = 0; $y -lt $bmp.Height; $y += 32) {
        if ($bmp.GetPixel($x, $y).A -lt 255) { throw "图标仍有透明像素：$path ($x,$y)" }
      }
    }
  } finally {
    $bmp.Dispose()
  }
}

$src = [System.Drawing.Image]::FromFile($srcPath)
try {
  # 应用图标：1024×1024，透明角用品牌赭石补满，交给 iOS 遮罩
  $icon = New-OpaqueBitmap 1024 1024 '#A9551F'
  try {
    $icon.Graphics.DrawImage($src, 0, 0, 1024, 1024)
    $iconPath = Join-Path $iconDir 'AppIcon-512@2x.png'
    $icon.Bitmap.Save($iconPath, [System.Drawing.Imaging.ImageFormat]::Png)
    $icon.Bitmap.Dispose()
  } finally {
    $icon.Graphics.Dispose()
  }
  Assert-Opaque $iconPath

  # 启动图：护眼纸底 + 居中图标；2732×2732 供 1x/2x/3x 三档共用
  $splash = New-OpaqueBitmap 2732 2732 '#FAF3E6'
  try {
    $size = 512
    $offset = [int](($splash.Bitmap.Width - $size) / 2)
    $dest = New-Object System.Drawing.Rectangle($offset, $offset, $size, $size)
    $splash.Graphics.DrawImage($src, $dest)
    foreach ($name in @('splash-2732x2732.png', 'splash-2732x2732-1.png', 'splash-2732x2732-2.png')) {
      $splash.Bitmap.Save((Join-Path $splashDir $name), [System.Drawing.Imaging.ImageFormat]::Png)
    }
    $splash.Bitmap.Dispose()
  } finally {
    $splash.Graphics.Dispose()
  }
} finally {
  $src.Dispose()
}

Write-Host "iOS 图标与启动图已生成：$iconDir / $splashDir" -ForegroundColor Green
