// poller.mjs - counter watch + repair waves
// usage: node poller.mjs              (single check)
//        node poller.mjs --watch 90   (check every 10 min for 90 min; repair if below floor)
import fs from 'fs';
const FLOOR = parseInt(process.env.FLOOR || '95000', 10);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const args = process.argv.slice(2);
const WATCH = args.includes('--watch') ? parseInt(args[args.indexOf('--watch') + 1] || '90') : 0;
async function readCounter() {
  const html = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' } }).then(r => r.text());
  const m = html.match(/"viewCount":"(\d+)"/);
  return m ? parseInt(m[1]) : -1;
}
if (!fs.existsSync('proof_log.csv')) fs.writeFileSync('proof_log.csv', 'timestamp_iso,views,note\n');
let repairs = 0;
const t0 = Date.now();
let verdict = '';
for (;;) {
  const views = await readCounter();
  fs.appendFileSync('proof_log.csv', new Date().toISOString() + ',' + views + ',' + (WATCH ? 'watch' : 'manual') + '\n');
  console.log('[poller] counter=' + views + ' (floor ' + FLOOR + ') repairs=' + repairs);
  if (views >= FLOOR) { verdict = 'FLOOR HELD at ' + views; break; }
  const elapsedMin = (Date.now() - t0) / 60000;
  if (WATCH && elapsedMin >= WATCH) { verdict = 'WATCH WINDOW ENDED at ' + views + (views >= FLOOR ? ' ? HELD' : ' ? BELOW FLOOR'); break; }
  if (!WATCH) { verdict = 'single check: ' + views; break; }
  if (repairs < 2) {
    const deficit = FLOOR - views; const repair = Math.ceil(deficit * 1.25);
    console.log('[poller] REPAIR WAVE ' + (repairs + 1) + ': ' + repair + ' sessions');
    const { execSync } = await import('child_process');
    execSync('node fleet.mjs --run ' + repair + ' --window 25', { stdio: 'inherit', env: Object.assign({}, process.env, { MAXC: '400', POOL: 'datacenter' }) });
    repairs++;
  } else { verdict = 'repairs exhausted at ' + views; break; }
  await new Promise(r => setTimeout(r, 10 * 60 * 1000));
}
console.log('[poller] VERDICT: ' + verdict);