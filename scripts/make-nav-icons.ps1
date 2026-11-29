# 由 asset-library 的原始导航图标生成前端可用版本。
# 原始图标是单色 + 透明底（灰 #797979 / 绿 #00C25D / 白），
# 这里统一重上色到主题色，并复制成 src/assets/nav 下的稳定文件名。
# 用法：pwsh -File scripts/make-nav-icons.ps1

Add-Type -AssemblyName System.Drawing

$root = Split-Path -Parent $PSScriptRoot
$srcBottom = Join-Path $root 'asset-library\icons\nav\mobile-bottom'
$srcTop = Join-Path $root 'asset-library\icons\nav\mobile-top'
$out = Join-Path $root 'src\assets\nav'
New-Item -ItemType Directory -Force -Path $out | Out-Null

# 主题色（与 src/ui/theme/tokens.css 保持一致）
$inkFaint = @(155, 139, 121)  # --c-ink-faint（暖灰褐）
$accent = @(169, 85, 31)       # --c-accent（赭石）
$paper = @(250, 243, 230)      # 纸白，用于深色顶栏

function Recolor([string]$inPath, [string]$outPath, [int[]]$rgb) {
  $src = [System.Drawing.Bitmap]::FromFile($inPath)
  $dst = [System.Drawing.Bitmap]::new($src.Width, $src.Height, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  for ($y = 0; $y -lt $src.Height; $y++) {
    for ($x = 0; $x -lt $src.Width; $x++) {
      $c = $src.GetPixel($x, $y)
      if ($c.A -eq 0) { continue }
      $dst.SetPixel($x, $y, [System.Drawing.Color]::FromArgb($c.A, $rgb[0], $rgb[1], $rgb[2]))
    }
  }
  $dst.Save($outPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $dst.Dispose()
  $src.Dispose()
  Write-Host "  $([System.IO.Path]::GetFileName($outPath))"
}

Write-Host '生成底部导航图标'
Recolor (Join-Path $srcBottom 'home.png') (Join-Path $out 'nav-home.png') $inkFaint
Recolor (Join-Path $srcBottom 'home.png') (Join-Path $out 'nav-home-accent.png') $accent
Recolor (Join-Path $srcBottom 'setting.png') (Join-Path $out 'nav-settings.png') $inkFaint
Recolor (Join-Path $srcBottom 'setting.png') (Join-Path $out 'nav-settings-accent.png') $accent

Write-Host '生成顶部导航图标（白色，配深墨底）'
Recolor (Join-Path $srcTop 'white-home.png') (Join-Path $out 'nav-top-home.png') $paper
Recolor (Join-Path $srcTop 'white-return.png') (Join-Path $out 'nav-back.png') $paper
# 桌面侧栏也是深墨底，直接复用底部那套形状的白版，和手机端视觉一致
Recolor (Join-Path $srcBottom 'home.png') (Join-Path $out 'nav-home-white.png') $paper
Recolor (Join-Path $srcBottom 'setting.png') (Join-Path $out 'nav-settings-white.png') $paper

Write-Host "完成，输出到 $out"

