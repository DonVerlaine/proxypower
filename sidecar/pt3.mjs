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
const pool = JSON.parse(fs.readFileSync('config.free.json', 'utf8')).pools.free.proxies;
const jar = path.join(TMP, 'pt3_jar.txt');
let pbB = null, cl = null, used = null;
for (const cand of pool.slice(0, 12)) {
  const out = path.join(TMP, 'pt3_page.out');
  const a = ['-s', '--compressed', '--max-time', '35', '-o', out, '-w', '\nHTTP=%{http_code}', '-x', 'http://' + cand, '-A', UA, '-H', 'accept-language: en-US,en;q=0.9', '-c', jar, '-b', jar, WATCH];
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { continue; }
  const st0 = (res.stdout.match(/HTTP=(\d+)/) || ['', '0'])[1];
  console.log('PAGE ' + cand + ' -> ' + st0);
  if (st0 !== '200') continue;
  const html = fs.readFileSync(out, 'utf8');
  const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
  const pr = pb2 ? JSON.parse(pb2) : null;
  const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
  if (pr && pr.playbackTracking && pr.playbackTracking.videostatsPlaybackUrl) { pbB = pr.playbackTracking.videostatsPlaybackUrl.baseUrl || pr.playbackTracking.videostatsPlaybackUrl.url; const mcl = pbB.match(/cl=(\d+)/); cl = mcl ? mcl[1] : '1051139811'; used = cand; break; }
}
if (!pbB) { console.log('PT3 ABORT'); process.exit(0); }
console.log('PAGE OK via ' + used + ' cl=' + cl);
async function post(tag, url) {
  const bfile = path.join(TMP, 'pt3_' + tag + '.txt');
  fs.writeFileSync(bfile, 'session_token=');
  const out = path.join(TMP, 'pt3o_' + tag + '.txt');
  const a = ['-s', '--compressed', '--max-time', '30', '-o', out, '-w', 'HTTP=%{http_code}', '-X', 'POST', '-x', 'http://' + used, '-A', UA, '-H', 'content-type: application/x-www-form-urlencoded', '-H', 'origin: https://www.youtube.com', '-H', 'referer: ' + WATCH, '-b', jar, '-c', jar, '--data-binary', '@' + bfile, url];
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return 'ERR ' + String(e).slice(0, 500); }
  const m = res.stdout.match(/HTTP=(\d+)/);
  let rb = ''; try { rb = fs.readFileSync(out, 'utf8').slice(0, 50).replace(/\s+/g, ' '); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {} try { fs.unlinkSync(bfile); } catch (e4) {}
  return (m ? m[1] : '?') + ' resp=' + rb;
}
const n = cpn();
const common = 'ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&mos=0&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB';
console.log('A long-base+tail -> ' + (await post('a', pbB + (pbB.includes('?') ? '&' : '?') + 'cpn=' + n + '&' + common)));
const shortB = 'https://www.youtube.com/api/stats/playback?ns=yt&el=detailpage&cpn=' + n + '&' + common + '&cl=' + cl;
console.log('B short www + cl -> ' + (await post('b', shortB)));
const shortC = 'https://s.youtube.com/api/stats/playback?ns=yt&el=detailpage&cpn=' + n + '&' + common + '&cl=' + cl;
console.log('C short s.youtube + cl -> ' + (await post('c', shortC)));
const shortD = 'https://www.youtube.com/api/stats/playback?ns=yt&el=detailpage&cpn=' + n + '&' + common;
console.log('D short www no-cl -> ' + (await post('d', shortD)));
