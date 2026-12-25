# Installs Satvix Agent Team into the current project folder.
#   irm https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.ps1 | iex
# Team only, without companion skills:
#   $env:TEAM_ONLY=1; irm https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.ps1 | iex
# Files you already have are never replaced.

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  $here = (Get-Location).Path
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('agent-team-' + [guid]::NewGuid())
  New-Item -ItemType Directory -Path $tmp | Out-Null
  $added = 0; $kept = 0
  try {
    Write-Host 'Downloading the agent team...'
    $zip = Join-Path $tmp 'team.zip'
    Invoke-WebRequest -UseBasicParsing 'https://codeload.github.com/jayb3008/satvix-agent-team/zip/refs/heads/main' -OutFile $zip
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, $tmp)
    $root = (Get-Item -LiteralPath (Join-Path $tmp 'satvix-agent-team-main')).FullName
    $files = @(Get-ChildItem -LiteralPath (Join-Path $root '.claude') -Recurse -File -Force) + @(Get-Item -LiteralPath (Join-Path $root 'TEAM-README.md'))
    foreach ($f in $files) {
      $rel = $f.FullName.Substring($root.Length + 1)
      $to = Join-Path $here $rel
      if (Test-Path -LiteralPath $to) { Write-Host "  kept yours: $rel"; $kept++ }
      else {
        New-Item -ItemType Directory -Force -Path (Split-Path $to) | Out-Null
        Copy-Item -LiteralPath $f.FullName -Destination $to; $added++
      }
    }
  } finally { Remove-Item -Recurse -Force -LiteralPath $tmp }
  Write-Host "Team files: $added added, $kept kept."

  $ErrorActionPreference = 'Continue'
  $failed = @()
  if (-not $env:TEAM_ONLY) {
    $steps = @()
    if (Get-Command claude -ErrorAction SilentlyContinue) {
      $steps += 'claude plugin marketplace add anthropics/claude-plugins-official'
      foreach ($p in 'superpowers', 'frontend-design', 'security-guidance', 'playwright', 'context7') { $steps += "claude plugin install $p@claude-plugins-official" }
      $steps += 'claude plugin marketplace add callstackincubator/agent-skills'
      $steps += 'claude plugin install building-react-native-apps@callstack-agent-skills'
    } else { $failed += 'Claude Code was not found. Install it, then run this line again.' }
    if (Get-Command npx -ErrorAction SilentlyContinue) {
      $steps += 'npx -y skills add vercel-labs/agent-skills --skill vercel-react-best-practices vercel-react-native-skills web-design-guidelines -a claude-code -y'
      $steps += 'npx -y skills add cloudflare/security-audit-skill --skill security-audit -a claude-code -y'
    } else { $failed += 'Node.js was not found, so the Vercel and Cloudflare skills were skipped.' }
    foreach ($s in $steps) {
      Write-Host "> $s"
      $part = $s -split ' '
      $rest = $part[1..($part.Length - 1)]
      try { & $part[0] @rest; if ($LASTEXITCODE -ne 0) { $failed += $s } } catch { $failed += $s }
    }
  }
  if ($failed) { Write-Host 'The team is installed, but these companion steps did not finish:'; $failed | ForEach-Object { Write-Host "  $_" } }
  Write-Host 'Agent team installed. Start claude, then type /team-setup'
}
