# Renders every slide of the deck to PNG with PowerPoint (Windows) for visual QA.
# Usage: pwsh -File slides/render-slides.ps1 [-Deck <path>] [-OutDir <path>] [-Width 1600]
param(
    [string]$Deck = (Join-Path $PSScriptRoot 'MAF-Agent-Harness-Workshop.pptx'),
    [string]$OutDir = (Join-Path $PSScriptRoot 'render'),
    [int]$Width = 1600
)
$ErrorActionPreference = 'Stop'
$Deck = (Resolve-Path $Deck).Path
if (Test-Path $OutDir) { Remove-Item -Recurse -Force $OutDir }
New-Item -ItemType Directory -Force $OutDir | Out-Null

$ppt = New-Object -ComObject PowerPoint.Application
try {
    # Open(FileName, ReadOnly, Untitled, WithWindow)
    $pres = $ppt.Presentations.Open($Deck, -1, 0, 0)
    $height = [int]($Width * $pres.PageSetup.SlideHeight / $pres.PageSetup.SlideWidth)
    for ($i = 1; $i -le $pres.Slides.Count; $i++) {
        $file = Join-Path $OutDir ('slide-{0:D2}.png' -f $i)
        $pres.Slides.Item($i).Export($file, 'PNG', $Width, $height)
    }
    Write-Host "Rendered $($pres.Slides.Count) slides to $OutDir"
    $pres.Close()
}
finally {
    $ppt.Quit()
    [System.Runtime.InteropServices.Marshal]::ReleaseComObject($ppt) | Out-Null
}
