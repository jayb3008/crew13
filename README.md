# Crew13

A dev and design team for [Claude Code](https://code.claude.com/docs), with 13 core agents and 3 design specialists, installed with one line. Type `/crew` and what you want. It picks the agents for the job, and the right model for each task, so small jobs stay cheap.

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

This makes the team available in every project on your computer. Open a project, start `claude`, and type `/crew` with your request. You need Claude Code. The companion skills also need Git and Node.js, and the design pack needs Git.

| Option | Mac or Linux: add after `bash -s --` | Windows: set before the line |
|---|---|---|
| This folder only | `--project` | `$env:CREW_PROJECT=1` |
| Update an older version | `--update` | `$env:CREW_UPDATE=1` |
| No design pack | `--no-design` | `$env:CREW_NO_DESIGN=1` |
| No companion skills | `--no-skills` | `$env:CREW_NO_SKILLS=1` |
| Only the agents and commands | `--team-only` | `$env:CREW_TEAM_ONLY=1` |

Without the update option, the installer never replaces a file you already have. With it, changed files are saved as `.bak` first.

## Commands

| Command | What it does |
|---|---|
| `/crew <anything>` | Picks the route, agents and models by itself. |
| `/team-build <feature or PRD path>` | Builds a full feature, from spec to reviewed code. |
| `/team-project <brief or PRD path>` | Builds a large project one milestone at a time. `/team-project continue` carries on in a new session. |
| `/team-fix <bug>` | Finds the cause, makes the smallest fix and proves it with a test. |
| `/landing-page <brief>` | Writes, designs, builds and checks one landing page. |
| `/crew-design <job>` | Designs or reviews screens, or makes a logo, poster, diagram or video. |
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
| Design | [ui-designer](.claude/agents/ui-designer.md), [ui-reviewer](.claude/agents/ui-reviewer.md), [brand-designer](.claude/agents/brand-designer.md) |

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

## Design pack

Ten public design skills, about 160 MB. They are stored in `.claude/crew13/design`, not loaded into your chats, so they use no tokens until `/crew-design` opens one. They are downloaded from their makers, not copied into this repo.

| Skill | Maker | Used for |
|---|---|---|
| [Frontend Design](https://github.com/anthropics/skills) | Anthropic | New screens with a clear direction |
| [Impeccable](https://github.com/pbakaus/impeccable) | Paul Bakaus | Critique, polish and animate existing screens |
| [Taste Skill](https://github.com/Leonxlnx/taste-skill) | Leonxlnx | Marketing pages with strong art direction |
| [Figma skills](https://github.com/figma/mcp-server-guide) | Figma | Read, build from and write to Figma files |
| [Stitch skills](https://github.com/google-labs-code/stitch-skills) | Google Labs | Work with Google Stitch designs and DESIGN.md |
| [Design process](https://github.com/anthropics/knowledge-work-plugins) | Anthropic | Accessibility, wording, research and handoff |
| [Canvas Design](https://github.com/anthropics/skills) | Anthropic | Posters, covers and social graphics |
| [Logo Design](https://github.com/kaankiziltug/logo-design-skill) | Kaan Kiziltug | Logos, from brief to final SVG files |
| [Diagram Design](https://github.com/cathrynlavery/diagram-design) | Cathryn Lavery | Branded flowcharts and architecture diagrams |
| [HyperFrames](https://github.com/heygen-com/hyperframes) | HeyGen | Motion graphics and demo videos |

Figma and Stitch also need their own connection, and writing to Figma files needs a paid or Education plan.

## Remove

In the `.claude` folder of your home folder (or your project), delete the 16 agent files above from `agents`, the `crew`, `crew-design`, `landing-page` and five `team-` folders from `skills`, `CREW13.md`, and the `crew13` folder.

## Licence

[MIT](LICENSE). The companion skills have their own licences.

---
Independent project. Not made or endorsed by Anthropic.
