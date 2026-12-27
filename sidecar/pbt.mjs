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
const jar = path.join(TMP, 'pbt_jar.txt');
let pbB = null, wtB = null, st = null, used = null;
for (const cand of pool.slice(0, 12)) {
  const out = path.join(TMP, 'pbt_page.out');
  const a = ['-s', '--compressed', '--max-time', '35', '-o', out, '-w', '\nHTTP=%{http_code}', '-x', 'http://' + cand, '-A', UA, '-H', 'accept-language: en-US,en;q=0.9', '-c', jar, '-b', jar, WATCH];
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { continue; }
  const st0 = (res.stdout.match(/HTTP=(\d+)/) || ['', '0'])[1];
  console.log('PAGE ' + cand + ' -> ' + st0);
  if (st0 !== '200') continue;
  const html = fs.readFileSync(out, 'utf8');
  const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
  const pr = pb2 ? JSON.parse(pb2) : null;
  const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
  if (pr && pr.playbackTracking && pr.playbackTracking.videostatsPlaybackUrl) { pbB = pr.playbackTracking.videostatsPlaybackUrl.baseUrl || pr.playbackTracking.videostatsPlaybackUrl.url; wtB = pr.playbackTracking.videostatsWatchtimeUrl.baseUrl || pr.playbackTracking.videostatsWatchtimeUrl.url; st = ytcfg.XSRF_TOKEN || ''; used = cand; break; }
}
if (!pbB) { console.log('PBT ABORT no live proxy'); process.exit(0); }
console.log('PAGE OK via ' + used);
async function tryPost(tag, url, body) {
  const bfile = path.join(TMP, 'pbt_' + tag + '.txt');
  fs.writeFileSync(bfile, body);
  const out = path.join(TMP, 'pbt_out_' + tag + '.txt');
  const a = ['-s', '--compressed', '--max-time', '30', '-o', out, '-w', 'HTTP=%{http_code}', '-X', 'POST', '-x', 'http://' + used, '-A', UA, '-H', 'content-type: application/x-www-form-urlencoded', '-H', 'origin: https://www.youtube.com', '-H', 'referer: ' + WATCH, '-b', jar, '-c', jar, '--data-binary', '@' + bfile, url];
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return 'ERR'; }
  const m = res.stdout.match(/HTTP=(\d+)/);
  let rb = ''; try { rb = fs.readFileSync(out, 'utf8').slice(0, 60).replace(/\s+/g, ' '); } catch (e2) {}
  try { fs.unlinkSync(out); } catch (e3) {} try { fs.unlinkSync(bfile); } catch (e4) {}
  return (m ? m[1] : '?') + ' resp=' + rb;
}
const n1 = cpn();
const urlP = pbB + (pbB.includes('?') ? '&' : '?') + 'cpn=' + n1 + '&ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
console.log('P1 raw-token playback via proxy -> ' + (await tryPost('p1', urlP, 'session_token=' + st)));
const n2 = cpn();
const urlW = wtB + (wtB.includes('?') ? '&' : '?') + 'cpn=' + n2 + '&ver=2&cmt=35.000&fmt=398&fs=0&rt=41.000&euri&lact=41000&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
console.log('P2 raw-token watchtime via proxy -> ' + (await tryPost('p2', urlW, 'session_token=' + st)));
