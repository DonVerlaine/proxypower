import { execFileSync } from 'child_process';
import fs from 'fs';
const SC = 'C:/Users/Don Verlaine/Documents/proxypower/sidecar';
const LOG = 'C:/pparm/vary_log.txt';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const log = m => { const l = new Date().toISOString().substr(11, 8) + ' ' + m; try { fs.appendFileSync(LOG, l + '\n'); } catch (e) {} console.log(l); };
const variants = [
  { L: 'a', label: 'slow-window (Poisson 60-240s spreads)', opts: { WINDOW_MIN: '1' } },
  { L: 'b', label: 'long-retention (retention 2.0x, deeper watch)', cfgPatch: { session: { retentionMin: 1.8, retentionMax: 2.2, defaultFlush: 40 } } },
  { L: 'c', label: 'sabr-full (stream ON, heaviest fidelity)', cfgPatch: { sabr: true } },
  { L: 'd', label: 'never-flush (defaultFlush 900 = analog signal)', cfgPatch: { session: { retentionMin: 0.7, retentionMax: 1, defaultFlush: 900 } } }
];
for (const v of variants) {
  try {
    const c = JSON.parse(fs.readFileSync(SC + '/config.free.json', 'utf8'));
    const pool = JSON.parse(fs.readFileSync(SC + '/pool_live.json', 'utf8'));
    const arr = (Array.isArray(pool) ? pool : pool.proxies || []).slice(-10);
    c.pools = { free: { proxies: arr, share: 1 } };
    if (v.cfgPatch) Object.assign(c.session, v.cfgPatch.session || {});
    if (v.cfgPatch && v.cfgPatch.sabr) c.sabr = true;
    c.loops = 1; c.cohorts = { solo: 1, anchor: 0, catalog: 0, search: 0 }; c.anchors = [];
    const cfgF = SC + '/config.var' + v.L + '.json';
    fs.writeFileSync(cfgF, JSON.stringify(c));
    const args = ['fleet.mjs', '--test', '6'];
    const env = Object.assign({}, process.env, { FLEET_CONFIG: 'config.var' + v.L + '.json', MAXC: '3' });
    if (v.opts) Object.assign(env, v.opts);
    log('VAR-' + v.L.toUpperCase() + ' START (' + v.label + ')');
    const out = execFileSync('node', args, { cwd: SC, env, timeout: 15 * 60 * 1000, encoding: 'utf8' });
    const m = out.match(/FLEETTEST (\{[^}]*\})/);
    log('VAR-' + v.L.toUpperCase() + ' RESULT ' + (m ? m[1] : 'NO-SCORE out=' + out.slice(-160).replace(/\n/g, ' ')));
  } catch (e) { log('VAR-' + v.L.toUpperCase() + ' ERR ' + (e.message || e).toString().slice(0, 160)); }
}
log('VARY-SWEEP COMPLETE');