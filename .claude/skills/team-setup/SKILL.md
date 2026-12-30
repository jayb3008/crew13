---
name: team-setup
description: Scan this repo once and write the project profile that every team agent reads.
disable-model-invocation: true
---

Set up the agent team for this repository.

1. Read the package files, folder structure, config, CI files, README and any CLAUDE.md. Do not open real `.env` files; use `.env.example`.
2. Write `docs/team/PROJECT.md` with:
   - What the product is and who uses it
   - Stack and versions (web, mobile, backend, database, hosting)
   - Folder map, and which agent owns each area (`backend-dev`, `web-dev`, `mobile-dev`, `devops`)
   - Exact commands: install, run, test, lint, type-check, build
   - Conventions seen in the code: naming, API style, state, styling, translations
   - Roles and tenant rules
   - Branch and PR rules
3. Mark anything you could not confirm as `UNKNOWN`. Do not guess.
4. If `docs/team/PROJECT.md` already exists, update it and keep what people added by hand.
5. Show me the UNKNOWN items as one short list of questions, then save my answers in the file.
6. If the project has no `.husky/checks.mjs`, tell me in one line that the guard (Husky hooks, secret scan, commit rules, GitHub checks) is not set up, and ask whether to add it. On my yes, on a clean branch, follow step 3 of `../crew-new/SKILL.md`, and show me the files it changed.

For an empty repo, follow `../crew-new/SKILL.md` instead.
