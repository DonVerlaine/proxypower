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
const WATCH = 'https://www.youtube.com/watch?v=' + VID;
const TARGET = 40, CONC = 8;
const API = 'https://www.youtube.com/youtubei/v1/player?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8&prettyPrint=false';
const LISTS = [
  'https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&anonymity=all',
  'https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt',
  'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt'
];
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'lite_test_log.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function rnd(a, b) { return a + Math.random() * (b - a); }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'lite_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 30), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', 'http://' + opts.proxy);
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.body !== undefined) a.push('--data-binary', opts.body); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, body: '' }; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {}
  return { status, body };
}
function extractJson(text, marker) { const i = text.indexOf(marker); if (i < 0) return null; let start = text.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < text.length; j++) { const ch = text[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return text.slice(start, j + 1); } } return null; }
const CLIENTS = [
  { n: 'TVHTML5_SIMPLY_EMBEDDED_PLAYER', v: '2.0', xcn: '85', key: 'AIzaSyDCU8hByM-4DrUqRUYnGn-3llEO78bcxq8', ua: 'Mozilla/5.0 (ChromiumStylePlatform) PlayStation/4.12' },
  { n: 'WEB', v: '2.20240401.01.00', xcn: '1', key: 'AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8', ua: UA },
  { n: 'ANDROID', v: '19.09.37', xcn: '21', key: 'AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w', ua: 'com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip' }
];
async function liteSession(proxy) {
  let pr = null, usedClient = '';
  for (const cl of CLIENTS) {
    try {
      const agent = new ProxyAgent('http://' + proxy);
      const client = { clientName: cl.n, clientVersion: cl.v, hl: 'en', gl: 'US' };
      if (cl.tv) client.clientScreen = 'EMBED';
      const ctx = { videoId: VID, contentCheckOk: true, racyCheckOk: true, context: { client: client } };
      if (cl.tv) ctx.context.thirdParty = { embedUrl: 'https://www.youtube.com/' };
      const liteApi = 'https://www.youtube.com/youtubei/v1/player?key=' + cl.key + '&prettyPrint=false'; const resp = await fetch(liteApi, { method: 'POST', dispatcher: agent, headers: { 'content-type': 'application/json', 'user-agent': cl.ua, 'accept-language': 'en-US,en;q=0.9', 'x-youtube-client-name': cl.xcn, 'x-youtube-client-version': cl.v }, body: JSON.stringify(ctx), signal: AbortSignal.timeout(14000) });
      const txt = await resp.text();
      const j = extractJson(txt, '{') ? JSON.parse(extractJson(txt, '{')) : null;
      if (j && j.playabilityStatus && j.playabilityStatus.status === 'OK' && j.playbackTracking && j.playbackTracking.videostatsPlaybackUrl && j.playbackTracking.videostatsWatchtimeUrl) { pr = j; usedClient = cl.n; break; }
      log('PLAYER-FAIL via ' + proxy + ' client=' + cl.n + ' status=' + (j && j.playabilityStatus ? j.playabilityStatus.status : 'nojson') + ' reason=' + (j && j.playabilityStatus ? String(j.playabilityStatus.reason || '').slice(0, 60) : ''));
    } catch (e) { log('PLAYER-ERR via ' + proxy + ' ' + String(e).slice(0, 60)); }
  }
  if (!pr) return 0;
  const pt = pr.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
  const n = cpn();
  const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0&el=detailpage&ns=yt&docid=' + VID;
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
  const target = 90 * rnd(0.9, 1.0);
  const p1 = await curlS('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy, headers: hdrs, body: '', timeout: 25 });
  if (p1.status < 200 || p1.status >= 300) { log('P1-FAIL via ' + proxy + ' http=' + p1.status); return 0; }
  const marks = [35, 75];
  const sts = [];
  for (const mk of marks) {
    if (mk > target) break;
    await new Promise(r2 => setTimeout(r2, mk === 35 ? 35000 : 40000));
    const w = await curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail(mk.toFixed(3), (mk + 6).toFixed(3), Math.floor((mk + 6) * 1000)), { proxy, headers: hdrs, body: '', timeout: 25 });
    sts.push(w.status);
  }
  log('LITE-OK client=' + usedClient + ' proxy=' + proxy + ' p1=' + p1.status + ' wt=' + sts.join('/'));
  return 1;
}
async function main() {
  log('LITE TEST START target=' + TARGET);
  const burned = new Set();
  try { for (const p of JSON.parse(fs.readFileSync(path.join(SC, 'burned.json'), 'utf8'))) burned.add(p); } catch (e) {}
  let cands = [];
  try { const olog = fs.readFileSync(path.join(SC, 'orchestrator_log.txt'), 'utf8'); const re = /via (\d+\.\d+\.\d+\.\d+:\d+)/g; let m2; while ((m2 = re.exec(olog)) !== null) { const p = m2[1]; if (!burned.has(p)) cands.push(p); } } catch (e) {}
  log('hot_from_log=' + cands.length);
  for (const u of LISTS) { try { const t = await fetch(u, { signal: AbortSignal.timeout(15000) }).then(r => r.text()); let added = 0; for (const raw of t.split(/\r?\n/)) { const p = raw.trim(); if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(p) && !burned.has(p) && !cands.includes(p)) { cands.push(p); added++; } } log('list ok +' + added + ' src=' + u.slice(8, 50)); } catch (e) { log('list FAIL ' + u.slice(8, 50) + ' ' + String(e).slice(0, 40)); } }
  cands = [...new Set(cands)]; for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = cands[i]; cands[i] = cands[j]; cands[j] = t; } cands = cands.filter(p => !hot.includes(p)); cands = hot.concat(cands);
  for (let i = cands.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = cands[i]; cands[i] = cands[j]; cands[j] = t; }
  log('candidates=' + cands.length);
  let idx = 0, done = 0, lit = 0;
  const workers = [];
  for (let i = 0; i < CONC; i++) {
    workers.push((async () => {
      while (done < TARGET && idx < cands.length) {
        const p = cands[idx++]; burned.add(p);
        try { const r = await liteSession(p); if (r) { lit++; done++; } } catch (e) { log('WRAP-ERR ' + String(e).slice(0, 50)); }
      }
    })());
  }
  await Promise.all(workers);
  log('LITE TEST DONE lit=' + lit + ' target=' + TARGET);
  fs.writeFileSync(path.join(SC, 'lite_done.flag'), String(lit));
}
main();

