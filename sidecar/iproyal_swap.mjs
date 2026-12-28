// iproyal_config helper: run  node iproyal_swap.mjs <username> <password>
// builds sidecar/config.iproyal.json for the fleet (US residential, per-session sticky 30m)
import fs from 'fs';
const [,, user, pass] = process.argv;
if (!user || !pass) { console.log('usage: node iproyal_swap.mjs <username> <password>'); process.exit(1); }
const cfg = {
  videoId: 'eBkBodAO9a8',
  pools: { iproyal: { user: user, pass: pass + '_country-us_session-{rand}_lifetime-30m', gateway: 'geo.iproyal.com', rotatingPort: 12321, share: 1 } },
  session: { retentionMin: 0.7, retentionMax: 1, defaultFlush: 40 },
  cohorts: { solo: 1, anchor: 0, catalog: 0, search: 0 },
  anchors: [], catalog: { id: 'JFJxsSID-Dk' },
  loops: 1, sabr: false, logEvent: false, sticky: true
};
fs.writeFileSync('config.iproyal.json', JSON.stringify(cfg, null, 1));
console.log('WROTE config.iproyal.json - fire with: set FLEET_CONFIG=config.iproyal.json&& node fleet.mjs --run 8 --window 4');
