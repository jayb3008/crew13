# Crew13, an agent team for Claude Code

13 core agents, 3 design specialists, ten commands. Your main Claude session is the team lead.

## Use
Type `/crew` and what you want, in any project:

    /crew add an export to Excel button on the stock page
    /crew login OTP not arriving on Android
    /crew landing page for a tyre shop, WhatsApp enquiries

It judges the size of the job, picks the agents, and picks a model for each one. A tiny change uses no agents at all.

You can also start one workflow yourself:

| Command | When |
|---|---|
| `/crew-new <what you are building>` | A new project, with Husky, secret scan, commit rules and GitHub checks. |
| `/crew-office` | Watch the agents work in a live 3D building. Use it once, and it opens by itself with every crew job (`auto off` stops that). `stop` closes it, `remove` takes out its hooks. |
| `/team-build <feature or PRD path>` | A full feature. Stops for your approval before coding. |
| `/team-project <brief or PRD path>` | A large project, milestone by milestone. `/team-project continue` carries on later. |
| `/team-fix <bug>` | Find the cause, fix it, prove it with a test. |
| `/landing-page <brief>` | One finished landing page. |
| `/crew-design <job>` | Screens, design systems, UI reviews, logos, posters, diagrams, videos. |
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

## The project guard
`/crew-new` adds it to new projects, and `/team-setup` offers it for old ones. The script is `crew13/guard/guard.mjs`. Once a project has it, commit messages look like `feat: add export`, and a commit or push stops when a check fails. Fix the cause; do not skip the hook. To allow a blocked file on purpose, add its path to `"crewGuard": { "allow": [] }` in `package.json`.

## The design pack
Ten public design skills are stored in `crew13/design/`, next to this file. They are not loaded into your chats, so they cost no tokens until a design agent opens one. `/crew-design` picks one for each job. The list of sources is in `skills/crew-design/SOURCES.txt`.

Figma and Google Stitch also need their own connection. To update the pack, run the install line again with the update option.

## Where it lives
- **Every project**: the `.claude` folder in your home folder.
- **One project**: the `.claude` folder in that project. If both exist, the project's agents win.
