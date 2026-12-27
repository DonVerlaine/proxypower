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
const jar = path.join(TMP, 'bodytest_jar.txt');
const out1 = path.join(TMP, 'bodytest_page.html');
const a1 = ['-s', '--compressed', '--max-time', '35', '-o', out1, '-w', '\nHTTP=%{http_code}', '-A', UA, '-H', 'accept-language: en-US,en;q=0.9', '-c', jar, '-b', jar, WATCH];
const r1 = await xfile(CURL, a1, { maxBuffer: 12 * 1024 * 1024 });
const html = fs.readFileSync(out1, 'utf8');
const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
const pr = pb2 ? JSON.parse(pb2) : null;
const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
const pt = pr.playbackTracking;
const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
console.log('=== BASE pbB ==='); console.log(pbB);
console.log('=== BASE wtB ==='); console.log(wtB);
const st = ytcfg.XSRF_TOKEN || '';
console.log('token raw head: ' + st.slice(0, 40) + '... len=' + st.length);
async function tryPost(tag, body, hdrs) {
  const bfile = path.join(TMP, 'bt_' + tag + '.txt');
  if (body !== null) fs.writeFileSync(bfile, body);
  const n = cpn();
  const url = pbB + (pbB.includes('?') ? '&' : '?') + 'cpn=' + n + '&ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const out = path.join(TMP, 'bt_out_' + tag + '.txt');
  const a = ['-s', '--compressed', '--max-time', '30', '-o', out, '-w', 'HTTP=%{http_code}', '-X', 'POST', '-A', UA, '-H', 'content-type: application/x-www-form-urlencoded', '-H', 'origin: https://www.youtube.com', '-H', 'referer: ' + WATCH, '-b', jar, '-c', jar];
  if (body !== null) a.push('--data-binary', '@' + bfile);
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return 'ERR ' + String(e).slice(0, 60); }
  const m = res.stdout.match(/HTTP=(\d+)/);
  let respBody = ''; try { respBody = fs.readFileSync(out, 'utf8').slice(0, 80).replace(/\s+/g, ' '); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {}
  try { fs.unlinkSync(bfile); } catch (e4) {}
  return (m ? m[1] : '?') + ' resp=' + respBody;
}
const h1 = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
console.log('B1 raw-token -> ' + (await tryPost('b1', 'session_token=' + st, h1)));
console.log('B2 no-body -> ' + (await tryPost('b2', null, h1)));
console.log('B3 encoded-token -> ' + (await tryPost('b3', 'session_token=' + encodeURIComponent(st), h1)));
console.log('B4 token-empty -> ' + (await tryPost('b4', 'session_token=', h1)));
console.log('B5 GET-style POST no token w/ full browser hdrs -> ' + (await tryPost('b5', 'session_token=' + st, [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH], ['x-origin', 'https://www.youtube.com'], ['sec-fetch-site', 'same-origin'], ['sec-fetch-mode', 'cors'], ['sec-fetch-dest', 'empty'], ['accept', '*/*']])));
