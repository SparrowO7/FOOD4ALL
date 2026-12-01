# Markdown -> PDF for the Food4All dossier, via Word's own PDF writer.
#
# Word is used because it is already installed, it paginates tables without
# splitting rows across pages, and it embeds fonts — all of which a browser
# print-to-PDF does worse. The markdown is first converted to HTML by
# tools/md2html.mjs, then Word imports that and saves as PDF.
#
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools/md2pdf.ps1 `
#       -Markdown Food4All_Research_Dossier.md -Title "Food4All - Research Dossier"

param(
  [Parameter(Mandatory = $true)][string] $Markdown,
  [string] $Pdf,
  [string] $Title = 'Document',
  [switch] $KeepHtml
)

$ErrorActionPreference = 'Stop'

$mdPath = (Resolve-Path -LiteralPath $Markdown).Path
if (-not $Pdf) { $Pdf = [System.IO.Path]::ChangeExtension($mdPath, '.pdf') }
if (-not [System.IO.Path]::IsPathRooted($Pdf)) {
  $Pdf = Join-Path (Get-Location).Path $Pdf
}
$htmlPath = [System.IO.Path]::ChangeExtension($mdPath, '.gen.html')

# 1. markdown -> html
node (Join-Path $PSScriptRoot 'md2html.mjs') $mdPath $htmlPath $Title
if ($LASTEXITCODE -ne 0) { throw "md2html.mjs failed with exit code $LASTEXITCODE" }

# 2. html -> pdf through Word
$word = $null
$doc  = $null
try {
  $word = New-Object -ComObject Word.Application
  $word.Visible = $false
  $word.DisplayAlerts = 0

  $doc = $word.Documents.Open($htmlPath, $false, $true)   # ReadOnly:$true

  # Page numbers in the footer. Wrapped because a COM hiccup here should not
  # cost us the whole PDF.
  try {
    foreach ($section in $doc.Sections) {
      $footer = $section.Footers.Item(1)                  # wdHeaderFooterPrimary
      $footer.Range.Text = "$Title`t`t"
      $footer.Range.Font.Size = 8
      $footer.Range.Font.Name = 'Segoe UI'
      $footer.PageNumbers.Add(2, $false) | Out-Null       # wdAlignPageNumberRight
    }
  } catch {
    Write-Warning "footer skipped: $($_.Exception.Message)"
  }

  # Word embeds full font files by default, which turns a 7-page text document
  # into several megabytes. ExportAsFixedFormat with on-screen optimisation
  # subsets fonts and downsamples, where SaveAs2 does neither.
  try { $doc.EmbedTrueTypeFonts = $false; $doc.SaveSubsetFonts = $true } catch {}

  # 17 = wdExportFormatPDF, 1 = wdExportOptimizeForOnScreen, 0 = wdExportAllDocument
  $doc.ExportAsFixedFormat($Pdf, 17, $false, 1, 0)
  $pages = $doc.ComputeStatistics(2)                      # wdStatisticPages
  $doc.Close($false)
  $doc = $null
  $word.Quit()
  $word = $null

  $size = [math]::Round((Get-Item -LiteralPath $Pdf).Length / 1KB, 1)
  Write-Host "PDF written: $Pdf  ($pages pages, $size KB)"
}
finally {
  if ($doc)  { try { $doc.Close($false) } catch {} }
  if ($word) { try { $word.Quit() } catch {} }
  # Guarded: ReleaseComObject throws on $null, and an exception raised here would
  # abort the rest of this block and leave the intermediate .gen.html behind.
  foreach ($com in @($doc, $word)) {
    if ($null -ne $com) {
      try { [System.Runtime.InteropServices.Marshal]::ReleaseComObject($com) | Out-Null } catch {}
    }
  }
  [GC]::Collect()
  if (-not $KeepHtml -and (Test-Path -LiteralPath $htmlPath)) {
    Remove-Item -LiteralPath $htmlPath -Force
  }
}
