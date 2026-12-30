#!/usr/bin/env node
// Opens and closes Crew13 HQ.
//   node office.mjs start | stop | status | remove      add --no-open to keep the browser closed
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HOME, PORT, build, here } from './lib.mjs';

const url = `http://localhost:${PORT}`, settings = join(HOME, 'settings.json');
export const EVENTS = ['SessionStart', 'SessionEnd', 'UserPromptSubmit', 'PreToolUse', 'PostToolUse', 'PostToolUseFailure', 'PermissionRequest', 'SubagentStart', 'SubagentStop', 'Stop', 'StopFailure'];
const mine = h => typeof h?.command === 'string' && /crew13\/office\/hook\.mjs/.test(h.command.replaceAll('\\', '/'));

export function strip(s) {
  for (const ev of Object.keys(s.hooks ?? {})) {
    if (!Array.isArray(s.hooks[ev])) continue;
    s.hooks[ev] = s.hooks[ev].map(g => (Array.isArray(g?.hooks) ? { ...g, hooks: g.hooks.filter(h => !mine(h)) } : g)).filter(g => !Array.isArray(g?.hooks) || g.hooks.length);
    if (!s.hooks[ev].length) delete s.hooks[ev];
  }
  if (s.hooks && !Object.keys(s.hooks).length) delete s.hooks;
  return s;
}
export function addHooks(s, script = join(here, 'hook.mjs')) {
  strip(s); s.hooks ??= {};
  const command = `node "${script.replaceAll('\\', '/')}"`;
  for (const ev of EVENTS) (s.hooks[ev] ??= []).push({ hooks: [{ type: 'command', command, async: true, timeout: 20 }] });
  return s;
}
function edit(change) {
  let text = '{}';
  if (existsSync(settings)) text = readFileSync(settings, 'utf8').replace(/^\uFEFF/, '');
  let s; try { s = JSON.parse(text.trim() || '{}'); } catch { throw new Error(`${settings} is not valid JSON. Fix it first; nothing was changed.`); }
  const before = JSON.stringify(s); change(s);
  if (JSON.stringify(s) === before) return false;
  mkdirSync(HOME, { recursive: true });
  if (existsSync(settings)) copyFileSync(settings, `${settings}.crew13.bak`);
  writeFileSync(settings, JSON.stringify(s, null, 2) + '\n');
  return true;
}
const health = async () => { try { const h = await (await fetch(`${url.replace('localhost', '127.0.0.1')}/health`, { signal: AbortSignal.timeout(1000) })).json(); return h.app === 'crew13-office' ? h : null; } catch { return null; } };
const quit = async () => { if (!await health()) return false; await fetch(`http://127.0.0.1:${PORT}/quit`, { method: 'POST', headers: { 'x-crew13': '1' } }); return true; };

async function main(cmd) {
  if (cmd === 'start') {
    const added = edit(addHooks);
    console.log(added ? `Hooks added to ${settings}. Sessions that are already open may need a restart.` : 'Hooks were already in place.');
    let was = await health();
    if (was && was.version !== build()) { await quit(); for (let i = 0; i < 20 && was; i++) { await new Promise(r => setTimeout(r, 100)); was = await health(); } }
    if (!was) {
      spawn(process.execPath, [join(here, 'server.mjs')], { detached: true, stdio: 'ignore', windowsHide: true }).unref();
      let up = null; for (let i = 0; i < 30 && !up; i++) { await new Promise(r => setTimeout(r, 150)); up = await health(); }
      if (!up) throw new Error(`The office did not start. Port ${PORT} may be in use; try CREW13_PORT=1314 for both Claude Code and this command.`);
    }
    if (!process.argv.includes('--no-open')) {
      const [c, a] = process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : process.platform === 'darwin' ? ['open', [url]] : ['xdg-open', [url]];
      spawn(c, a, { detached: true, stdio: 'ignore' }).on('error', () => {}).unref();
    }
    console.log(`Crew13 HQ is open at ${url}`);
  } else if (cmd === 'stop') console.log(await quit() ? 'Crew13 HQ is closed. The hooks stay, and do nothing while it is closed.' : 'Crew13 HQ was not open.');
  else if (cmd === 'status') {
    let on = false; try { on = readFileSync(settings, 'utf8').includes('crew13/office/hook.mjs'); } catch { /* no settings yet */ }
    console.log(`Office: ${await health() ? `open at ${url}` : 'closed'}\nHooks: ${on ? 'on' : 'off'}`);
  } else if (cmd === 'remove') { await quit(); console.log(edit(strip) ? `Hooks removed from ${settings}.` : 'There were no hooks to remove.'); }
  else { console.error('Use: start, stop, status or remove'); process.exitCode = 1; }
}
if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) main(process.argv[2] ?? 'start').catch(e => { console.error(`✖ ${e.message}`); process.exitCode = 1; });
