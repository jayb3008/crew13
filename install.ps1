# Installs Crew13 for every project on this computer.
#   irm https://raw.githubusercontent.com/jayb3008/crew13/main/install.ps1 | iex
# Options, set before the line, for example: $env:CREW_UPDATE=1; irm ... | iex
#   $env:CREW_PROJECT=1    install only in the current folder
#   $env:CREW_UPDATE=1     replace older Crew13 files (changed files are saved as .bak)
#   $env:CREW_NO_SKILLS=1  skip the companion skills
#   $env:CREW_NO_DESIGN=1  skip the design pack (ten design skills, about 160 MB)
#   $env:CREW_TEAM_ONLY=1  skip the companion skills and the design pack
# Without CREW_UPDATE, files you already have are never replaced.

& {
  $ErrorActionPreference = 'Stop'
  $ProgressPreference = 'SilentlyContinue'
  $project = $env:CREW_PROJECT; $update = $env:CREW_UPDATE; $noDesign = $env:CREW_NO_DESIGN -or $env:CREW_TEAM_ONLY; $teamOnly = $env:CREW_NO_SKILLS -or $env:CREW_TEAM_ONLY
  Remove-Item Env:CREW_PROJECT, Env:CREW_UPDATE, Env:CREW_TEAM_ONLY, Env:CREW_NO_DESIGN, Env:CREW_NO_SKILLS -ErrorAction SilentlyContinue
  $dest = if ($project) { (Get-Location).Path } else { $HOME }
  $tmp = Join-Path ([IO.Path]::GetTempPath()) ('crew13-' + [guid]::NewGuid())
  New-Item -ItemType Directory -Path $tmp | Out-Null
  $added = 0; $kept = 0; $replaced = 0
  try {
    Write-Host 'Downloading Crew13...'
    $zip = Join-Path $tmp 'team.zip'
    Invoke-WebRequest -UseBasicParsing 'https://codeload.github.com/jayb3008/crew13/zip/refs/heads/main' -OutFile $zip
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::ExtractToDirectory($zip, $tmp)
    $root = (Get-ChildItem -LiteralPath $tmp -Directory | Select-Object -First 1).FullName
    foreach ($f in Get-ChildItem -LiteralPath (Join-Path $root '.claude') -Recurse -File -Force) {
      $rel = $f.FullName.Substring($root.Length + 1)
      $to = Join-Path $dest $rel
      if (Test-Path -LiteralPath $to) {
        if ([IO.File]::ReadAllText($to) -ceq [IO.File]::ReadAllText($f.FullName)) { $kept++; continue }
        if (-not $update) { Write-Host "  kept yours: $rel"; $kept++; continue }
        Copy-Item -LiteralPath $to -Destination "$to.bak" -Force
        Copy-Item -LiteralPath $f.FullName -Destination $to -Force; $replaced++
      } else {
        New-Item -ItemType Directory -Force -Path (Split-Path $to) | Out-Null
        Copy-Item -LiteralPath $f.FullName -Destination $to; $added++
      }
    }
  } finally { Remove-Item -Recurse -Force -LiteralPath $tmp }
  Write-Host "Files in $(Join-Path $dest '.claude'): $added added, $replaced updated, $kept kept."

  $ErrorActionPreference = 'Continue'
  $failed = @()
  if (-not $teamOnly) {
    $steps = @()
    if (Get-Command claude -ErrorAction SilentlyContinue) {
      $steps += 'claude plugin marketplace add anthropics/claude-plugins-official'
      foreach ($p in 'frontend-design', 'playwright', 'context7') { $steps += "claude plugin install $p@claude-plugins-official" }
      $steps += 'claude plugin marketplace add callstackincubator/agent-skills'
      $steps += 'claude plugin install building-react-native-apps@callstack-agent-skills'
    } else { $failed += 'Claude Code was not found. Install it, then run this line again.' }
    if (Get-Command npx -ErrorAction SilentlyContinue) {
      $g = if ($project) { '' } else { ' -g' }
      $steps += "npx -y skills add vercel-labs/agent-skills --skill vercel-react-best-practices vercel-react-native-skills web-design-guidelines -a claude-code$g -y"
    } else { $failed += 'Node.js was not found, so the Vercel skills were skipped.' }
    Push-Location $dest
    foreach ($s in $steps) {
      Write-Host "> $s"
      $part = $s -split ' '
      $rest = $part[1..($part.Length - 1)]
      try { & $part[0] @rest; if ($LASTEXITCODE -ne 0) { $failed += $s } } catch { $failed += $s }
    }
    Pop-Location
  }
  if (-not $noDesign) {
    if (Get-Command git -ErrorAction SilentlyContinue) {
      $lib = Join-Path $dest '.claude/crew13/design'
      New-Item -ItemType Directory -Force -Path $lib | Out-Null
      Set-Content -LiteralPath (Join-Path $dest '.claude/crew13/.gitignore') -Value "design/`noffice-data.json*"
      Write-Host 'Downloading the design pack...'
      $dtmp = Join-Path ([IO.Path]::GetTempPath()) ('crew13d-' + [guid]::NewGuid())
      New-Item -ItemType Directory -Path $dtmp | Out-Null
      foreach ($line in Get-Content -LiteralPath (Join-Path $dest '.claude/skills/crew-design/SOURCES.txt')) {
        if (-not $line.Trim()) { continue }
        $name, $repo, $path = $line.Trim() -split '\|'
        $to = Join-Path $lib $name
        if ((Test-Path -LiteralPath $to) -and -not $update) { Write-Host "  have it: $name"; continue }
        $d = Join-Path $dtmp $name
        git clone -q --depth 1 --filter=blob:none --sparse "https://github.com/$repo" $d
        if ($LASTEXITCODE -eq 0) { git -C $d sparse-checkout set $path }
        $from = Join-Path $d $path
        if (Test-Path -LiteralPath $from) {
          if (Test-Path -LiteralPath $to) { Remove-Item -Recurse -Force -LiteralPath $to }
          Copy-Item -Recurse -LiteralPath $from -Destination $to
          $lic = Join-Path $d 'LICENSE'
          if (Test-Path -LiteralPath $lic) { Copy-Item -LiteralPath $lic -Destination (Join-Path $to 'LICENSE.upstream') }
          Write-Host "  added: $name"
        } else { $failed += "design skill $name (github.com/$repo)" }
      }
      Remove-Item -Recurse -Force -LiteralPath $dtmp -ErrorAction SilentlyContinue
    } else { $failed += 'Git was not found, so the design pack was skipped.' }
  }
  if ($failed) { Write-Host 'Crew13 is installed, but these companion steps did not finish:'; $failed | ForEach-Object { Write-Host "  $_" } }
  Write-Host 'Crew13 installed. Open a project, start claude, then type: /crew and what you want'
  Write-Host 'New project: /crew-new   Watch the team work: /crew-office'
}
