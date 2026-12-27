import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
const xfile = promisify(execFile);
const BS = String.fromCharCode(92); const Q = String.fromCharCode(34);
const CURL = 'C:' + BS + BS + 'Windows' + BS + 'System32' + BS + 'curl.exe';
const TMP = os.tmpdir();
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const WATCH = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
async function loadPage(jar, full) {
  const out = path.join(TMP, 'bt2_page_' + (full ? 'full' : 'min') + '.html');
  const a = ['-s', '--compressed', '--max-time', '35', '-o', out, '-w', '\nHTTP=%{http_code}', '-A', UA, '-c', jar, '-b', jar];
  if (full) { for (const h of [['accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8'], ['accept-language', 'en-US,en;q=0.9'], ['sec-ch-ua', '"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"'], ['sec-ch-ua-mobile', '?0'], ['sec-ch-ua-platform', '"Windows"'], ['sec-fetch-dest', 'document'], ['sec-fetch-mode', 'navigate'], ['sec-fetch-site', 'none'], ['sec-fetch-user', '?1'], ['upgrade-insecure-requests', '1']]) a.push('-H', h[0] + ': ' + h[1]); }
  else { a.push('-H', 'accept-language: en-US,en;q=0.9'); }
  a.push(WATCH);
  const res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 });
  const st0 = (res.stdout.match(/HTTP=(\d+)/) || ['', '0'])[1];
  const html = fs.readFileSync(out, 'utf8');
  return { st0, html };
}
async function tryPost(jar, pbB, tag) {
  const st = '';
  const bfile = path.join(TMP, 'bt2_' + tag + '.txt'); fs.writeFileSync(bfile, 'session_token=' + st);
  const n = cpn();
  const url = pbB + (pbB.includes('?') ? '&' : '?') + 'cpn=' + n + '&ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const out = path.join(TMP, 'bt2_out_' + tag + '.txt');
  const a = ['-s', '--compressed', '--max-time', '30', '-o', out, '-w', 'HTTP=%{http_code}', '-X', 'POST', '-A', UA, '-H', 'content-type: application/x-www-form-urlencoded', '-H', 'origin: https://www.youtube.com', '-H', 'referer: ' + WATCH, '-b', jar, '-c', jar, '--data-binary', '@' + bfile, url];
  const res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 });
  const m = res.stdout.match(/HTTP=(\d+)/);
  try { fs.unlinkSync(out); } catch (e) {} try { fs.unlinkSync(bfile); } catch (e2) {}
  return m ? m[1] : '?';
}
for (const full of [true, false]) {
  const jar = path.join(TMP, 'bt2_jar_' + (full ? 'full' : 'min') + '.txt');
  const { st0, html } = await loadPage(jar, full);
  const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
  const pr = pb2 ? JSON.parse(pb2) : null;
  const ps = pr && pr.playabilityStatus ? pr.playabilityStatus.status : 'NO-PR';
  const pbB = pr && pr.playbackTracking ? (pr.playbackTracking.videostatsPlaybackUrl.baseUrl || pr.playbackTracking.videostatsPlaybackUrl.url) : 'NONE';
  console.log('=== ' + (full ? 'FULL' : 'MIN') + '-header page: http=' + st0 + ' playability=' + ps);
  console.log('pbB: ' + pbB);
  if (pbB !== 'NONE') { const s = await tryPost(jar, pbB, full ? 'full' : 'min'); console.log('POST status: ' + s); }
}
