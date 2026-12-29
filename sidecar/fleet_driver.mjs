import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
const SC = path.dirname(fileURLToPath(import.meta.url));
const POOL = path.join(SC, 'pool_live.json');
const CFG = path.join(SC, 'config.free_live.json');
const LOG = path.join(SC, 'fleet_driver_log.txt');
const FSTAT = path.join(SC, 'fleet_status.json');
let fleetOk = 0, fleetTotal = 0, batches = 0, liveDone = 0, liveActive = 0; const hist = [];
function writeFleetStatus() {
  try {
    const now = Date.now(); hist.push([now, fleetOk + liveDone]);
    while (hist.length > 2 && now - hist[0][0] > 600000) hist.shift();
    let rate = 0; if (hist.length >= 2) { const dt = (now - hist[0][0]) / 3600000; if (dt > 0.002) rate = Math.round((hist[hist.length - 1][1] - hist[0][1]) / dt); }
    fs.writeFileSync(FSTAT, JSON.stringify({ ts: new Date().toISOString(), totalOk: fleetOk, totalSessions: fleetTotal + liveDone, batches, rate, liveDone, liveActive }));
  } catch (e) {}
}
const BATCH = parseInt(process.env.BATCH || '600', 10);
const log = m => { try { fs.appendFileSync(LOG, new Date().toISOString().slice(11, 19) + ' ' + m + '\n'); } catch (e) {} };
async function main() {
  log('FLEET DRIVER START batch=' + BATCH);
  setInterval(writeFleetStatus, 20000);
  let cycle = 0;
  while (true) {
    let pool = [];
    try { pool = JSON.parse(fs.readFileSync(POOL, 'utf8')); } catch (e) {}
    if (!Array.isArray(pool) || pool.length < 60) { await new Promise(r => setTimeout(r, 8000)); continue; }
    cycle++;
    // take the NEWEST entries (harvester appends; freshest = last), then shuffle within the batch
    const slice = pool.slice(-BATCH);
    for (let i = slice.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = slice[i]; slice[i] = slice[j]; slice[j] = t; }
    const use = slice;
    const mem = (await import('os')).freemem();
    let cap = 1300;
    try { cap = JSON.parse(fs.readFileSync(path.join(SC, 'maxc_cap.json'), 'utf8')).cap || 1300; } catch (e) {}
    const maxc = Math.min(cap, 200 + cycle * 150 * (mem > 1.2e9 ? 2 : 1));
    // build config from the PROVEN template (config.free.json) - preserves cohorts/session/sabr/loops
    let tmpl = {};
    try { tmpl = JSON.parse(fs.readFileSync(path.join(SC, 'config.free.json'), 'utf8')); } catch (e) {}
    tmpl.pools = { free: { proxies: use, share: 1 } };
    try { fs.writeFileSync(CFG, JSON.stringify(tmpl)); } catch (e) { log('cfg write err'); await new Promise(r => setTimeout(r, 10000)); continue; }
    log('batch#' + cycle + ' launching sessions=' + use.length + ' maxc=' + maxc + ' freeRam=' + Math.round(mem / 1e6) + 'MB');
    const t0 = Date.now();
    await new Promise((resolve) => {
      const p = spawn(process.execPath, ['fleet.mjs', '--test', String(use.length)], { cwd: SC, env: Object.assign({}, process.env, { FLEET_CONFIG: CFG, POOL: 'free', MAXC: String(maxc) }), stdio: ['ignore', 'pipe', 'pipe'] });
      let buf = '';
      p.stdout.on('data', d => { buf += d.toString(); });
      p.stderr.on('data', d => { const s = d.toString(); const m = s.match(/\[fleet\] t\+(\d+)s active=(\d+) done=(\d+)/); if (m) { liveActive = parseInt(m[2]); liveDone = parseInt(m[3]); if (parseInt(m[1]) % 30 === 0) log('  t+' + m[1] + 's active=' + m[2] + ' done=' + m[3]); writeFleetStatus(); } });
      const killT = setTimeout(() => { try { p.kill(); } catch (e) {} }, 25 * 60 * 1000);
      p.on('exit', () => { clearTimeout(killT); liveDone = 0; liveActive = 0; const mm = buf.match(/FLEETTEST (\{.*\})/); if (mm) { log('  RESULT ' + mm[1]); try { const j = JSON.parse(mm[1]); fleetOk += (j.ok || 0); fleetTotal += (j.total || 0); batches++; writeFleetStatus(); } catch (e2) {} } resolve(); });
    });
    log('batch#' + cycle + ' done in ' + Math.round((Date.now() - t0) / 1000) + 's');
  }
}
main();
