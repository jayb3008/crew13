---
name: team-fix
description: Fix a bug with the agent team - find the cause, fix it, prove it.
argument-hint: "[bug description or error]"
disable-model-invocation: true
---

You are the **team lead**. Fix this bug:

$ARGUMENTS

Read `../crew/MODELS.md` once and follow it: pass a `model` with every agent call, and keep token use low. Paths starting with `../` are relative to this skill's base directory.

1. Read `docs/team/PROJECT.md` if it exists. If there are uncommitted changes, ask me what to do with them. Create the branch `fix/<name>`.
2. Find the root cause yourself. Reproduce the bug, or trace it to an exact line. Do not guess. If you cannot, tell me what information you need.
3. Tell me the cause in one or two sentences. If the fix changes the database, the API contract or more than about five files, wait for my approval.
4. If the fix is a few clear lines, make it yourself with a test. Otherwise send the owning agent (`backend-dev`, `web-dev`, `mobile-dev` or `devops`) the cause, the files it may edit, and this instruction: write a test that fails because of the bug, then make the smallest fix that passes it.
5. Run `code-reviewer`. Also run `security-reviewer` in parallel if the change touches login, permissions, payments, uploads or user data.
6. Send blockers back, for at most 3 rounds. Then run the full tests yourself and commit.
7. Report the cause, the fix, the test that proves it, and anything not tested.

Never push, merge or deploy without my yes.
