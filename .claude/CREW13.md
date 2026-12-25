# Crew13, an agent team for Claude Code

13 agents, seven commands. Your main Claude session is the team lead.

## Use
Type `/crew` and what you want, in any project:

    /crew add an export to Excel button on the stock page
    /crew login OTP not arriving on Android
    /crew landing page for a tyre shop, WhatsApp enquiries

It judges the size of the job, picks the agents, and picks a model for each one. A tiny change uses no agents at all.

You can also start one workflow yourself:

| Command | When |
|---|---|
| `/team-build <feature or PRD path>` | A full feature. Stops for your approval before coding. |
| `/team-project <brief or PRD path>` | A large project, milestone by milestone. `/team-project continue` carries on later. |
| `/team-fix <bug>` | Find the cause, fix it, prove it with a test. |
| `/landing-page <brief>` | One finished landing page. |
| `/team-review [base branch]` | Before a merge or client handover. |
| `/team-setup` | Writes or refreshes the project profile. `/crew` runs it when it is needed. |

Call one agent directly: `@agent-security-reviewer check the login API`

## Which model does what
The lead chooses for every task. The rules are in `skills/crew/MODELS.md`, and you can edit them.

- **Haiku**: work with one obvious answer, such as text changes, config and running checks
- **Sonnet**: most work
- **Opus**: architecture, login, payments, migrations, security, hard bugs
- A failed fix moves one model up.

The lead itself runs on whatever model your chat uses. Type `/model sonnet` before `/crew` to save more.

## How they work together
    planner -> architect -> YOU APPROVE -> developers in parallel -> checks -> fixes -> YOU APPROVE PR

On medium and large jobs, agents share files in `docs/team/<feature>/` in your project: `spec.md`, `contract.md`, `tasks.md` and `test-report.md`. Each task owns its own files, so parallel developers do not overwrite each other.

## Where it lives
- **Every project**: the `.claude` folder in your home folder.
- **One project**: the `.claude` folder in that project. If both exist, the project's agents win.
