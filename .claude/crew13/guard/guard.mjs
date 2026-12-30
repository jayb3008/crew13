#!/usr/bin/env node
// Crew13 guard: gives a project Husky hooks, secret scanning, commit rules and GitHub checks.
//   node guard.mjs [folder]           set it up, then prove that it works
//   node guard.mjs [folder] --check   only prove that it works
// It keeps every file you already have. It never commits or pushes.
import { spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const onlyCheck = args.includes('--check');
const start = resolve(args.find(a => !a.startsWith('--')) ?? '.');
const say = m => console.log(m);
const stop = m => { console.error(`✖ ${m}`); process.exit(1); };

const [maj, min] = process.versions.node.split('.').map(Number);
if (maj < 22 || (maj === 22 && min < 22) || maj === 23) stop(`Node.js ${process.versions.node} is too old for these tools. Install the current LTS from https://nodejs.org (22.22.1 or newer), then run this again.`);
if (spawnSync('git', ['--version']).status !== 0) stop('Git was not found. Install Git, then run this again.');
if (!existsSync(start)) stop(`Folder not found: ${start}`);

const gitTry = (a, cwd, extra = {}) => spawnSync('git', a, { cwd, encoding: 'utf8', ...extra });
let top = gitTry(['rev-parse', '--show-toplevel'], start);
if (top.status !== 0) {
  if (onlyCheck) stop('This folder is not a git repo yet.');
  if (realpathSync(start) === realpathSync(homedir())) stop('This is your home folder. Open the project folder first.');
  if (gitTry(['init', '-q', '-b', 'main'], start).status !== 0) stop('git init failed.');
  say('+ git repo created (branch main)');
  top = gitTry(['rev-parse', '--show-toplevel'], start);
}
const root = resolve(top.stdout.trim());
if (realpathSync(root) === realpathSync(homedir())) stop('Your home folder is a git repo, so this would guard the whole of it. Run "git init" in the project folder first.');
const at = (...p) => join(root, ...p);
const read = f => readFileSync(at(f), 'utf8');
const pkg = () => JSON.parse(read('package.json').replace(/^\uFEFF/, ''));
const savePkg = p => writeFileSync(at('package.json'), JSON.stringify(p, null, 2) + '\n');
const isNew = gitTry(['rev-parse', '-q', '--verify', 'HEAD'], root).status !== 0;

function add(file, text) {
  if (existsSync(at(file))) return say(`= kept yours: ${file}`);
  mkdirSync(dirname(at(file)), { recursive: true });
  writeFileSync(at(file), text); say(`+ ${file}`);
}
function addLines(file, lines, title) {
  const now = existsSync(at(file)) ? read(file) : '';
  const have = new Set(now.split(/\r?\n/).map(l => l.trim()));
  const miss = lines.filter(l => !have.has(l));
  if (!miss.length) return say(`= ${file} is complete`);
  appendFileSync(at(file), `${now && !now.endsWith('\n') ? '\n' : ''}${now ? '\n' : ''}# ${title}\n${miss.join('\n')}\n`);
  say(`+ ${file}: ${miss.length} lines`);
}

function setUp() {
  if (!existsSync(at('package.json'))) {
    savePkg({ name: root.split(/[\\/]/).pop().toLowerCase().replace(/[^a-z0-9._-]+/g, '-').replace(/^[._-]+/, '') || 'project', private: true });
    say('+ package.json (only holds the tools)');
  }
  const p0 = pkg();
  const pm = p0.packageManager?.split('@')[0] ?? (existsSync(at('pnpm-lock.yaml')) ? 'pnpm' : existsSync(at('yarn.lock')) ? 'yarn' : existsSync(at('bun.lock')) || existsSync(at('bun.lockb')) ? 'bun' : 'npm');
  const ws = !!p0.workspaces || existsSync(at('pnpm-workspace.yaml'));

  // Ignore node_modules and secrets before anything is installed or staged.
  addLines('.gitignore', ['node_modules/', 'coverage/', '.DS_Store', '.env', '.env.*', '!.env.example', '*.pem', '*.key', '*.p12', '*.pfx', '*.jks', '*.keystore', '!debug.keystore'], 'Added by Crew13 guard');

  const deps = { ...p0.dependencies, ...p0.devDependencies };
  const tools = ['husky@9', 'lint-staged@17', '@commitlint/cli@21', '@commitlint/config-conventional@21', 'secretlint@15']
    .filter(t => !deps[t.slice(0, t.lastIndexOf('@'))]);
  if (isNew && !deps.prettier) tools.push('prettier@3');
  if (tools.length) {
    const cmd = `${{ npm: 'npm install --save-dev --no-fund --no-audit', pnpm: `pnpm add -D${ws && existsSync(at('pnpm-workspace.yaml')) ? ' -w' : ''}`, yarn: `yarn add -D${ws && !existsSync(at('.yarnrc.yml')) ? ' -W' : ''}`, bun: 'bun add -d' }[pm]} ${tools.join(' ')}`;
    say(`> ${cmd}`);
    if (spawnSync(cmd, { cwd: root, shell: true, stdio: 'inherit' }).status !== 0) stop('The tools could not be installed. Nothing else was set up. Fix the error above and run this again.');
  }

  const p = pkg(); p.scripts ??= {};
  // Never fails an install: in Docker or a production install, husky is simply absent.
  const prep = `node -e "import('husky').then(h=>h.default()).catch(()=>{})"`;
  if (!p.scripts.prepare) p.scripts.prepare = prep;
  else if (!/husky/.test(p.scripts.prepare)) p.scripts.prepare += ` && ${prep}`;
  p.scripts.guard ??= 'node .husky/checks.mjs --all';
  if (existsSync(at('tsconfig.json')) && !p.scripts.typecheck && !p.scripts['type-check'])
    p.scripts.typecheck = /"references"\s*:/.test(read('tsconfig.json')) ? 'tsc -b' : 'tsc --noEmit';
  savePkg(p); say('+ package.json scripts');

  mkdirSync(at('.husky'), { recursive: true });
  copyFileSync(join(here, 'checks.mjs'), at('.husky/checks.mjs')); say('+ .husky/checks.mjs');
  for (const [hook, lines] of Object.entries({
    'pre-commit': ['node .husky/checks.mjs --staged', 'lint-staged'],
    'commit-msg': ['commitlint --edit "$1"'],
    'pre-push': ['node .husky/checks.mjs --all'],
  })) {
    const f = `.husky/${hook}`, now = existsSync(at(f)) ? read(f) : '';
    const miss = lines.filter(l => !now.includes(l.split(' --edit')[0]));
    if (miss.length) { writeFileSync(at(f), `${now}${now && !now.endsWith('\n') ? '\n' : ''}${miss.join('\n')}\n`); say(`+ ${f}`); }
    chmodSync(at(f), 0o755);
  }
  const own = p['lint-staged'] || readdirSync(root).some(f => /^(\.lintstagedrc|lint-staged\.config)/.test(f));
  if (own) say('= kept your lint-staged config');
  else add('lint-staged.config.mjs', `// Fixes only the files in your commit. ESLint and Prettier run when the project has them.
import { existsSync, readdirSync } from 'node:fs';

const eslint = existsSync('node_modules/eslint') && readdirSync('.').some(f => /^(eslint\\.config\\.|\\.eslintrc)/.test(f));
const prettier = existsSync('node_modules/prettier');
const list = files => files.map(f => JSON.stringify(f)).join(' ');

export default files => {
  const code = files.filter(f => /\\.[cm]?[jt]sx?$/.test(f));
  return [
    ...(eslint && code.length ? [\`eslint --fix \${list(code)}\`] : []),
    ...(prettier && files.length ? [\`prettier --write --ignore-unknown \${list(files)}\`] : []),
  ];
};
`);
  if (!p.commitlint && !readdirSync(root).some(f => /^(\.commitlintrc|commitlint\.config)/.test(f))) add('commitlint.config.mjs', `// Commit messages look like: feat: add UPI payment   (feat, fix, docs, refactor, test, chore, ci, build, perf, style, revert)
export default {
  extends: ['@commitlint/config-conventional'],
  rules: { 'subject-case': [0], 'body-max-line-length': [0], 'footer-max-line-length': [0] },
};
`);
  add('.secretlintrc.json', '{\n  "rules": [{ "id": "@secretlint/secretlint-rule-preset-recommend" }]\n}\n');
  add('.secretlintignore', '**/package-lock.json\n**/pnpm-lock.yaml\n**/yarn.lock\n**/*.{png,jpg,jpeg,gif,webp,ico,pdf,woff,woff2,ttf,mp3,mp4,zip,jar}\n');
  add('.editorconfig', 'root = true\n\n[*]\ncharset = utf-8\nend_of_line = lf\nindent_style = space\nindent_size = 2\ninsert_final_newline = true\ntrim_trailing_whitespace = true\n');
  if (isNew) add('.gitattributes', '* text=auto eol=lf\n*.bat text eol=crlf\n*.cmd text eol=crlf\n');
  if (isNew) add('.prettierignore', '.husky\npackage-lock.json\npnpm-lock.yaml\nyarn.lock\ndist\nbuild\n.next\ncoverage\nios\nandroid\n');
  add('.env.example', '# Names only, never real values. Copy this file to .env on your computer.\n');
  add('SECURITY.md', '# Security\n\nPlease do not report a security problem in a public issue. On GitHub, open this repository\'s **Security** tab and choose **Report a vulnerability**, or write to the owner directly.\n');

  add('.github/workflows/checks.yml', `name: Checks
on:
  push:
    branches: [main, master]
  pull_request:
  schedule:
    - cron: '23 3 * * 1'
permissions:
  contents: read
concurrency:
  group: checks-\${{ github.ref }}
  cancel-in-progress: true
jobs:
  checks:
    runs-on: ubuntu-latest
    timeout-minutes: 30
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7
        with:
          node-version: 24
${pm === 'pnpm' || pm === 'yarn' ? '      - run: npm install -g corepack && corepack enable\n' : pm === 'bun' ? '      - run: npm install -g bun\n' : ''}      - run: node .husky/checks.mjs --install
      - run: node .husky/checks.mjs --secrets
      - run: node .husky/checks.mjs --ci
  packages:
    runs-on: ubuntu-latest
    timeout-minutes: 10
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7
        with:
          persist-credentials: false
      - uses: actions/setup-node@8fccf151e3ba8038c300f83b40c8fd1e94f9c5ce # v7
        with:
          node-version: 24
${pm === 'pnpm' ? '      - run: npm install -g corepack && corepack enable\n' : ''}      - run: node .husky/checks.mjs --audit
  code-scan:
    # Free on public repos only. Private repos need GitHub Code Security, so it is skipped there.
    if: github.event.repository.visibility == 'public'
    runs-on: ubuntu-latest
    timeout-minutes: 30
    permissions:
      contents: read
      security-events: write
    steps:
      - uses: actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7
        with:
          persist-credentials: false
      - uses: github/codeql-action/init@536ab0cf61cdc964bbc218ac93b5274e7c297b2c # v4
        with:
          languages: javascript-typescript
      - uses: github/codeql-action/analyze@536ab0cf61cdc964bbc218ac93b5274e7c297b2c # v4
`);
  const locks = gapsScan().map(d => d.dir).filter(d => d === '.' || ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'].some(l => existsSync(at(d, l))));
  add('.github/dependabot.yml', `version: 2
updates:
${locks.map(d => `  - package-ecosystem: npm
    directory: ${JSON.stringify(d === '.' ? '/' : `/${d}`)}
    schedule:
      interval: weekly
    cooldown:
      default-days: 7
    groups:
      minor-and-patch:
        update-types: [minor, patch]
`).join('')}  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: weekly
    cooldown:
      default-days: 7
`);

  // Claude Code: agents may not open env files, skip the hooks or force-push in this project.
  const sf = '.claude/settings.json';
  let s = {}, ok = true;
  if (existsSync(at(sf))) try { s = JSON.parse(read(sf)); } catch { ok = false; say(`! ${sf} is not valid JSON, so it was left alone`); }
  if (ok) {
    s.permissions ??= {}; s.permissions.deny ??= [];
    const rules = ['.env', '.env.local', '.env.*.local', '.env.development', '.env.production'].map(f => `Read(**/${f})`)
      .concat('Bash(git commit --no-verify*)', 'Bash(git commit * --no-verify*)', 'Bash(git push --no-verify*)', 'Bash(git push * --no-verify*)', 'Bash(git push --force*)', 'Bash(git push * --force*)');
    const miss = rules.filter(r => !s.permissions.deny.includes(r));
    if (miss.length) { s.permissions.deny.push(...miss); mkdirSync(at('.claude'), { recursive: true }); writeFileSync(at(sf), JSON.stringify(s, null, 2) + '\n'); say(`+ ${sf}: ${miss.length} safety rules`); }
  }
  if (spawnSync(pm === 'npm' ? 'npm run prepare --silent' : `${pm} run prepare`, { cwd: root, shell: true, stdio: 'ignore' }).status !== 0) say('! The prepare script failed, so the hooks may be off. See the proof below.');
}

function gapsScan(dir = root, depth = 0) {
  const out = [];
  if (existsSync(join(dir, 'package.json'))) out.push({ dir: relative(root, dir).replaceAll('\\', '/') || '.', path: dir });
  if (depth < 3) for (const e of readdirSync(dir, { withFileTypes: true }))
    if (e.isDirectory() && !/^(\.|node_modules$|ios$|android$|dist$|build$|out$|coverage$|vendor$|Pods$)/.test(e.name)) out.push(...gapsScan(join(dir, e.name), depth + 1));
  return out;
}

// Every line below is a real run, made on a throwaway git index. Your own staged files are not touched.
function prove() {
  const rows = [];
  const row = (name, ok, note = '') => rows.push([ok, name, note]);
  if (!existsSync(at('.husky/checks.mjs'))) stop('This project has no Crew13 guard yet. Run this without --check.');
  const hp = gitTry(['config', 'core.hooksPath'], root).stdout.trim();
  row('Git runs the Husky hooks', /^\.husky\/_\/?$/.test(hp) && existsSync(at('.husky/_/h')), hp || 'hooks path is not set');

  const mod = (name, input, extra = []) => {
    const d = at('node_modules', ...name.split('/'));
    if (!existsSync(d)) return { status: -1 };
    const b = JSON.parse(readFileSync(join(d, 'package.json'), 'utf8')).bin;
    return spawnSync(process.execPath, [join(d, typeof b === 'string' ? b : Object.values(b)[0]), ...extra], { cwd: root, input, encoding: 'utf8' });
  };
  row('A bad commit message is refused', mod('@commitlint/cli', 'updated some stuff\n').status === 1);
  row('A good commit message is accepted', mod('@commitlint/cli', 'feat: add login page\n').status === 0);

  const tmp = mkdtempSync(join(tmpdir(), 'crew13-index-'));
  const env = { ...process.env, GIT_INDEX_FILE: join(tmp, 'index') };
  const staged = files => {
    gitTry(isNew ? ['read-tree', '--empty'] : ['read-tree', 'HEAD'], root, { env });
    for (const [f, text] of Object.entries(files)) {
      const sha = gitTry(['hash-object', '-w', '--stdin'], root, { env, input: text }).stdout.trim();
      gitTry(['update-index', '--add', '--cacheinfo', `100644,${sha},${f}`], root, { env });
    }
    const r = spawnSync(process.execPath, [at('.husky/checks.mjs'), '--staged'], { cwd: root, env, encoding: 'utf8' });
    return { status: r.status, text: r.stdout + r.stderr };
  };
  try {
    const fake = 'ghp_' + 'wWPw5k4aXcaT4fNP0UcnZwJUVFk6LO0pINUx';
    const a = staged({ 'crew13-proof.txt': `token=${fake}\n` });
    row('A secret in the code is stopped', a.status === 1 && /secret was found/.test(a.text), a.status === 1 ? '' : a.text.trim().slice(-200));
    const b = staged({ 'crew13-proof/.env': 'A=1\n' });
    row('An .env file is stopped', b.status === 1 && /env files stay/.test(b.text));
    const c = staged({ 'crew13-proof.txt': 'hello\n' });
    row('A clean commit goes through', c.status === 0, c.status === 0 ? '' : c.text.trim().slice(-200));
  } finally { rmSync(tmp, { recursive: true, force: true }); }

  const all = spawnSync(process.execPath, [at('.husky/checks.mjs'), '--all'], { cwd: root, encoding: 'utf8', maxBuffer: 1 << 28 });
  const none = /nothing was checked/.test(all.stdout);
  row(none ? 'Add lint and test scripts: there is nothing to run yet' : 'Lint, type-check and tests pass', all.status === 0 && !none, none ? 'todo' : all.status === 0 ? '' : (all.stdout + all.stderr).trim().split('\n').slice(-12).join('\n    '));

  say('\nProof');
  for (const [ok, name, note] of rows) if (note === 'todo') say(`  TODO  ${name}`); else say(`  ${ok ? 'PASS' : 'FAIL'}  ${name}${note && !(ok && name.startsWith('Git')) ? `\n    ${note}` : ''}`);
  const gaps = gapsScan().flatMap(({ dir, path }) => {
    const p = JSON.parse(readFileSync(join(path, 'package.json'), 'utf8').replace(/^\uFEFF/, '')), s = p.scripts ?? {};
    const code = Object.keys({ ...p.dependencies }).length || s.dev || s.start || s.build;
    const topS = pkg().scripts ?? {}, covered = n => dir !== '.' && (pkg().workspaces || existsSync(at('pnpm-workspace.yaml'))) && topS[n];
    return code ? ['lint', 'test'].filter(n => (!s[n] || /no test specified/.test(s[n])) && !covered(n)).map(n => `${dir}: no "${n}" script`) : [];
  });
  if (gaps.length) say(`\nStill missing\n  ${gaps.join('\n  ')}`);
  const bad = rows.filter(r => !r[0]).length;
  say(bad ? `\n${rows.length - bad} of ${rows.length} proofs passed.` : `\nAll ${rows.length} proofs passed.`);
  process.exitCode = bad ? 1 : 0;
}

if (!onlyCheck) setUp();
prove();
