# 3D-Story-Teller installer for Windows (PowerShell 5+). One copy of the repo, linked (junction) into each coding agent.
#
#   irm https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.ps1 | iex
#   & ([scriptblock]::Create((irm https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.ps1))) -Agents claude,codex,cursor
#   .\install.ps1 -All | -Project | -Copy | -Uninstall | -NoNpm | -Dir C:\path
param(
  [string[]]$Agents = @(),
  [switch]$All, [switch]$Project, [switch]$Copy, [switch]$NoNpm, [switch]$Uninstall,
  [string]$Dir = (Join-Path $HOME '.3d-story-teller'),
  [string]$Source = 'https://github.com/cjavenue/3D-Story-Teller.git'
)
$ErrorActionPreference = 'Stop'
$Name = '3d-story-teller'
$UserPaths = [ordered]@{
  claude = '.claude\skills'; codex = '.agents\skills'; gemini = '.gemini\skills'; copilot = '.copilot\skills'; cursor = '.cursor\skills'
  windsurf = '.codeium\windsurf\skills'; cline = '.cline\skills'; roo = '.roo\skills'; kilo = '.kilocode\skills'; goose = '.config\goose\skills'
  amp = '.config\agents\skills'; opencode = '.config\opencode\skills'; kiro = '.kiro\skills'; junie = '.junie\skills'; droid = '.factory\skills'
  antigravity = '.gemini\antigravity\skills'
}
$ProjPaths = @{
  claude = '.claude\skills'; codex = '.agents\skills'; amp = '.agents\skills'; opencode = '.agents\skills'; gemini = '.gemini\skills'
  copilot = '.github\skills'; cursor = '.cursor\skills'; windsurf = '.windsurf\skills'; cline = '.cline\skills'; roo = '.roo\skills'
  kilo = '.kilocode\skills'; goose = '.goose\skills'; kiro = '.kiro\skills'; junie = '.junie\skills'; droid = '.factory\skills'; antigravity = '.agent\skills'
}
$Markers = @{
  claude = '.claude'; codex = '.codex'; gemini = '.gemini'; copilot = '.copilot'; cursor = '.cursor'; windsurf = '.codeium\windsurf'; cline = '.cline'
  roo = '.roo'; kilo = '.kilocode'; goose = '.config\goose'; amp = '.config\amp'; opencode = '.config\opencode'; kiro = '.kiro'; junie = '.junie'
  droid = '.factory'; antigravity = '.gemini\antigravity'
}
if ($All) { $Agents = @($UserPaths.Keys) }
elseif ($Agents.Count -eq 0) {
  $Agents = @($UserPaths.Keys | Where-Object { Test-Path (Join-Path $HOME $Markers[$_]) })
  if ($Agents.Count -eq 0) { $Agents = @('claude', 'codex') }
}
$Agents = @($Agents | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
foreach ($a in $Agents) { if (-not $UserPaths.Contains($a)) { throw "unknown agent '$a'. Known: $($UserPaths.Keys -join ', ')" } }
function Target($a) { if ($Project) { Join-Path (Get-Location) $ProjPaths[$a] } else { Join-Path $HOME $UserPaths[$a] } }

if ($Uninstall) {
  foreach ($a in $Agents) { $t = Join-Path (Target $a) $Name; if (Test-Path $t) { (Get-Item $t).Delete(); Write-Host "removed $t" } }
  Write-Host "Repo copy kept at $Dir"; return
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'git is required (https://git-scm.com)' }
if (Test-Path (Join-Path $Dir '.git')) { Write-Host "Updating $Dir"; git -C $Dir pull --ff-only --quiet }
else { Write-Host "Cloning into $Dir"; git clone --depth 1 --quiet $Source $Dir }
if (-not (Test-Path (Join-Path $Dir 'SKILL.md'))) { throw "no SKILL.md in $Dir" }
if (-not $NoNpm) {
  if (Get-Command npm -ErrorAction SilentlyContinue) { Push-Location $Dir; npm install --no-audit --no-fund --loglevel=error; Pop-Location }
  else { Write-Warning "Node.js not found - install Node 18+ and run 'npm install' in $Dir" }
}
if (-not (Get-Command ffmpeg -ErrorAction SilentlyContinue)) { Write-Warning 'ffmpeg not found - needed for video renders' }
foreach ($a in $Agents) {
  $base = Target $a; New-Item -ItemType Directory -Force -Path $base | Out-Null
  $t = Join-Path $base $Name
  if (Test-Path $t) {
    $it = Get-Item $t -Force
    if ($it.Attributes -band [IO.FileAttributes]::ReparsePoint) { $it.Delete() }
    else { Rename-Item $t "$t.bak.$(Get-Date -Format yyyyMMddHHmmss)"; Write-Warning "backed up existing $t" }
  }
  if ($Copy) { Copy-Item -Recurse $Dir $t } else { New-Item -ItemType Junction -Path $t -Target $Dir | Out-Null }
  Write-Host ("  {0,-12} -> {1}" -f $a, $t)
}
Write-Host "Done. 3D-Story-Teller is installed for: $($Agents -join ', ')"
