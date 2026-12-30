// Shared by the hook and the server. No packages, only Node.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = dirname(fileURLToPath(import.meta.url));
export const PORT = +(process.env.CREW13_PORT || 1313);
export const HOME = process.env.CLAUDE_CONFIG_DIR || join(homedir(), '.claude');
export const DATA = join(HOME, 'crew13', 'office-data.json');
export const AUTO_OFF = `${DATA}.auto-off`; // this file exists when you turned automatic opening off
// A message that starts crew work, such as "/crew add export". /crew-office itself is not one.
export const isCrewWork = p => /^\s*\/(crew|crew-new|crew-design|team-(build|project|fix|review|setup)|landing-page)(?=\s|$)/.test(String(p ?? ''));
export const day = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
// Changes when Crew13 is updated, so that an office that is still open from before gets replaced.
export const build = () => readdirSync(here).sort().map(f => { const s = statSync(join(here, f)); return `${f}:${s.size}:${Math.round(s.mtimeMs)}`; }).join('|');
const cut = (s, n) => { s = String(s ?? '').replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
const file = p => cut(basename(String(p ?? '').replaceAll('\\', '/')), 34);

// What an agent is doing, in a few words. Commands and file contents are never sent, because they can hold secrets.
export function doing(tool = '', i = {}) {
  if (/^(Edit|MultiEdit|NotebookEdit)$/.test(tool)) return `Editing ${file(i.file_path ?? i.notebook_path)}`;
  if (tool === 'Write') return `Writing ${file(i.file_path)}`;
  if (tool === 'Read') return `Reading ${file(i.file_path)}`;
  if (tool === 'Grep' || tool === 'Glob') return 'Searching the code';
  if (tool === 'Bash' || tool === 'PowerShell') {
    const c = String(i.command ?? '');
    if (/\b(test|vitest|jest|playwright)\b/.test(c)) return 'Running tests';
    if (/\b(lint|eslint|tsc|typecheck)\b/.test(c)) return 'Running checks';
    if (/\bbuild\b/.test(c)) return 'Building';
    if (/\bgit\s+commit\b/.test(c)) return 'Committing';
    if (/\bgit\s+push\b/.test(c)) return 'Pushing';
    if (/\b(npm|pnpm|yarn|bun)\s+(i|install|ci|add)\b/.test(c)) return 'Installing packages';
    return 'Running a command';
  }
  if (tool === 'WebSearch' || tool === 'WebFetch') return 'Reading the web';
  if (tool === 'Skill') return `Using ${cut(i.skill, 24)}`;
  if (tool === 'Agent' || tool === 'Task') return `Calling ${cut(String(i.subagent_type ?? 'an agent').split(':').pop(), 24)}`;
  if (tool === 'AskUserQuestion') return 'Asking you';
  if (/^mcp__/.test(tool)) return `Using ${cut(tool.split('__')[1]?.replace(/^plugin_[^_]+_/, ''), 24)}`;
  return `Using ${cut(tool, 24)}`;
}

// Turns a Claude Code hook event into the small message the office needs. Returns null for anything else.
export function shrink(h) {
  if (!h || typeof h.session_id !== 'string') return null;
  const e = { session: cut(h.session_id, 80), project: file(h.cwd) || 'project' };
  if (h.agent_id) { e.agent = cut(h.agent_id, 80); e.type = cut(String(h.agent_type ?? 'agent').split(':').pop(), 40); }
  switch (h.hook_event_name) {
    case 'SessionStart': return { ...e, kind: 'open' };
    case 'SessionEnd': return { ...e, kind: 'close' };
    case 'UserPromptSubmit': return { ...e, kind: 'prompt' };
    case 'PreToolUse':
      return { ...e, kind: 'tool', text: doing(h.tool_name, h.tool_input),
        ...(/^(Agent|Task)$/.test(h.tool_name) ? { call: { type: cut(String(h.tool_input?.subagent_type ?? 'general-purpose').split(':').pop(), 40), job: cut(h.tool_input?.description, 70), model: cut(h.tool_input?.model, 40) } } : {}),
        ...(h.tool_name === 'AskUserQuestion' ? { ask: 'has a question for you' } : {}) };
    case 'PostToolUse': return { ...e, kind: 'done' };
    case 'PostToolUseFailure': return { ...e, kind: 'fail' };
    case 'PermissionRequest': return { ...e, kind: 'ask', ask: `needs your OK: ${doing(h.tool_name, h.tool_input).toLowerCase()}` };
    case 'SubagentStart': return { ...e, kind: 'enter' };
    case 'SubagentStop': return { ...e, kind: 'leave' };
    case 'Stop': return { ...e, kind: 'stop' };
    case 'StopFailure': return { ...e, kind: 'stop', error: cut(h.error, 40) };
  }
  return null;
}

let priceList = {}; try { priceList = JSON.parse(readFileSync(join(here, 'prices.json'), 'utf8')).models; } catch { /* costs show as "no price" */ }
const priceNames = Object.keys(priceList).sort((a, b) => b.length - a.length);
export function cost(model, u) {
  const name = priceNames.find(n => String(model).startsWith(n));
  if (!name) return null;
  const read = u.cache_read_input_tokens ?? 0, write = u.cache_creation_input_tokens ?? 0, inp = u.input_tokens ?? 0;
  const p = priceList[name], row = Array.isArray(p) ? p : inp + read + write > p.over ? p.then : p.base;
  const hour = Math.min(write, u.cache_creation?.ephemeral_1h_input_tokens ?? 0);
  return (inp * row[0] + (u.output_tokens ?? 0) * row[1] + (write - hour) * row[2] + hour * row[3] + read * row[4]) / 1e6;
}

// Adds up today's tokens in one transcript. Claude Code writes a reply as several lines with the same id, so the last line of each id counts.
export function usage(path, isMain) {
  const last = new Map(), today = day();
  for (const line of readFileSync(path.replace(/^~(?=[\\/])/, homedir()), 'utf8').split('\n')) {
    if (!line.includes('"usage"')) continue;
    let d; try { d = JSON.parse(line); } catch { continue; }
    if (d.type !== 'assistant' || !d.message?.usage || (isMain && d.isSidechain)) continue;
    if (!d.timestamp || day(Date.parse(d.timestamp)) !== today) continue;
    last.set(d.message.id ?? d.uuid, d.message);
  }
  if (!last.size) return null;
  const t = { day: today, tokens: 0, usd: 0, unpriced: 0, model: '' };
  for (const m of last.values()) {
    if (m.model === '<synthetic>') continue;
    const u = m.usage, c = cost(m.model, u), n = (u.input_tokens ?? 0) + (u.output_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
    t.tokens += n; if (c === null) t.unpriced += n; else t.usd += c;
    t.model = m.model;
  }
  return t;
}
