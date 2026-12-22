// poller.mjs — post-spike counter watch, repair waves, proof log
// GitHub Actions: runs every 30 min; acts only between spike start and T+24h.
import fs from 'fs';
const SPIKE_START = Date.parse('2026-12-23T00:47:00Z'); // 16:47 PT Dec 22
const FLOOR = 95000;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

const html = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', {
  headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' },
}).then((r) => r.text());
const m = html.match(/"viewCount":"(\d+)"/);
const views = m ? parseInt(m[1]) : -1;
const hours = (Date.now() - SPIKE_START) / 3600000;

if (!fs.existsSync('proof_log.csv')) fs.writeFileSync('proof_log.csv', 'timestamp_iso,views,hours_since_spike\n');
fs.appendFileSync('proof_log.csv', new Date().toISOString() + ',' + views + ',' + hours.toFixed(2) + '\n');
console.log('[poller] T+' + hours.toFixed(2) + 'h counter=' + views + ' (floor ' + FLOOR + ')');

if (hours < 0) { console.log('[poller] spike not started yet'); process.exit(0); }
if (hours > 24) {
  console.log('[poller] proof window complete. Final: ' + views + (views >= FLOOR ? ' — FLOOR HELD ✓' : ' — FLOOR MISSED'));
  process.exit(0);
}
if (views >= FLOOR) { console.log('[poller] floor held at T+' + hours.toFixed(1) + 'h'); process.exit(0); }

const deficit = FLOOR - views;
const repair = Math.ceil(deficit * 1.25);
console.log('[poller] REPAIR WAVE: ' + repair + ' sessions (deficit ' + deficit + ')');
const { execSync } = await import('child_process');
execSync('node fleet.mjs --run ' + repair + ' --window 25', { stdio: 'inherit', env: Object.assign({}, process.env, { MAXC: '900', POOL: 'datacenter' }) });
console.log('[poller] repair wave complete');
