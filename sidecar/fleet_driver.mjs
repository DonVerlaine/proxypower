import fs from 'fs';
import { spawn } from 'child_process';
import path from 'path';
const SC = 'C:' + String.fromCharCode(92) + 'Users' + String.fromCharCode(92) + 'Don Verlaine' + String.fromCharCode(92) + 'Documents' + String.fromCharCode(92) + 'proxypower' + String.fromCharCode(92) + 'sidecar';
const POOL = path.join(SC, 'pool_live.json');
const CFG = path.join(SC, 'config.free_live.json');
const LOG = path.join(SC, 'fleet_driver_log.txt');
const BATCH = parseInt(process.env.BATCH || '600', 10);
const log = m => { try { fs.appendFileSync(LOG, new Date().toISOString().slice(11, 19) + ' ' + m + '\n'); } catch (e) {} };
async function main() {
  log('FLEET DRIVER START batch=' + BATCH);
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
    const maxc = Math.min(1300, 200 + cycle * 150 * (mem > 1.2e9 ? 2 : 1));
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
      p.stderr.on('data', d => { const s = d.toString(); const m = s.match(/\[fleet\] t\+(\d+)s active=(\d+) done=(\d+)/); if (m && parseInt(m[1]) % 30 === 0) log('  t+' + m[1] + 's active=' + m[2] + ' done=' + m[3]); });
      const killT = setTimeout(() => { try { p.kill(); } catch (e) {} }, 9 * 60 * 1000);
      p.on('exit', () => { clearTimeout(killT); const mm = buf.match(/FLEETTEST (\{.*\})/); if (mm) log('  RESULT ' + mm[1]); resolve(); });
    });
    log('batch#' + cycle + ' done in ' + Math.round((Date.now() - t0) / 1000) + 's');
  }
}
main();
