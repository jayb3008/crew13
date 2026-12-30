---
name: crew-office
description: Open Crew13 HQ, a live 3D building where you watch the agents work, see who needs you and what each one costs.
argument-hint: "[nothing to open it, or: stop | status | remove | auto on | auto off]"
disable-model-invocation: true
---

Request: $ARGUMENTS

The script is `../../crew13/office/office.mjs`, relative to this skill's base directory. Resolve it to a full path, then run one command:

| Request | Command |
|---|---|
| empty, start or open | `node <full path>/office.mjs start` |
| stop | `node <full path>/office.mjs stop` |
| status | `node <full path>/office.mjs status` |
| remove | `node <full path>/office.mjs remove` |
| auto on, auto off | `node <full path>/office.mjs auto on` (or `off`) |

`start` adds Crew13's hooks to my Claude Code settings the first time (it saves a backup), starts a small server that only this computer can reach, and opens the page. From then on, the office opens by itself when I start work with `/crew` or another crew command, and stays quiet in ordinary chats.

Tell me the result in one or two lines, with the address. If it added the hooks just now, say that sessions which were already open may need a restart before they show up. Start no agents.
