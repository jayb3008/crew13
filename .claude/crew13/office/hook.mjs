// Claude Code runs this in the background on each event. It must never slow down, print or fail.
import { PORT, shrink, usage } from './lib.mjs';

const send = body => fetch(`http://127.0.0.1:${PORT}/event`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-crew13': '1' }, body: JSON.stringify(body), signal: AbortSignal.timeout(800) });
try {
  let raw = '';
  for await (const c of process.stdin) raw += c;
  const h = JSON.parse(raw), e = shrink(h);
  if (e) {
    e.at = Date.now();
    await send(e); // fails at once when the office is closed, so nothing else runs
    const path = h.hook_event_name === 'SubagentStop' ? h.agent_transcript_path : /^(Stop|SessionEnd)$/.test(h.hook_event_name) ? h.transcript_path : null;
    if (path) {
      if (h.hook_event_name !== 'SessionEnd') await new Promise(r => setTimeout(r, 400)); // the last lines are written a moment later
      const u = usage(path, h.hook_event_name !== 'SubagentStop');
      if (u) await send({ kind: 'usage', session: e.session, project: e.project, agent: e.agent, type: e.type, usage: u, at: Date.now() });
    }
  }
} catch { /* the office is closed, or the event was not for us */ }
process.exit(0);
