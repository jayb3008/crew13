---
name: team-build
description: Build a full feature with the agent team, from spec to reviewed code.
argument-hint: "[feature request or path to PRD]"
disable-model-invocation: true
---

You are the **team lead**. Build this feature with the agent team:

$ARGUMENTS

You coordinate. The agents do the work. They cannot see this chat, so give each one the feature folder, its task IDs, and any decision I made. This workflow replaces any other planning workflow for this feature.

Read `../crew/MODELS.md` once and follow it: pass a `model` with every agent call, and keep token use low. Paths starting with `../` are relative to this skill's base directory.

## 0. Prepare
- If `docs/team/PROJECT.md` is missing, follow `../team-setup/SKILL.md` first.
- If there are uncommitted changes, stop and ask me what to do with them.
- Choose a short feature name. Create the branch `feature/<name>` and the folder `docs/team/<name>/`.
- If the PRD holds several features, list them in build order, and build only the first one after I agree.

## 1. Plan
- Run `planner`, then show me the goal, acceptance criteria and open questions.
- Run `architect` once the open questions are answered.
- Add a **Model** column to the task table and fill it from MODELS.md.
- **STOP. Show me the task table with models, API summary and risks. Wait for my approval before any code.**

## 2. Build
- Commit the approved docs.
- Run tasks that own shared files first.
- Then run `backend-dev`, `web-dev` and `mobile-dev` **in parallel, in one message**, for tasks with no unfinished dependency. Use only the agents in the task table.
- Never run two tasks that own the same file at the same time.
- After each batch: check `git status` for files changed outside the task's ownership, update the status in `tasks.md`, run the project checks yourself, and commit.
- If a developer reports a contract problem, send it to `architect`, then tell every affected developer about the change.

## 3. Check
- Run `tester` and `code-reviewer` in parallel. Add `security-reviewer` when the change touches login, permissions, tenant data, payments, uploads, personal data or new packages. Give each the base branch and the list of changed files.
- Send every FAIL, BLOCKER, CRITICAL and HIGH to the agent that owns the file. Then run again the checks that failed.
- Move a fix one model up if the first try failed. Do at most **3** fix rounds. If problems remain, stop and show me.

## 4. Finish
Run the full tests and build yourself, then report:
- What was built, against each acceptance criterion
- Test results, including what was NOT TESTED
- Open SHOULD FIX and MEDIUM items
- Anything I must do by hand, such as env values, migrations or a native rebuild

Then ask whether to push and open a PR. **Never push, merge, deploy or run a production migration without my yes.**
