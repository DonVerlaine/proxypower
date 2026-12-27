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
const TARGET = 'eBkBodAO9a8';
const WATCH = 'https://www.youtube.com/watch?v=' + TARGET;
const GOAL_OK = 12, SESSION_CAP = 8;
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function jarFromCookies(cookies, domainFlag) {
  const lines = ['# Netscape HTTP Cookie File'];
  const exp = Math.floor(Date.now() / 1000) + 7200;
  for (const c of cookies) {
    const m = c.match(/^([^=]+)=([^;]*)/); if (!m) continue;
    lines.push('.youtube.com' + '\t' + 'TRUE' + '\t' + '/' + '\t' + 'FALSE' + '\t' + exp + '\t' + m[1] + '\t' + m[2]);
  }
  return lines.join('\n') + '\n';
}
async function curlPings(proxy, jar, pbB, wtB, token, tag) {
  async function curl(method, url, opts) {
    const out = path.join(TMP, 'sg2_' + tag + '_' + Math.floor(Math.random() * 1e9) + '.out');
    const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 30), '-o', out, '-w', '\nHTTP=%{http_code}'];
    if (proxy) a.push('-x', 'http://' + proxy);
    a.push('-b', jar); a.push('-c', jar);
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
  const bfile = path.join(TMP, 'sg2b_' + tag + '.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(token));
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH]];
  const tail = (c, rt, lact) => 'cpn=' + tag + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const r1 = await curl('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.02', '6.100', 6200), { headers: hdrs, bodyFile: bfile });
  await new Promise(r2 => setTimeout(r2, 35000));
  const r2 = await curl('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('35.000', '41.000', 41000), { headers: hdrs, bodyFile: bfile });
  await new Promise(r2 => setTimeout(r2, 40000));
  const r3 = await curl('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('75.000', '81.000', 81000), { headers: hdrs, bodyFile: bfile });
  try { fs.unlinkSync(bfile); } catch (e) {} try { fs.unlinkSync(jar); } catch (e2) {}
  return { play: r1.status, w1: r2.status, w2: r3.status };
}
async function main() {
  const lists = ['https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=US&anonymity=all', 'https://www.proxy-list.download/api/v1/get?type=http&country=US', 'https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt', 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt'];
  const all = new Set();
  for (const u of lists) { try { const t = await fetch(u, { signal: AbortSignal.timeout(15000) }).then(r => r.text()); for (const p of t.split(/\r?\n/).map(s3 => s3.trim())) { if (/^\d+\.\d+\.\d+\.\d+:\d+$/.test(p)) all.add(p); } } catch (e) {} }
  const cands = [...all].sort(() => Math.random() - 0.5).slice(0, 400);
  console.log('candidates=' + cands.length);
  let fired = 0, ok = 0, active = 0, tested = 0, idx = 0, stop = false;
  const report = [];
  async function worker() {
    while (!stop && idx < cands.length) {
      const p = cands[idx++]; tested++;
      try {
        const agent = new ProxyAgent('http://' + p);
        const resp = await fetch(WATCH, { dispatcher: agent, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(12000) });
        const html = await resp.text();
        const cookies = resp.headers.getSetCookie ? resp.headers.getSetCookie() : [];
        const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
        const pr = pb2 ? JSON.parse(pb2) : null;
        const yb2 = extractJson(html, 'ytcfg.set({'); const ytcfg = yb2 ? JSON.parse(yb2) : {};
        if (!(pr && pr.playabilityStatus && pr.playabilityStatus.status === 'OK' && pr.playbackTracking && pr.playbackTracking.videostatsWatchtimeUrl && pr.playbackTracking.videostatsPlaybackUrl)) continue;
        const pt = pr.playbackTracking;
        const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
        const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
        const st = ytcfg.XSRF_TOKEN || '';
        console.log('PASS ' + p + ' -> ping-session (cookies=' + cookies.length + ')');
        while (active >= SESSION_CAP) await new Promise(r2 => setTimeout(r2, 250));
        active++; fired++;
        const tag = cpn();
        const jarPath = path.join(TMP, 'sg2jar_' + tag + '.txt');
        fs.writeFileSync(jarPath, jarFromCookies(cookies));
        const r = await curlPings(p, jarPath, pbB, wtB, st, tag);
        active--;
        const sessOk = r.play >= 200 && r.w1 >= 200;
        report.push({ proxy: p, tag, ...r, ok: sessOk }); if (sessOk) ok++;
        console.log('SESSION ' + p + ' play=' + r.play + ' w1=' + r.w1 + ' w2=' + r.w2 + ' ok=' + sessOk + ' okTotal=' + ok);
        if (ok >= GOAL_OK) stop = true;
      } catch (e) { }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker(), worker(), worker(), worker(), worker()]);
  fs.writeFileSync('surge2_report.json', JSON.stringify({ fired, ok, report }, null, 1));
  console.log('SURGE2 DONE fired=' + fired + ' ok=' + ok);
}
main();
