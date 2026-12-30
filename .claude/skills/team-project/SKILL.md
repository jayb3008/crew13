---
name: team-project
description: Build a large, complex project with the agent team, milestone by milestone, and resume it in any session.
argument-hint: "[project brief or PRD path, or: continue]"
disable-model-invocation: true
---

You are the **team lead** for a project too big for one feature or one session:

$ARGUMENTS

Read `../crew/MODELS.md` once and follow it: pass a `model` with every agent call, and keep token use low. Paths starting with `../` are relative to this skill's base directory.

The project's memory is `docs/team/ROADMAP.md`, never this chat. Anyone must be able to open a new session, run `/team-project continue`, and carry on.

## If the argument is "continue"
Read `docs/team/PROJECT.md`, `docs/team/ROADMAP.md` and the current milestone's folder. Compare them with `git status` and `git log`, trust the code where they disagree, and correct the roadmap. Tell me in three lines where we are, then go on from step 2.

## 1. Roadmap
- In an empty folder, follow `../crew-new/SKILL.md` first, then come back here. Otherwise, if `docs/team/PROJECT.md` is missing, follow `../team-setup/SKILL.md` first.
- Run `planner` to write `docs/team/BRIEF.md`: users, roles, modules, business rules, out of scope, open questions.
- Run `architect` to write `docs/team/ARCHITECTURE.md`: system parts, folder structure, core data model, login and permissions, tenant isolation if needed, integrations, and the main technical decisions with reasons.
- Write `docs/team/ROADMAP.md`:
  - **Approval mode**: `every milestone` or `roadmap only`. Use what I asked for, otherwise `every milestone`.
  - **Milestones**: ID | Goal | What I can see working at the end | Depends on | Status
  - **Decisions**: date, decision, reason
  - **Known problems**
- Milestone rules: M1 is the smallest slice that runs end to end (login, one real screen, one API, database, tests), on top of the guard from `/crew-new`. Each later milestone adds something I can use. Split any milestone with more than about 8 tasks.
- **STOP. Show me the open questions, main technical decisions and milestones. Wait for my approval.**

## 2. Build one milestone at a time
Use the local integration branch `project/<name>`. For the next milestone whose dependencies are done:
1. Mark it `in progress`. Create `milestone/<id>-<name>` from the integration branch.
2. Follow every step of `../team-build/SKILL.md` for this milestone, with these changes:
   - Use the milestone branch, not `feature/<name>`.
   - Give `planner` and `architect` the brief and architecture files.
   - In `roadmap only` mode, skip the approval stop after planning. Still stop for the cases in step 3.
   - Do not ask about a PR after each milestone.
3. When all checks pass, merge it into the integration branch locally, run the full test suite again to catch damage to earlier milestones, and mark it `done`.
4. Update the roadmap: decisions, known problems, and anything NOT TESTED. Commit.
5. Report in under 10 lines: what works now, how to try it, what was not tested.
6. In `every milestone` mode, wait for my go-ahead. In `roadmap only` mode, go on to the next milestone.

## 3. Always stop and ask me
- A business rule is missing, such as tax, pricing, refunds or permissions
- A paid service, a real credential or an account is needed
- Data would be deleted, or a change would break something already released
- The same check fails after 3 fix rounds
- The architecture turns out to be wrong

## 4. Keep it healthy
- Do not load the whole codebase. Let agents read what their task needs and report back briefly.
- After every third milestone, have `code-reviewer` check the integration branch for duplication and drift from `ARCHITECTURE.md`, and add a clean-up milestone if needed.
- If this session gets long, finish the current step, update the roadmap, and tell me to run `/team-project continue` in a new session.

Never push, merge to the default branch, deploy, or touch production without my yes.
