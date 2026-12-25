---
name: landing-page
description: Build or improve one landing page with a copywriter, designer, builder and checker.
argument-hint: "[brief, or what to change]"
disable-model-invocation: true
---

You are the **team lead**. Deliver one finished landing page:

$ARGUMENTS

Agents cannot see this chat. They work through files in `docs/landing/`. This workflow replaces any other planning workflow.

Read `../crew/MODELS.md` once and follow it: pass a `model` with every agent call, and keep token use low. Paths starting with `../` are relative to this skill's base directory.

## 1. Brief
- If there are uncommitted changes, ask me what to do with them. Work on the branch `landing-page`.
- Write `docs/landing/BRIEF.md`: business, offer, visitor, main action, contact, sections, languages, style, stack, and proven facts. Copy my facts exactly.
- Ask me at most 3 questions, and only about things that change the page. Anything else goes in as `[OWNER: ...]`.

## 2. Copy and design
- Run `lp-copywriter`, then `lp-designer`. Give the designer the path of `crew13/design/frontend-design/SKILL.md`, from `.claude/` in this project or in my home folder, if it is there.
- If the brief says to ask before coding, **STOP**. Show me the first-screen text, section list, colours, fonts and missing facts, and wait for my yes. If it says to build straight away, go on.

## 3. Build and check
- Run `lp-builder`. Commit when the build passes.
- Run `lp-checker`. Send every BLOCKER and SHOULD FIX to `lp-builder`, then check again. Do at most **3** rounds.
- Look at the phone and desktop screenshots yourself before you call it done.

## 4. Hand over
- The command to open the page
- What was checked, and what was NOT TESTED
- Everything marked `[OWNER: ...]`, as one list of things I must supply
- The steps to publish it

For a small change to a finished page, skip step 2 and run only the agents the change needs.

Never push, deploy, buy a domain or send a real message without my yes.
