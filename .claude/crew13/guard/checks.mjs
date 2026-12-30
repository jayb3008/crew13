// Project checks by Crew13. The git hooks and GitHub Actions both run this file.
//   node .husky/checks.mjs --staged    secrets, env files, keys and huge files in this commit
//   node .husky/checks.mjs --all       lint, type-check and test, in every package
//   node .husky/checks.mjs --ci        the same, plus build
//   node .husky/checks.mjs --secrets   secret scan of every tracked file
//   node .husky/checks.mjs --install   clean install from every lockfile
//   node .husky/checks.mjs --audit     known high-risk holes in production packages
// To allow a blocked file on purpose, add its path to "crewGuard": { "allow": [] } in package.json.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2] ?? '--all';
const json = f => JSON.parse(readFileSync(f, 'utf8'));
const stop = m => { console.error(`\n✖ ${m}`); process.exit(1); };
const git = (args, input) => {
  const r = spawnSync('git', args, { cwd: root, input, maxBuffer: 1 << 28 });
  if (r.status !== 0) stop(`git ${args[0]} failed: ${r.stderr}`);
  return r.stdout;
};
const names = b => b.toString('utf8').split('\0').filter(Boolean);
const allowed = json(join(root, 'package.json')).crewGuard?.allow ?? [];

const LOCKS = { 'package-lock.json': 'npm', 'pnpm-lock.yaml': 'pnpm', 'yarn.lock': 'yarn', 'bun.lock': 'bun', 'bun.lockb': 'bun' };
const managerIn = dir => Object.entries(LOCKS).find(([f]) => existsSync(join(dir, f)))?.[1];
const SKIP = new Set(['node_modules', 'ios', 'android', 'dist', 'build', 'out', 'coverage', 'vendor', 'Pods']);

function packages(dir = root, depth = 0) {
  const found = existsSync(join(dir, 'package.json')) ? [dir] : [];
  if (depth < 3) for (const e of readdirSync(dir, { withFileTypes: true }))
    if (e.isDirectory() && !SKIP.has(e.name) && !e.name.startsWith('.')) found.push(...packages(join(dir, e.name), depth + 1));
  return found;
}
const label = dir => relative(root, dir) || '.';
const isWorkspace = () => !!json(join(root, 'package.json')).workspaces || existsSync(join(root, 'pnpm-workspace.yaml'));
function run(cmd, dir) {
  console.log(`\n▶ ${cmd}  (${label(dir)})`);
  return spawnSync(cmd, { cwd: dir, shell: true, stdio: 'inherit', env: { ...process.env, CI: 'true' } }).status === 0;
}

function scan(files) {
  if (!files.length) return;
  const bin = join(root, 'node_modules', 'secretlint');
  if (!existsSync(bin)) stop('The secret scanner is not installed. Run your package install, then try again.');
  const tmp = mkdtempSync(join(tmpdir(), 'crew13-'));
  let status = 1;
  try {
    // Scan what git will store, not what happens to be on the disk.
    git(['checkout-index', '-z', '--stdin', '-f', `--prefix=${tmp.replaceAll('\\', '/')}/`], files.join('\0') + '\0');
    const ignore = join(root, '.secretlintignore');
    const r = spawnSync(process.execPath, [join(bin, json(join(bin, 'package.json')).bin), '**/*', '--no-gitignore',
      '--secretlintrc', join(root, '.secretlintrc.json'), ...(existsSync(ignore) ? ['--secretlintignore', ignore] : [])],
    { cwd: tmp, encoding: 'utf8', env: { ...process.env, NODE_PATH: join(root, 'node_modules') } });
    status = r.status;
    if (status !== 0) console.error((r.stdout + r.stderr).replaceAll(tmp, ''));
  } finally { rmSync(tmp, { recursive: true, force: true }); }
  if (status === 1) stop('A secret was found. Take it out, keep it in .env, and replace the key if it was ever pushed.');
  if (status !== 0) stop('The secret scan could not run, so nothing was let through.');
}

function forbidden(files) {
  const bad = [];
  for (const f of files) {
    if (allowed.includes(f)) continue;
    const n = basename(f).toLowerCase();
    if (/^\.env(\..+)?$/.test(n) && !/\.(example|sample|template)$/.test(n)) bad.push(`${f}: env files stay on your computer. Put the names in .env.example`);
    else if ((/\.(pem|key|p12|pfx|jks|keystore)$/.test(n) || /^id_(rsa|ed25519|ecdsa)$/.test(n)) && n !== 'debug.keystore') bad.push(`${f}: looks like a private key or signing key`);
  }
  return bad;
}

if (mode === '--staged') {
  const files = names(git(['diff', '--cached', '--name-only', '--diff-filter=ACMR', '-z']));
  const bad = forbidden(files);
  const big = files.length ? names(git(['ls-files', '-s', '-z', '--', ...files.slice(0, 500).map(f => `:(literal)${f}`)])) : [];
  for (const line of big) {
    const [meta, file] = line.split('\t'); const [kind, sha] = meta.split(' ');
    if (kind === '160000' || allowed.includes(file)) continue;
    const size = +git(['cat-file', '-s', sha]);
    if (size > 10 * 1024 * 1024) bad.push(`${file}: ${(size / 1048576).toFixed(0)} MB. Keep files over 10 MB out of git`);
  }
  if (bad.length) stop(`This commit was stopped:\n  ${bad.join('\n  ')}`);
  scan(files);
} else if (mode === '--secrets') {
  const files = names(git(['ls-files', '-z']));
  const bad = forbidden(files);
  if (bad.length) stop(`These files should not be in git:\n  ${bad.join('\n  ')}`);
  scan(files);
  console.log(`✔ No secrets in ${files.length} files`);
} else if (mode === '--install') {
  for (const dir of packages()) {
    const pm = managerIn(dir);
    if (!pm) { if (dir === root || !isWorkspace()) stop(`${label(dir)} has no lockfile. Install its packages and commit the lockfile.`); continue; }
    const cmd = { npm: 'npm ci', pnpm: 'pnpm install --frozen-lockfile', yarn: existsSync(join(dir, '.yarnrc.yml')) ? 'yarn install --immutable' : 'yarn install --frozen-lockfile', bun: 'bun install --frozen-lockfile' }[pm];
    if (!run(cmd, dir)) stop(`${cmd} failed in ${label(dir)}`);
  }
} else if (mode === '--audit') {
  const failed = [];
  for (const dir of packages()) {
    const pm = managerIn(dir);
    if (!pm) continue;
    if (pm === 'npm') { if (!run('npm audit --omit=dev --audit-level=high', dir)) failed.push(label(dir)); }
    else if (pm === 'pnpm') { if (!run('pnpm audit --prod --audit-level high', dir)) failed.push(label(dir)); }
    else console.log(`! ${label(dir)} uses ${pm}. Its packages were NOT checked; run its own audit command.`);
  }
  if (failed.length) stop(`High-risk packages in: ${failed.join(', ')}`);
} else if (mode === '--all' || mode === '--ci') {
  const steps = [['lint'], ['typecheck', 'type-check'], ['test'], ...(mode === '--ci' ? [['build']] : [])];
  const top = json(join(root, 'package.json')).scripts ?? {};
  let ran = 0;
  for (const dir of packages()) {
    const scripts = json(join(dir, 'package.json')).scripts ?? {};
    for (const options of steps) {
      const name = options.find(n => scripts[n]);
      if (!name || /no test specified/.test(scripts[name])) continue;
      if (dir !== root && isWorkspace() && options.some(n => top[n])) continue; // the root script covers it
      const near = [dir, root].map(managerIn).find(Boolean) ?? 'npm';
      ran++;
      if (!run(`${near} run ${name}`, dir)) stop(`${name} failed in ${label(dir)}. Fix it, then try again.`);
    }
  }
  console.log(ran ? `\n✔ ${ran} checks passed` : '! No lint, type-check or test scripts exist yet, so nothing was checked.');
} else stop(`Unknown option: ${mode}`);
