#!/usr/bin/env bash
# Installs Satvix Agent Team into the current project folder.
#   curl -fsSL https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.sh | bash
# Team only, without companion skills:
#   curl -fsSL https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.sh | bash -s -- --team-only
# Files you already have are never replaced.

main() {
  set -eu
  local src="https://codeload.github.com/jayb3008/satvix-agent-team/tar.gz/refs/heads/main"
  local tmp root f to added=0 kept=0 failed=""
  tmp="$(mktemp -d)"
  trap "rm -rf '$tmp'" EXIT

  echo "Downloading the agent team..."
  curl -fsSL "$src" -o "$tmp/team.tgz"
  tar -xzf "$tmp/team.tgz" -C "$tmp"
  root="$tmp/satvix-agent-team-main"

  while IFS= read -r f; do
    to="./$f"
    if [ -e "$to" ]; then
      echo "  kept yours: $f"; kept=$((kept + 1))
    else
      mkdir -p "$(dirname "$to")"; cp "$root/$f" "$to"; added=$((added + 1))
    fi
  done < <(cd "$root" && find .claude TEAM-README.md -type f | sort)
  echo "Team files: $added added, $kept kept."

  if [ "${1:-}" != "--team-only" ]; then
    try() { echo "> $*"; "$@" </dev/null || failed="$failed
  $*"; }
    if command -v claude >/dev/null 2>&1; then
      try claude plugin marketplace add anthropics/claude-plugins-official
      for p in superpowers frontend-design security-guidance playwright context7; do
        try claude plugin install "$p@claude-plugins-official"
      done
      try claude plugin marketplace add callstackincubator/agent-skills
      try claude plugin install building-react-native-apps@callstack-agent-skills
    else
      failed="$failed
  Claude Code was not found. Install it, then run this line again."
    fi
    if command -v npx >/dev/null 2>&1; then
      try npx -y skills add vercel-labs/agent-skills --skill vercel-react-best-practices vercel-react-native-skills web-design-guidelines -a claude-code -y
      try npx -y skills add cloudflare/security-audit-skill --skill security-audit -a claude-code -y
    else
      failed="$failed
  Node.js was not found, so the Vercel and Cloudflare skills were skipped."
    fi
  fi

  if [ -n "$failed" ]; then echo "The team is installed, but these companion steps did not finish:$failed"; fi
  echo "Agent team installed. Start claude, then type /team-setup"
}
main "$@"
