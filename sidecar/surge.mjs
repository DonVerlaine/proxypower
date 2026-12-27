import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import os from 'os';
import path from 'path';
import { ProxyAgent } from 'undici';
const xfile = promisify(execFile);
const BS = String.fromCharCode(92); const Q = String.fromCharCode(34);
const CURL = 'C:' + BS + BS + 'Windows' + BS + 'System32' + BS + 'curl.exe';
const TMP = os.tmpdir();
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const TARGET = 'eBkBodAO9a8';
const WATCH = 'https://www.youtube.com/watch?v=' + TARGET;
const GOAL_OK = 12, SESSION_CAP = 6;
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
async function getList(url) { try { const t = await fetch(url, { signal: AbortSignal.timeout(15000) }).then(r => r.text()); return t.split(/\r?\n/).map(s3 => s3.trim()).filter(s3 => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(s3)); } catch (e) { return []; } }
async function curlSession(proxy, idx) {
  const jar = path.join(TMP, 'surge_jar_' + idx + '.txt');
  const proxyUrl = 'http://' + proxy;
  async function curl(method, url, opts) {
    const out = path.join(TMP, 'sg_' + idx + '_' + Math.floor(Math.random() * 1e9) + '.out');
    const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 40), '-o', out, '-w', '\nHTTP=%{http_code}'];
    if (proxyUrl) a.push('-x', proxyUrl);
    a.push('-b', jar); a.push('-c', jar);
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
  const page = await curl('GET', WATCH, { timeout: 35, headers: [['accept', 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'], ['accept-language', 'en-US,en;q=0.9'], ['user-agent', UA]] });
  if (page.status !== 200) return { proxy, ok: false, why: 'page ' + page.status };
  const pr2 = extractJson(page.body, 'ytInitialPlayerResponse = ');
  const pr = pr2 ? JSON.parse(pr2) : null;
  if (!pr || !pr.playbackTracking || !pr.playbackTracking.videostatsPlaybackUrl) return { proxy, ok: false, why: 'no-tracking' };
  const yb2 = extractJson(page.body, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
  const st = ytcfg.XSRF_TOKEN || '';
  const pt = pr.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
  const n = cpn();
  const bfile = path.join(TMP, 'sgb_' + idx + '.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(st));
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
  const playUrl = pbB + (pbB.includes('?') ? '&' : '?') + 'cpn=' + n + '&ver=2&cmt=0.02&fmt=398&fs=0&rt=6.1&euri&lact=6200&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const p1 = await curl('POST', playUrl, { timeout: 30, headers: hdrs, bodyFile: bfile });
  let wt1 = 0, wt2 = 0;
  await new Promise(r2 => setTimeout(r2, 35000));
  const w1url = wtB + (wtB.includes('?') ? '&' : '?') + 'cpn=' + n + '&ver=2&cmt=35.000&fmt=398&fs=0&rt=41.000&euri&lact=41000&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const w1 = await curl('POST', w1url, { timeout: 30, headers: hdrs, bodyFile: bfile }); wt1 = w1.status;
  await new Promise(r2 => setTimeout(r2, 40000));
  const w2url = wtB + (wtB.includes('?') ? '&' : '?') + 'cpn=' + n + '&ver=2&cmt=75.000&fmt=398&fs=0&rt=81.000&euri&lact=81000&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const w2 = await curl('POST', w2url, { timeout: 30, headers: hdrs, bodyFile: bfile }); wt2 = w2.status;
  try { fs.unlinkSync(bfile); } catch (e) {} try { fs.unlinkSync(jar); } catch (e2) {}
  return { proxy, ok: p1.status >= 200 && wt1 >= 200, why: 'play' + p1.status + '/wt' + wt1 + '/' + wt2 };
}
async function main() {
  const lists = ['https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=US&anonymity=all', 'https://www.proxy-list.download/api/v1/get?type=http&country=US', 'https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt', 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt'];
  const all = new Set();
  for (const u of lists) { const l = await getList(u); for (const p of l) all.add(p); }
  const cands = [...all].sort(() => Math.random() - 0.5).slice(0, 400);
  console.log('candidates=' + cands.length);
  let sessionsFired = 0, okSessions = 0, active = 0, tested = 0;
  const report = [];
  const results = await new Promise((resolve) => {
    let idx = 0, done = false;
    async function worker() {
      while (!done && idx < cands.length) {
        const p = cands[idx++]; tested++;
        try {
          const agent = new ProxyAgent('http://' + p);
          const html = await fetch(WATCH, { dispatcher: agent, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(12000) }).then(r => r.text());
          const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
          const pr = pb2 ? JSON.parse(pb2) : null;
          if (!(pr && pr.playabilityStatus && pr.playabilityStatus.status === 'OK' && pr.playbackTracking && pr.playbackTracking.videostatsWatchtimeUrl)) { continue; }
          console.log('PASS ' + p + ' -> firing session');
          while (active >= SESSION_CAP) await new Promise(r2 => setTimeout(r2, 300));
          active++; sessionsFired++;
          const r = await curlSession(p, sessionsFired);
          active--;
          report.push(r); if (r.ok) okSessions++;
          console.log('SESSION ' + p + ' ok=' + r.ok + ' (' + r.why + ') okSessions=' + okSessions);
          if (okSessions >= GOAL_OK) done = true;
        } catch (e) { }
      }
    }
    Promise.all([worker(), worker(), worker(), worker(), worker(), worker(), worker(), worker()]).then(() => resolve(report));
  });
  fs.writeFileSync('surge_report.json', JSON.stringify({ fired: sessionsFired, ok: okSessions, results: report }, null, 1));
  console.log('SURGE DONE fired=' + sessionsFired + ' ok=' + okSessions);
}
main();
