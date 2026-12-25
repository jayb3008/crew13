# Satvix Agent Team

A 13-agent dev team for [Claude Code](https://code.claude.com/docs), installed with one line. It plans, builds, tests and reviews web, mobile and backend features, makes landing pages, and asks for your yes before it pushes anything.

## Install

Open a terminal in your project folder and paste one line.

**Mac or Linux**
```bash
curl -fsSL https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.sh | bash
```

**Windows PowerShell**
```powershell
irm https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.ps1 | iex
```

Then start `claude` and type `/team-setup`.

The installer never replaces a file you already have. You need Claude Code. The companion skills also need Git and Node.js.

<details><summary>Install only the team, without companion skills</summary>

```bash
curl -fsSL https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.sh | bash -s -- --team-only
```
```powershell
$env:TEAM_ONLY=1; irm https://raw.githubusercontent.com/jayb3008/satvix-agent-team/main/install.ps1 | iex
```
</details>

## Commands

| Command | What it does |
|---|---|
| `/team-setup` | Run once per project. Learns your stack, folders and test commands. |
| `/team-build <feature or PRD path>` | Builds a full feature, from spec to reviewed code. |
| `/team-project <brief or PRD path>` | Builds a large project one milestone at a time. `/team-project continue` carries on in a new session. |
| `/landing-page <brief>` | Writes, designs, builds and checks one landing page. |
| `/team-fix <bug>` | Finds the cause, makes the smallest fix and proves it with a test. |
| `/team-review [base branch]` | Checks a branch before a merge or client handover. |

## The team

| Stage | Agents |
|---|---|
| Plan | [planner](.claude/agents/planner.md), [architect](.claude/agents/architect.md) |
| Build | [backend-dev](.claude/agents/backend-dev.md), [web-dev](.claude/agents/web-dev.md), [mobile-dev](.claude/agents/mobile-dev.md), [devops](.claude/agents/devops.md) |
| Check | [tester](.claude/agents/tester.md), [code-reviewer](.claude/agents/code-reviewer.md), [security-reviewer](.claude/agents/security-reviewer.md) |
| Landing pages | [lp-copywriter](.claude/agents/lp-copywriter.md), [lp-designer](.claude/agents/lp-designer.md), [lp-builder](.claude/agents/lp-builder.md), [lp-checker](.claude/agents/lp-checker.md) |

[TEAM-README.md](TEAM-README.md) explains how the agents work together.

## Companion skills

These belong to their makers and are downloaded from their own sources, not copied into this repo. Read them before you use them in a client project.

| Skill | Maker |
|---|---|
| [Superpowers](https://github.com/obra/superpowers) | Jesse Vincent |
| [Frontend Design and Security Guidance](https://github.com/anthropics/claude-plugins-official) | Anthropic |
| [Playwright](https://github.com/microsoft/playwright-mcp) | Microsoft |
| [Context7](https://github.com/upstash/context7) | Upstash |
| [Building React Native Apps](https://github.com/callstackincubator/agent-skills) | Callstack |
| [React, React Native and web guidelines](https://github.com/vercel-labs/agent-skills) | Vercel |
| [Security Audit](https://github.com/cloudflare/security-audit-skill) | Cloudflare |

## Remove

Delete the 13 agent files above from `.claude/agents`, the five `team-` folders and `landing-page` from `.claude/skills`, and `TEAM-README.md`.

---
Independent project. Not made or endorsed by Anthropic.
