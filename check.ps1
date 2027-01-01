# Checks the site before a push, because a push is live within a minute:
#   .\check.ps1            links, pictures, one version everywhere, forbidden words
#   .\check.ps1 -Online    also asks the outside addresses and the live download
param([switch]$Online)
$root = $PSScriptRoot; $faults = @(); $outside = @{}; $versions = @{}; $read = @{}
function Read-Page([string]$file) { if (-not $read.ContainsKey($file)) { $read[$file] = [IO.File]::ReadAllText($file) }; $read[$file] }
$pages = Get-ChildItem $root -Recurse -Filter *.html | Where-Object { $_.FullName -notlike '*\samples\*' }
foreach ($page in $pages) {
    $name = $page.FullName.Substring($root.Length + 1); $text = Read-Page $page.FullName
    foreach ($m in [regex]::Matches($text, '(?:href|src)="([^"]+)"')) {
        $link = [Net.WebUtility]::HtmlDecode($m.Groups[1].Value)
        if ($link -match '^(mailto:|data:)') { continue }
        if ($link -match '^https?://') { $outside[$link] = $name; continue }
        # A menu is the same on every page of a folder. Once is enough.
        $once = if ($link.StartsWith('#')) { $name + $link } else { $page.DirectoryName + '|' + $link }; if ($read.ContainsKey($once)) { continue }; $read[$once] = ''
        $path, $part = $link -split '#', 2
        $file = if (-not $path) { $page.FullName } elseif ($path.StartsWith('/')) { Join-Path $root $path } else { Join-Path $page.DirectoryName ([Uri]::UnescapeDataString($path)) }
        if (Test-Path $file -PathType Container) { $file = Join-Path $file 'index.html' }
        if (-not (Test-Path $file)) { $faults += "$name : $link leads nowhere"; continue }
        if ($part -and -not (Read-Page $file).Contains("id=`"$part`"")) { $faults += "$name : there is no #$part in $path" }
    }
    foreach ($m in [regex]::Matches($text, 'DocWeave-Setup-([\d.]+)\.exe')) { $versions[$m.Groups[1].Value] = $true }
    foreach ($m in [regex]::Matches($text, '<img(?![^>]*\balt=)[^>]*>')) { $faults += "$name : a picture without a description" }
    foreach ($need in '<title>', 'name="description"', 'lang="en-GB"') { if (-not $text.Contains($need)) { $faults += "$name : $need is missing" } }
    if ($text -match '[\uD83C-\uD83E][\uDC00-\uDFFF]|[\u2600-\u27BF]') { $faults += "$name : has an emoji" }
}
if ($versions.Count -ne 1) { $faults += "the download links name these versions: $($versions.Keys -join ', ')" }
if (-not (Test-Path "$root\pricing\index.html") -or (Get-Content "$root\CNAME" -Raw).Trim() -ne 'doc-weave.co.in') { $faults += 'CNAME or pricing/index.html is missing. The app and the domain need them' }
foreach ($page in $pages | Where-Object { $_.Name -eq 'index.html' -and -not (Read-Page $_.FullName).Contains('http-equiv="refresh"') }) { $address = 'https://doc-weave.co.in/' + ($page.FullName.Substring($root.Length + 1) -replace '\\', '/' -replace 'index\.html$', ''); if (-not [IO.File]::ReadAllText("$root\sitemap.xml").Contains("<loc>$address</loc>")) { $faults += "sitemap.xml does not list $address" } }
& powershell -NoProfile -ExecutionPolicy Bypass -File "$root\..\Document_creator\tools\check-names.ps1" -Folder $root -Skip CLAUDE.md; if ($LASTEXITCODE -ne 0) { $faults += 'a name that must not be public was found, or they could not be checked' }
if ($Online) { foreach ($link in $outside.Keys) { $code = & curl.exe -sIL -m 25 -o NUL -w '%{http_code}' $link; if ($code -notin '200', '403', '405', '429') { $faults += "$($outside[$link]) : $link answers $code" } } }
"$($pages.Count) pages, $($outside.Count) outside addresses, version $($versions.Keys -join ', ')"
if ($faults) { $faults; exit 1 } else { 'Nothing to put right.' }
