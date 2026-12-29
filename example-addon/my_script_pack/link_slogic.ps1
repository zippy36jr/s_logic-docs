# Lets the s&box editor see S&Logic while you work on your pack.
#   .\link_slogic.ps1 on  "C:\path\to\s_logic"     before you start
#   .\link_slogic.ps1 off                           before you publish, or S&Logic would be published along with yours
param([Parameter(Mandatory)][ValidateSet('on','off')][string]$State, [string]$SLogic)
$link = Join-Path $PSScriptRoot 'Assets\slogic'
if ($State -eq 'on') {
    $from = Join-Path $SLogic 'Assets\slogic'
    if (!(Test-Path $from)) { throw "There's no S&Logic at $SLogic" }
    if (Test-Path $link) { throw "Already linked" }
    New-Item -ItemType Junction -Path $link -Target $from | Out-Null
    "Linked. Restart the editor."
} elseif (Test-Path $link) {
    # Only takes the link away, never what it points to
    if (!((Get-Item $link).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw "Assets\slogic is a real folder, not a link. Look at it yourself" }
    [IO.Directory]::Delete($link)
    "Unlinked. Ready to publish."
}
