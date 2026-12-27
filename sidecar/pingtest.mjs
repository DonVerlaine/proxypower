import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import os from 'os';
import path from 'path';
const xfile = promisify(execFile);
const CURL = 'C:' + String.fromCharCode(92) + String.fromCharCode(92) + 'Windows' + String.fromCharCode(92) + 'System32' + String.fromCharCode(92) + 'curl.exe';
const TMP = os.tmpdir();
const Q = String.fromCharCode(34); const BS = String.fromCharCode(92);
const pool = JSON.parse(fs.readFileSync('config.free3.json', 'utf8')).pools.free.proxies;
const VIDEO = 'eBkBodAO9a8';
const WATCH = 'https://www.youtube.com/watch?v=' + VIDEO;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
async function curl(method, url, opts) {
  const out = path.join(TMP, 'pt_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 45), '-o', out, '-w', '\nHTTP=%{http_code} DOWNLOADED=%{size_download}'];
  if (opts.proxy) a.push('-x', opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.bodyFile) a.push('--data-binary', '@' + opts.bodyFile); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, billed: 0, body: '', curlErr: String((e && (e.stderr || e.message)) || e).slice(-200) }; }
  const parts = res.stdout.trim().split('\n'); const meta = parts[parts.length - 1].split(' ');
  const status = parseInt((meta.find(m => m.startsWith('HTTP=')) || 'HTTP=0').slice(5)) || 0;
  const billed = parseInt((meta.find(m => m.startsWith('DOWNLOADED=')) || 'DOWNLOADED=0').slice(11)) || 0;
  let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {}
  return { status, billed, body };
}
const jar = path.join(TMP, 'pingtest_jar.txt');
let page = null, pageProxy = null, ytcfg = {}, pr = null;
for (const cand of pool.slice(0, 12)) {
  const p = await curl('GET', WATCH, { proxy: 'http://' + cand, jar, headers: [['accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'], ['accept-language', 'en-US,en;q=0.9'], ['user-agent', UA]] });
  console.log('PAGE try ' + cand + ' -> ' + p.status + ' bytes=' + p.billed);
  if (p.status !== 200 || !p.body) continue;
  const yb2 = extractJson(p.body, 'ytcfg.set({'); const pb2 = extractJson(p.body, 'ytInitialPlayerResponse = ');
  const pr2 = pb2 ? JSON.parse(pb2) : null;
  const ok = pr2 && pr2.playabilityStatus && pr2.playabilityStatus.status === 'OK' && pr2.playbackTracking && pr2.playbackTracking.videostatsWatchtimeUrl;
  if (ok) { page = p; pageProxy = cand; ytcfg = yb2 ? JSON.parse(yb2) : {}; pr = pr2; break; }
  console.log('  gate-fail: ' + ((pr2 && pr2.playabilityStatus || {}).status || 'no-pr'));
}
if (!pr) { console.log('PINGTEST ABORT: no live verified proxy in pool'); process.exit(0); }
const pt = pr.playbackTracking;
const pickB = (o) => o ? (o.baseUrl || o.url) : null;
const wtB = pickB(pt.videostatsWatchtimeUrl), pbB = pickB(pt.videostatsPlaybackUrl);
const st = ytcfg.XSRF_TOKEN || '';
console.log('PAGE OK via ' + pageProxy + ' tracking=Y token=' + (st ? 'Y' : 'N'));
const rest = pool.filter(x => x !== pageProxy);
let fired = 0;
for (let i = 0; i < rest.length; i++) {
  const proxy = 'http://' + rest[i]; const n = cpn();
  const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c.toFixed(3) + '&fmt=398&fs=0&rt=' + rt.toFixed(3) + '&euri&lact=' + Math.floor(lact) + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const bfile = path.join(TMP, 'ptb_' + i + '.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(st));
  const p1 = await curl('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail(0.02, 6.1, 6200), { proxy, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]], bodyFile: bfile });
  fired++;
  console.log('PLAY ' + rest[i] + ' -> ' + p1.status + (p1.status !== 204 ? ' body=' + String(p1.body || '').slice(0, 60).replace(/\s+/g, ' ') : ''));
  setTimeout(async () => {
    const wtail = 'cpn=' + n + '&ver=2&cmt=35.000&fmt=398&fs=0&rt=41.000&euri&lact=41000&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
    try { const w1 = await curl('POST', wtB + (wtB.includes('?') ? '&' : '?') + wtail, { proxy, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]], bodyFile: bfile }); console.log('WT ' + rest[i] + ' -> ' + w1.status); } catch (e) { console.log('WT ERR ' + rest[i]); }
    try { fs.unlinkSync(bfile); } catch (e2) {}
  }, 35000 + i * 500);
}
setTimeout(() => { console.log('PINGTEST FIRED ' + fired + ' playback pings across ' + rest.length + ' proxies; counter verdict comes from ping_counter_monitor'); process.exit(0); }, 45000);
