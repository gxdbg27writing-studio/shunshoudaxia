<#
  顺手大匣 · 安卓图标与启动图生成（GDI+，不依赖图像模型）
  跑法：pwsh -File scripts\make-android-icons.ps1
  输入：assets\app-icon.png（1024，C 方案：匣字底 + 横排「顺手」）
  输出：android\app\src\main\res\mipmap-*   ic_launcher / ic_launcher_round / ic_launcher_foreground
        android\app\src\main\res\drawable-*  splash.png
#>

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$res = Join-Path $root 'android\app\src\main\res'
$srcPath = Join-Path $root 'assets\app-icon.png'
$paper = [System.Drawing.Color]::FromArgb(255, 247, 244, 236)
$ink = [System.Drawing.Color]::FromArgb(255, 46, 78, 126)

$art = [System.Drawing.Image]::FromFile($srcPath)

function New-Canvas([int]$w, [int]$h, $color) {
  $bmp = New-Object System.Drawing.Bitmap $w, $h
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  if ($color) { $g.Clear($color) } else { $g.Clear([System.Drawing.Color]::Transparent) }
  return @{ Bitmap = $bmp; G = $g }
}

function Save-Canvas($c, [string]$path) {
  $c.G.Dispose()
  $dir = Split-Path -Parent $path
  if (-not (Test-Path $dir)) { New-Item -ItemType Directory -Path $dir -Force | Out-Null }
  $c.Bitmap.Save($path, [System.Drawing.Imaging.ImageFormat]::Png)
  $c.Bitmap.Dispose()
}

# 1. 传统图标：纸色底 + 图形缩到 ~72% 居中。
#    安卓启动器会把传统图标塞进自适应遮罩里再放大裁一次，图形贴边就会被切；
#    留一圈纸色边距，遮罩后仍能看到完整的匣框。
$sizes = @{ 'mdpi' = 48; 'hdpi' = 72; 'xhdpi' = 96; 'xxhdpi' = 144; 'xxxhdpi' = 192 }
foreach ($d in $sizes.Keys) {
  $s = $sizes[$d]
  $side = [int]($s * 0.85)
  $off = [int](($s - $side) / 2)
  foreach ($n in @('ic_launcher', 'ic_launcher_round')) {
    $c = New-Canvas $s $s $paper
    $c.G.DrawImage($art, $off, $off, $side, $side)
    Save-Canvas $c (Join-Path $res "mipmap-$d\$n.png")
  }
}

# 2. 自适应图标前景：透明画布上把图形缩到约 70% 居中（自适应图标的圆形裁切会吃掉外圈 1/4），
#    背景色同为靛蓝，边缘与底色无缝，裁成圆形后是「靛蓝圆 + 纸白匣字」
$fgSizes = @{ 'mdpi' = 108; 'hdpi' = 162; 'xhdpi' = 216; 'xxhdpi' = 324; 'xxxhdpi' = 432 }
foreach ($d in $fgSizes.Keys) {
  $s = $fgSizes[$d]
  $c = New-Canvas $s $s $null
  $side = [int]($s * 0.7)
  $off = [int](($s - $side) / 2)
  $c.G.DrawImage($art, $off, $off, $side, $side)
  Save-Canvas $c (Join-Path $res "mipmap-$d\ic_launcher_foreground.png")
}

# 3. 启动图：纸底 + 居中的印章，屏短边约 30%
$splash = @(
  @('drawable-port-mdpi', 320, 480), @('drawable-port-hdpi', 480, 800),
  @('drawable-port-xhdpi', 720, 1280), @('drawable-port-xxhdpi', 960, 1600),
  @('drawable-port-xxxhdpi', 1280, 1920),
  @('drawable-land-mdpi', 480, 320), @('drawable-land-hdpi', 800, 480),
  @('drawable-land-xhdpi', 1280, 720), @('drawable-land-xxhdpi', 1600, 960),
  @('drawable-land-xxxhdpi', 1920, 1280),
  @('drawable', 480, 480)
)
foreach ($item in $splash) {
  $folder = $item[0]; $w = $item[1]; $h = $item[2]
  $c = New-Canvas $w $h $paper
  $side = [int]([math]::Min($w, $h) * 0.4)
  $x = [int](($w - $side) / 2); $y = [int](($h - $side) / 2)
  $c.G.DrawImage($art, $x, $y, $side, $side)
  Save-Canvas $c (Join-Path $res "$folder\splash.png")
}

$art.Dispose()
'图标与启动图已生成'

