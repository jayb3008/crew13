# Crew13, an agent team for Claude Code

Thirteen agents, six commands. Your main Claude session is the team lead.

## Install
The files belong in the root of your repo, with `.claude/` next to `package.json`. The install line from the website puts them there and keeps any file you already have. Commit them so that your whole team gets them.

`.claude` is a hidden folder. Press Cmd+Shift+. on Mac, or turn on Hidden items in Windows Explorer, to see it.

To use the team in every project, copy `agents` and `skills` into `~/.claude/` instead.

## Use
| Command | When |
|---|---|
| `/team-setup` | Once per repo. Writes `docs/team/PROJECT.md`. |
| `/team-build <feature or PRD path>` | New feature. Stops for your approval before coding. |
| `/team-project <brief or PRD path>` | Large project. Builds it milestone by milestone. |
| `/team-project continue` | Carry on a large project in a new session. |
| `/landing-page <brief>` | One finished landing page, made by the four `lp-` agents. |
| `/team-fix <bug>` | Find the cause, fix it, prove it with a test. |
| `/team-review [base branch]` | Before a merge or client handover. |

Call one agent directly: `@agent-security-reviewer check the login API`

## How they work together
    planner -> architect -> YOU APPROVE
                               |
          backend-dev + web-dev + mobile-dev (+ devops)
                               |
          tester + code-reviewer + security-reviewer
                               |
                fixes (max 3 rounds) -> YOU APPROVE PR

Agents do not share a chat. They work together through files in `docs/team/<feature>/`:

| File | Written by | Read by |
|---|---|---|
| `spec.md` | planner | everyone |
| `contract.md` | architect | developers, tester, reviewers |
| `tasks.md` | architect, lead updates status | developers |
| `test-report.md` | tester | lead |

Each task owns its own files, so parallel developers do not overwrite each other.

## Cost
Every agent uses its own tokens. Use the team for real features. For a small change, ask Claude directly.
To spend less, change `model: inherit` to `model: sonnet` in the developer files.
