#!/usr/bin/env bash
# Installs Crew13 for every project on this computer.
#   curl -fsSL https://raw.githubusercontent.com/jayb3008/crew13/main/install.sh | bash
# Options, added after "| bash -s --":
#   --project    install only in the current folder
#   --update     replace older Crew13 files (changed files are saved as .bak)
#   --no-skills  skip the companion skills
#   --no-design  skip the design pack (ten design skills, about 160 MB)
#   --team-only  skip the companion skills and the design pack
# Without --update, files you already have are never replaced.

main() {
  set -eu
  local src="https://codeload.github.com/jayb3008/crew13/tar.gz/refs/heads/main"
  local tmp root f to dest="$HOME" global="-g" update="" skills=1 design=1 added=0 kept=0 replaced=0 failed="" a
  for a in "$@"; do
    case "$a" in
      --project) dest="$PWD"; global="" ;;
      --update) update=1 ;;
      --no-design) design="" ;;
      --no-skills) skills="" ;;
      --team-only) skills=""; design="" ;;
      *) echo "Unknown option: $a"; exit 1 ;;
    esac
  done
  tmp="$(mktemp -d)"
  trap "rm -rf '$tmp'" EXIT

  echo "Downloading Crew13..."
  curl -fsSL "$src" -o "$tmp/team.tgz"
  tar -xzf "$tmp/team.tgz" -C "$tmp"
  root="$(find "$tmp" -mindepth 1 -maxdepth 1 -type d | head -n 1)"

  while IFS= read -r f; do
    to="$dest/$f"
    if [ -e "$to" ] && cmp -s "$root/$f" "$to"; then
      kept=$((kept + 1))
    elif [ -e "$to" ] && [ -z "$update" ]; then
      echo "  kept yours: $f"; kept=$((kept + 1))
    elif [ -e "$to" ]; then
      cp "$to" "$to.bak"; cp "$root/$f" "$to"; replaced=$((replaced + 1))
    else
      mkdir -p "$(dirname "$to")"; cp "$root/$f" "$to"; added=$((added + 1))
    fi
  done < <(cd "$root" && find .claude -type f | sort)
  echo "Files in $dest/.claude: $added added, $replaced updated, $kept kept."

  if [ -n "$skills" ]; then
    try() { echo "> $*"; "$@" </dev/null || failed="$failed
  $*"; }
    if command -v claude >/dev/null 2>&1; then
      try claude plugin marketplace add anthropics/claude-plugins-official
      for p in frontend-design playwright context7; do
        try claude plugin install "$p@claude-plugins-official"
      done
      try claude plugin marketplace add callstackincubator/agent-skills
      try claude plugin install building-react-native-apps@callstack-agent-skills
    else
      failed="$failed
  Claude Code was not found. Install it, then run this line again."
    fi
    if command -v npx >/dev/null 2>&1; then
      cd "$dest"
      try npx -y skills add vercel-labs/agent-skills --skill vercel-react-best-practices vercel-react-native-skills web-design-guidelines -a claude-code $global -y
    else
      failed="$failed
  Node.js was not found, so the Vercel skills were skipped."
    fi
  fi

  if [ -n "$design" ]; then
    if command -v git >/dev/null 2>&1; then
      local lib="$dest/.claude/crew13/design" name repo path
      mkdir -p "$lib"; printf 'design/\noffice-data.json*\n' > "$dest/.claude/crew13/.gitignore"
      echo "Downloading the design pack..."
      while IFS='|' read -r name repo path; do
        [ -n "$name" ] || continue
        if [ -d "$lib/$name" ] && [ -z "$update" ]; then echo "  have it: $name"; continue; fi
        if git clone -q --depth 1 --filter=blob:none --sparse "https://github.com/$repo" "$tmp/d-$name" </dev/null 2>/dev/null \
          && git -C "$tmp/d-$name" sparse-checkout set "$path" </dev/null 2>/dev/null && [ -d "$tmp/d-$name/$path" ]; then
          rm -rf "${lib:?}/$name"; cp -R "$tmp/d-$name/$path" "$lib/$name"
          if [ -f "$tmp/d-$name/LICENSE" ]; then cp "$tmp/d-$name/LICENSE" "$lib/$name/LICENSE.upstream"; fi
          echo "  added: $name"
        else
          failed="$failed
  design skill $name (github.com/$repo)"
        fi
      done < "$root/.claude/skills/crew-design/SOURCES.txt"
    else
      failed="$failed
  Git was not found, so the design pack was skipped."
    fi
  fi

  if [ -n "$failed" ]; then echo "Crew13 is installed, but these companion steps did not finish:$failed"; fi
  echo "Crew13 installed. Open a project, start claude, then type: /crew and what you want"
  echo "New project: /crew-new   Watch the team work: /crew-office"
}
main "$@"
