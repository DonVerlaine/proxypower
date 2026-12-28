import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
const xfile = promisify(execFile);
const BS = String.fromCharCode(92); const Q = String.fromCharCode(34);
const CURL = 'C:' + BS + BS + 'Windows' + BS + 'System32' + BS + 'curl.exe';
const TMP = os.tmpdir();
const SC = 'C:' + BS + 'Users' + BS + 'Don Verlaine' + BS + 'Documents' + BS + 'proxypower' + BS + 'sidecar';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const WATCH = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const GOAL = 95000, MAXFIRED = 130000, SCAP = 500, RUN_CAP_MS = 13 * 3600 * 1000;
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'harvester_log.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
let S = { fired: 0, ok: 0 };
const stateFile = path.join(SC, 'harvest_state.json');
try { S = Object.assign(S, JSON.parse(fs.readFileSync(stateFile, 'utf8'))); } catch (e) {}
function saveState() { try { fs.writeFileSync(stateFile, JSON.stringify(S, null, 1)); } catch (e) {} }
let stopFiring = false;
async function readCounter() { try { const out = path.join(TMP, 'hv2_c_' + Math.floor(Math.random() * 1e6) + '.out'); const res = await xfile(CURL, ['-s', '--max-time', '20', '-A', UA, '-o', out, WATCH], { maxBuffer: 1024 * 1024 }); const h = fs.readFileSync(out, 'utf8'); try { fs.unlinkSync(out); } catch (e) {} const m = h.match(new RegExp('viewCount' + Q + ':' + Q + '(\\d+)')); return m ? parseInt(m[1]) : -1; } catch (e) { return -1; } }
async function runSession(proxy, idx) {
  const jar = path.join(TMP, 'hv2_jar_' + idx + '.txt');
  const page = await (async () => { const out = path.join(TMP, 'hv2_p_' + idx + '.out'); let res; try { res = await xfile(CURL, ['-s', '--compressed', '--max-time', '35', '-o', out, '-w', '\nHTTP=%{http_code}', '-x', 'http://' + proxy, '-A', UA, '-H', 'accept-language: en-US,en;q=0.9', '-c', jar, '-b', jar, WATCH], { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, stdout: '' }; } const lines = res.stdout.trim().split('\n'); const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0; let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {} try { fs.unlinkSync(out); } catch (e3) {} return { status, body }; })();
  if (page.status !== 200) return { ok: false, why: 'page' + page.status };
  const pb2 = extractJson(page.body, 'ytInitialPlayerResponse = ');
  const pr = pb2 ? JSON.parse(pb2) : null;
  const yb2 = extractJson(page.body, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
  if (!pr || !pr.playbackTracking || !pr.playbackTracking.videostatsPlaybackUrl) return { ok: false, why: 'notrack' };
  const pt = pr.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
  const st = ytcfg.XSRF_TOKEN || '';
  const n = cpn();
  const bfile = path.join(TMP, 'hv2_b_' + idx + '.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(st));
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
  const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const target = 177 * rnd(0.7, 1.0);
  const p1 = await (async () => { const out = path.join(TMP, 'hv2_pl_' + idx + '.out'); let res; try { res = await xfile(CURL, ['-s', '--compressed', '--max-time', '30', '-o', out, '-w', '\nHTTP=%{http_code}', '-x', 'http://' + proxy, '-A', UA, '-H', 'content-type: application/x-www-form-urlencoded', '-H', 'origin: https://www.youtube.com', '-H', 'referer: ' + WATCH, '-b', jar, '-c', jar, '--data-binary', '@' + bfile, pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200)], { maxBuffer: 1024 * 1024 }); } catch (e) { return { status: 0 }; } const lines = res.stdout.trim().split('\n'); try { fs.unlinkSync(out); } catch (e2) {} return { status: parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0 }; })();
  const marks = [35, 75, 115, 155, 170];
  const wts = [];
  for (const mk of marks) {
    if (mk > target) break;
    await new Promise(r2 => setTimeout(r2, mk === 35 ? 35000 : 40000));
    const w = await (async () => { const out = path.join(TMP, 'hv2_w_' + idx + '_' + mk + '.out'); let res; try { res = await xfile(CURL, ['-s', '--compressed', '--max-time', '30', '-o', out, '-w', '\nHTTP=%{http_code}', '-x', 'http://' + proxy, '-A', UA, '-H', 'content-type: application/x-www-form-urlencoded', '-H', 'origin: https://www.youtube.com', '-H', 'referer: ' + WATCH, '-b', jar, '-c', jar, '--data-binary', '@' + bfile, wtB + (wtB.includes('?') ? '&' : '?') + tail(mk.toFixed(3), (mk + 6).toFixed(3), Math.floor((mk + 6) * 1000))], { maxBuffer: 1024 * 1024 }); } catch (e) { return { status: 0 }; } const lines = res.stdout.trim().split('\n'); try { fs.unlinkSync(out); } catch (e2) {} return { status: parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0 }; })();
    wts.push(w.status);
  }
  try { fs.unlinkSync(bfile); } catch (e) {} try { fs.unlinkSync(jar); } catch (e2) {}
  return { ok: p1.status >= 200 && (wts.length === 0 || wts[0] >= 200), why: 'play' + p1.status + '/w' + wts.join(',') };
}
async function main() {
  log('HV2 START fired=' + S.fired + ' ok=' + S.ok);
  const t0 = Date.now();
  let active = 0, stop = false, goalReached = false;
  let queue = [];
  try { const cfg = JSON.parse(fs.readFileSync(path.join(SC, 'config.free.json'), 'utf8')); queue = cfg.pools.free.proxies.slice(); } catch (e) {}
  log('initial queue=' + queue.length);
  async function refill() {
    log('refill: running scout');
    try { await xfile('node', ['free_pool.mjs'], { cwd: SC, timeout: 300000, maxBuffer: 1024 * 1024 }); } catch (e) { log('scout ERR ' + String(e).slice(0, 80)); }
    try { const cfg = JSON.parse(fs.readFileSync(path.join(SC, 'config.free.json'), 'utf8')); const fresh = cfg.pools.free.proxies.filter(p2 => !queue.includes(p2)); queue.push(...fresh); log('refill done queue=' + queue.length); } catch (e) { log('refill read ERR'); }
  }
  const firers = [];
  for (let i = 0; i < 6; i++) { firers.push((async () => { let myIdx = 0; while (!stop && Date.now() - t0 < RUN_CAP_MS) { if (queue.length === 0) { await new Promise(r2 => setTimeout(r2, 4000)); continue; } const proxy = queue.shift(); if (!proxy) continue; active++; myIdx++; S.fired++; const idx = S.fired; const r = await runSession(proxy, idx); active--; if (r.ok) S.ok++; if (S.fired % 5 === 0) { log('fired=' + S.fired + ' ok=' + S.ok + ' active=' + active + ' queue=' + queue.length + ' last=' + r.why); saveState(); } } })()); }
  let lastCounterLog = 0;
  while (Date.now() - t0 < RUN_CAP_MS) {
    await new Promise(r2 => setTimeout(r2, 30000));
    const counter = await readCounter();
    log('counter=' + counter + ' fired=' + S.fired + ' ok=' + S.ok + ' active=' + active + ' queue=' + queue.length);
    saveState();
    if (counter >= GOAL) { log('GOAL REACHED counter=' + counter); stop = true; goalReached = true; break; }
    if (S.fired >= MAXFIRED) { log('MAXFIRED ' + S.fired); stop = true; break; }
    if (queue.length === 0 && active === 0) { await refill(); }
  }
  while (active > 0) { await new Promise(r2 => setTimeout(r2, 2000)); }
  log('HV2 EXIT fired=' + S.fired + ' ok=' + S.ok + ' goalReached=' + goalReached);
  process.exit(0);
}
main();
