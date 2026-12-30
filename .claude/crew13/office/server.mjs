// Crew13 HQ server. Listens on this computer only. No packages.
import { existsSync, mkdirSync, readFileSync, realpathSync, renameSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA, PORT, build, day, here } from './lib.mjs';

const MIN = 60000;
const str = (v, n = 90) => (typeof v === 'string' ? v.slice(0, n) : '');
const num = v => (Number.isFinite(v) && v >= 0 ? v : 0);

export function createOffice({ save = () => {}, saved = null, now = Date.now } = {}) {
  const sessions = new Map(), agents = new Map(), calls = [];
  let log = [], pay = saved?.day === day(now()) ? saved : { day: day(now()), rows: {} };
  const note = (who, text, project, tone = '') => { log.push({ at: now(), who, text, project, tone }); log = log.slice(-60); };

  function tidy() {
    const t = now();
    for (const [k, a] of agents) if (t - a.seen > 60 * MIN) agents.delete(k);
    for (const [k, s] of sessions) if (t - s.seen > 240 * MIN) sessions.delete(k);
    while (calls.length && t - calls[0].at > 2 * MIN) calls.shift();
    if (pay.day !== day(t)) pay = { day: day(t), rows: {} };
  }
  function onEvent(e) {
    if (!e || typeof e !== 'object') return false;
    const sid = str(e.session), kind = str(e.kind, 12), project = str(e.project, 40) || 'project';
    if (!sid || !['open', 'close', 'prompt', 'tool', 'done', 'fail', 'ask', 'enter', 'leave', 'stop', 'usage'].includes(kind)) return false;
    tidy();
    const t = now(), aid = str(e.agent), key = `${sid}/${aid}`;

    if (kind === 'usage') {
      const u = e.usage ?? {};
      if (u.day !== pay.day) return true;
      // The hook sends the full total for the day each time, so a repeat replaces the old one.
      const old = pay.rows[key];
      pay.rows[key] = { type: str(e.type, 40) || 'lead', tokens: num(u.tokens), usd: num(u.usd), unpriced: num(u.unpriced), model: str(u.model, 40) };
      if (JSON.stringify(old) !== JSON.stringify(pay.rows[key])) save(pay);
      return true;
    }
    if (kind === 'close') {
      sessions.delete(sid); for (const [k, a] of agents) if (a.session === sid) agents.delete(k);
      return true;
    }
    let s = sessions.get(sid);
    if (!s) { if (sessions.size >= 40) sessions.delete(sessions.keys().next().value); sessions.set(sid, s = { id: sid, project, state: 'idle', text: '', ask: '', since: t }); }
    s.seen = t; s.project = project;

    if (aid) { // something inside an agent
      let a = agents.get(key);
      if (kind === 'leave') { if (a) { agents.delete(key); note(a.type, 'finished', project, 'ok'); } return true; }
      if (!a) {
        if (agents.size >= 60) return true;
        const type = str(e.type, 40) || 'agent', i = calls.findIndex(c => c.session === sid && c.type === type), c = i < 0 ? {} : calls.splice(i, 1)[0];
        agents.set(key, a = { id: key, session: sid, type, project, job: c.job ?? '', model: c.model ?? '', text: 'Getting started', since: t, ask: '', fails: 0 });
        note(type, a.job ? `started: ${a.job}` : 'started', project);
      }
      a.seen = t;
      if (kind === 'tool') { a.text = str(e.text); a.ask = str(e.ask); }
      else if (kind === 'ask') { a.ask = str(e.ask); note(a.type, a.ask, project, 'ask'); }
      else if (kind === 'done') a.ask = '';
      else if (kind === 'fail') { a.ask = ''; a.fails++; }
      return true;
    }
    if (kind === 'prompt') { Object.assign(s, { state: 'work', text: 'Reading your message', ask: '', since: t }); note('lead', 'got a new message', project); }
    else if (kind === 'tool') {
      Object.assign(s, { state: 'work', text: str(e.text), ask: str(e.ask) });
      if (e.call) calls.push({ session: sid, type: str(e.call.type, 40), job: str(e.call.job, 70), model: str(e.call.model, 40), at: t });
    } else if (kind === 'done' || kind === 'fail') s.ask = '';
    else if (kind === 'ask') { s.ask = str(e.ask); note('lead', s.ask, project, 'ask'); }
    else if (kind === 'stop') {
      Object.assign(s, { state: 'idle', text: e.error ? `Stopped: ${str(e.error, 40).replaceAll('_', ' ')}` : 'Waiting for you', ask: '', since: t });
      note('lead', e.error ? s.text.toLowerCase() : 'finished the turn', project, e.error ? 'bad' : 'ok');
    }
    return true;
  }
  function view() {
    tidy();
    const by = {};
    for (const r of Object.values(pay.rows)) {
      const b = by[r.type] ??= { type: r.type, runs: 0, tokens: 0, usd: 0, unpriced: 0 };
      b.runs++; b.tokens += r.tokens; b.usd += r.usd; b.unpriced += r.unpriced;
    }
    return { now: now(), sessions: [...sessions.values()], agents: [...agents.values()], log, pay: { day: pay.day, rows: Object.values(by).sort((a, b) => b.usd - a.usd) } };
  }
  return { onEvent, view };
}

export function createHttp(office, port, quit = () => {}) {
  const files = new Map([['/', ['index.html', 'text/html']], ...['app', 'team', 'hq3d', 'flat', 'three'].map(f => [`/${f}.js`, [`${f}.js`, 'text/javascript']])]
    .map(([url, [file, type]]) => [url, [readFileSync(join(here, file)), `${type}; charset=utf-8`]])), clients = new Set();
  const version = build(); let queued = false, opened = 0, openedAt = 0;
  const push = () => { if (queued) return; queued = true; setTimeout(() => { queued = false; const d = `data: ${JSON.stringify(office.view())}\n\n`; for (const c of clients) c.write(d); }, 80); };
  const beat = setInterval(() => { for (const c of clients) c.write(': hi\n\n'); }, 25000); beat.unref();
  const server = createServer((q, r) => {
    r.setHeader('x-content-type-options', 'nosniff'); r.setHeader('cache-control', 'no-store'); r.setHeader('referrer-policy', 'no-referrer');
    const end = (code, body = '', type = 'text/plain; charset=utf-8') => { r.writeHead(code, { 'content-type': type }); r.end(body); };
    // Only this computer, by its own name. This stops web pages from reading the office through a fake domain.
    const at = server.address()?.port ?? port, hosts = [`127.0.0.1:${at}`, `localhost:${at}`];
    if (!hosts.includes(q.headers.host)) return end(403, 'Forbidden');
    if (q.headers.origin && !hosts.some(h => q.headers.origin === `http://${h}`)) return end(403, 'Forbidden');
    const path = q.url.split('?')[0];
    if (q.method === 'GET' && files.has(path)) {
      r.setHeader('content-security-policy', "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
      return end(200, ...files.get(path));
    }
    if (q.method === 'GET' && path === '/health') return end(200, JSON.stringify({ app: 'crew13-office', version, pages: clients.size, opened }), 'application/json');
    if (q.method === 'GET' && path === '/stream') {
      if (clients.size >= 20) return end(503, 'Too many open pages');
      r.writeHead(200, { 'content-type': 'text/event-stream' }); r.write(`data: ${JSON.stringify(office.view())}\n\n`);
      clients.add(r); q.on('close', () => clients.delete(r)); return;
    }
    // A web page cannot send this header to us without permission, which we never give.
    if (q.method === 'POST' && q.headers['x-crew13'] === '1' && ['/event', '/quit', '/claim'].includes(path)) {
      let body = '', big = false;
      q.on('data', c => { body += c; if (body.length > 16384 && !big) { big = true; end(413, 'Too large'); q.destroy(); } });
      q.on('end', () => {
        if (big) return;
        if (path === '/quit') { end(200, 'ok'); return quit(); }
        if (path === '/claim') { // says yes once, so that only one browser tab opens
          const yes = body === 'force' || (!clients.size && Date.now() - openedAt > 20000);
          if (yes) { opened++; openedAt = Date.now(); }
          return end(200, yes ? 'open' : 'no');
        }
        let ok = false; try { ok = office.onEvent(JSON.parse(body)); } catch { /* not JSON */ }
        end(ok ? 204 : 400); if (ok) push();
      });
      return;
    }
    end(404, 'Not found');
  });
  server.on('close', () => { clearInterval(beat); for (const c of clients) c.end(); });
  return server;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(process.argv[1])) {
  let saved = null;
  try { if (existsSync(DATA)) saved = JSON.parse(readFileSync(DATA, 'utf8')); } catch { /* start fresh */ }
  if (!saved || typeof saved.rows !== 'object' || !saved.rows) saved = null;
  const save = pay => { try { mkdirSync(dirname(DATA), { recursive: true }); writeFileSync(`${DATA}.tmp`, JSON.stringify(pay)); renameSync(`${DATA}.tmp`, DATA); } catch { /* the office still works */ } };
  const server = createHttp(createOffice({ save, saved }), PORT, () => setTimeout(() => process.exit(0), 50));
  server.on('error', e => { console.error(e.code === 'EADDRINUSE' ? `Port ${PORT} is in use.` : e.message); process.exit(1); });
  server.listen(PORT, '127.0.0.1');
}
