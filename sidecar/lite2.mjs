import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import { ProxyAgent } from 'undici';
const xfile = promisify(execFile);
const BS = String.fromCharCode(92); const Q = String.fromCharCode(34);
const CURL = 'C:' + BS + BS + 'Windows' + BS + 'System32' + BS + 'curl.exe';
const TMP = os.tmpdir();
const SC = 'C:' + BS + 'Users' + BS + 'Don Verlaine' + BS + 'Documents' + BS + 'proxypower' + BS + 'sidecar';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const VID = 'eBkBodAO9a8';
const TARGET = 14, CONC = 5;
const API = 'https://www.youtube.com/youtubei/v1/player?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8&prettyPrint=false';
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'lite2_log.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'lt2_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 30), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', 'http://' + opts.proxy);
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.body !== undefined) a.push('--data-binary', opts.body); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, body: '' }; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  try { fs.unlinkSync(out); } catch (e3) {}
  return { status };
}
function extractJson(text, marker) { const i = text.indexOf(marker); if (i < 0) return null; let start = text.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < text.length; j++) { const ch = text[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return text.slice(start, j + 1); } } return null; }
const CLIENTS = [
  { n: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER', v: '2.0', xcn: '85', tv: true },
  { n: 'WEB', v: '2.20240401.01.00', xcn: '1' }
];
async function liteSession(proxy, arm) {
  let pr = null, usedClient = '';
  for (const cl of CLIENTS) {
    try {
      const agent = new ProxyAgent('http://' + proxy);
      const client = { clientName: cl.n, clientVersion: cl.v, hl: 'en', gl: 'US' };
      if (cl.tv) client.clientScreen = 'EMBED';
      const ctx = { videoId: VID, contentCheckOk: true, racyCheckOk: true, context: { client: client } };
      if (cl.tv) ctx.context.thirdParty = { embedUrl: 'https://www.youtube.com/' };
      const resp = await fetch(API, { method: 'POST', dispatcher: agent, headers: { 'content-type': 'application/json', 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9', 'x-youtube-client-name': cl.xcn, 'x-youtube-client-version': cl.v }, body: JSON.stringify(ctx), signal: AbortSignal.timeout(14000) });
      const txt = await resp.text();
      const j = extractJson(txt, '{') ? JSON.parse(extractJson(txt, '{')) : null;
      if (j && j.playabilityStatus && j.playabilityStatus.status === 'OK' && j.playbackTracking && j.playbackTracking.videostatsPlaybackUrl && j.playbackTracking.videostatsWatchtimeUrl) { pr = j; usedClient = cl.n; break; }
      log('GATE-FAIL arm=' + arm + ' proxy=' + proxy + ' client=' + cl.n + ' status=' + (j && j.playabilityStatus ? j.playabilityStatus.status : 'nojson'));
    } catch (e) { log('PROXY-ERR arm=' + arm + ' proxy=' + proxy + ' ' + String(e).slice(0, 50)); return 0; }
  }
  if (!pr) return 0;
  const pt = pr.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
  const n = cpn();
  const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0&el=detailpage&ns=yt&docid=' + VID;
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', 'https://www.youtube.com/']];
  const p1 = await curlS('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy, headers: hdrs, body: '', timeout: 25 });
  const w1 = await (async () => { await new Promise(r2 => setTimeout(r2, 35000)); return curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('35.000', '41.000', 41000), { proxy, headers: hdrs, body: '', timeout: 25 }); })();
  log('LITE2-OK arm=' + arm + ' client=' + usedClient + ' proxy=' + proxy + ' p1=' + p1.status + ' w1=' + w1.status);
  return 1;
}
async function main() {
  log('LITE2 START target=' + TARGET);
  const burned = new Set();
  try { for (const p of JSON.parse(fs.readFileSync(path.join(SC, 'burned.json'), 'utf8'))) burned.add(p); } catch (e) {}
  const hot = [];
  try {
    const olog = fs.readFileSync(path.join(SC, 'orchestrator_log.txt'), 'utf8');
    const re = /via (\d+\.\d+\.\d+\.\d+:\d+)/g; let m;
    while ((m = re.exec(olog)) !== null) { const p = m[1]; if (!hot.includes(p)) hot.push(p); }
  } catch (e) {}
  const hotFresh = hot.slice(-50).reverse().filter(p => !burned.has(p));
  log('hot_gate_passers=' + hotFresh.length);
  const jobs = hotFresh.slice(0, TARGET - 4).map(p => ({ p, arm: 'HOT' }));
  let raws = [];
  try { const t = await fetch('https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&anonymity=all', { signal: AbortSignal.timeout(15000) }).then(r => r.text()); raws = t.split(/\r?\n/).map(x => x.trim()).filter(p => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(p) && !burned.has(p) && !hotFresh.includes(p)); } catch (e) {}
  for (let i = raws.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = raws[i]; raws[i] = raws[j]; raws[j] = t; }
  for (const p of raws.slice(0, 12)) jobs.push({ p, arm: 'RAW' });
  log('jobs=' + jobs.length);
  let idx = 0, done = 0;
  const workers = [];
  for (let i = 0; i < CONC; i++) { workers.push((async () => { while (idx < jobs.length) { const job = jobs[idx++]; try { const r = await liteSession(job.p, job.arm); if (r) done++; } catch (e) {} } })()); }
  await Promise.all(workers);
  log('LITE2 DONE ok=' + done);
  fs.writeFileSync(path.join(SC, 'lite2_done.flag'), String(done));
}
main();

