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
const IPR = 'http://IOeVMuwvwAiEp70r:ox2s05LrLNvlShZL@geo.iproyal.com:12321';
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'pingwave_ipr_log.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function extractJson(text, marker) { const i = text.indexOf(marker); if (i < 0) return null; let start = text.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < text.length; j++) { const ch = text[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return text.slice(start, j + 1); } } return null; }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'pwipr_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 30), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', opts.proxy);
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
const jar0 = path.join(TMP, 'pwipr_jar0.txt');
const page = await curlS('GET', WATCH, { proxy: IPR, jar: jar0, timeout: 35, headers: [['accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'], ['accept-language', 'en-US,en;q=0.9'], ['user-agent', UA]] });
log('base http=' + page.status + ' len=' + page.body.length);
if (page.status !== 200) { log('ABORT'); process.exit(1); }
const pb2 = extractJson(page.body, 'ytInitialPlayerResponse = ');
const pr = pb2 ? JSON.parse(pb2) : null;
const yb2 = extractJson(page.body, 'ytcfg.set({');
const ytcfg = yb2 ? JSON.parse(yb2) : null;
if (!pr || !pr.playbackTracking || !pr.playbackTracking.videostatsPlaybackUrl) { log('ABORT no tracking'); process.exit(1); }
const pt = pr.playbackTracking;
const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
const st = ytcfg ? (ytcfg.XSRF_TOKEN || '') : '';
const cookieHdr = fs.readFileSync(jar0, 'utf8').split('\n').filter(l2 => l2 && !l2.startsWith('#')).map(l2 => { const pp = l2.split('\t'); return (pp[5] || '') + '=' + (pp[6] || ''); }).join('; ');
log('base: pbB=' + pbB.slice(0, 80) + '... token=' + (st ? 'Y' : 'N') + ' cookies=' + cookieHdr.length);
// fetch free proxy list for the ping IPs
let pool = [];
try { const t = await fetch('https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=all&anonymity=all', { signal: AbortSignal.timeout(15000) }).then(r => r.text()); pool = t.split(/\r?\n/).map(p2 => p2.trim()).filter(p2 => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(p2)); } catch (e) {}
for (let i = pool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t2 = pool[i]; pool[i] = pool[j]; pool[j] = t2; }
log('free_pool=' + pool.length);
const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
let ok204 = 0, total = 0;
for (let i = 0; i < Math.min(40, pool.length); i++) {
  const proxy = pool[i];
  const n = cpn();
  const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const p1 = await curlS('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy: IPR, jar: jar0, headers: hdrs, bodyFile: bfile, timeout: 25 });
  await new Promise(r2 => setTimeout(r2, 35000));
  const w1 = await curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('35.000', '41.000', 41000), { proxy: IPR, jar: jar0, headers: hdrs, bodyFile: bfile, timeout: 25 });
  await new Promise(r2 => setTimeout(r2, 40000));
  const w2 = await curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('75.000', '81.000', 81000), { proxy: IPR, jar: jar0, headers: hdrs, bodyFile: bfile, timeout: 25 });
  total++;
  if (p1.status === 204) ok204++;
  log('PING[' + i + '] via IPRoyal play=' + p1.status + ' w1=' + w1.status + ' w2=' + w2.status + ' (204s=' + ok204 + ')');
}
log('PINGWAVE-IPR DONE fired=' + total + ' play204=' + ok204);
fs.writeFileSync(path.join(SC, 'pingwave_ipr_done.flag'), String(ok204));

