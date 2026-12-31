import fs from 'fs';
const SC = 'C:/Users/Don Verlaine/Documents/proxypower/sidecar';
const base = JSON.parse(fs.readFileSync(SC + '/config.free.json', 'utf8'));
const pool = JSON.parse(fs.readFileSync(SC + '/pool_live.json', 'utf8'));
const arr = Array.isArray(pool) ? pool : (pool.proxies || []);
const fresh = arr.slice(-45);
function mk(videoId, proxies, n) {
  const c = JSON.parse(JSON.stringify(base));
  c.videoId = videoId;
  c.loops = 1;
  c.sessions = n;
  c.cohorts = { solo: 1, anchor: 0, catalog: 0, search: 0 };
  c.anchors = [];
  c.pools = proxies ? { free: { proxies, share: 1 } } : { direct: { share: 1 } };
  return c;
}
const ctl = process.env.CTL || 'mSeXTKI8Dzs';
fs.writeFileSync(SC + '/config.armA.json', JSON.stringify(mk('eBkBodAO9a8', fresh.slice(0, 12), 8), null, 1));
fs.writeFileSync(SC + '/config.armB.json', JSON.stringify(mk(ctl, fresh.slice(12, 44), 30), null, 1));
fs.writeFileSync(SC + '/config.armC.json', JSON.stringify(mk('eBkBodAO9a8', null, 8), null, 1));
const arms = [['A', 8, 4], ['B', 30, 8], ['C', 8, 3]];
for (const [L, n, mc] of arms) {
  const cmd = '@echo off\r\ncd /d C:\\Users\\Don Verlaine\\Documents\\proxypower\\sidecar\r\nset FLEET_CONFIG=config.arm' + L + '.json\r\nset MAXC=' + mc + '\r\nnode fleet.mjs --test ' + n + ' > C:\\pparm\\arm' + L + '_out.txt 2> C:\\pparm\\arm' + L + '_err.txt\r\n';
  fs.writeFileSync('C:/pparm/arm' + L + '.cmd', cmd);
}
console.log('ARMS_WRITTEN ctl=' + ctl + ' freshPool=' + fresh.length);