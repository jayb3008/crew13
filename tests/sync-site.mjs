// Copies the current agent files and the office page into the website. Run it after changing any of them.
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
process.chdir(new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const site = readFileSync('docs/index.html', 'utf8'), i = site.indexOf('id="data">') + 10, j = site.indexOf('</script>', i);
const paths = JSON.parse(site.slice(i, j)).map(f => f.path);
for (const s of ['crew-new', 'crew-office']) { const p = `.claude/skills/${s}/SKILL.md`; if (!paths.includes(p)) paths.splice(paths.indexOf('.claude/skills/team-setup/SKILL.md'), 0, p); }
for (const p of ['.claude/crew13/guard/guard.mjs', '.claude/crew13/guard/checks.mjs', '.claude/crew13/office/office.mjs', '.claude/crew13/office/hook.mjs', '.claude/crew13/office/lib.mjs', '.claude/crew13/office/server.mjs', '.claude/crew13/office/app.js', '.claude/crew13/office/team.js', '.claude/crew13/office/hq3d.js', '.claude/crew13/office/flat.js']) if (!paths.includes(p)) paths.push(p);
const data = JSON.stringify(paths.map(path => ({ path, text: readFileSync(path, 'utf8') })), null, 0).replaceAll('<', '\\u003c').replaceAll('},{', '},\n{');
writeFileSync('docs/index.html', site.slice(0, i) + data + site.slice(j));
mkdirSync('docs/office', { recursive: true }); for (const f of ['index.html', 'app.js', 'team.js', 'hq3d.js', 'flat.js', 'three.js']) copyFileSync(`.claude/crew13/office/${f}`, `docs/office/${f}`);
