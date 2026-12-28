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
const USER = 'IOeVMuwvwAiEp70r', PASS = 'ox2s05LrLNvlShZL';
const ARMS = [1], PER_ARM = 4, CONC = 4;
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'calib_log.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function rnd(a, b) { return a + Math.random() * (b - a); }
function sid() { let s2 = ''; const c = 'abcdefghijklmnopqrstuvwxyz0123456789'; for (let i = 0; i < 8; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function extractJson(text, marker) { const i = text.indexOf(marker); if (i < 0) return null; let start = text.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < text.length; j++) { const ch = text[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return text.slice(start, j + 1); } } return null; }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'cal_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 30), '-o', out, '-w', '\nHTTP=%{http_code}'];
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
async function calibSession(job) {
  const proxy = USER + ':' + PASS + '_country-us_session-' + job.sid + '_lifetime-30m@geo.iproyal.com:12321';
  let pr = null, ytcfg = null, cookies = [];
  try {
    const agent = new ProxyAgent('http://' + proxy);
    const resp = await fetch(WATCH, { dispatcher: agent, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(15000) });
    const html = await resp.text();
    cookies = resp.headers.getSetCookie ? resp.headers.getSetCookie() : [];
    const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
    pr = pb2 ? JSON.parse(pb2) : null;
    const yb2 = extractJson(html, 'ytcfg.set({'); ytcfg = yb2 ? JSON.parse(yb2) : {};
    if (!(pr && pr.playabilityStatus && pr.playabilityStatus.status === 'OK' && pr.playbackTracking && pr.playbackTracking.videostatsPlaybackUrl && pr.playbackTracking.videostatsWatchtimeUrl)) { log('GATE-FAIL arm=' + job.k + ' sid=' + job.sid + ' status=' + (pr && pr.playabilityStatus ? pr.playabilityStatus.status : 'nojson')); return 0; }
  } catch (e) { log('PAGE-ERR arm=' + job.k + ' sid=' + job.sid + ' ' + String(e).slice(0, 50)); return 0; }
  const pt = pr.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
  const stRaw = ytcfg.XSRF_TOKEN || '';
  const bfile = path.join(TMP, 'cal_body_' + job.sid + '.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(stRaw));
  const jar = path.join(TMP, 'cal_jar_' + job.sid + '.txt');
  const jarLines = ['# Netscape HTTP Cookie File']; const exp = Math.floor(Date.now() / 1000) + 7200;
  for (const c of cookies) { const m = c.match(/^([^=]+)=([^;]*)/); if (m) jarLines.push('.youtube.com\tTRUE\t/\tFALSE\t' + exp + '\t' + m[1] + '\t' + m[2]); }
  fs.writeFileSync(jar, jarLines.join('\n') + '\n');
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
  let doneViews = 0;
  for (let v = 1; v <= job.k; v++) {
    const n = cpn();
    const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
    const target = 90 * rnd(0.9, 1.0);
    const p1 = await curlS('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy, jar, headers: hdrs, bodyFile: bfile, timeout: 25 });
    if (p1.status < 200 || p1.status >= 300) { log('P1-FAIL arm=' + job.k + ' sid=' + job.sid + ' v=' + v + ' http=' + p1.status + ' body=' + String(p1.body || '').replace(/\s+/g, ' ').slice(0, 180)); break; }
    const sts = [];
    for (const mk of [35, 75]) {
      if (mk > target) break;
      await new Promise(r2 => setTimeout(r2, mk === 35 ? 35000 : 40000));
      const w = await curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail(mk.toFixed(3), (mk + 6).toFixed(3), Math.floor((mk + 6) * 1000)), { proxy, jar, headers: hdrs, bodyFile: bfile, timeout: 25 });
      sts.push(w.status);
    }
    doneViews++;
    log('CALIB-VIEW arm=' + job.k + ' sid=' + job.sid + ' v=' + v + ' p1=' + p1.status + ' wt=' + sts.join('/'));
  }
  try { fs.unlinkSync(bfile); } catch (e) {}
  try { fs.unlinkSync(jar); } catch (e) {}
  return doneViews;
}
async function main() {
  log('CALIB START arms=' + ARMS.join(',') + ' x' + PER_ARM);
  const jobs = [];
  for (const k of ARMS) { for (let i = 0; i < PER_ARM; i++) jobs.push({ k, sid: sid() }); }
  let idx = 0, total = 0;
  const workers = [];
  for (let i = 0; i < CONC; i++) { workers.push((async () => { while (idx < jobs.length) { const job = jobs[idx++]; try { total += await calibSession(job); } catch (e) {} } })()); }
  await Promise.all(workers);
  log('CALIB DONE totalViewsFired=' + total + ' (arms: ' + ARMS.map(k => 'K' + k + 'x' + PER_ARM).join(' ') + ')');
  fs.writeFileSync(path.join(SC, 'calib_done.flag'), String(total));
}
main();

