// Crew13 HQ: the side panel, the live data and the demo. The building itself is drawn by hq3d.js or flat.js.
import { TEAM, colorOf, nameOf } from './team.js';

const $ = i => document.getElementById(i);
const keep = { get(k) { try { return localStorage.getItem('crew13-' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('crew13-' + k, v); } catch { /* private window */ } } };
const hour = new Date().getHours();
let view = { now: Date.now(), sessions: [], agents: [], log: [], pay: { rows: [] } }, stage = null;
let mode = hour >= 7 && hour < 18 ? 'day' : 'night', kind = keep.get('view') === 'flat' ? 'flat' : '3d';

/* ---------- Side panel ---------- */
const el = (t, c, ...kids) => { const e = document.createElement(t); if (c) e.className = c; e.append(...kids); return e; };
const ago = ms => { const s = Math.max(0, ms / 1000 | 0); return s < 60 ? `${s}s` : s < 3600 ? `${s / 60 | 0}m ${String(s % 60).padStart(2, '0')}s` : `${s / 3600 | 0}h ${s % 3600 / 60 | 0}m`; };
const big = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? (n / 1e3).toFixed(0) + 'k' : String(n);
const usd = n => n === 0 ? '$0.00' : n < .01 ? '<$0.01' : '$' + n.toFixed(2);
let skew = 0, linked = false, demo = false;
function card(type, title, time, text, chip, id) { const c = el('li', 'job', el('span', 'no', chip), el('strong', '', title), time, el('p', '', text)); c.style.setProperty('--c', colorOf(type)[0]); if (type === 'lead') c.firstChild.style.color = '#1f1235'; if (stage?.follow && id) { const b = el('button', 'find', 'Show'); b.type = 'button'; b.setAttribute('aria-label', `Show ${title} in the building`); b.onclick = () => stage.follow(id); c.querySelector('p').append(' ', b); } return c; }
const timer = since => { const t = el('time'); t.dataset.since = since; t.textContent = ago(Date.now() + skew - since); return t; };
function panel() {
  const { sessions, agents, log, pay } = view;
  const needs = [...sessions.filter(s => s.ask).map(s => `${s.project}: the lead ${s.ask}`), ...agents.filter(a => a.ask).map(a => `${a.project}: ${nameOf(a.type)} ${a.ask}`)];
  const now = needs.join('\n'); if ($('needs').dataset.t !== now) { $('needs').dataset.t = now; $('needs').replaceChildren(...needs.map(n => el('p', '', n))); } $('need').hidden = !needs.length;
  document.title = needs.length ? '(!) Crew13 HQ needs you' : agents.length ? `(${agents.length}) Crew13 HQ` : 'Crew13 HQ';
  $('status').textContent = demo ? 'Demo: a scripted job with made-up numbers. Install Crew13 and type /crew-office to watch your own.' : !linked ? 'The office is closed. Type /crew-office in Claude Code to open it again.' : agents.length ? `${agents.length} ${agents.length === 1 ? 'agent is' : 'agents are'} working.` : sessions.length ? 'The team is free.' : 'Open. Waiting for a Claude Code session.';
  $('jobs').replaceChildren(...agents.map(a => card(a.type, nameOf(a.type), timer(a.since), [a.job, a.text, a.model].filter(Boolean).join(' · '), TEAM[a.type]?.[0] ?? '?', TEAM[a.type] ? a.type : a.id)));
  if (!agents.length) $('jobs').append(el('li', 'empty', 'Nobody is at a desk. Type ', el('code', '', '/crew'), ' and what you want.'));
  $('sbox').hidden = !sessions.length;
  $('sessions').replaceChildren(...sessions.map(s => card('lead', s.project, timer(s.since), s.text || 'Open', 'C', 'lead:' + s.id)));
  const sum = pay.rows.reduce((a, r) => ({ tokens: a.tokens + r.tokens, usd: a.usd + r.usd, unpriced: a.unpriced + r.unpriced }), { tokens: 0, usd: 0, unpriced: 0 });
  if (!pay.rows.length) $('pay').replaceChildren(el('p', 'empty', 'Nothing yet today. Costs appear when an agent finishes or the lead ends a turn.'));
  else {
    const tr = (t, ...c) => el('tr', '', ...c.map(x => el(t, '', x))), tb = el('table', '', el('thead', '', tr('th', 'Who', 'Runs', 'Tokens', 'Cost')), el('tbody', '', ...pay.rows.map(r => tr('td', nameOf(r.type), r.type === 'lead' ? '' : String(r.runs), big(r.tokens), r.unpriced && !r.usd ? 'no price' : usd(r.usd)))), el('tfoot', '', tr('td', 'Total', '', big(sum.tokens), usd(sum.usd))));
    $('pay').replaceChildren(tb, el('p', 'fine', `At API list prices. On a Claude plan this is not an extra charge.${sum.unpriced ? ' Some tokens used a model with no price in prices.json, so the total is too low.' : ''}`));
  }
  $('log').replaceChildren(...log.slice().reverse().slice(0, 40).map(l => el('li', l.tone, el('time', '', new Date(l.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })), el('span', '', `${nameOf(l.who)} ${l.text}`))));
  if (!log.length) $('log').append(el('li', 'empty', 'Quiet so far.'));
}
setInterval(() => { for (const t of document.querySelectorAll('time[data-since]')) t.textContent = ago(Date.now() + skew - t.dataset.since); }, 1000);
function update(v) { view = v; skew = v.now - Date.now(); stage?.update(v); panel(); }

/* ---------- Demo for the website ---------- */
async function playDemo() {
  demo = true; const wait = ms => new Promise(r => setTimeout(r, ms));
  const S = { id: 'd', project: 'tyre-shop', state: 'idle', text: 'Waiting for you', ask: '', since: Date.now(), seen: 1 };
  let agents = [], log = [], rows = [];
  const show = () => update({ now: Date.now(), sessions: [{ ...S }], agents: agents.map(a => ({ ...a })), log: log.slice(-40), pay: { rows: rows.slice().sort((a, b) => b.usd - a.usd) } });
  const lead = (text, state = 'work', ask = '') => { Object.assign(S, { text, state, ask }); if (ask) log.push({ at: Date.now(), who: 'lead', text: ask, tone: 'ask' }); show(); };
  const inn = (type, job, model, text) => { agents.push({ id: type, type, project: S.project, job, model, text, since: Date.now(), ask: '' }); log.push({ at: Date.now(), who: type, text: 'started: ' + job }); show(); };
  const says = (type, text, ask = '') => { const a = agents.find(x => x.type === type); if (a) { a.text = text; a.ask = ask; show(); } };
  const out = (type, tokens, usdv) => { agents = agents.filter(a => a.type !== type); log.push({ at: Date.now(), who: type, text: 'finished', tone: 'ok' }); const r = rows.find(x => x.type === type); if (r) { r.runs++; r.tokens += tokens; r.usd += usdv; } else rows.push({ type, runs: 1, tokens, usd: usdv, unpriced: 0 }); show(); };
  for (;;) {
    show(); await wait(2500); log.push({ at: Date.now(), who: 'lead', text: 'got a new message' }); lead('Reading your message'); await wait(1500);
    inn('planner', 'Spec for UPI payment', 'sonnet', 'Reading PROJECT.md'); await wait(6500); says('planner', 'Writing spec.md'); await wait(3500); out('planner', 84000, .09);
    inn('architect', 'API contract and tasks', 'opus', 'Reading spec.md'); await wait(6500); says('architect', 'Writing contract.md'); await wait(3500); out('architect', 120000, .31);
    lead('Asking you', 'work', 'has a question for you'); await wait(4000); lead('Calling backend-dev');
    inn('backend-dev', 'Payment API', 'opus', 'Reading contract.md'); inn('web-dev', 'Pay button and status page', 'sonnet', 'Reading contract.md'); await wait(500); inn('mobile-dev', 'Pay screen', 'sonnet', 'Searching the code'); await wait(7500);
    says('backend-dev', 'Editing payments.ts'); says('web-dev', 'Editing PayButton.tsx'); await wait(3000); says('mobile-dev', 'Writing PayScreen.tsx'); says('backend-dev', 'Running tests'); inn('Explore', 'Find old payment code', 'haiku', 'Searching the code'); await wait(5500); says('web-dev', 'Running checks', 'needs your OK: installing packages'); await wait(3500); says('web-dev', 'Installing packages'); await wait(2000);
    out('web-dev', 210000, .22); await wait(700); out('Explore', 36000, .01); out('mobile-dev', 190000, .19); await wait(900); out('backend-dev', 260000, .64);
    inn('tester', 'Check every criterion', 'sonnet', 'Reading spec.md'); inn('code-reviewer', 'Review the changes', 'sonnet', 'Reading payments.ts'); inn('security-reviewer', 'Check payment safety', 'opus', 'Reading payments.ts'); await wait(8000); says('tester', 'Running tests'); says('security-reviewer', 'Searching the code'); await wait(5000);
    out('code-reviewer', 98000, .1); await wait(1200); out('tester', 140000, .15); out('security-reviewer', 110000, .29);
    inn('ui-reviewer', 'Check the pay screen', 'sonnet', 'Using playwright'); inn('lp-copywriter', 'Launch text', 'sonnet', 'Writing copy.md'); await wait(11000); out('ui-reviewer', 60000, .07); out('lp-copywriter', 30000, .04);
    const lr = rows.find(r => r.type === 'lead'); if (lr) { lr.tokens += 420000; lr.usd += .38; } else rows.push({ type: 'lead', runs: 1, tokens: 420000, usd: .38, unpriced: 0 });
    log.push({ at: Date.now(), who: 'lead', text: 'finished the turn', tone: 'ok' }); lead('Waiting for you', 'idle'); await wait(9000); if (rows[0].runs > 3) rows = [];
  }
}

/* ---------- Start ---------- */
const canDo3d = () => { try { const c = document.createElement('canvas').getContext('webgl2'); c?.getExtension('WEBGL_lose_context')?.loseContext(); return !!c; } catch { return false; } };
const labels = () => { $('sky').textContent = mode === 'night' ? 'Day' : 'Night'; $('kind').textContent = kind === '3d' ? 'Flat view' : '3D view'; };
let turn = 0;
async function openStage() {
  const me = ++turn; stage?.stop(); stage = null; $('tags').replaceChildren(); $('places').replaceChildren(); $('note').hidden = true;
  if (kind === '3d' && !canDo3d()) { kind = 'flat'; $('note').textContent = 'This browser has no 3D graphics, so this is the flat view.'; $('note').hidden = false; }
  const old = $('c'), canvas = old.cloneNode(); old.replaceWith(canvas); labels();
  const box = { scene: $('scene'), canvas, tagBox: $('tags'), places: $('places'), mode };
  try {
    const { create } = await import(kind === '3d' ? './hq3d.js' : './flat.js');
    if (me !== turn) return;
    const made = await create(box);
    if (me !== turn) return made.stop();
    stage = made; stage.update(view); panel();
  } catch (e) { console.error(e); if (kind === '3d') { kind = 'flat'; return openStage(); } }
}
$('sky').onclick = () => { mode = mode === 'night' ? 'day' : 'night'; stage?.sky(mode); labels(); };
$('kind').onclick = () => { kind = kind === '3d' ? 'flat' : '3d'; keep.set('view', kind); openStage(); };
panel(); openStage();
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && !/demo/.test(location.search)) {
  const s = new EventSource('stream');
  s.onmessage = m => { linked = true; update(JSON.parse(m.data)); };
  s.onerror = () => { linked = false; panel(); if (s.readyState === 2) setTimeout(() => location.reload(), 5000); };
} else playDemo();
if (/debug|demo/.test(location.search)) window.crew13 = { get stage() { return stage; } }; // used by the tests
