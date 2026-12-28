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
const SC = 'C:' + BS + 'Users' + BS + 'Don Verlaine' + BS + 'Documents' + BS + 'proxypower' + BS + 'sidecar';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const VID = 'eBkBodAO9a8';
const EMBED = 'https://www.youtube.com/embed/' + VID;
function GetTs() { return new Date().toISOString().slice(11, 19); }
function log(m) { try { fs.appendFileSync(path.join(SC, 'lite3_log.txt'), GetTs() + ' ' + m + '\n'); } catch (e) {} }
function cpn() { let s2 = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s2 += c[Math.floor(Math.random() * c.length)]; return s2; }
function extractJson(text, marker) { const i = text.indexOf(marker); if (i < 0) return null; let start = text.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < text.length; j++) { const ch = text[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return text.slice(start, j + 1); } } return null; }
async function curlS(method, url, opts) {
  const out = path.join(TMP, 'lt3_' + Math.floor(Math.random() * 1e9) + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 30), '-o', out, '-w', '\nHTTP=%{http_code}'];
  if (opts.proxy) a.push('-x', 'http://' + opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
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
async function lite3Session(proxy) {
  const tag = proxy ? 'proxy=' + proxy : 'DIRECT';
  const agent = proxy ? new ProxyAgent('http://' + proxy) : undefined;
  let resp;
  try {
    resp = await fetch(EMBED, { dispatcher: agent, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(15000) });
  } catch (e) { log('EMBED-ERR ' + tag + ' ' + String(e).slice(0, 50)); return 0; }
  const html = await resp.text();
  const cookies = resp.headers.getSetCookie ? resp.headers.getSetCookie() : [];
  const cookieHdr = cookies.map(c => c.split(';')[0]).join('; ');
  const yb = extractJson(html, 'ytcfg.set({');
  const ytcfg = yb ? JSON.parse(yb) : null;
  if (!ytcfg || !ytcfg.XSRF_TOKEN || !ytcfg.INNERTUBE_CONTEXT || !ytcfg.INNERTUBE_API_KEY) { log('EMBED-NOYTCFG ' + tag + ' len=' + html.length); return 0; }
  const api = 'https://www.youtube.com/youtubei/v1/player?key=' + ytcfg.INNERTUBE_API_KEY + '&prettyPrint=false';
  const attempts = [
    { label: 'WEB+embedCOOKIES', ctx: { client: { clientName: 'WEB', clientVersion: '2.20240401.01.00', hl: 'en', gl: 'US' } }, xcn: '1' },
    { label: 'EMBED56+3P', ctx: Object.assign({}, ytcfg.INNERTUBE_CONTEXT, { thirdParty: { embedUrl: 'https://www.youtube.com/' } }), xcn: String(ytcfg.INNERTUBE_CONTEXT_CLIENT_NAME || '56') }
  ];
  let pj = null, pj2 = null, usedLabel = '';
  for (const att of attempts) {
    const pbody = JSON.stringify({ context: att.ctx, videoId: VID, contentCheckOk: true, racyCheckOk: true });
    try {
      pj = await fetch(api, { method: 'POST', dispatcher: agent, headers: { 'content-type': 'application/json', 'user-agent': UA, 'cookie': cookieHdr, 'x-youtube-client-name': att.xcn, 'x-youtube-client-version': String(att.ctx.client.clientVersion || '') }, body: pbody, signal: AbortSignal.timeout(15000) });
    } catch (e) { log('PLAYER-ERR ' + tag + ' ' + String(e).slice(0, 50)); return 0; }
    const ptxt = await pj.text();
    pj2 = extractJson(ptxt, '{') ? JSON.parse(extractJson(ptxt, '{')) : null;
    const pstat = pj2 && pj2.playabilityStatus ? pj2.playabilityStatus.status : 'nojson';
    log('TRY ' + tag + ' v=' + att.label + ' http=' + pj.status + ' status=' + pstat + ' reason=' + (pj2 && pj2.playabilityStatus ? String(pj2.playabilityStatus.reason || '').slice(0, 60) : ''));
    if (pj2 && pj2.playabilityStatus && pj2.playabilityStatus.status === 'OK' && pj2.playbackTracking && pj2.playbackTracking.videostatsPlaybackUrl && pj2.playbackTracking.videostatsWatchtimeUrl) { usedLabel = att.label; break; }
    pj2 = null;
  }
  if (!pj2) return 0;
  const pt = pj2.playbackTracking;
  const pbB = pt.videostatsPlaybackUrl.baseUrl || pt.videostatsPlaybackUrl.url;
  const wtB = pt.videostatsWatchtimeUrl.baseUrl || pt.videostatsWatchtimeUrl.url;
  const n = cpn();
  const tail = (c, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + c + '&fmt=398&fs=0&rt=' + rt + '&euri&lact=' + lact + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  const bfile = path.join(TMP, 'lt3_body_' + Math.floor(Math.random() * 1e6) + '.txt');
  fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(ytcfg.XSRF_TOKEN));
  const hdrs = [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', UA], ['origin', 'https://www.youtube.com'], ['referer', EMBED], ['cookie', cookieHdr]];
  const p1 = await curlS('POST', pbB + (pbB.includes('?') ? '&' : '?') + tail('0.020', '6.100', 6200), { proxy, headers: hdrs, bodyFile: bfile, timeout: 25 });
  await new Promise(r2 => setTimeout(r2, 35000));
  const w1 = await curlS('POST', wtB + (wtB.includes('?') ? '&' : '?') + tail('35.000', '41.000', 41000), { proxy, headers: hdrs, bodyFile: bfile, timeout: 25 });
  try { fs.unlinkSync(bfile); } catch (e) {}
  log('LITE3-OK ' + tag + ' embed=' + html.length + 'B player=' + ptxt.length + 'B client=' + (ytcfg.INNERTUBE_CONTEXT_CLIENT_VERSION || '?') + ' p1=' + p1.status + ' w1=' + w1.status);
  return 1;
}
const proxy = process.argv[2] || '';
lite3Session(proxy).then(r => { log('LITE3 DONE r=' + r); fs.writeFileSync(path.join(SC, 'lite3_done.flag'), String(r)); process.exit(0); }).catch(e => { log('FATAL ' + String(e).slice(0, 80)); process.exit(1); });

