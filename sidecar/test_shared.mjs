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
const jar0 = path.join(TMP, 'shared_jar.txt');
let pbB = null, wtB = null, st = null, used = null;
for (const cand of pool.slice(0, 12)) {
  const out = path.join(TMP, 'ts_page.out');
  const a = ['-s', '--compressed', '--max-time', '35', '-o', out, '-w', '\nHTTP=%{http_code}', '-x', 'http://' + cand, '-A', UA, '-H', 'accept-language: en-US,en;q=0.9', '-c', jar0, '-b', jar0, WATCH];
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { continue; }
  const st0 = (res.stdout.match(/HTTP=(\d+)/) || ['', '0'])[1];
  console.log('BASE-PAGE ' + cand + ' -> ' + st0);
  if (st0 !== '200') continue;
  const html = fs.readFileSync(out, 'utf8');
  const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
  const pr = pb2 ? JSON.parse(pb2) : null;
  const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
  if (pr && pr.playbackTracking && pr.playbackTracking.videostatsPlaybackUrl) { pbB = pr.playbackTracking.videostatsPlaybackUrl.baseUrl || pr.playbackTracking.videostatsPlaybackUrl.url; wtB = pr.playbackTracking.videostatsWatchtimeUrl.baseUrl || pr.playbackTracking.videostatsWatchtimeUrl.url; st = ytcfg.XSRF_TOKEN || ''; used = cand; break; }
}
if (!pbB) { console.log('TESTS ABORT no base page'); process.exit(0); }
fs.writeFileSync('shared_base.txt', pbB + '\n' + wtB);
console.log('BASE OK via ' + used);
console.log('pbB: ' + pbB.slice(0, 120) + '...');
async function pingTriple(idx, proxy, cpnV) {
  const jar = path.join(TMP, 'ts_jar_' + idx + '.txt');
  fs.copyFileSync(jar0, jar);
  const bfile = path.join(TMP, 'ts_b_' + idx + '.txt');
  fs.writeFileSync(bfile, 'session_token=');
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
  async function post(base, tail) { const out = path.join(TMP, 'ts_o_' + idx + '_' + Math.floor(Math.random() * 1e6) + '.out'); const a = ['-s', '--compressed', '--max-time', '30', '-o', out, '-w', '\nHTTP=%{http_code}', '-x', 'http://' + proxy, '-A', UA, '-b', jar, '-c', jar, '-X', 'POST', '-H', 'content-type: application/x-www-form-urlencoded', '-H', 'origin: https://www.youtube.com', '-H', 'referer: ' + WATCH, '--data-binary', '@' + bfile, base + (base.includes('?') ? '&' : '?') + tail]; let res; try { res = await xfile(CURL, a, { maxBuffer: 1024 * 1024 }); } catch (e) { return 'E'; } const m = res.stdout.match(/HTTP=(\d+)/); try { fs.unlinkSync(out); } catch (e2) {} return m ? m[1] : '?'; }
  const tail = (c, rt, lact) => 'cpn=' + cpnV + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const p1 = await post(pbB, tail('0.020', '6.100', 6200));
  await new Promise(r2 => setTimeout(r2, 35000));
  const w1 = await post(wtB, tail('35.000', '41.000', 41000));
  await new Promise(r2 => setTimeout(r2, 40000));
  const w2 = await post(wtB, tail('75.000', '81.000', 81000));
  try { fs.unlinkSync(bfile); } catch (e) {} try { fs.unlinkSync(jar); } catch (e2) {}
  console.log('PING[' + idx + '] ' + proxy + ' play=' + p1 + ' w1=' + w1 + ' w2=' + w2);
  return { idx, proxy, cpn: cpnV, play: p1, w1, w2 };
}
const targets = pool.filter(x => x !== used).slice(0, 20);
const report = [];
let i = 0;
for (const px of targets) { i++; const r = await pingTriple(i, px, cpn()); report.push(r); }
fs.writeFileSync('shared_report.json', JSON.stringify({ base_proxy: used, base: { pbB, wtB }, sessions: report }, null, 1));
console.log('SHARED-PING DONE fired=' + report.length);
