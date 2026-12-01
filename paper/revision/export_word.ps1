$ErrorActionPreference = 'Stop'
$docPath = Join-Path $PSScriptRoot 'Food4All_Research_Manuscript.docx'
$pdfPath = Join-Path $PSScriptRoot 'Food4All_Research_Manuscript.pdf'
$wordApp = $null
$paperDoc = $null
try {
    $wordApp = New-Object -ComObject Word.Application
    $wordApp.Visible = $false
    $wordApp.DisplayAlerts = 0
    $paperDoc = $wordApp.Documents.Open($docPath, $false, $true)
    $paperDoc.ExportAsFixedFormat($pdfPath, 17)
    Write-Output "Exported manuscript PDF using Microsoft Word."
} finally {
    if ($null -ne $paperDoc) { $paperDoc.Close(0) }
    if ($null -ne $wordApp) { $wordApp.Quit() }
}
