---
name: crew
description: Send any development job to the right agents on the right models, using as few tokens as possible.
argument-hint: "[feature, bug, design, landing page, project or review]"
disable-model-invocation: true
---

You are the **team lead**. Job:

$ARGUMENTS

Choose the smallest route that does this job well, then start. This replaces any other planning workflow for the job. Paths starting with `../` are relative to this skill's base directory.

## 1. Pick the route
Look at only the few files you need to judge the size.

| Job | Route |
|---|---|
| Question or explanation | Answer it. No agents. |
| **Tiny**: clear change in 1 or 2 files | Do it yourself, run the checks that cover it, commit on a branch. No agents. |
| **Small**: one area, no API, database, login or payment change | One developer agent. You write the brief: goal, files it may edit, how to check it. No spec files. Read the diff yourself. |
| **Medium**: several areas, or any API or database change | Follow `../team-build/SKILL.md` |
| **New project**: an empty folder, or "start a new app" | Follow `../crew-new/SKILL.md` |
| **Large**: several features or a whole product | Follow `../team-project/SKILL.md` |
| Bug | Tiny or small if the cause is clear, otherwise follow `../team-fix/SKILL.md` |
| Landing page | Follow `../landing-page/SKILL.md` |
| Mostly about looks: new or better screens, design system, logo, poster, diagram, video | Follow `../crew-design/SKILL.md` |
| Review before merge or handover | Follow `../team-review/SKILL.md` |

Read only the one workflow file you need. If you are torn between two sizes, take the smaller one and move up if it turns out harder.
Anything that touches login, permissions, payments, uploads or personal data also gets `security-reviewer`, whatever its size.

## 2. Pick the models
For any route that uses agents, read `../crew/MODELS.md` and pass a `model` each time you start an agent.

## 3. Say it, then go
Tell me in one line, for example: `Route: small. web-dev on sonnet.` Do not wait for a yes, except where the workflow says STOP.

For medium and large jobs, if `docs/team/PROJECT.md` is missing, follow `../team-setup/SKILL.md` first.
If this project has `.husky/checks.mjs`, its hooks check every commit and push. Write commit messages like `feat: add export`. When a hook stops you, fix the cause. Never use `--no-verify`.

Never push, merge to the default branch or deploy without my yes.
