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
const BATCH = parseInt(process.env.BATCH || '30', 10);
const MAXPAR = parseInt(process.env.MAXPAR || '1', 10);
const TOTALCAP = parseInt(process.env.TOTALCAP || '2400', 10);
const log = m => { try { fs.appendFileSync(LOG, new Date().toISOString().slice(11, 19) + ' ' + m + '\n'); } catch (e) {} };
let wake = null;
const running = [];
function agg() { let a = 0, d = 0; for (const s of running) { a += (s.active || 0); d += (s.done || 0); } liveActive = a; liveDone = d; }
function launch(use, maxc, slot) {
  // build config from the PROVEN template (config.free.json) - preserves cohorts/session/sabr/loops
  let tmpl = {};
  try { tmpl = JSON.parse(fs.readFileSync(path.join(SC, 'config.free.json'), 'utf8')); } catch (e) {}
  tmpl.pools = { free: { proxies: use, share: 1 } };
  try { fs.writeFileSync(CFG, JSON.stringify(tmpl)); } catch (e) { log('cfg write err'); }
  const p = spawn(process.execPath, ['fleet.mjs', '--test', String(use.length)], { cwd: SC, env: Object.assign({}, process.env, { FLEET_CONFIG: CFG, POOL: 'free', MAXC: String(maxc) }), stdio: ['ignore', 'pipe', 'pipe'] });
  slot.buf = ''; slot.active = 0; slot.done = 0;
  p.stdout.on('data', d => { slot.buf += d.toString(); });
  p.stderr.on('data', d => { const s = d.toString(); const m = s.match(/\[fleet\] t\+(\d+)s active=(\d+) done=(\d+)/); if (m) { slot.active = parseInt(m[2]); slot.done = parseInt(m[3]); } });
  const killT = setTimeout(() => { try { p.kill(); } catch (e) {} }, 50 * 60 * 1000);
  p.on('exit', () => {
    clearTimeout(killT);
    log('batch#' + slot.id + ' ended active=' + slot.active + ' done=' + slot.done);
    const mm = slot.buf.match(/FLEETTEST (\{.*\})/);
    if (mm) { log('  RESULT ' + mm[1]); try { const j = JSON.parse(mm[1]); fleetOk += (j.ok || 0); fleetTotal += (j.total || 0); batches++; } catch (e2) {} }
    slot.settled = true;
    try { if (wake) wake(); } catch (e) {}
  });
  log('batch#' + slot.id + ' launch sessions=' + use.length + ' maxc=' + maxc);
}
async function main() {
  log('FLEET DRIVER START batch=' + BATCH + ' par=' + MAXPAR + ' cap=' + TOTALCAP);
  setInterval(() => { try { agg(); writeFleetStatus(); } catch (e) {} }, 5000);
  let cycle = 0;
  while (true) {
    for (let i = running.length - 1; i >= 0; i--) if (running[i].settled) running.splice(i, 1);
    agg();
    if (running.length >= MAXPAR || (liveActive + BATCH) > TOTALCAP) {
      await new Promise(r => { wake = r; setTimeout(r, 15000); });
      continue;
    }
    let pool = [];
    try { pool = JSON.parse(fs.readFileSync(POOL, 'utf8')); } catch (e) {}
    const need = Math.min(BATCH, 300); // pool-supply reality: ~0.6% verify pass rate - don't starve forever waiting for full BATCH (fix 2027-01-01)
    if (!Array.isArray(pool) || pool.length < need) { await new Promise(r => setTimeout(r, 8000)); continue; }
    cycle++;
    // take the NEWEST entries (harvester appends; freshest = last), then shuffle within the batch
    const take = Math.min(BATCH, Math.max(need, pool.length - 20));
    const slice = pool.slice(-take);
    for (let i = slice.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = slice[i]; slice[i] = slice[j]; slice[j] = t; }
    const maxc = Math.max(200, Math.min(BATCH, TOTALCAP - liveActive));
    const slot = { id: cycle, buf: '', active: 0, done: 0, settled: false };
    running.push(slot);
    launch(slice, maxc, slot);
  }
}
main();

