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
const WATCH = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
async function curl(method, url, opts) {
  const out = path.join(TMP, 'ps_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 45), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.bodyFile) a.push('--data-binary', '@' + opts.bodyFile); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, body: '', err: String(e).slice(-120) }; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {}
  return { status, body };
}
const jar = path.join(TMP, 'pagestats_jar.txt');
let page = null, used = null, pr = null, ytcfg = {};
for (const cand of pool.slice(0, 12)) {
  const p = await curl('GET', WATCH, { proxy: 'http://' + cand, jar, headers: [['accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'], ['accept-language', 'en-US,en;q=0.9'], ['user-agent', UA]] });
  console.log('PAGE ' + cand + ' -> ' + p.status + ' len=' + p.body.length);
  if (p.status !== 200) continue;
  const pb2 = extractJson(p.body, 'ytInitialPlayerResponse = ');
  const pr2 = pb2 ? JSON.parse(pb2) : null;
  if (pr2 && pr2.playabilityStatus && pr2.playabilityStatus.status === 'OK' && pr2.playbackTracking && pr2.playbackTracking.videostatsPlaybackUrl) { page = p; used = cand; pr = pr2; ytcfg = extractJson(p.body, 'ytcfg.set({') ? JSON.parse(extractJson(p.body, 'ytcfg.set({')) : {}; break; }
}
if (!pr) { console.log('NO GATE-PASS PROXY'); process.exit(0); }
const pt = pr.playbackTracking;
console.log('=== videostatsPlaybackUrl.baseUrl ===');
console.log(pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url);
console.log('=== videostatsWatchtimeUrl.baseUrl ===');
console.log(pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url);
console.log('=== qoeUrl.baseUrl ===');
console.log(pt.qoeUrl ? (pt.qoeUrl.baseUrl || pt.qoeUrl.url) : 'NONE');
const st = ytcfg.XSRF_TOKEN || '';
console.log('token=' + (st ? 'Y(len ' + st.length + ')' : 'N'));
const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
const hasCpn = pbB.indexOf('cpn=') >= 0;
console.log('base-has-cpn=' + hasCpn);
const fresh = cpn();
let urlA = pbB + (pbB.includes('?') ? '&' : '?') + 'cpn=' + fresh + '&ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
let urlB = pbB;
if (hasCpn) { urlB = pbB.replace(/cpn=[^&]+/, 'cpn=' + fresh) + (pbB.includes('ver=') ? '' : '&ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0'); }
const bfile = path.join(TMP, 'ps_body.txt');
fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(st));
const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
const rA = await curl('POST', urlA, { proxy: 'http://' + used, jar, headers: hdrs, bodyFile: bfile });
console.log('VARIANT-A append-cpn -> ' + rA.status + ' body=' + String(rA.body || '').slice(0, 100).replace(/\s+/g, ' '));
const rB = await curl('POST', urlB, { proxy: 'http://' + used, jar, headers: hdrs, bodyFile: bfile });
console.log('VARIANT-B replace-cpn -> ' + rB.status + ' body=' + String(rB.body || '').slice(0, 100).replace(/\s+/g, ' '));
