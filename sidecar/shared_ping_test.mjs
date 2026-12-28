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
const VID = 'eBkBodAO9a8';
const WATCH = 'https://www.youtube.com/watch?v=' + VID;
const N_VIEWS = 30;
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'shared_ping_test_log.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function extractJson(text, marker) { const i = text.indexOf(marker); if (i < 0) return null; let start = text.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < text.length; j++) { const ch = text[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return text.slice(start, j + 1); } } return null; }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'spt_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 30), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', 'http://' + opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.body !== undefined) a.push('--data-binary', opts.body); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, body: '' }; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  let body = '';
  try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {}
  return { status, body };
}
async function main() {
  log('SHARED-PING TEST START');
  // Step 1: load the watch page DIRECT (home IP = clean residential, proven gate-passer)
  const jar = path.join(TMP, 'shared_ping_jar.txt');
  const page = await curlS('GET', WATCH, { jar, timeout: 35, headers: [['accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'], ['accept-language', 'en-US,en;q=0.9'], ['user-agent', UA]] });
  log('base page http=' + page.status);
  if (page.status !== 200) { log('ABORT base fail'); process.exit(1); }
  // Step 2: parse tracking URLs + token from the page
  const pb2 = extractJson(page.body, 'ytInitialPlayerResponse = ');
  const pr = pb2 ? JSON.parse(pb2) : null;
  const yb2 = extractJson(page.body, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
  if (!pr || !pr.playbackTracking || !pr.playbackTracking.videostatsPlaybackUrl) { log('ABORT no tracking in page'); process.exit(1); }
  const pt = pr.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
  const st = ytcfg.XSRF_TOKEN || '';
  log('base: pbB=' + pbB.slice(0, 80) + '... token=' + (st ? 'Y(len ' + st.length + ')' : 'N'));
  // Step 3: harvest the exe's recently verified proxies from orchestrator_log
  const olog = fs.readFileSync(path.join(SC, 'orchestrator_log.txt'), 'utf8');
  const re = /via (\d+\.\d+\.\d+\.\d+:\d+)/g; let m2;
  const hot = [];
  while ((m2 = re.exec(olog)) !== null) { const p = m2[1]; if (!hot.includes(p)) hot.push(p); }
  const hotFresh = hot.slice(-60).reverse();
  log('hot_proxies=' + hotFresh.length);
  // Step 4: fire ping-only sessions — each through a DIFFERENT free proxy, all sharing the same base context
  const bfile = path.join(TMP, 'shared_ping_body.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(st));
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
  let fired = 0, ok204 = 0;
  const results = [];
  for (let i = 0; i < Math.min(N_VIEWS, hotFresh.length); i++) {
    const proxy = hotFresh[i];
    const n = cpn();
    const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
    const p1 = await curlS('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy, jar, headers: hdrs, bodyFile: bfile, timeout: 25 });
    await new Promise(r2 => setTimeout(r2, 35000));
    const w1 = await curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('35.000', '41.000', 41000), { proxy, jar, headers: hdrs, bodyFile: bfile, timeout: 25 });
    await new Promise(r2 => setTimeout(r2, 40000));
    const w2 = await curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('75.000', '81.000', 81000), { proxy, jar, headers: hdrs, bodyFile: bfile, timeout: 25 });
    fired++; if (p1.status === 204) ok204++;
    results.push({ i, proxy, play: p1.status, w1: w1.status, w2: w2.status });
    log('PING[' + i + '] via ' + proxy + ' play=' + p1.status + ' w1=' + w1.status + ' w2=' + w2.status);
  }
  fs.writeFileSync(path.join(SC, 'shared_ping_report.json'), JSON.stringify({ fired, ok204, results }, null, 1));
  log('SHARED-PING TEST DONE fired=' + fired + ' 204s=' + ok204);
  fs.writeFileSync(path.join(SC, 'shared_ping_done.flag'), String(ok204));
}
main();
