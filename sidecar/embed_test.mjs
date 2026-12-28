import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import { ProxyAgent } from 'undici';
const xfile = promisify(execFile);
const BS = String.fromCharCode(92); const Q = String.fromCharCode(34);
const CURL = 'C:' + BS + BS + 'Windows' + BS + 'System32' + BS + 'curl.exe';
const TMP = os.tmpdir();
const SC = 'C:' + BS + 'Users' + BS + 'Don Verlaine' + BS + 'Documents' + BS + 'proxypower' + BS + 'sidecar';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const EMBED = 'https://www.youtube.com/embed/eBkBodAO9a8';
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'et_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 40), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', 'http://' + opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.bodyFile) a.push('--data-binary', '@' + opts.bodyFile); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, body: '' }; }
  const lines = res.stdout.trim().split('\n');
  const status = parseInt((lines[lines.length - 1].match(/HTTP=(\d+)/) || ['', '0'])[1]) || 0;
  return { status };
}
async function fetchEmbed(proxy) {
  try {
    const agent = new ProxyAgent('http://' + proxy);
    const resp = await fetch(EMBED, { dispatcher: agent, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(11000) });
    const html = await resp.text();
    const cookies = resp.headers.getSetCookie ? resp.headers.getSetCookie() : [];
    const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
    if (!(ytcfg && ytcfg.XSRF_TOKEN && cookies.length)) return null;
    return { ytcfg, cookies, len: html.length };
  } catch (e) { return null; }
}
async function main() {
  const log = m => { try { fs.appendFileSync(path.join(SC, 'embed_test_log.txt'), new Date().toISOString().slice(11, 19) + ' ' + m + '\n'); } catch (e) {} };
  let cands = [];
  try {
    const olog = fs.readFileSync(path.join(SC, 'orchestrator_log.txt'), 'utf8');
    const re = /via (\d+\.\d+\.\d+\.\d+:\d+)/g; let m; const seen = new Set();
    while ((m = re.exec(olog)) !== null) { const p = m[1]; if (!seen.has(p)) { seen.add(p); cands.push(p); } }
    cands = cands.slice(-60).reverse();
  } catch (e) {}
  if (cands.length < 5) {
    try {
      const t = await fetch('https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt', { signal: AbortSignal.timeout(15000) }).then(r => r.text());
      cands = t.split(/\r?\n/).map(s => s.trim()).filter(p => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(p)).slice(0, 300);
    } catch (e) { log('list fetch fail'); return; }
  }
  log('pool size=' + cands.length);
  let kit = null;
  try {
    const kitRaw = fs.readFileSync(path.join(SC, 'stats_kit.json'), 'utf8');
    kit = JSON.parse(kitRaw);
    log('kit loaded pbB=' + (kit.pbB || '').slice(0, 60));
  } catch (e) { log('no stats_kit.json - abort'); return; }
  let done = 0;
  for (const proxy of cands.slice(0, 40)) {
    if (done >= 8) break;
    const ctx = await fetchEmbed(proxy);
    if (!ctx) { log(proxy + ' embed-gate FAIL'); continue; }
    done++;
    const pbB = kit.pbB, wtB = kit.wtB;
    const stRaw = ctx.ytcfg.XSRF_TOKEN || '';
    const agent = new ProxyAgent('http://' + proxy);
    let playerPr = null;
    if (kit.apiKey && kit.clientVersion) {
      try {
        const body = JSON.stringify({ videoId: 'eBkBodAO9a8', contentCheckOk: true, racyCheckOk: true, context: { client: { clientName: kit.clientName, clientVersion: kit.clientVersion, hl: 'en', gl: 'US' } } });
        const apiResp = await fetch('https://www.youtube.com/youtubei/v1/player?key=' + kit.apiKey + '&prettyPrint=false', { method: 'POST', dispatcher: agent, headers: { 'content-type': 'application/json', 'user-agent': UA, 'x-youtube-client-name': '1', 'x-youtube-client-version': kit.clientVersion, 'origin': 'https://www.youtube.com' }, body, signal: AbortSignal.timeout(12000) });
        const j = await apiResp.json();
        if (j && j.playabilityStatus && j.playabilityStatus.status === 'OK' && j.playbackTracking && j.playbackTracking.videostatsPlaybackUrl) {
          playerPr = j;
          log(proxy + ' playerAPI OK status=OK');
        } else {
          log(proxy + ' playerAPI status=' + (j && j.playabilityStatus ? j.playabilityStatus.status : 'nojson'));
        }
      } catch (e) { log(proxy + ' playerAPI ERR ' + String(e).slice(0, 40)); }
    }
    const usePb = playerPr ? (playerPr.playbackTracking.videostatsPlaybackUrl.baseUrl || playerPr.playbackTracking.videostatsPlaybackUrl.url) : pbB;
    const useWt = playerPr ? (playerPr.playbackTracking.videostatsWatchtimeUrl.baseUrl || playerPr.playbackTracking.videostatsWatchtimeUrl.url) : wtB;
    const jar = path.join(TMP, 'et_jar_' + Math.floor(Math.random() * 1e9) + '.txt');
    const lines = ['# Netscape HTTP Cookie File']; const exp = Math.floor(Date.now() / 1000) + 7200;
    for (const c of ctx.cookies) { const m = c.match(/^([^=]+)=([^;]*)/); if (m) lines.push('.youtube.com\tTRUE\t/\tFALSE\t' + exp + '\t' + m[1] + '\t' + m[2]); }
    fs.writeFileSync(jar, lines.join('\n') + '\n');
    const bfile = path.join(TMP, 'et_b_' + Math.floor(Math.random() * 1e9) + '.txt');
    fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(stRaw));
    const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', EMBED]];
    const n = cpn();
    const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
    const p1 = await curlS('POST', usePb + (usePb.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy, timeout: 30, headers: hdrs, bodyFile: bfile });
    log(proxy + ' embed-page=' + ctx.len + 'B play=' + p1.status);
    if (p1.status >= 200) {
      for (const mk of [35, 75]) {
        setTimeout(() => { curlS('POST', useWt + (useWt.includes('?') ? '&' : '?') + tail(mk.toFixed(3), (mk + 6).toFixed(3), Math.floor((mk + 6) * 1000)), { proxy, timeout: 30, headers: hdrs, bodyFile: bfile }).then(w => log(proxy + ' wt' + mk + '=' + w.status)).catch(() => {}); }, mk * 1000);
      }
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  log('TEST BATCH DONE (watchtime results follow)');
}
main();
