// setprogress.mjs ??? update the ping window state
// usage: node setprogress.mjs <pct> <stageLabel> <activeIndex> <logLine>
import fs from 'fs';
import { fileURLToPath } from 'url';
const file = fileURLToPath(new URL('./progress.json', import.meta.url));
const p = JSON.parse(fs.readFileSync(file, 'utf8'));
const [, , pctS, stage, activeIdxS, logLine] = process.argv;
if (pctS) p.pct = parseInt(pctS);
if (stage) p.stage = stage;
if (activeIdxS !== undefined) {
  const i = parseInt(activeIdxS);
  p.stages = p.stages.map((s, idx) => ({ ...s, state: idx < i ? 'done' : idx === i ? 'active' : 'pending' }));
}
if (logLine) { p.log.push(logLine); if (p.log.length > 40) p.log = p.log.slice(-40); }
p.updated = new Date().toISOString();
fs.writeFileSync(new URL('./progress.json', import.meta.url), JSON.stringify(p, null, 1));
console.log('progress -> ' + p.pct + '% | ' + p.stage);
