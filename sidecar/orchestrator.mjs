import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import { ProxyAgent } from 'undici';
const xfile = promisify(execFile);
const BS = String.fromCharCode(92); const Q = String.fromCharCode(34);
const CURL = process.platform === 'win32' ? 'C:' + BS + 'Windows' + BS + 'System32' + BS + 'curl.exe' : 'curl';
const TMP = os.tmpdir();
const SC = path.dirname(fileURLToPath(import.meta.url));
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const WATCH = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const SUF = process.argv[2] ? '_' + process.argv[2] : '';
const GOAL = 95000, MAXFIRED = 135000, VERIFY_CONC = 1200, SCAP = 120, SESS_PER_PROXY = 3, FIRE_CONC = 0, REFRESH_MS = 20 * 60 * 1000, FIREQ_MAX = 3000;
const RUN_CAP_MS = 13 * 3600 * 1000;
const LISTS = [
 'https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt',
 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt',
 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/https.txt',
 'https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&anonymity=all',
 'https://www.proxy-list.download/api/v1/get?type=http',
 'https://raw.githubusercontent.com/mmpx12/proxy-list/master/http.txt',
 'https://raw.githubusercontent.com/mmpx12/proxy-list/master/https.txt',
 'https://raw.githubusercontent.com/roosterkid/openproxylist/main/HTTPS_RAW.txt',
 'https://raw.githubusercontent.com/clarketm/proxy-lists/master/proxies/list.txt',
 'https://raw.githubusercontent.com/zevtyardt/proxy-list/main/all.txt',
 'https://cdn.jsdelivr.net/gh/proxifly/free-proxy-list@main/proxies/all/data.txt',
 'https://raw.githubusercontent.com/zloi-user/hideip.me/master/http.txt',
 'https://raw.githubusercontent.com/sunny9577/proxy-scraper/master/generated/http_proxies.txt',
 'https://raw.githubusercontent.com/jetkai/proxy-list/main/online-proxies/txt/proxies-http.txt',
 'https://proxyspace.pro/http.txt',
 'https://api.openproxylist.xyz/http.txt',
 'https://api.proxyscrape.com/v3/?request=displayproxies&protocol=http&timeout=10000&country=all'
];
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'orchestrator_log' + SUF + '.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
function status(o) { try { fs.writeFileSync(path.join(SC, 'campaign_status' + SUF + '.json'), JSON.stringify(Object.assign({ ts: new Date().toISOString() }, o), null, 1)); } catch (e) {} }
const S = { fired: 0, ok: 0, verified: 0, tested: 0, phase: 'starting' };
let stopFiring = false, complete = false;
const burned = new Set(); const candidateSet = new Set(); const poolArr = [];
try { for (const p of JSON.parse(fs.readFileSync(path.join(SC, 'burned.json'), 'utf8'))) burned.add(p); } catch (e) {}
async function readCounter() { try { const out = path.join(TMP, 'orch_c_' + Math.floor(Math.random() * 1e6) + '.out'); const res = await xfile(CURL, ['-s', '--max-time', '20', '-A', UA, '-o', out, WATCH], { maxBuffer: 1024 * 1024 }); const h = fs.readFileSync(out, 'utf8'); try { fs.unlinkSync(out); } catch (e) {} const m = h.match(new RegExp('viewCount' + Q + ':' + Q + '(\\d+)')); return m ? parseInt(m[1]) : -1; } catch (e) { return -1; } }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'orch_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 40), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', 'http://' + opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.bodyFile) a.push('--data-binary', '@' + opts.bodyFile); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, body: '' }; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {}
  return { status, body };
}
let KIT = null;
try { KIT = JSON.parse(fs.readFileSync(path.join(SC, 'stats_kit.json'), 'utf8')); } catch (e) {}
const EMBED_URL = 'https://www.youtube.com/embed/eBkBodAO9a8';
async function fetchCtx(proxy, tmo) {
  const agent = new ProxyAgent('http://' + proxy);
  try {
    const resp = await fetch(WATCH, { dispatcher: agent, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(tmo || 11000) });
    const cookies = resp.headers.getSetCookie ? resp.headers.getSetCookie() : [];
    let html = '';
    let pr = null, ytcfg = null;
    const dec = new TextDecoder();
    const grab = () => {
      if (!pr) { try { const pb2 = extractJson(html, 'ytInitialPlayerResponse = '); if (pb2) { const p = JSON.parse(pb2); if (p && p.playbackTracking) pr = p; } } catch (e) {} }
      if (!ytcfg) { try { const yb2 = extractJson(html, 'ytcfg.set({'); if (yb2) { const y = JSON.parse(yb2); if (y && y.XSRF_TOKEN) ytcfg = y; } } catch (e) {} }
    };
    const reader = resp.body && resp.body.getReader ? resp.body.getReader() : null;
    if (reader) {
      let sinceGrab = 0;
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        html += dec.decode(chunk.value, { stream: true });
        sinceGrab += chunk.value.length;
        if (sinceGrab > 60000) { sinceGrab = 0; grab(); if (pr && ytcfg) { try { reader.cancel(); } catch (e) {} break; } if (html.length > 1150000) break; }
      }
    }
    grab();
    if (!pr || !ytcfg) return null;
    if (!(pr.playabilityStatus && pr.playabilityStatus.status === 'OK' && pr.playbackTracking && pr.playbackTracking.videostatsPlaybackUrl && pr.playbackTracking.videostatsWatchtimeUrl)) return null;
    return { pr, ytcfg, cookies };
  } catch (e) { return null; } finally { try { agent.close(); } catch (e2) {} }
}
async function runSession(proxy, ctx, idx) {
  activeSessions++;
  try {
    const pr = ctx.pr, ytcfg = ctx.ytcfg, cookies = ctx.cookies;
    if (stopFiring || activeSessions >= SCAP + 400) return false;
    const pt = pr.playbackTracking;
    const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
    const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
    const stRaw = ytcfg.XSRF_TOKEN || '';
    const jar = path.join(TMP, 'orch_jar_' + idx + '.txt');
    const lines = ['# Netscape HTTP Cookie File']; const exp = Math.floor(Date.now() / 1000) + 7200;
    for (const c of cookies) { const m = c.match(/^([^=]+)=([^;]*)/); if (m) lines.push('.youtube.com\tTRUE\t/\tFALSE\t' + exp + '\t' + m[1] + '\t' + m[2]); }
    fs.writeFileSync(jar, lines.join('\n') + '\n');
    const bfile = path.join(TMP, 'orch_b_' + idx + '.txt');
    fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(stRaw));
    const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
    const n = cpn();
    const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
    const target = 177 * rnd(0.7, 1.0);
    const t0ms = Date.now();
    const p1 = await curlS('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy, timeout: 12, headers: hdrs, bodyFile: bfile });
    S.fired++;
    const ok = p1.status >= 200;
    if (ok) S.ok++;
    for (const mk of [35, 75, 115, 155]) {
      if (mk > target) break;
      const delay = Math.max(200, (t0ms + mk * 1000) - Date.now());
      setTimeout(() => { curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail(mk.toFixed(3), (mk + 6).toFixed(3), Math.floor((mk + 6) * 1000)), { proxy, timeout: 30, headers: hdrs, bodyFile: bfile }).catch(() => {}); }, delay);
    }
    setTimeout(() => { try { fs.unlinkSync(bfile); } catch (e) {} try { fs.unlinkSync(jar); } catch (e2) {} }, Math.max(1500, (t0ms + target * 1000 + 6000) - Date.now()));
    return ok;
  } catch (e) { return false; } finally { activeSessions--; }
}
async function verifyAndFire(proxy, idx) { const ctx = await fetchCtx(proxy); if (!ctx) return false; S.verified++; return runSession(proxy, ctx, idx); }
let activeSessions = 0;
let candidates = [];
let fetchingLists = false;
async function refreshLists() {
  if (fetchingLists) return; fetchingLists = true;
  try {
    const results = await Promise.all(LISTS.map(u => fetch(u, { signal: AbortSignal.timeout(8000) }).then(r => r.text()).then(t => { log('list ok len=' + t.length + ' src=' + u.slice(8, 55)); return t; }).catch(e => { log('list FAIL ' + u.slice(8, 55)); return ''; })));
    let added = 0;
    for (const t of results) { for (const p of t.split(/\r?\n/).map(s2 => s2.trim())) { if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(p) && !burned.has(p) && !candidateSet.has(p)) { candidates.push(p); added++; } } }
    log('lists refreshed +' + added + ' candidates=' + candidates.length);
  } catch (e) { log('lists ERR ' + String(e).slice(0, 60)); } finally { fetchingLists = false; }
}
async function main() {
  log('ORCHESTRATOR START');
  S.counter = await readCounter();
  status(S);
  const t0 = Date.now();
  await refreshLists();
  S.lastRefresh = Date.now();
  let idx = 0;
  const fireQueue = []; let fireDone = false;
  const verifiers = []; for (let i = 0; i < VERIFY_CONC; i++) { verifiers.push((async () => { while (!complete && Date.now() - t0 < RUN_CAP_MS) { if (idx >= candidates.length) { await new Promise(r2 => setTimeout(r2, 3000)); continue; } const p = candidates[idx++]; burned.add(p); S.tested++; const ctx = await fetchCtx(p); if (ctx) { S.verified++; const pref = p.split(":")[0].split(".").slice(0, 3).join("."); if (poolArr.filter(q => q.split(":")[0].startsWith(pref + ".")).length < 4) { poolArr.push(p); if (poolArr.length > 2000) poolArr.shift(); } if (S.verified % 10 === 0) { try { fs.writeFileSync(path.join(SC, 'pool_live.json'), JSON.stringify(poolArr)); } catch (e) {} } if (!stopFiring && fireQueue.length < FIREQ_MAX) fireQueue.push({ proxy: p, ctx }); } if (S.tested % 50 === 0) status(S); } })()); }
  const firers = []; for (let i = 0; i < FIRE_CONC; i++) { firers.push((async () => { while (true) { const job = fireQueue.shift(); if (!job) { if (complete || Date.now() - t0 >= RUN_CAP_MS) return; await new Promise(r2 => setTimeout(r2, 1500)); continue; } let fails = 0; for (let u = 0; u < SESS_PER_PROXY; u++) { if (stopFiring || S.fired >= MAXFIRED) break; const ok = await runSession(job.proxy, job.ctx, S.fired + Math.floor(Math.random() * 1e6)); if (ok) { fails = 0; log('FIRED sess#' + S.fired + ' via ' + job.proxy + ' use#' + (u + 1)); } else { fails++; if (fails >= 3) break; } } } })()); }
  let lastCounterLog = 0, counter = -1, confirms = 0, confirmStart = 0;
  while (Date.now() - t0 < RUN_CAP_MS) {
    await new Promise(r2 => setTimeout(r2, 30000));
    const c = await readCounter();
    if (c >= 0) counter = c;
    S.counter = counter;
    S.phase = stopFiring ? 'draining' : 'firing';
    status(S);
    const hrs = Math.max(0.02, (Date.now() - t0) / 3600000); S.rate = Math.round(S.fired / hrs);
    log('counter=' + counter + ' fired=' + S.fired + ' ok=' + S.ok + ' active=' + activeSessions + ' cands=' + candidates.length + ' tested=' + S.tested + ' fireq=' + fireQueue.length + ' rate/h=' + S.rate + ' lite[xsrf=' + (S.liteXsrf || 0) + ' api=' + (S.liteApi || 0) + ' err=' + (S.liteErr || 0) + ' last=' + (S.liteLast || '-') + ']');
    if (counter >= GOAL) {
      if (!stopFiring) { stopFiring = true; log('GOAL REACHED counter=' + counter + ' - draining active sessions'); }
      if (activeSessions === 0) {
        if (confirmStart === 0) { confirmStart = Date.now(); confirms = 1; log('CONFIRM sequence started counter=' + counter); }
        else { confirms++; if (confirms >= 3) { complete = true; log('CAMPAIGN COMPLETE counter=' + counter + ' confirmed x' + confirms); break; } }
      }
    } else {
      confirmStart = 0; confirms = 0;
      if (S.fired >= MAXFIRED) { if (!stopFiring) { stopFiring = true; log('MAXFIRED ' + S.fired + ' - draining'); } }
      if (!fetchingLists && !stopFiring && (candidates.length === 0 || Date.now() - (S.lastRefresh || 0) > REFRESH_MS)) { S.lastRefresh = Date.now(); await refreshLists(); }
    }
  }
  S.phase = complete ? 'complete' : 'ended';
  status(S);
  log('ORCHESTRATOR EXIT complete=' + complete + ' fired=' + S.fired + ' ok=' + S.ok + ' counter=' + counter);
  try { if (powerholderPid) process.kill(powerholderPid); } catch (e) {}
  process.exit(0);
}
let powerholderPid = 0;
try { const ph = spawn('powershell', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', path.join(SC, 'powerholder.ps1')], { cwd: SC, detached: true, stdio: 'ignore' }); ph.on('error', () => {}); ph.unref(); powerholderPid = ph.pid; log('awake-lock holder pid=' + ph.pid); } catch (e) { log('powerholder spawn ERR'); }
process.on('unhandledRejection', e => { try { log('unhandledRejection ' + String(e).slice(0, 140)); } catch (e2) {} });
process.on('uncaughtException', e => { try { log('uncaughtException ' + String(e).slice(0, 140)); } catch (e2) {} });
main();
