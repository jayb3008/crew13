import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..'), src = join(repo, '.claude/crew13/office');
const home = mkdtempSync(join(tmpdir(), 'office test '));
// Install to a folder with the real layout and a space in its name.
const office = join(home, '.claude/crew13/office');
const PORT = 21313, cfg = join(home, 'cfg');
const env = { ...process.env, CREW13_PORT: String(PORT), CREW13_BROWSER: 'none', CLAUDE_CONFIG_DIR: cfg };
const cli = (...a) => { const r = spawnSync(process.execPath, [join(office, 'office.mjs'), ...a], { env, encoding: 'utf8' }); return { code: r.status, out: r.stdout + r.stderr }; };
const settings = () => JSON.parse(readFileSync(join(cfg, 'settings.json'), 'utf8'));
const call = (path, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => {
  const q = request({ host: '127.0.0.1', port: PORT, path, method, headers }, r => { let t = ''; r.on('data', c => (t += c)); r.on('end', () => ok({ code: r.statusCode, body: t, headers: r.headers })); });
  q.on('error', no); q.end(body);
});
const state = () => new Promise((ok, no) => { const q = request({ host: '127.0.0.1', port: PORT, path: '/stream' }, r => { let t = ''; r.on('data', c => { t += c; const m = /data: (.*)\n\n/.exec(t); if (m) { q.destroy(); ok(JSON.parse(m[1])); } }); }); q.on('error', no); q.end(); });
// Runs the command from settings.json through a shell, as Claude Code does.
const fire = (hook_event_name, more = {}) => {
  const cmd = settings().hooks[hook_event_name].flatMap(g => g.hooks).find(h => h.command.includes('hook.mjs')).command;
  const r = spawnSync(cmd, { shell: true, env, encoding: 'utf8', input: JSON.stringify({ session_id: 's1', transcript_path: join(home, 't.jsonl'), cwd: '/work/tyre-shop', hook_event_name, ...more }) });
  assert.equal(r.status, 0); assert.equal(r.stdout + r.stderr, '');
};
const sub = { agent_id: 'a1', agent_type: 'backend-dev' };

before(() => {
  mkdirSync(office, { recursive: true }); for (const f of readdirSync(src)) writeFileSync(join(office, f), readFileSync(join(src, f)));
  mkdirSync(cfg); writeFileSync(join(cfg, 'settings.json'), JSON.stringify({ model: 'sonnet', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo mine' }] }] } }));
});
after(() => { cli('stop'); rmSync(home, { recursive: true, force: true, maxRetries: 5 }); });

test('start adds hooks once, keeps yours and saves a backup', () => {
  const a = cli('start', '--no-open'); assert.equal(a.code, 0, a.out);
  cli('start', '--no-open');
  const s = settings(); assert.equal(s.model, 'sonnet'); assert.equal(s.hooks.Stop.length, 2); assert.equal(s.hooks.Stop[0].hooks[0].command, 'echo mine');
  for (const ev of Object.values(s.hooks)) assert.equal(ev.filter(g => /hook\.mjs/.test(g.hooks[0].command)).length, 1);
  assert.ok(s.hooks.PreToolUse[0].hooks[0].async); assert.ok(existsSync(join(cfg, 'settings.json.crew13.bak')));
});

test('a full job, from prompt to bill', async () => {
  fire('SessionStart', { source: 'startup' });
  fire('UserPromptSubmit', { prompt: 'my password is hunter2' });
  fire('PreToolUse', { tool_name: 'Agent', tool_input: { subagent_type: 'backend-dev', description: 'Payment API', prompt: 'secret brief', model: 'opus' } });
  fire('SubagentStart', sub);
  fire('PreToolUse', { ...sub, tool_name: 'Bash', tool_input: { command: 'curl -H "Authorization: Bearer abc123" x', description: 'call' } });
  let v = await state();
  assert.deepEqual([v.sessions[0].project, v.sessions[0].text], ['tyre-shop', 'Calling backend-dev']);
  assert.deepEqual([v.agents[0].type, v.agents[0].job, v.agents[0].model, v.agents[0].text], ['backend-dev', 'Payment API', 'opus', 'Running a command']);
  assert.doesNotMatch(JSON.stringify(v), /hunter2|abc123|secret brief/);

  fire('PermissionRequest', { ...sub, tool_name: 'Bash', tool_input: { command: 'npm install x' } });
  assert.equal((await state()).agents[0].ask, 'needs your OK: installing packages');
  fire('PostToolUse', { ...sub, tool_name: 'Bash', tool_input: {}, tool_response: {} });
  assert.equal((await state()).agents[0].ask, '');

  const now = new Date().toISOString(), line = (id, model, usage, more = {}) => JSON.stringify({ type: 'assistant', timestamp: now, message: { id, model, usage }, ...more });
  const u = { input_tokens: 1e6, output_tokens: 1e6, cache_creation_input_tokens: 0, cache_read_input_tokens: 0 };
  writeFileSync(join(home, 'a1.jsonl'), [line('m1', 'claude-opus-5-6', { ...u, output_tokens: 1 }), line('m1', 'claude-opus-5-6', u), 'not json "usage"',
    JSON.stringify({ type: 'assistant', timestamp: '2020-01-01T00:00:00Z', message: { id: 'old', model: 'claude-opus-5-6', usage: u } })].join('\n'));
  fire('SubagentStop', { ...sub, agent_transcript_path: join(home, 'a1.jsonl') });
  fire('SubagentStop', { ...sub, agent_transcript_path: join(home, 'a1.jsonl') }); // a repeat must not double the bill
  writeFileSync(join(home, 't.jsonl'), [line('l1', 'claude-haiku-5-5', { input_tokens: 10, output_tokens: 1e6, cache_creation_input_tokens: 1e6, cache_creation: { ephemeral_1h_input_tokens: 1e6 }, cache_read_input_tokens: 0 }), line('x', 'claude-opus-5-6', u, { isSidechain: true }), line('q', 'some-new-model', { input_tokens: 5 })].join('\n'));
  fire('Stop');
  v = await state();
  assert.equal(v.agents.length, 0); assert.equal(v.sessions[0].state, 'idle');
  const by = Object.fromEntries(v.pay.rows.map(r => [r.type, r]));
  assert.equal(by['backend-dev'].usd, 24); assert.equal(by['backend-dev'].runs, 1);
  assert.ok(Math.abs(by.lead.usd - (2.5 + 1 + 10 * 0.5 / 1e6)) < 1e-9, String(by.lead.usd)); assert.equal(by.lead.unpriced, 5);
  assert.ok(readFileSync(join(cfg, 'crew13/office-data.json'), 'utf8').includes('backend-dev'));
  fire('SessionEnd', { reason: 'other' }); assert.equal((await state()).sessions.length, 0);
});

test('the bill survives a restart', async () => {
  cli('stop'); await new Promise(r => setTimeout(r, 300)); cli('start', '--no-open');
  assert.equal((await state()).pay.rows.find(r => r.type === 'backend-dev').usd, 24);
});

test('other websites and computers are kept out', async () => {
  const ev = JSON.stringify({ kind: 'prompt', session: 'evil', project: 'evil' }), ok = { 'x-crew13': '1', 'content-type': 'application/json' };
  assert.equal((await call('/', { headers: { host: 'evil.com' } })).code, 403);
  assert.equal((await call('/stream', { headers: { host: `evil.com:${PORT}` } })).code, 403);
  assert.equal((await call('/stream', { headers: { origin: 'https://evil.com' } })).code, 403);
  assert.equal((await call('/event', { method: 'POST', body: ev, headers: { ...ok, origin: 'https://evil.com' } })).code, 403);
  assert.equal((await call('/event', { method: 'POST', body: ev })).code, 404);
  assert.equal((await call('/quit', { method: 'POST' })).code, 404);
  assert.equal((await call('/event', { method: 'POST', body: '{bad', headers: ok })).code, 400);
  assert.equal((await call('/event', { method: 'POST', body: 'null', headers: ok })).code, 400);
  assert.equal((await call('/../lib.mjs')).code, 404);
  const p = await call('/'); assert.equal(p.code, 200); assert.match(p.headers['content-security-policy'], /default-src 'none'/);
  assert.equal((await state()).sessions.length, 0);
});

test('the page and its scripts are served, and nothing else', async () => {
  for (const f of ['app', 'team', 'hq3d', 'flat', 'three']) { const r = await call(`/${f}.js`); assert.equal(r.code, 200, f); assert.match(r.headers['content-type'], /javascript/); }
  for (const f of ['/server.mjs', '/prices.json', '/index.html/..', '/three.js/']) assert.equal((await call(f)).code, 404, f);
});

test('an office from before an update is replaced', async () => {
  const old = JSON.parse((await call('/health')).body).version; writeFileSync(join(office, 'new.txt'), 'x'); cli('start', '--no-open');
  assert.notEqual(JSON.parse((await call('/health')).body).version, old);
});

test('crew work opens the office by itself, in one tab', async () => {
  delete env.CI; const health = async () => { try { return JSON.parse((await call('/health')).body); } catch { return null; } }, rest = () => new Promise(r => setTimeout(r, 300));
  cli('stop'); await rest();
  for (const prompt of ['hello', 'please run /crew', '/crew-office stop', '/crewx']) { fire('UserPromptSubmit', { prompt }); assert.equal(await health(), null, prompt); }
  fire('UserPromptSubmit', { prompt: '/crew add export' });
  assert.equal((await health()).opened, 1); assert.equal((await state()).sessions[0].text, 'Reading your message');
  fire('UserPromptSubmit', { prompt: '/team-fix login' }); assert.equal((await health()).opened, 1);
  cli('stop'); await rest(); cli('auto', 'off'); fire('UserPromptSubmit', { prompt: '/crew x' }); assert.equal(await health(), null);
  cli('auto', 'on'); fire('UserPromptSubmit', { prompt: '/crew x' }); assert.equal((await health()).opened, 1);
});

test('a closed office costs the hooks nothing, and remove takes them out', async () => {
  cli('stop'); await new Promise(r => setTimeout(r, 300));
  fire('PreToolUse', { tool_name: 'Read', tool_input: { file_path: 'a' } });
  assert.match(cli('remove').out, /Hooks removed/);
  assert.deepEqual(settings(), { model: 'sonnet', hooks: { Stop: [{ hooks: [{ type: 'command', command: 'echo mine' }] }] } });
});

test('broken settings are left alone', () => {
  writeFileSync(join(cfg, 'settings.json'), '{ // comment\n}'); const r = cli('start', '--no-open');
  assert.equal(r.code, 1); assert.match(r.out, /not valid JSON/); assert.equal(readFileSync(join(cfg, 'settings.json'), 'utf8'), '{ // comment\n}');
});

test('the page knows every agent, and the website has the same files', () => {
  const page = readFileSync(join(src, 'team.js'), 'utf8');
  for (const f of readdirSync(join(repo, '.claude/agents'))) assert.match(page, new RegExp(`['\\s{]${f.replace('.md', '')}'?: \\[\\d+,`), f);
  for (const f of ['index.html', 'app.js', 'team.js', 'hq3d.js', 'flat.js', 'three.js']) assert.ok(readFileSync(join(repo, 'docs/office', f)).equals(readFileSync(join(src, f))), `${f}: run node tests/sync-site.mjs`);
  const site = readFileSync(join(repo, 'docs/index.html'), 'utf8'), i = site.indexOf('id="data">') + 10;
  for (const { path, text } of JSON.parse(site.slice(i, site.indexOf('</script>', i)))) assert.equal(text, readFileSync(join(repo, path), 'utf8'), `${path}: run node tests/sync-site.mjs`);
});
