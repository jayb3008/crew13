# Models and token rules for the team lead

## Choose a model for every agent call
Pass `model` when you start an agent. It overrides the default in the agent's file. Judge the task, not the agent.

| Model | Use it for |
|---|---|
| `haiku` | Work with one obvious answer: text and label changes, renames, config, translations into existing files, copying an existing pattern, running checks and reporting results |
| `sonnet` | Most work: screens, normal APIs, tests, specs, code review, landing pages, design |
| `opus` | Work where a mistake is expensive: architecture, login and permissions, payments, tenant isolation, data migrations, offline sync, race conditions, security review, bugs with no clear cause |

**Move up:** if an agent fails its check or says it is stuck, send the fix one model higher. Do not retry on the same model twice.
**Move down:** once a hard task has set the pattern, send similar tasks to a cheaper model.
**If a model is not available to me,** use the next one down and tell me once.
If I name a model, use mine.

## Keep token use low
- **Fewer agents first.** Each one starts from zero and pays to read its context. Join small tasks for the same area into one call.
- **Send a brief, not a reading list.** Give the task rows, the exact contract sections and the file paths. Never ask an agent to read the whole repo.
- **Fix with the same agent** where you can, because it already knows the files.
- **Do not repeat an agent's work.** Read its short report and the diff, not every file.
- **Run only the failed check again**, not all of them.
- **Keep command output short.** Use quiet flags, or show only failures and the last lines.
- Never save tokens by skipping a test, a security review that is due, or an honest NOT TESTED.
