// fleet.mjs v1.3 - all transport via curl (HTTP/2) - Bimmerbaby campaign
import fs from 'fs';
import { JSDOM } from 'jsdom';
import { buildURL, getHeaders, USER_AGENT, parseLooseJSON } from 'bgutils-js/utils';
import { BotGuardClient } from 'bgutils-js/botguard';
import { WebPoMinter } from 'bgutils-js/webpo';
import { execFile } from 'child_process';
import { promisify } from 'util';
import os from 'os';
import path from 'path';
const xfile = promisify(execFile);

const VIDEO_ID = 'eBkBodAO9a8';
const VIDEO_LEN = 177;
const REQUEST_KEY = 'O43z0dpjhgX20SCx4KAo';
const WATCH_URL = 'https://www.youtube.com/watch?v=' + VIDEO_ID;
const CHROME_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const CURL = process.platform === 'win32' ? 'C:\\Windows\\System32\\curl.exe' : 'curl';
const TMP = os.tmpdir();

const dom = new JSDOM('<!DOCTYPE html><html lang="en"><head><title></title></head><body></body></html>', { url: 'https://www.youtube.com/', referrer: 'https://www.youtube.com/', resources: { userAgent: USER_AGENT } });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, location: dom.window.location, origin: dom.window.origin });
if (!Reflect.has(globalThis, 'navigator')) Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator });

const cfg = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url)));
const args = process.argv.slice(2);
const TEST = args.includes('--test');
const N = TEST ? parseInt(args[args.indexOf('--test') + 1] || '10') : parseInt(args[args.indexOf('--run') + 1] || '11500');
const WINDOW_MIN = TEST ? 3 : parseInt(args[args.indexOf('--window') + 1] || '180');
const MAXC = TEST ? 5 : parseInt(process.env.MAXC || '450');
const LOOPS = TEST ? 2 : (cfg.loops || 4);
const USE_SABR = cfg.sabr === true;
const LE_BODY = Buffer.from(fs.readFileSync(new URL('./le0.b64', import.meta.url), 'utf8').trim(), 'base64');

const pools = Object.entries(cfg.pools);
function pickPool() { const ov = process.env.POOL; if (ov && cfg.pools[ov]) return { name: ov, ...cfg.pools[ov] }; const r = Math.random(); let acc = 0; for (const [name, p] of pools) { acc += p.share; if (r <= acc) return { name, ...p }; } return { name: pools[0][0], ...pools[0][1] }; }
function proxyUrl(p) { return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823); }
function cpn() { let s = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
const rnd = (a, b) => a + Math.random() * (b - a);

async function curlFetch(method, url, opts) {
  const id = opts.id + '_' + Math.floor(Math.random() * 1e9);
  const out = path.join(TMP, 'cf_' + id + '.out');
  const a = ['-s', '--compressed', '--max-time', String(opts.timeout || 45), '-x', opts.proxy, '-o', out, '-w', '\n%{http_code} %{size_download}'];
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.bodyFile) a.push('--data-binary', '@' + opts.bodyFile); else if (opts.body !== undefined) a.push('--data-binary', opts.body); }
  if (opts.range) a.push('-r', opts.range);
  a.push(url);
  const out2 = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 });
  const lines = out2.stdout.trim().split('\n'); const meta = lines[lines.length - 1].split(' ');
  const status = parseInt(meta[0].replace('HTTP=', '')) || 0;
  const billed = parseInt(meta[1].replace('DOWNLOADED=', '').replace('size_download=', '')) || 0;
  let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e) {}
  try { fs.unlinkSync(out); } catch (e2) {}
  return { status, billed, body };
}
let minter = null, mintChain = Promise.resolve();
async function getMinter() {
  if (minter) return minter;
  mintChain = (async () => {
    const page = await fetch('https://www.youtube.com', { headers: { accept: '*/*', 'user-agent': CHROME_UA } }).then(r => r.text());
    const ytcfg = JSON.parse(page.match(/ytcfg\.set\(([\s\S]+?)\);/)[1]);
    globalThis.yt = { config_: ytcfg }; globalThis.window.yt = globalThis.yt;
    const bgc = parseLooseJSON(page.match(/window\.ytAtN\(\s*({[\s\S]*?})\s*\)/)[1]).R.bgChallenge;
    const ijs = await fetch('https:' + bgc.interpreterUrl.privateDoNotAccessOrElseTrustedResourceUrlWrappedValue).then(r => r.text());
    new Function(ijs)();
    const bgClient = await BotGuardClient.create({ program: bgc.program, globalName: bgc.globalName, globalObject: globalThis });
    const wpo = []; const bgr = await bgClient.snapshot({ webPoSignalOutput: wpo });
    const it = await fetch(buildURL('GenerateIT'), { method: 'POST', headers: getHeaders(), body: JSON.stringify([REQUEST_KEY, bgr]) }).then(r => r.json());
    if (!it[0]) throw new Error('no integrity token');
    minter = await WebPoMinter.create({ integrityToken: it[0], estimatedTtlSecs: it[1], mintRefreshThreshold: it[2], websafeFallbackToken: it[3] }, wpo);
    console.error('[fleet] minter ready');
  })();
  await mintChain; return minter;
}

async function runSession(idx) {
  const pool = pickPool();
  const px = proxyUrl(pool);
  const jar = path.join(TMP, 'jar_' + idx + '_' + Math.floor(Math.random() * 1e6) + '.txt');
  let bytes = 0; const out = { idx, pool: pool.name, page: 0, play: 0, wt: 0, qoe: 0, bytes: 0, ok: false };
  async function loadPage(url) {
    const r = await curlFetch('GET', url, { id: 'pg' + idx + '_' + out.page, proxy: px, jar, headers: [['accept', 'text/html'], ['accept-language', 'en-US,en;q=0.9'], ['user-agent', CHROME_UA]] });
    bytes += r.billed; out.page++;
    return r;
  }
  function extractJson(html, marker) {
    const i = html.indexOf(marker);
    if (i < 0) return null;
    let start = html.indexOf('{', i);
    if (start < 0) return null;
    let d = 0, inStr = false, q = "";
    for (let j = start; j < html.length; j++) {
      const ch = html[j];
      if (inStr) { if (ch === "\\\"") { j++; continue; } if (ch === q) inStr = false; continue; }
      if (ch === "\"" || ch === "'") { inStr = true; q = ch; continue; }
      if (ch === "{") d++;
      else if (ch === "}") { d--; if (d === 0) return html.slice(start, j + 1); }
    }
    return null;
  }
  function parsePage(html) {
    let ytcfg = {};
    try { const yb = extractJson(html, "ytcfg.set("); if (yb) ytcfg = JSON.parse(yb); } catch (e) {}
    let pr = null;
    try { const pb = extractJson(html, "ytInitialPlayerResponse = "); if (pb) pr = JSON.parse(pb); } catch (e) {}
    return { ytcfg, pr };
  }
  async function stats(urlBase, extraParams, sessionToken, body) {
    const url = urlBase + (urlBase.includes('?') ? '&' : '?') + extraParams;
    const bfile = path.join(TMP, 'st_' + idx + '_' + Math.floor(Math.random() * 1e9) + '.txt');
    fs.writeFileSync(bfile, 'session_token=' + encodeURIComponent(sessionToken) + (body ? '&' + body : ''));
    const r = await curlFetch('POST', url, { id: 'st' + idx + '_' + out.wt, proxy: px, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', CHROME_UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH_URL]], bodyFile: bfile });
    bytes += r.billed; try { fs.unlinkSync(bfile); } catch (e) {}
    if (r.status === 204) out.ok204 = (out.ok204 || 0) + 1; return r.status;
  }
  const cw = cfg.cohorts; let roll = Math.random(), cohort = 'solo', acc = 0;
  for (const [k, w] of Object.entries(cw)) { acc += w; if (roll <= acc) { cohort = k; break; } }
  out.cohort = cohort;
  if (cohort === 'anchor') {
    const a = cfg.anchors[Math.floor(Math.random() * cfg.anchors.length)];
    const r1 = await loadPage('https://www.youtube.com/watch?v=' + a.id);
    const aP = parsePage(r1.body);
    if (aP.pr && aP.pr.playbackTracking && aP.pr.playbackTracking.videostatsWatchtimeUrl) {
      const b = aP.pr.playbackTracking.videostatsWatchtimeUrl.baseUrl || aP.pr.playbackTracking.videostatsWatchtimeUrl.url;
      const stA = (aP.ytcfg && aP.ytcfg.XSRF_TOKEN) || '';
      try { await stats(b, 'cpn=' + cpn() + '&ver=2&cmt=' + rnd(8, 14).toFixed(3) + '&fmt=398&fs=0&rt=' + rnd(14, 20).toFixed(3) + '&lact=' + Math.floor(rnd(15000, 21000)) + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB', stA, ''); out.wt++; } catch (e) {}
    }
  }
  let gateTries = 0, parsed = null;
  while (gateTries < 3) {
    const r = await loadPage(WATCH_URL);
    parsed = parsePage(r.body);
    if (!parsed.pr || !parsed.pr.playbackTracking) { try { fs.writeFileSync('fail_page_' + idx + '_' + gateTries + '.html', r.body); } catch (e2) {} }
    const prOk = parsed.pr && parsed.pr.playabilityStatus && parsed.pr.playabilityStatus.status === 'OK' && parsed.pr.playbackTracking;
    if (prOk) break;
    gateTries++;
    out.gated = (out.gated || 0) + 1;
  }
  const { ytcfg, pr } = parsed;
  if (!pr) { out.err = 1; return out; }
  const st = (ytcfg && ytcfg.XSRF_TOKEN) || '';
  const visitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || '';
  const pt = pr.playbackTracking || {};
  const pickB = (o) => o ? (o.baseUrl || o.url) : null;
  const wtB = pickB(pt.videostatsWatchtimeUrl), pbB = pickB(pt.videostatsPlaybackUrl), qoeB = pickB(pt.qoeUrl);
  if (!wtB || !pbB) { out.noTracking = true; return out; }
  if (USE_SABR) {
    const sabrUrl = pr.streamingData && pr.streamingData.serverAbrStreamingUrl;
    if (sabrUrl) {
      try { const m = await getMinter(); if (visitor) await m.mintAsWebsafeString(visitor); } catch (e) {}
      const b64 = fs.existsSync('sabr_template.b64') ? fs.readFileSync('sabr_template.b64', 'utf8').trim() : '';
      if (b64) {
        const bfile = path.join(TMP, 'sabr_' + idx + '.bin');
        fs.writeFileSync(bfile, Buffer.from(b64, 'base64'));
        try { const r = await curlFetch('POST', sabrUrl, { id: 'sb' + idx, proxy: px, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', CHROME_UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH_URL]], bodyFile: bfile, timeout: 60 }); bytes += r.billed; out.sabrStatus = r.status; } catch (e) { out.sabrStatus = 'ERR'; }
        try { fs.unlinkSync(bfile); } catch (e2) {}
      }
    }
  }
  const nonce = cpn();
  const tail = (n, cmt, rt, lact) => 'cpn=' + n + '&ver=2&cmt=' + cmt.toFixed(3) + '&fmt=398&fs=0&rt=' + rt.toFixed(3) + '&euri&lact=' + Math.floor(lact) + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB&mos=0';
  await new Promise(r2 => setTimeout(r2, TEST ? rnd(300, 900) : rnd(1500, 5000)));
  if (qoeB) { try { await stats(qoeB, 'fmt=398&afmt=251&cpn=' + nonce + '&el=detailpage&event=streamingstats&ns=yt', st, 'ctmp=dttg%3At.1%3Bdtt.1%3Bgl.0%3Bmtm.0%3Bdtta.0%2Cuser_intent_bh%3At.' + Math.floor(rnd(30, 90)) + '%3Bbh.0.000%3Bth.0.000%2Cesfw%3Ausbc.1%3Bhsu.1%2C'); out.qoe++; } catch (e) {} }
  for (let L = 0; L < LOOPS; L++) {
    const n = L === 0 ? nonce : cpn();
    const t0 = Date.now();
    for (let k = 0; k < 2; k++) { try { await stats(pbB, tail(n, 0.02, rnd(5, 7), rnd(5000, 7200)), st, ''); out.play++; } catch (e) {} }
    const target = VIDEO_LEN * (TEST ? 0.12 : rnd(cfg.session.retentionMin, cfg.session.retentionMax));
    const flushes = [10, 20, 30]; for (let t = 30 + (cfg.session.defaultFlush || 40); t < target; t += (cfg.session.defaultFlush || 40)) flushes.push(t);
    for (const ft of flushes) {
      const wait = (ft * 1000) - (Date.now() - t0); if (wait > 0) await new Promise(r2 => setTimeout(r2, wait));
      const cmt = (Date.now() - t0) / 1000; if (cmt > target) break;
      try { await stats(wtB, tail(n, Math.min(cmt, target), (Date.now() - t0) / 1000 + 6.2, (Date.now() - t0) * 1000 + 6200), st, ''); out.wt++; } catch (e) {}
    }
    if (L < LOOPS - 1) await new Promise(r2 => setTimeout(r2, TEST ? 300 : rnd(1500, 4000)));
  }
  if (cfg.logEvent) {
  try {
    const lefile = path.join(TMP, 'le_' + idx + '.bin');
    fs.writeFileSync(lefile, LE_BODY);
    const r = await curlFetch('POST', 'https://www.youtube.com/youtubei/v1/log_event?alt=json', { id: 'le' + idx, proxy: px, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', CHROME_UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH_URL], ['x-goog-api-format-version', '2']], bodyFile: lefile });
    bytes += r.billed; out.leStatus = r.status;
    try { fs.unlinkSync(lefile); } catch (e2) {}
  } catch (e) { out.leStatus = 'ERR'; } }  if (cohort === 'catalog') {
    const cP = parsePage((await loadPage('https://www.youtube.com/watch?v=' + cfg.catalog.id)).body);
    if (cP.pr && cP.pr.playbackTracking && cP.pr.playbackTracking.videostatsWatchtimeUrl) {
      const b = cP.pr.playbackTracking.videostatsWatchtimeUrl.baseUrl || cP.pr.playbackTracking.videostatsWatchtimeUrl.url;
      const stC = (cP.ytcfg && cP.ytcfg.XSRF_TOKEN) || '';
      try { await stats(b, 'cpn=' + cpn() + '&ver=2&cmt=' + rnd(15, 30).toFixed(3) + '&fmt=398&fs=0&rt=' + rnd(20, 36).toFixed(3) + '&lact=' + Math.floor(rnd(21000, 37000)) + '&state=playing&volume=100&cbr=Chrome&cbrver=124.0.0.0&c=WEB', stC, ''); out.wt++; } catch (e) {}
    }
  }
  out.ok = out.play >= 1 && out.wt >= 1; out.bytes = bytes;
  try { fs.unlinkSync(jar); } catch (e) {}
  return out;
}

const results = [];
let active = 0, done = 0;
async function launch(i) { active++; let r; try { r = await runSession(i); } catch (e) { r = { idx: i, err: String(e).slice(0, 140) }; } let tries = 1; while ((!r.ok) && tries < 3) { tries++; try { r = await runSession(i + tries * 100000); } catch (e2) { r = { idx: i, err: String(e2).slice(0, 140) }; } if (r && r.ok) { r.retries = tries; break; } } results.push(r); done++; active--; }
const interval = (WINDOW_MIN * 60 * 1000) / N;
const starters = [];
for (let i = 0; i < N; i++) {
  const d = TEST ? (i % MAXC) * 2500 + Math.floor(i / MAXC) * 9000 : Math.min(i * interval * rnd(0.4, 1.6), WINDOW_MIN * 60 * 1000 - 500);
  starters.push(new Promise(res => setTimeout(res, d)).then(() => launch(i)));
}
const t0 = Date.now();
const iv = setInterval(() => { console.error('[fleet] t+' + ((Date.now() - t0) / 1000).toFixed(0) + 's active=' + active + ' done=' + done + '/' + N); }, 5000);
await Promise.all(starters);
const okN = results.filter(r => r.ok).length;
const withB = results.filter(r => r.bytes);
const avgB = Math.round(withB.reduce((a, r) => a + r.billed || a + r.bytes, 0) / Math.max(1, withB.length));
const totalBilled = withB.reduce((a, r) => a + (r.bytes || 0), 0);
fs.writeFileSync('selftest_report.json', JSON.stringify({ total: N, ok: okN, avgBytesPerSession: avgB, totalBytes: totalBilled, gatedPages: results.reduce((a, r) => a + (r.gated || 0), 0), results: TEST ? results : results.slice(0, 12) }, null, 1));
console.log('FLEETTEST ' + JSON.stringify({ total: N, ok: okN, avgBilledPerSession: avgB, playStarts: results.reduce((a, r) => a + (r.play || 0), 0) }));
process.exit(0);
