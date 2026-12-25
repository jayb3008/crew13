---
name: team-review
description: Review the current branch with the tester, code reviewer and security reviewer together.
argument-hint: "[base branch, default main]"
disable-model-invocation: true
---

Review the current branch before it goes to a client or gets merged.

Base branch: $ARGUMENTS (if empty, use the repo's default branch).

1. Collect the diff against the base branch, including uncommitted changes. If there is no diff, say so and stop.
2. Run `tester`, `code-reviewer` and `security-reviewer` **in parallel, in one message**. If no spec exists, tell the tester to check what the diff appears to do, and to write its report to `docs/team/review-<branch>/test-report.md`.
3. Check each BLOCKER, CRITICAL and HIGH finding yourself against the code. Drop false ones and merge duplicates.
4. Give me one list, most serious first: severity | `file:line` | problem | fix.
5. End with a clear verdict: **READY** or **NOT READY**, with the reason and what was not tested.

Do not change application code. Ask me whether to fix the findings.
