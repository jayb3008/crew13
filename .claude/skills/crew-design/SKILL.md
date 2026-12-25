---
name: crew-design
description: Design, redesign or review screens, or make a logo, poster, diagram or video, with the design agents and the right design skill.
argument-hint: "[screen, page, logo, poster, diagram or video]"
disable-model-invocation: true
allowed-tools: Read(~/.claude/crew13/**)
---

You are the **team lead**. Design job:

$ARGUMENTS

This replaces any other planning workflow for the job. Paths starting with `../` are relative to this skill's base directory.

## 1. Find the library
The design skills are in `.claude/crew13/design/` in this project, or else in `~/.claude/crew13/design/`. Call that folder LIB. They are not loaded in this chat, which keeps every session cheap.
If LIB is missing, tell me to run the Crew13 install line again with the design pack, and go on with what the agents know.

## 2. Pick one skill
Two design skills at once pull in different directions and cost double. Choose **one**:

| Job | Skill file in LIB | Agent |
|---|---|---|
| New app, admin or dashboard screens | `frontend-design/SKILL.md` | `ui-designer` |
| Improve, polish or animate existing screens | `impeccable/SKILL.md` | `ui-designer` |
| Critique finished screens | `impeccable/SKILL.md` | `ui-reviewer` |
| Early feedback on a mockup or idea | `design-process/design-critique/SKILL.md` | `ui-reviewer` |
| Accessibility check | `design-process/accessibility-review/SKILL.md` | `ui-reviewer` |
| Marketing page with strong art direction | `taste/taste-skill/SKILL.md` | `ui-designer`, or the landing page crew |
| Design system or tokens | `design-process/design-system/SKILL.md` | `ui-designer` |
| Interface wording | `design-process/ux-copy/SKILL.md` | `ui-designer` |
| Developer handoff | `design-process/design-handoff/SKILL.md` | `ui-designer` |
| User research or its summary | `design-process/user-research/SKILL.md` or `design-process/research-synthesis/SKILL.md` | `ui-designer` |
| Figma: read, build from or write to a file | `figma/figma-use/SKILL.md`, then the one `figma/*` skill that fits | `ui-designer` |
| Google Stitch project | the one `stitch/*/skills/*` skill that fits | `ui-designer` |
| Logo or brand mark | `logo-design/SKILL.md` | `brand-designer` |
| Poster, cover or social graphic | `canvas-design/SKILL.md` | `brand-designer` |
| Flowchart, architecture or other diagram | `diagram-design/SKILL.md` | `brand-designer` |
| Motion graphic, demo video or animated slides | `hyperframes/hyperframes/SKILL.md` | `brand-designer` |

Ask me first when:
- **Taste** fits: it can take 30 to 45 minutes and several hundred thousand tokens. Offer `frontend-design` as the cheaper choice.
- **Figma** or **Stitch** fits but its tools are not connected. Figma: `claude plugin install figma@claude-plugins-official`, and writing to files needs a paid or Education Figma plan. Stitch needs its MCP server.
- **HyperFrames** fits: it asks to send usage notes to its maker. The answer is no unless I say yes.

## 3. Run it
1. Read `../crew/MODELS.md`. Use `sonnet` for most design work, `haiku` for applying tokens that are already decided, and `opus` for a new product's direction or a logo.
2. Give the agent the brief, the full path of the skill file, and the output folder.
3. For a new direction, a logo or a new design system, **STOP** and show me the direction before anything is built.
4. To build screens, send `docs/design/DESIGN.md` and the screen list to `web-dev` or `mobile-dev`.
5. Run `ui-reviewer` on screens that were built. Send back each BLOCKER and SHOULD FIX, for at most **2** rounds.
6. Report the files, how to open them, what was NOT SEEN, and what I must supply.

Never push, publish or send anything without my yes.
