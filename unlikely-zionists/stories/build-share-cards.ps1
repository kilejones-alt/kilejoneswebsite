Add-Type -AssemblyName System.Drawing
$names = @{
  kile = 'KILE B. JONES'
  laura = 'LAURA FOSTER'
  tobias = 'TOBIAS GISLE'
  lior = 'LIOR'
  mish = 'MISH'
  elaine = 'ELAINE'
}
$ruby = [System.Drawing.ColorTranslator]::FromHtml('#9E003C')
$glacier = [System.Drawing.ColorTranslator]::FromHtml('#A7F3EF')
foreach ($key in $names.Keys) {
  $bitmap = [System.Drawing.Bitmap]::new(1200, 630)
  $graphics = [System.Drawing.Graphics]::FromImage($bitmap)
  $graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
  $graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit
  $graphics.Clear($glacier)
  $brush = [System.Drawing.SolidBrush]::new($ruby)
  $pen = [System.Drawing.Pen]::new($ruby, 2)
  $small = [System.Drawing.Font]::new('Bahnschrift SemiBold', 31, [System.Drawing.FontStyle]::Regular, [System.Drawing.GraphicsUnit]::Pixel)
  $large = [System.Drawing.Font]::new('Bahnschrift Condensed', 135, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  $format = [System.Drawing.StringFormat]::GenericTypographic
  $graphics.DrawString('THE UNLIKELY ZIONISTS', $small, $brush, 70, 66, $format)
  $name = $names[$key]
  $nameSize = $graphics.MeasureString($name, $large, 1080, $format)
  if ($nameSize.Width -gt 1070) {
    $large.Dispose()
    $large = [System.Drawing.Font]::new('Bahnschrift Condensed', 105, [System.Drawing.FontStyle]::Bold, [System.Drawing.GraphicsUnit]::Pixel)
  }
  $graphics.DrawString($name, $large, $brush, 62, 210, $format)
  $graphics.DrawLine($pen, 75, 506, 1125, 506)
  $graphics.DrawString('A PERSONAL STORY', $small, $brush, 75, 530, $format)
  $target = Join-Path (Join-Path $PSScriptRoot $key) 'share.png'
  $bitmap.Save($target, [System.Drawing.Imaging.ImageFormat]::Png)
  $large.Dispose(); $small.Dispose(); $pen.Dispose(); $brush.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
  Write-Output $target
}
