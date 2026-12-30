// Real installs, real commits, real pushes. Needs the npm registry.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const guard = resolve(dirname(fileURLToPath(import.meta.url)), '../.claude/crew13/guard/guard.mjs');
const base = mkdtempSync(join(tmpdir(), 'guard test ')); // the space is on purpose
const dir = join(base, 'shop app');
after(() => rmSync(base, { recursive: true, force: true, maxRetries: 5 }));
const env = { ...process.env, GIT_AUTHOR_NAME: 'T', GIT_AUTHOR_EMAIL: 't@example.com', GIT_COMMITTER_NAME: 'T', GIT_COMMITTER_EMAIL: 't@example.com' };
delete env.CI;
const run = (cmd, args) => { const r = spawnSync(cmd, args, { cwd: dir, env, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
const git = (...a) => run('git', a);
const put = (f, t) => { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), t); };
const commit = m => { git('add', '-A', '-f', '--', '.', ':!node_modules', ':!*/node_modules'); return git('commit', '-m', m); };

test('a new project: set up, then real commits and pushes', { timeout: 600000 }, async t => {
  put('package.json', JSON.stringify({ name: 'shop', private: true, scripts: { lint: 'node -e 0', test: 'node test.js', start: 'node .' } }));
  put('test.js', 'process.exit(require("fs").existsSync("broken")?1:0)\n');
  put('server/package.json', JSON.stringify({ name: 'server', private: true, scripts: { test: 'node -e "require(\'fs\').writeFileSync(\'ran\',\'1\')"' } }));
  put('.gitignore', 'mine\nran\n');
  put('SECURITY.md', 'my own text');
  put('.claude/settings.json', JSON.stringify({ model: 'sonnet', permissions: { deny: ['WebFetch'], allow: ['Read'] } }));
  const r = run(process.execPath, [guard, '.']);
  assert.equal(r.code, 0, r.out);
  assert.match(r.out, /All 7 proofs passed/);

  await t.test('keeps what was there', () => {
    assert.equal(readFileSync(join(dir, 'SECURITY.md'), 'utf8'), 'my own text');
    assert.match(readFileSync(join(dir, '.gitignore'), 'utf8'), /^mine\n/);
    const s = JSON.parse(readFileSync(join(dir, '.claude/settings.json'), 'utf8'));
    assert.equal(s.model, 'sonnet'); assert.deepEqual(s.permissions.allow, ['Read']);
    assert.ok(s.permissions.deny.includes('WebFetch') && s.permissions.deny.includes('Read(**/.env)'));
  });
  await t.test('good first commit', () => { const c = commit('chore: set up project'); assert.equal(c.code, 0, c.out); });
  await t.test('bad message is refused', () => { put('a.js', 'a'); assert.notEqual(commit('changed things').code, 0); });
  await t.test('Prettier formats the commit', () => {
    put('a.js', 'const a   =  1'); const c = commit('feat: add a'); assert.equal(c.code, 0, c.out);
    assert.equal(readFileSync(join(dir, 'a.js'), 'utf8'), 'const a = 1;\n');
  });
  await t.test('odd file names work', () => { put('app/(shop)/[id]/page $1.js', 'let x=1'); const c = commit('feat: add page'); assert.equal(c.code, 0, c.out); });
  await t.test('a staged secret is refused, even after it is removed from the disk', () => {
    put('b.js', `const t = "${'ghp_' + 'wWPw5k4aXcaT4fNP0UcnZwJUVFk6LO0pINUx'}"`); git('add', 'b.js'); put('b.js', 'const t = 1;\n');
    const c = git('commit', '-m', 'feat: add b'); assert.notEqual(c.code, 0); assert.match(c.out, /secret was found/);
    git('rm', '-q', '--cached', '-f', 'b.js');
  });
  await t.test('env files and keys are refused, .env.example is not', () => {
    for (const f of ['.env', 'server/.env.local', 'release.keystore']) {
      put(f, 'A=1'); git('add', '-f', f);
      const c = git('commit', '-m', 'feat: add file'); assert.notEqual(c.code, 0, f); assert.match(c.out, /was stopped/);
      git('rm', '-q', '--cached', '-f', f); rmSync(join(dir, f));
    }
    put('.env.example', 'API_URL=\n'); const c = commit('docs: add env names'); assert.equal(c.code, 0, c.out);
  });
  await t.test('push runs the tests of every package', () => {
    spawnSync('git', ['init', '-q', '--bare', join(base, 'remote.git')]); git('remote', 'add', 'origin', join(base, 'remote.git'));
    rmSync(join(dir, 'server/ran'), { force: true }); put('broken', '');
    const bad = git('push', '-u', 'origin', 'main'); assert.notEqual(bad.code, 0); assert.match(bad.out, /test failed/);
    rmSync(join(dir, 'broken'));
    const ok = git('push', '-u', 'origin', 'main'); assert.equal(ok.code, 0, ok.out); assert.ok(existsSync(join(dir, 'server/ran')));
  });
  await t.test('CI steps: secret scan of all files', () => { const c = run(process.execPath, ['.husky/checks.mjs', '--secrets']); assert.equal(c.code, 0, c.out); });
  await t.test('CI finds a secret that skipped the hook', () => {
    put('c.js', `k="${'ghp_' + 'wWPw5k4aXcaT4fNP0UcnZwJUVFk6LO0pINUx'}"`); git('add', 'c.js'); git('commit', '--no-verify', '-m', 'x');
    assert.equal(run(process.execPath, ['.husky/checks.mjs', '--secrets']).code, 1); git('reset', '-q', '--hard', 'HEAD~1');
  });
  await t.test('a second run changes nothing', () => {
    const r2 = run(process.execPath, [guard, '.']); assert.equal(r2.code, 0, r2.out);
    assert.equal(git('status', '--porcelain').out, '');
  });
});
