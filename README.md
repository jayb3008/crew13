# Crew13

A 13-agent dev team for [Claude Code](https://code.claude.com/docs), installed with one line. Type `/crew` and what you want. It picks the agents for the job, and the right model for each task, so small jobs stay cheap.

**Website:** https://jayb3008.github.io/crew13/

## Install

**Mac or Linux**
```bash
curl -fsSL https://raw.githubusercontent.com/jayb3008/crew13/main/install.sh | bash
```

**Windows PowerShell**
```powershell
irm https://raw.githubusercontent.com/jayb3008/crew13/main/install.ps1 | iex
```

This makes the team available in every project on your computer. Open a project, start `claude`, and type `/crew` with your request. You need Claude Code. The companion skills also need Git and Node.js.

| Option | Mac or Linux: add after `bash -s --` | Windows: set before the line |
|---|---|---|
| This folder only | `--project` | `$env:CREW_PROJECT=1` |
| Update an older version | `--update` | `$env:CREW_UPDATE=1` |
| No companion skills | `--team-only` | `$env:CREW_TEAM_ONLY=1` |

Without the update option, the installer never replaces a file you already have. With it, changed files are saved as `.bak` first.

## Commands

| Command | What it does |
|---|---|
| `/crew <anything>` | Picks the route, agents and models by itself. |
| `/team-build <feature or PRD path>` | Builds a full feature, from spec to reviewed code. |
| `/team-project <brief or PRD path>` | Builds a large project one milestone at a time. `/team-project continue` carries on in a new session. |
| `/team-fix <bug>` | Finds the cause, makes the smallest fix and proves it with a test. |
| `/landing-page <brief>` | Writes, designs, builds and checks one landing page. |
| `/team-review [base branch]` | Checks a branch before a merge or client handover. |
| `/team-setup` | Writes or refreshes the project profile. |

## Models

| Model | Used for |
|---|---|
| Haiku | Text changes, config, following a pattern, running checks |
| Sonnet | Most work |
| Opus | Architecture, login, payments, migrations, security, hard bugs |

A failed fix moves one model up. Change the rules in [MODELS.md](.claude/skills/crew/MODELS.md).

## The team

| Stage | Agents |
|---|---|
| Plan | [planner](.claude/agents/planner.md), [architect](.claude/agents/architect.md) |
| Build | [backend-dev](.claude/agents/backend-dev.md), [web-dev](.claude/agents/web-dev.md), [mobile-dev](.claude/agents/mobile-dev.md), [devops](.claude/agents/devops.md) |
| Check | [tester](.claude/agents/tester.md), [code-reviewer](.claude/agents/code-reviewer.md), [security-reviewer](.claude/agents/security-reviewer.md) |
| Landing pages | [lp-copywriter](.claude/agents/lp-copywriter.md), [lp-designer](.claude/agents/lp-designer.md), [lp-builder](.claude/agents/lp-builder.md), [lp-checker](.claude/agents/lp-checker.md) |

[CREW13.md](.claude/CREW13.md) explains how the agents work together.

## Companion skills

These belong to their makers and are downloaded from their own sources, not copied into this repo. Read them before you use them in a client project.

| Skill | Maker |
|---|---|
| [Frontend Design](https://github.com/anthropics/claude-plugins-official) | Anthropic |
| [Playwright](https://github.com/microsoft/playwright-mcp) | Microsoft |
| [Context7](https://github.com/upstash/context7) | Upstash |
| [Building React Native Apps](https://github.com/callstackincubator/agent-skills) | Callstack |
| [React, React Native and web guidelines](https://github.com/vercel-labs/agent-skills) | Vercel |

## Remove

In the `.claude` folder of your home folder (or your project), delete the 13 agent files above from `agents`, the `crew`, `landing-page` and five `team-` folders from `skills`, and `CREW13.md`.

## Licence

[MIT](LICENSE). The companion skills have their own licences.

---
Independent project. Not made or endorsed by Anthropic.
