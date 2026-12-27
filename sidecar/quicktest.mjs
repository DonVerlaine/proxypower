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
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const WATCH = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
async function curlCall(method, url, opts) {
  const out = path.join(TMP, 'qt_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 40), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', 'http://' + opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  a.push('-X', 'POST'); if (opts.bodyFile) a.push('--data-binary', '@' + opts.bodyFile);
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, body: '' }; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {}
  return { status, body };
}
async function getPage(proxy) {
  const jar = path.join(TMP, 'qt_jar_' + Math.floor(Math.random() * 1e6) + '.txt');
  const out = path.join(TMP, 'qtp_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', '35', '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (proxy) a.push('-x', 'http://' + proxy);
  a.push('-A', UA); a.push('-H', 'accept-language: en-US,en;q=0.9'); a.push('-c', jar); a.push('-b', jar); a.push(WATCH);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return null; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  let html = ''; try { html = fs.readFileSync(out, 'utf8'); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {}
  if (status !== 200) return null;
  const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
  const pr = pb2 ? JSON.parse(pb2) : null;
  const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
  if (!pr || !pr.playbackTracking || !pr.playbackTracking.videostatsPlaybackUrl) return null;
  return { jar, pr, ytcfg };
}
async function pingFrom(ctx, proxy, tag, fullHeaders) {
  const pt = ctx.pr.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const st = ctx.ytcfg.XSRF_TOKEN || '';
  const bfile = path.join(TMP, 'qtb_' + tag + '.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(st));
  const hdrs = fullHeaders ? [
    ['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA],
    ['origin', 'https://www.youtube.com'], ['referer', WATCH],
    ['x-origin', 'https://www.youtube.com'],
    ['sec-fetch-site', 'same-origin'], ['sec-fetch-mode', 'cors'], ['sec-fetch-dest', 'empty'],
    ['accept', '*/*'], ['accept-encoding', 'gzip, deflate, br'], ['accept-language', 'en-US,en;q=0.9']
  ] : [
    ['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA],
    ['origin', 'https://www.youtube.com'], ['referer', WATCH]
  ];
  const n = cpn();
  const url = pbB + (pbB.includes('?') ? '&' : '?') + 'cpn=' + n + '&ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const r = await curlCall('POST', url, { proxy, jar: ctx.jar, headers: hdrs, bodyFile: bfile });
  try { fs.unlinkSync(bfile); } catch (e) {}
  return r.status;
}
console.log('--- TEST A: DIRECT from home IP (no proxy), minimal headers ---');
const ctxA = await getPage(null);
if (!ctxA) { console.log('A: page load failed'); } else {
  const s1 = await pingFrom(ctxA, null, 'A1', false);
  const s2 = await pingFrom(ctxA, null, 'A2', true);
  console.log('A: minimal-headers play=' + s1 + ' | full-headers play=' + s2);
}
console.log('--- TEST B: via fresh free proxy, full headers ---');
const lists = ['https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=US&anonymity=all', 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt'];
const all = new Set();
for (const u of lists) { try { const t = await fetch(u, { signal: AbortSignal.timeout(15000) }).then(r => r.text()); for (const p of t.split(/\r?\n/).map(s3 => s3.trim())) { if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(p)) all.add(p); } } catch (e) {} }
const cands = [...all].sort(() => Math.random() - 0.5).slice(0, 150);
let done = false;
for (const p of cands) {
  if (done) break;
  try {
    const agent = new ProxyAgent('http://' + p);
    const resp = await fetch(WATCH, { dispatcher: agent, headers: { 'user-agent': UA }, signal: AbortSignal.timeout(12000) });
    const html = await resp.text();
    const cookies = resp.headers.getSetCookie ? resp.headers.getSetCookie() : [];
    const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
    const pr = pb2 ? JSON.parse(pb2) : null;
    const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
    if (!(pr && pr.playabilityStatus && pr.playabilityStatus.status === 'OK')) continue;
    const jar = path.join(TMP, 'qtb_jar_' + Math.floor(Math.random() * 1e6) + '.txt');
    const lines = ['# Netscape HTTP Cookie File']; const exp = Math.floor(Date.now() / 1000) + 7200;
    for (const c of cookies) { const m = c.match(/^([^=]+)=([^;]*)/); if (m) lines.push('.youtube.com\tTRUE\t/\tFALSE\t' + exp + '\t' + m[1] + '\t' + m[2]); }
    fs.writeFileSync(jar, lines.join('\n') + '\n');
    const s = await pingFrom({ pr, ytcfg, jar }, p, 'B1', true);
    console.log('B: ' + p + ' play=' + s);
    if (s === 204) done = true;
  } catch (e) { }
}
console.log('QUICKTEST DONE');
