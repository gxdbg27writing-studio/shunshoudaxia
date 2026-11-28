# 从 assets\app-icon.png 派生网页 / PWA 用图标
# 用法：pwsh -File scripts\make-pwa-icons.ps1

Add-Type -AssemblyName System.Drawing

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$src = Join-Path $root 'assets\app-icon.png'
$pub = Join-Path $root 'public'
New-Item -ItemType Directory -Force -Path $pub | Out-Null

$img = [System.Drawing.Image]::FromFile($src)
$ink = [System.Drawing.Color]::FromArgb(46, 78, 126)

function Resize ($s) {
  $bmp = New-Object System.Drawing.Bitmap($s, $s, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear([System.Drawing.Color]::Transparent)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.DrawImage($img, 0, 0, $s, $s)
  $g.Dispose()
  return $bmp
}

# 普通图标（圆角透明）
foreach ($s in 192, 512) { $b = Resize $s; $b.Save((Join-Path $pub "icon-$s.png"), [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose() }

# 小尺寸 favicon：圆角，避免糊成方块
foreach ($s in 32, 64) { $b = Resize $s; $b.Save((Join-Path $pub "favicon-$s.png"), [System.Drawing.Imaging.ImageFormat]::Png); $b.Dispose() }

# maskable / iOS：满色底 + 缩到 78%，给自己留安全边（系统会裁成圆形或水滴形）
function FullBleed ($s, $scale, $name) {
  $bmp = New-Object System.Drawing.Bitmap($s, $s, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.Clear($ink)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $inner = [int]($s * $scale)
  $off = [int](($s - $inner) / 2)
  $g.DrawImage($img, $off, $off, $inner, $inner)
  $g.Dispose()
  $bmp.Save((Join-Path $pub $name), [System.Drawing.Imaging.ImageFormat]::Png)
  $bmp.Dispose()
}

FullBleed 512 0.78 'icon-maskable-512.png'
FullBleed 180 0.82 'apple-touch-icon-180.png'

$img.Dispose()
Get-ChildItem $pub -Filter '*.png' | Select-Object Name, @{n='KB'; e={[math]::Round($_.Length/1KB)}} | Format-Table -AutoSize
