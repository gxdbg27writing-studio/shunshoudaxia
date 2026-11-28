# 图标方案对照：A 现状 / B 加内细线 / C 收窄开口 / D 两者叠加
# 用法：pwsh -File scripts\make-icon-variants.ps1
# 输出 assets\variants\icon-{A..D}.png 与 D:\下载\顺手大匣-0.1.0\icon-variants.png

Add-Type -AssemblyName System.Drawing

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$vdir = Join-Path $root 'assets\variants'
New-Item -ItemType Directory -Force -Path $vdir | Out-Null

$ink = [System.Drawing.Color]::FromArgb(46, 78, 126)
$deep = [System.Drawing.Color]::FromArgb(33, 58, 96)
$paper = [System.Drawing.Color]::FromArgb(247, 244, 236)

function New-Icon([string]$variant) {
  $size = 1024
  $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $g.Clear([System.Drawing.Color]::Transparent)

  # 圆角底板
  $rad = 200; $d = $rad * 2
  $rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
  $p.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
  $p.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
  $p.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
  $p.CloseFigure()
  $bg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
    (New-Object System.Drawing.Point(0, 0)), (New-Object System.Drawing.Point(0, $size)), $deep, $ink)
  $g.FillPath($bg, $p)

  $brush = New-Object System.Drawing.SolidBrush($paper)
  $thick = 74
  $x1 = 108; $x2 = 916; $y1 = 246; $y2 = 794

  # 匚 三笔
  $g.FillRectangle($brush, $x1, $y1, ($x2 - $x1), $thick)
  $g.FillRectangle($brush, $x1, $y1, $thick, ($y2 - $y1))
  $g.FillRectangle($brush, $x1, ($y2 - $thick), ($x2 - $x1), $thick)

  # B/D：匣盖压边——上横里侧的一道细缝，不做整圈内框，免得和字打架
  if ($variant -in 'B', 'D') {
    $thin = 10
    $ix = $x1 + $thick + 20
    $iright = $x2 - 24
    $iy = $y1 + $thick + 14
    $g.FillRectangle($brush, $ix, $iy, ($iright - $ix), $thin)
  }

  # C/D：右侧加两段短竖，把开口收窄
  if ($variant -in 'C', 'D') {
    $stub = 100
    $g.FillRectangle($brush, ($x2 - $thick), ($y1 + $thick), $thick, $stub)
    $g.FillRectangle($brush, ($x2 - $thick), ($y2 - $thick - $stub), $thick, $stub)
  }

  # 顺手横排
  $fmt = [System.Drawing.StringFormat]::GenericTypographic.Clone()
  $fmt.Alignment = [System.Drawing.StringAlignment]::Center
  $fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
  $fmt.FormatFlags = [System.Drawing.StringFormatFlags]::NoClip
  # 有细缝的方案把字缩一点，给缝让出呼吸位
  $fs = if ($variant -in 'B', 'D') { 280 } else { 300 }
  $font = New-Object System.Drawing.Font('SimSun', $fs, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

  $innerX = $x1 + $thick
  $innerY = $y1 + $thick
  $innerH = $y2 - $y1 - $thick * 2
  $cell = $fs; $gap = 10
  $total = $cell * 2 + $gap
  # 开口窄的方案，字要更靠左，避免顶到右侧短竖
  $shift = if ($variant -in 'C', 'D') { -34 } else { -14 }
  $startX = $innerX + (($x2 - $innerX) - $total) / 2 + $shift

  $g.DrawString('顺', $font, $brush, (New-Object System.Drawing.RectangleF($startX, $innerY, $cell, $innerH)), $fmt)
  $g.DrawString('手', $font, $brush, (New-Object System.Drawing.RectangleF(($startX + $cell + $gap), $innerY, $cell, $innerH)), $fmt)

  $g.Dispose()
  return $bmp
}

$labels = @{ A = 'A 现状'; B = 'B 匣盖细缝'; C = 'C 收窄开口'; D = 'D 两者叠加' }
$made = @{}
foreach ($v in 'A', 'B', 'C', 'D') {
  $b = New-Icon $v
  $out = Join-Path $vdir "icon-$v.png"
  $b.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
  $made[$v] = $b
  "已生成 $out"
}

# 对照图：四张并排
$sheet = New-Object System.Drawing.Bitmap(1400, 430)
$sg = [System.Drawing.Graphics]::FromImage($sheet)
$sg.Clear([System.Drawing.Color]::White)
$sg.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
$lf = New-Object System.Drawing.Font('Microsoft YaHei', 22, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
$lb = New-Object System.Drawing.SolidBrush([System.Drawing.Color]::FromArgb(60, 64, 70))
$x = 20
foreach ($v in 'A', 'B', 'C', 'D') {
  $sg.DrawImage($made[$v], $x, 30, 300, 300)
  $sg.DrawString($labels[$v], $lf, $lb, ($x + 8), 350)
  $x += 340
}
$sg.Dispose()
$sheetPath = 'D:\下载\顺手大匣-0.1.0\icon-variants.png'
$sheet.Save($sheetPath, [System.Drawing.Imaging.ImageFormat]::Png)
$sheet.Dispose()
foreach ($v in 'A', 'B', 'C', 'D') { $made[$v].Dispose() }
"对照图：$sheetPath"



