# Lets the s&box editor see S&Logic while you work on your pack.
#   .\link_slogic.ps1 on        before you start, and again after S&Logic has been updated. Subscribe to S&Logic on the Workshop first
#   .\link_slogic.ps1 off       before you publish, or S&Logic would be published along with yours
# Is S&Logic in another folder?  .\link_slogic.ps1 on "..\s_logic"
param([Parameter(Mandatory)][ValidateSet('on','off')][string]$State, [string]$SLogic)
$ErrorActionPreference = 'Stop'
$here = Join-Path $PSScriptRoot 'Assets\slogic'
$mark = Join-Path $here 'COPY_OF_SLOGIC.txt'

function Find-SLogic {
    $steam = (Get-ItemProperty 'HKCU:\Software\Valve\Steam' -ErrorAction SilentlyContinue).SteamPath
    $places = @()
    if ($steam) {
        $places += $steam
        $list = Join-Path $steam 'steamapps\libraryfolders.vdf'
        if (Test-Path $list) { $places += [regex]::Matches((Get-Content $list -Raw), '"path"\s+"([^"]+)"') | ForEach-Object { $_.Groups[1].Value -replace '\\\\', '\' } }
    }
    foreach ($place in $places) {
        $item = Join-Path $place 'steamapps\workshop\content\590830\3866045041\slogic'
        if (Test-Path (Join-Path $item 'code')) { return $item }
    }
}

# Only removes a copy or link that this script made
function Remove-Old {
    if (!(Test-Path $here)) { return $false }
    if ((Get-Item $here).Attributes -band [IO.FileAttributes]::ReparsePoint) { [IO.Directory]::Delete($here); return $true }
    if (!(Test-Path $mark)) { throw "Assets\slogic wasn't made by this script, so it hasn't been removed. Check the folder yourself" }
    Remove-Item $here -Recurse -Force
    return $true
}

if ($State -eq 'off') {
    if (Remove-Old) { 'S&Logic has been removed from your addon. Ready to publish.' } else { "It wasn't in your addon." }
    return
}
$from = if ($SLogic) { @((Join-Path $SLogic 'Assets\slogic'), (Join-Path $SLogic 'slogic'), $SLogic) | Where-Object { Test-Path (Join-Path $_ 'code') } | Select-Object -First 1 } else { Find-SLogic }
if (!$from) { throw "Can't find S&Logic. Subscribe to it on the Workshop and start s&box once, or specify its folder: .\link_slogic.ps1 on ""..\s_logic""" }
Remove-Old | Out-Null
# A copy, so nothing the editor does can touch your subscribed files
Copy-Item $from $here -Recurse
'Made by link_slogic.ps1. Run it with "off" before you publish.' | Out-File $mark -Encoding utf8
"S&Logic has been copied into your addon from $from. Restart the editor if it's open."
