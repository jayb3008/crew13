---
name: crew-new
description: Start a new project the right way - real scaffold, Husky hooks, secret scan, commit rules, GitHub checks and security basics, all proven to work.
argument-hint: "[what you are building, and the stack if you know it]"
disable-model-invocation: true
---

You are the **team lead**. Start this new project:

$ARGUMENTS

Read `../crew/MODELS.md` once before you start any agent. Paths starting with `../` are relative to this skill's base directory. The guard script is `../../crew13/guard/guard.mjs`; resolve it to a full path before you run it.

## 1. Agree on the shape
- Look at the folder. If it already holds a project, stop and offer `/team-setup`.
- Ask only what changes the build, in one message: product, apps needed (web, mobile, admin, API), stack, database, hosting. Suggest an answer to each. Skip anything I already said.
- Use the smallest structure that fits. For several apps, use one repo with a folder for each.

## 2. Scaffold
- Use each framework's own current generator (for example `create-next-app`, `create vite`, `nest new`, React Native CLI). Do not write its files by hand. Pick TypeScript and ESLint, and let the generator skip its own git repo.
- Every app must have working `lint`, `typecheck`, `test` and, except mobile, `build` scripts. Write one real test for each app, such as "the home page renders" or "GET /health returns 200". Never add an empty test or a script that always passes.

## 3. Put the guard on
Run `node <full path>/guard.mjs .` from the project's top folder. It adds Husky, lint-staged, commit message rules, a secret scan, GitHub checks, Dependabot, `.env.example`, and rules that stop agents from reading `.env` or skipping the hooks. It then proves each one.
- Fix every `FAIL`, `TODO` and "Still missing" line, then run it again with `--check` until all proofs pass.
- Do not delete or weaken a check to get a pass. If it cannot pass, show me why.

## 4. Security basics
Add those that apply to this stack, and nothing the product does not need:
- **API**: input validation on every route, security headers, a rate limit on login and OTP, CORS limited to named origins, a body size limit, errors that do not show stack traces.
- **Login**: passwords hashed with argon2 or bcrypt, short sessions, `HttpOnly`, `Secure` and `SameSite` cookies on the web, Keychain or Keystore on mobile.
- **Env**: read and check all variables in one file at startup, so a missing one stops the app with its name. Put every name in `.env.example`. No secret goes in a `NEXT_PUBLIC_`, `VITE_` or mobile variable.
- **Web**: security headers and a content security policy that the pages really work with.

Then run `security-reviewer` on what you added, and fix CRITICAL and HIGH findings.

## 5. Finish
- Write `docs/team/PROJECT.md` by following steps 2 and 3 of `../team-setup/SKILL.md`. Include the guard: hooks, commit message style, and the `guard` script.
- Start each app once and check that it answers.
- Make the first commit through the hooks: `chore: set up project`.

Report in under 12 lines: what runs and how to start it, the proof lines from the guard, what was NOT TESTED, and what only I can do:
- create the GitHub repo and push
- after the first push, protect `main` in the repo's Settings, and require the `checks` and `packages` jobs
- fill in `.env`

Never create a GitHub repo, push or deploy without my yes. If I came here from `/team-project` or gave you a feature to build, go on with it now.
