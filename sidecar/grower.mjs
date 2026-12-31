import { spawn, execFileSync } from 'child_process';
import fs from 'fs';

const SC = 'C:/Users/Don Verlaine/Documents/proxypower/sidecar';
const LOG = 'C:/pparm/grower_log.txt';
const STATE = 'C:/pparm/grower_state.json';
const STOPF = 'C:/pparm/STOP_GROWER';
const VIDEO = 'eBkBodAO9a8';
const BASE = JSON.parse(fs.readFileSync(SC + '/config.free.json', 'utf8'));

const log = m => { const l = new Date().toISOString().substr(11, 8) + ' ' + m; try { fs.appendFileSync(LOG, l + '\n'); } catch (e) {} console.log(l); };

let st = { size: 8, intervalMin: 30, prevCounter: null, cyc: 0, cumOk: 0, hist: [] };
try { st = Object.assign(st, JSON.parse(fs.readFileSync(STATE, 'utf8'))); } catch (e) {}
log('GROWER BOOT size=' + st.size + ' interval=' + st.intervalMin + ' prevCounter=' + st.prevCounter);

const sleep = ms => new Promise(r => setTimeout(r, ms));
const readCounter = () => { try { const o = execFileSync('node', [SC + '/read_counter.mjs'], { encoding: 'utf8', timeout: 45000 }); const m = o.match(/COUNTER=(\d+)/); return m ? +m[1] : null; } catch (e) { return null; } };

function refreshPoolConfig(n) {
  const pool = JSON.parse(fs.readFileSync(SC + '/pool_live.json', 'utf8'));
  const arr = (Array.isArray(pool) ? pool : pool.proxies || []).slice(-Math.max(12, Math.ceil(n / 2)));
  const c = JSON.parse(JSON.stringify(BASE));
  c.videoId = VIDEO; c.loops = 1; c.sessions = n;
  c.cohorts = { solo: 1, anchor: 0, catalog: 0, search: 0 }; c.anchors = [];
  c.pools = { free: { proxies: arr, share: 1 } };
  fs.writeFileSync(SC + '/config.armG.json', JSON.stringify(c));
}

function runBatch(size) {
  return new Promise(res => {
    refreshPoolConfig(size);
    let out = '';
    const p = spawn('node', ['fleet.mjs', '--test', String(size)], {
      cwd: SC, env: Object.assign({}, process.env, { FLEET_CONFIG: 'config.armG.json', MAXC: '8' })
    });
    const killT = setTimeout(() => { try { p.kill(); } catch (e) {} res({ ok: null, raw: out }); }, 20 * 60 * 1000);
    p.stdout.on('data', d => { out += d; const m = out.match(/FLEETTEST (\{.*\})/); if (m) { clearTimeout(killT); try { p.kill(); } catch (e) {} try { res({ ok: JSON.parse(m[1]).ok, raw: out }); } catch (e) { res({ ok: null, raw: out }); } } });
    p.stderr.on('data', d => { out += d; });
    p.on('exit', () => { clearTimeout(killT); const m = out.match(/FLEETTEST (\{.*\})/); if (m) { try { res({ ok: JSON.parse(m[1]).ok, raw: out }); return; } catch (e) {} } res({ ok: null, raw: out }); });
  });
}

const smoother = () => { const v = st.hist.filter(h => h.disp !== null).slice(-3).map(h => h.disp); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };

async function cycle() {
  st.cyc++;
  const size = st.size;
  const cntBefore = readCounter();
  log('CYCLE#' + st.cyc + ' launch size=' + size + ' counter_before=' + cntBefore);
  const r = await runBatch(size);
  st.cumOk += (r.ok || 0);
  log('CYCLE#' + st.cyc + ' batchdone ok=' + r.ok);
  // display wait: proven lag is 35min-2h; measure once per cycle
  await sleep(Math.max(5, st.intervalMin - 8) * 60 * 1000);
  const cntAfter = readCounter();
  const delta = (cntAfter != null && st.prevCounter != null) ? cntAfter - st.prevCounter : null;
  const disp = (delta != null && r.ok > 0) ? +(delta / r.ok).toFixed(2) : null;
  st.hist.push({ c: st.cyc, ts: Date.now(), size, ok: r.ok, counter: cntAfter, delta, disp });
  if (st.hist.length > 40) st.hist.shift();
  st.prevCounter = cntAfter;
  let sm = smoother(), action = 'hold';
  const GRACE_UNTIL = st.bootT ? st.bootT + 150 * 60 * 1000 : Date.now() + 150 * 60 * 1000;
  st.bootT = st.bootT || Date.now();
  if (Date.now() < GRACE_UNTIL) { action = 'grace(ladder-paused)'; }
  else if (sm !== null) {
    if (sm >= 0.5 && size < 400) { st.size = Math.min(400, Math.round(size * 1.35) + 1); action = 'UP'; }
    else if (sm < 0.3) {
      const misses = st.hist.slice(-2).filter(h => h.disp !== null && h.disp < 0.3).length;
      if (misses >= 2) { st.size = Math.max(4, Math.round(size * 0.55)); action = 'DOWN'; }
    }
  }
  fs.writeFileSync(STATE, JSON.stringify(st));
  log('CYCLE#' + st.cyc + ' VERDICT counter=' + cntAfter + ' delta=' + delta + ' ok=' + r.ok + ' disp=' + disp + ' smoothed=' + (sm === null ? 'n/a' : sm) + ' => ' + action + ' size=' + st.size);
  if (cntAfter != null && cntAfter >= 95000) { log('GOAL_REACHED counter=' + cntAfter + ' cumOk=' + st.cumOk); fs.writeFileSync(STOPF, 'done'); }
}

(async () => {
  if (st.prevCounter === null) st.prevCounter = readCounter();
  while (true) {
    if (fs.existsSync(STOPF)) { log('STOP file seen - exiting'); break; }
    try { await cycle(); } catch (e) { log('CYCLE_ERR ' + e.message); await sleep(60000); }
  }
})();