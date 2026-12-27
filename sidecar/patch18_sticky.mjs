import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
let miss = 0;
function rep(from, to) { if (!s.includes(from)) { console.log('MISS: ' + from.slice(0, 60)); miss = 1; return; } s = s.split(from).join(to); }
rep("function proxyUrl(p) { return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823); }", "function proxyUrl(p) { if (!p || !p.gateway) return null; if (cfg.sticky === false || !p.stickyPorts) return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823); const port = p.stickyPorts[0] + Math.floor(Math.random() * (p.stickyPorts[1] - p.stickyPorts[0] + 1)); return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + port; }");
rep("const cfg = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url)));", "const cfg = JSON.parse(fs.readFileSync(process.env.FLEET_CONFIG || new URL('./config.json', import.meta.url), 'utf8'));");
rep("const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 45), '-x', opts.proxy, '-o', out, '-w', '\\nHTTP=%{http_code} DOWNLOADED=%{size_download}'];", "const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 45), '-o', out, '-w', '\\nHTTP=%{http_code} DOWNLOADED=%{size_download}'];\nif (opts.proxy) a.push('-x', opts.proxy);");
rep("const res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 });", "let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, billed: 0, body: '', curlErr: String((e && (e.stderr || e.message)) || e).replace(/\s+/g, ' ').slice(-400) }; }");
rep("bytes += r.billed; out.page++;", "bytes += r.billed; out.page++; if (r.curlErr) out.curlErr = r.curlErr; if (!out.pgStatus) out.pgStatus = r.status;");
rep('let bytes = 0; const out = { idx, pool: pool.name, page: 0, play: 0, wt: 0, qoe: 0, bytes: 0, ok: false, cohort: "solo" };', 'let bytes = 0; const out = { idx, pool: pool.name, port: (px.match(/:(\d+)$/) || ["", null])[1], page: 0, play: 0, wt: 0, qoe: 0, bytes: 0, ok: false, cohort: "solo" };');
s = s.split('slice(0, 140)').join('slice(0, 300)');
s = s.split('fleet.mjs v1.7').join('fleet.mjs v1.8 (sticky/direct pools, curl error capture, FLEET_CONFIG override)');
fs.writeFileSync('fleet.mjs', s);
let p = fs.readFileSync('poller.mjs', 'utf8');
if (p.includes('const FLOOR = 95000;')) { p = p.replace('const FLOOR = 95000;', "const FLOOR = parseInt(process.env.FLOOR || '95000', 10);"); fs.writeFileSync('poller.mjs', p); console.log('poller FLOOR -> env OK'); } else { console.log('poller FLOOR MISS'); miss = 1; }
console.log(miss ? 'FLEET PATCH INCOMPLETE' : 'FLEET PATCH OK v1.8');
