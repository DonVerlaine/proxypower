import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
let miss = 0;
function rep(from, to, tag) { if (!s.includes(from)) { console.log('MISS ' + tag); miss = 1; return; } s = s.split(from).join(to); console.log('OK ' + tag); }
rep("function proxyUrl(p) { if (!p || !p.gateway) return null;", "function proxyUrl(p) { if (!p || !p.gateway) return null; if (p.user && p.user.indexOf('{rand}') >= 0) { const su = p.user.split('{rand}').join(Math.random().toString(36).slice(2, 10)); return 'http://' + su + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823); }", 'session-template');
rep("const interval = (WINDOW_MIN * 60 * 1000) / N;", "const interval = (WINDOW_MIN * 60 * 1000) / N;\nlet inflight = 0; const MAXINFLIGHT = parseInt(process.env.MAXC || '450', 10);", 'inflight-decl');
rep("starters.push(new Promise(res => setTimeout(res, d)).then(() => launch(i)));", "starters.push(new Promise(res => setTimeout(res, d)).then(async () => { while (inflight >= MAXINFLIGHT) await new Promise(r2 => setTimeout(r2, 250)); inflight++; try { await launch(i); } finally { inflight--; } }));", 'inflight-wrap');
rep('// fleet.mjs v1.8 (sticky/direct pools, curl error capture, FLEET_CONFIG override)', '// fleet.mjs v1.8.4 (sticky/direct/multi-proxy/session-template pools, MAXC inflight cap, curl error capture, FLEET_CONFIG override)', 'header');
fs.writeFileSync('fleet.mjs', s);
console.log(miss ? 'PATCH22 INCOMPLETE' : 'PATCH22 OK v1.8.4');
