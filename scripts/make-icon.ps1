# 生成顺手大匣应用图标（1024×1024，透明圆角）
# 用法：pwsh -File scripts\make-icon.ps1
#   输出 assets\app-icon.png，再用 `npm run tauri icon assets/app-icon.png` 派生各尺寸

Add-Type -AssemblyName System.Drawing

$size = 1024
$out = Join-Path $PSScriptRoot '..\assets\app-icon.png'
$out = [System.IO.Path]::GetFullPath($out)
New-Item -ItemType Directory -Force -Path (Split-Path $out) | Out-Null

# 色板取自「墨」主题
$ink = [System.Drawing.Color]::FromArgb(46, 78, 126)    # 靛 #2e4e7e
$deep = [System.Drawing.Color]::FromArgb(33, 58, 96)    # 略深的靛，做轻渐变
$paper = [System.Drawing.Color]::FromArgb(247, 244, 236) # 纸 #f7f4ec

$bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$g.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
$g.Clear([System.Drawing.Color]::Transparent)

# --- 圆角底板 ---
$r = 200
$rect = New-Object System.Drawing.Rectangle(0, 0, $size, $size)
$path = New-Object System.Drawing.Drawing2D.GraphicsPath
$d = $r * 2
$path.AddArc($rect.X, $rect.Y, $d, $d, 180, 90)
$path.AddArc($rect.Right - $d, $rect.Y, $d, $d, 270, 90)
$path.AddArc($rect.Right - $d, $rect.Bottom - $d, $d, $d, 0, 90)
$path.AddArc($rect.X, $rect.Bottom - $d, $d, $d, 90, 90)
$path.CloseFigure()

$brushBg = New-Object System.Drawing.Drawing2D.LinearGradientBrush(
  (New-Object System.Drawing.Point(0, 0)),
  (New-Object System.Drawing.Point(0, $size)),
  $deep, $ink)
$g.FillPath($brushBg, $path)

# --- 匚：三笔构成的外框，开口朝右；右侧两段短竖把开口收窄，更像一只匣 ---
$paperBrush = New-Object System.Drawing.SolidBrush($paper)
$thick = 74
$x1 = 108; $x2 = 916; $y1 = 246; $y2 = 794
# 上横
$g.FillRectangle($paperBrush, $x1, $y1, ($x2 - $x1), $thick)
# 左竖
$g.FillRectangle($paperBrush, $x1, $y1, $thick, ($y2 - $y1))
# 下横
$g.FillRectangle($paperBrush, $x1, ($y2 - $thick), ($x2 - $x1), $thick)
# 右侧上下各一段短竖，留出中间的开口
$stub = 100
$g.FillRectangle($paperBrush, ($x2 - $thick), ($y1 + $thick), $thick, $stub)
$g.FillRectangle($paperBrush, ($x2 - $thick), ($y2 - $thick - $stub), $thick, $stub)

# --- 顺手：两字横向并排落在匣内 ---
# GenericTypographic 去掉额外的行内边距，否则汉字会被裁掉上下沿
$fmt = [System.Drawing.StringFormat]::GenericTypographic.Clone()
$fmt.Alignment = [System.Drawing.StringAlignment]::Center
$fmt.LineAlignment = [System.Drawing.StringAlignment]::Center
$fmt.FormatFlags = [System.Drawing.StringFormatFlags]::NoClip
$font = New-Object System.Drawing.Font('SimSun', 300, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)

$innerX = $x1 + $thick
$innerY = $y1 + $thick
$innerW = $x2 - $innerX
$innerH = $y2 - $y1 - $thick * 2

# 每个字各占一个正方格子，两格整体居中后再往左偏，避开右侧短竖
$cell = 300
$gap = 10
$total = $cell * 2 + $gap
$startX = $innerX + ($innerW - $total) / 2 - 34

$g.DrawString('顺', $font, $paperBrush, (New-Object System.Drawing.RectangleF($startX, $innerY, $cell, $innerH)), $fmt)
$g.DrawString('手', $font, $paperBrush, (New-Object System.Drawing.RectangleF(($startX + $cell + $gap), $innerY, $cell, $innerH)), $fmt)

$g.Dispose()
$bmp.Save($out, [System.Drawing.Imaging.ImageFormat]::Png)
$bmp.Dispose()

"已生成：$out"


