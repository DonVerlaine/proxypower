// fleet.mjs v1.8.4 (sticky/direct/multi-proxy/session-template pools, MAXC inflight cap, curl error capture, FLEET_CONFIG override) - full stack: curl-h2, att/get challenge, SABR stream-alive, cohorts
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
const CURL = process.platform === 'win32' ? 'C:\\Windows\\System32\\curl.exe' : 'curl';
const TMP = os.tmpdir();
const VIDEO_ID = 'eBkBodAO9a8';
const VIDEO_LEN = 177;
const REQUEST_KEY = 'O43z0dpjhgX20SCx4KAo';
const WATCH_URL = 'https://www.youtube.com/watch?v=' + VIDEO_ID;
const UAS = ['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36', 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36', 'Mozilla/5.0 (Linux; Android 13; SM-S911B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36'];
let CHROME_UA = UAS[0];

const dom = new JSDOM('<!DOCTYPE html><html lang="en"><head><title></title></head><body></body></html>', { url: 'https://www.youtube.com/', referrer: 'https://www.youtube.com/', resources: { userAgent: USER_AGENT } });
Object.assign(globalThis, { window: dom.window, document: dom.window.document, location: dom.window.location, origin: dom.window.origin });
if (!Reflect.has(globalThis, 'navigator')) Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator });

const cfg = JSON.parse(fs.readFileSync(process.env.FLEET_CONFIG || new URL('./config.json', import.meta.url), 'utf8').replace(/^\uFEFF/, ''));
const args = process.argv.slice(2);
const TEST = args.includes('--test');
const N = TEST ? parseInt(args[args.indexOf('--test') + 1] || '10') : parseInt(args[args.indexOf('--run') + 1] || '7000');
const WINDOW_MIN = TEST ? 3 : parseInt(args[args.indexOf('--window') + 1] || '180');
const MAXC = TEST ? 5 : parseInt(process.env.MAXC || '450');
const LOOPS = TEST ? 2 : (cfg.loops || 6);
const USE_SABR = cfg.sabr === true;
const LE_BODY = Buffer.from(fs.readFileSync(new URL('./le0.b64', import.meta.url), 'utf8').trim(), 'base64');
const SABR_TEMPLATE = fs.readFileSync(new URL('./sabr_template.bin', import.meta.url));
const OLD_PO = Buffer.from('CAMSGxUeuLbJDJUC0pQOug8Engy8DM0BwAHjBbrcBA==', 'ascii');

const pools = Object.entries(cfg.pools);
function pickPool() { const ov = process.env.POOL; if (ov && cfg.pools[ov]) return { name: ov, ...cfg.pools[ov] }; const r = Math.random(); let acc = 0; for (const [name, p] of pools) { acc += p.share; if (r <= acc) return { name, ...p }; } return { name: pools[0][0], ...pools[0][1] }; }
function proxyUrl(p) { if (!p) return null; if (p.proxies && p.proxies.length) return p.proxies[Math.floor(Math.random() * p.proxies.length)]; if (!p.gateway) return null; if (p.user && p.user.indexOf('{rand}') >= 0) { const su = p.user.split('{rand}').join(Math.random().toString(36).slice(2, 10)); return 'http://' + su + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823); } if (p.pass && p.pass.indexOf('{rand}') >= 0) { const sp = p.pass.split('{rand}').join(Math.random().toString(36).slice(2, 10)); return 'http://' + p.user + ':' + sp + '@' + p.gateway + ':' + (p.rotatingPort || 823); } if (p.proxies && p.proxies.length) return p.proxies[Math.floor(Math.random() * p.proxies.length)]; if (cfg.sticky === false || !p.stickyPorts) return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823); const port = p.stickyPorts[0] + Math.floor(Math.random() * (p.stickyPorts[1] - p.stickyPorts[0] + 1)); return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + port; }
function cpn() { let s = ''; const c = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'; for (let i = 0; i < 16; i++) s += c[Math.floor(Math.random() * c.length)]; return s; }
const rnd = (a, b) => a + Math.random() * (b - a);

async function curlFetch(method, url, opts) {
  const id = opts.id + '_' + Math.floor(Math.random() * 1e9);
  const out = path.join(TMP, 'cf_' + id + '.out');
  const a = ['-s', '-L', '--compressed', '--max-time', String(opts.timeout || 45), '-o', out, '-w', '\nHTTP=%{http_code} DOWNLOADED=%{size_download}'];
if (opts.proxy) a.push('-x', opts.proxy);
  if (opts.jar) { a.push('-b', opts.jar); a.push('-c', opts.jar); }
  for (const h of (opts.headers || [])) a.push('-H', h);
  if (method === 'POST') { a.push('-X', 'POST'); if (opts.bodyFile) a.push('--data-binary', '@' + opts.bodyFile); }
  a.push(url);
  let res; try { res = await xfile(CURL, a, { maxBuffer: 12 * 1024 * 1024 }); } catch (e) { return { status: 0, billed: 0, body: '', curlErr: String((e && (e.stderr || e.message)) || e).replace(/\s+/g, ' ').slice(-400) }; }
  const parts = res.stdout.trim().split('\n');
  const meta = parts[parts.length - 1].split(' ');
  const status = parseInt((meta.find(m => m.startsWith('HTTP=')) || 'HTTP=0').slice(5)) || 0;
  const billed = parseInt((meta.find(m => m.startsWith('DOWNLOADED=')) || 'DOWNLOADED=0').slice(11)) || 0;
  let body = ''; try { body = fs.readFileSync(out, 'utf8'); } catch (e) {}
  try { fs.unlinkSync(out); } catch (e2) {}
  return { status, billed, body };
}
function extractJson(html, marker) {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  let start = html.indexOf("{", i + marker.length - 1);
  if (start < 0) return null;
  let d = 0, inStr = false;
  for (let j = start; j < html.length; j++) {
    const ch = html[j];
    if (inStr) { if (ch === "\\\\") { j++; continue; } if (ch === "\"") inStr = false; continue; }
    if (ch === "\"") inStr = true;
    if (ch === "{") d++;
    else if (ch === "}") { d--; if (d === 0) return html.slice(start, j + 1); }
  }
  return null;
}
function parsePage(html) {
  let ytcfg = {};
  try { const yb = extractJson(html, "ytcfg.set({"); if (yb) ytcfg = JSON.parse(yb); } catch (e) {}
  let pr = null;
  try { const pb = extractJson(html, "ytInitialPlayerResponse = "); if (pb) pr = JSON.parse(pb); } catch (e) {}
  return { ytcfg, pr };
}

let minter = null, mintChain = Promise.resolve();
async function getMinter() {
  if (minter) return minter;
  mintChain = (async () => {
    const page = await fetch("https://www.youtube.com", { headers: { accept: "*/*", "user-agent": CHROME_UA }, signal: AbortSignal.timeout(20000) }).then(r => r.text());
    const ytcfg = JSON.parse(extractJson(page, "ytcfg.set({"));
    globalThis.yt = { config_: ytcfg }; globalThis.window.yt = globalThis.yt;
    let bgc = null;
    try { const atn = extractJson(page, "window.ytAtN("); const atd = atn ? JSON.parse(atn) : null; if (atd && atd.R && atd.R.bgChallenge) bgc = atd.R.bgChallenge; } catch (e) {}
    if (!bgc) {
      const attResp = await fetch("https://www.youtube.com/youtubei/v1/att/get?prettyPrint=false", { method: "POST", headers: { "content-type": "application/json", "user-agent": CHROME_UA, "x-goog-api-format-version": "2" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: ytcfg.INNERTUBE_CLIENT_VERSION, hl: "en", gl: "US" } }, engagementType: "ENGAGEMENT_TYPE_UNBOUND" }), signal: AbortSignal.timeout(20000) }).then(r => r.json());
      bgc = attResp.bgChallenge;
    }
    if (!bgc || !bgc.program) throw new Error("no bgChallenge");
    const ijs = await fetch("https:" + bgc.interpreterUrl.privateDoNotAccessOrElseTrustedResourceUrlWrappedValue, { signal: AbortSignal.timeout(20000) }).then(r => r.text());
    new Function(ijs)();
    const bgClient = await BotGuardClient.create({ program: bgc.program, globalName: bgc.globalName, globalObject: globalThis });
    const wpo = []; const bgr = await bgClient.snapshot({ webPoSignalOutput: wpo });
    const it = await fetch(buildURL("GenerateIT"), { method: "POST", headers: getHeaders(), body: JSON.stringify([REQUEST_KEY, bgr]) }).then(r => r.json());
    if (!it[0]) throw new Error("no integrity token");
    minter = await WebPoMinter.create({ integrityToken: it[0], estimatedTtlSecs: it[1], mintRefreshThreshold: it[2], websafeFallbackToken: it[3] }, wpo);
    console.error("[fleet] minter ready via att/get");
  })();
  await mintChain; return minter;
}

const MOBILE_UAS = ["Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36", "Mozilla/5.0 (Linux; Android 14; SM-S918B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36", "Mozilla/5.0 (Linux; Android 15; SM-A546B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36"];

async function runSession(idx) {
  CHROME_UA = UAS[Math.floor(Math.random() * UAS.length)];
  const cbrVer = (CHROME_UA.match(/Chrome\/(\d+)/) || [])[1] || "124";
  const vol = [100, 100, 100, 85, 70][Math.floor(Math.random() * 5)];
  const q1 = Math.floor(Math.random() * 90 + 10), q2 = Math.floor(Math.random() * 90 + 10);
  let pool = pickPool(), px = proxyUrl(pool);
  for (let pi = 0; pi < 5 && usedPx.has(px); pi++) { pool = pickPool(); px = proxyUrl(pool); }
  usedPx.add(px);
  const jar = path.join(TMP, "jar_" + idx + "_" + Math.floor(Math.random() * 1e6) + ".txt");
  try { fs.writeFileSync(jar, "# Netscape HTTP Cookie File\n.youtube.com\tTRUE\t/\tTRUE\t0\tSOCS\tCAI\n.youtube.com\tTRUE\t/\tTRUE\t0\tCONSENT\tYES+cb.20240101-00-p0.en+FX+419\n"); } catch (e) {} // EU-consent bypass - pre-seeded SOCS/CONSENT stops the watch-page 302 consent redirect (fix 2027-01-02)
  let bytes = 0; const out = { idx, pool: pool.name, port: (px ? (px.match(/:(\d+)$/) || ["", null])[1] : null), page: 0, play: 0, wt: 0, qoe: 0, bytes: 0, ok: false, cohort: "solo" };
  let variant = "web";
  try {
    const vw = (cfg.variantWeights && typeof cfg.variantWeights === "object" && Object.keys(cfg.variantWeights).length) ? cfg.variantWeights : { web: 1 };
    let rv = Math.random() * (Object.values(vw).reduce((a, b) => a + b, 0) || 1);
    for (const [k, w] of Object.entries(vw)) { rv -= w; if (rv <= 0) { variant = k; break; } }
  } catch (e) {}
  if (variant === "mweb") CHROME_UA = MOBILE_UAS[Math.floor(Math.random() * MOBILE_UAS.length)];
  const cbrM = (CHROME_UA.match(/Chrome\/(\d+)/) || [])[1] || cbrVer;
  const WURL = variant === "embed" ? ("https://www.youtube.com/embed/" + cfg.videoId + "?autoplay=1&rel=0") : WATCH_URL;
  out.variant = variant;
  async function loadPage(url, ref) {
    const emb = variant === "embed", mob = variant === "mweb";
    const hh = [["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"], ["accept-language", "en-US,en;q=0.9"], ["user-agent", CHROME_UA], ["sec-fetch-dest", emb ? "iframe" : "document"], ["sec-fetch-mode", "navigate"], ["sec-fetch-site", ref ? "same-origin" : (emb ? "cross-site" : "none")], ["upgrade-insecure-requests", "1"], ["sec-ch-ua", "\"Chromium\";v=\"" + cbrM + "\", \"Google Chrome\";v=\"" + cbrM + "\", \"Not-A.Brand\";v=\"99\""], ["sec-ch-ua-mobile", mob ? "?1" : "?0"], ["sec-ch-ua-platform", mob ? "\"Android\"" : "\"Windows\""]];
    if (ref) hh.push(["referer", ref]);
    const r = await curlFetch("GET", url, { id: "pg" + idx + "_" + out.page, proxy: px, jar, headers: hh });
    bytes += r.billed; out.page++; if (r.curlErr) out.curlErr = r.curlErr; if (!out.pgStatus) out.pgStatus = r.status;
    return r;
  }
  function parsePage(html) {
    let ytcfg = {};
    try { const yb = extractJson(html, "ytcfg.set({"); if (yb) ytcfg = JSON.parse(yb); } catch (e) {}
    let pr = null;
    try { const pb = extractJson(html, "ytInitialPlayerResponse = "); if (pb) pr = JSON.parse(pb); } catch (e) {}
    if (!pr && variant === "embed") {
      try {
        const m = html.match(/"embedded_player_response":\s*("(?:[^"\\]|\\.)*")/);
        if (m) { const ej = JSON.parse(JSON.parse(m[1])); pr = ej.playerResponse || null; if (!pr && ej.playerResponseData) pr = ej.playerResponseData.playerResponse || null; }
      } catch (e) { out.embedParse = String(e).slice(0, 40); }
      if (!pr) { try { const m2 = html.match(/ytplayer\.config\s*=\s*(\{.+?\});/s); if (m2) { const pc = JSON.parse(m2[1]); if (pc.args && pc.args.player_response) pr = JSON.parse(pc.args.player_response); } } catch (e2) { out.embedParse = "pc:" + String(e2).slice(0, 40); } }
    }
    return { ytcfg, pr };
  }
  async function stats(urlBase, extraParams, sessionToken, body) {
    const url = urlBase + (urlBase.includes("?") ? "&" : "?") + extraParams;
    const bfile = path.join(TMP, "st_" + idx + "_" + out.wt + ".txt");
    fs.writeFileSync(bfile, body || ""); // real player sends EMPTY body on /api/stats/* (beacon capture: 8x204 via free proxy); session_token body caused universal 400 (fix 2027-01-02)
    const r = await curlFetch("POST", url, { id: "st" + idx + "_" + out.wt, proxy: px, jar, headers: [["content-type", "application/x-www-form-urlencoded"], ["user-agent", CHROME_UA], ["origin", "https://www.youtube.com"], ["referer", variant === "embed" ? "https://www.youtube.com/" : WATCH_URL]], bodyFile: bfile });
    bytes += r.billed; try { fs.unlinkSync(bfile); } catch (e) {}
    out.statN = (out.statN || 0) + 1; out.statCodes = (out.statCodes || "") + r.status + ","; if (r.status !== 204 && !out.statErr) out.statErr = String(r.body || "").slice(0, 600); if (r.status === 204) out.ok204 = (out.ok204 || 0) + 1; return r.status;
  }
  const cw = cfg.cohorts; let roll = Math.random(), cohort = "solo", acc = 0;
  for (const [k, w] of Object.entries(cw)) { acc += w; if (roll <= acc) { cohort = k; break; } }
  out.cohort = cohort;
  let srcRef = null;
  if (cohort === "anchor") {
    const a = cfg.anchors[Math.floor(Math.random() * cfg.anchors.length)];
    const r1 = await loadPage("https://www.youtube.com/watch?v=" + a.id);
    srcRef = "https://www.youtube.com/watch?v=" + a.id;
    const aP = parsePage(r1.body);
    if (aP.pr && aP.pr.playbackTracking && aP.pr.playbackTracking.videostatsWatchtimeUrl) {
      const b = aP.pr.playbackTracking.videostatsWatchtimeUrl.baseUrl || aP.pr.playbackTracking.videostatsWatchtimeUrl.url;
      const stA = (aP.ytcfg && aP.ytcfg.XSRF_TOKEN) || "";
      try { await stats(b, "cpn=" + cpn() + "&ver=2&cmt=" + rnd(8, 14).toFixed(3) + "&fmt=398&fs=0&rt=" + rnd(14, 20).toFixed(3) + "&lact=" + Math.floor(rnd(15000, 21000)) + "&state=playing&volume=" + vol + "&cbr=Chrome&cbrver=" + cbrVer + ".0.0.0&c=WEB", stA, ""); out.wt++; } catch (e) {}
    }
  }
  let searchQ = null;
  if (cohort === "search") {
    const terms = (cfg.searchTerms && cfg.searchTerms.length) ? cfg.searchTerms : ["bimmerbaby"];
    searchQ = terms[Math.floor(Math.random() * terms.length)];
    try {
      const r0 = await loadPage("https://www.youtube.com/results?search_query=" + encodeURIComponent(searchQ));
      out.searchHit = ((r0.body || "").indexOf("watch?v=" + cfg.videoId) >= 0) ? 1 : 0;
    } catch (e) { out.searchHit = -1; }
  }
  let gateTries = 0, parsed = null, sabrUrl = null, sabrBody = null;
  let androidPR = null;
  if (variant === 'android') {
    try {
      const abody = path.join(TMP, 'an_' + idx + '.json');
      fs.writeFileSync(abody, JSON.stringify({ context: { client: { clientName: 'ANDROID', clientVersion: '21.26.364', androidSdkVersion: 30, osName: 'Android', osVersion: '11', hl: 'en', gl: 'US', userAgent: 'com.google.android.youtube/21.26.364 (Linux; U; Android 11) gzip' } }, videoId: cfg.videoId, contentCheckOk: true, racyCheckOk: true }));
      const ar = await curlFetch('POST', 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false', { id: 'an' + idx, proxy: px, headers: [['content-type', 'application/json'], ['user-agent', 'com.google.android.youtube/21.26.364 (Linux; U; Android 11) gzip'], ['x-youtube-client-name', '3'], ['x-youtube-client-version', '21.26.364'], ['accept', 'application/json']], bodyFile: abody });
      bytes += ar.billed; out.anStatus = ar.status;
      try { fs.unlinkSync(abody); } catch (e) {}
      let ap = null; try { ap = JSON.parse(ar.body || '{}'); } catch (e) { out.anParse = 'badjson'; }
      if (ap && ap.playabilityStatus && ap.playabilityStatus.status === 'OK' && ap.playbackTracking) {
        androidPR = ap;
        parsed = { ytcfg: {}, pr: ap };
      } else { out.anGate = (ap && ap.playabilityStatus && ap.playabilityStatus.status) || 'none'; }
    } catch (e) { out.anErr = String(e).slice(0, 60); }
  }
  let pageHtml = null;
  while (gateTries < 3 && !androidPR) {
    if (!searchQ && !srcRef && cfg.anchors && cfg.anchors.length) srcRef = "https://www.youtube.com/watch?v=" + cfg.anchors[Math.floor(Math.random() * cfg.anchors.length)].id; // suggested-source attribution - BHW R.L.Stein: direct is the most-scrutinized source, suggested/browse the least
    if (srcRef) out.source = "suggested";
    const r = await loadPage(WURL, searchQ ? ("https://www.youtube.com/results?search_query=" + encodeURIComponent(searchQ)) : srcRef);
    pageHtml = r.body;
    parsed = parsePage(r.body);
    const ptOK = parsed.pr && parsed.pr.playbackTracking && parsed.pr.playabilityStatus && parsed.pr.playabilityStatus.status === "OK";
    const prOk = ptOK && parsed.pr.streamingData && parsed.pr.streamingData.serverAbrStreamingUrl;
    if (prOk) { sabrUrl = parsed.pr.streamingData.serverAbrStreamingUrl; break; }
    if (ptOK && variant === "embed") break;
    gateTries++; out.gated = (out.gated || 0) + 1;
  }
  const { ytcfg, pr } = parsed;
  if (!pr) { out.err = 1; return out; }
  try {
    const cli = (ytcfg && ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client) || {};
    const gver = cli.clientVersion || (ytcfg && ytcfg.INNERTUBE_CLIENT_VERSION) || '';
    const gvis = cli.visitorData || visitor || '';
    if (gvis && gver && variant === "web") {
      const gfile = path.join(TMP, "gd_" + idx + ".txt");
      fs.writeFileSync(gfile, JSON.stringify({ context: { client: { hl: 'en', gl: 'US', visitorData: gvis, userAgent: CHROME_UA + ',gzip(gfe)', clientName: 'WEB', clientVersion: gver, osName: 'Windows', osVersion: '10.0', originalUrl: 'https://www.youtube.com/', platform: 'DESKTOP', clientFormFactor: 'UNKNOWN_FORM_FACTOR' } }, user: { lockedSafetyMode: false }, request: { useSsl: true, internalExperimentFlags: [], consistencyTokenJars: [] }, fetchLiveState: true }));
      const gr = await curlFetch("POST", "https://www.youtube.com/youtubei/v1/guide?key=AIzaSyAO_FJ2SlqU8Q4STEHLGCilw_Y9_11qcW8&prettyPrint=false", { id: "gd" + idx, proxy: px, jar, headers: [["content-type", "application/json"], ["user-agent", CHROME_UA], ["referer", "https://www.youtube.com/"], ["x-goog-eom-visitor-id", gvis], ["x-youtube-bootstrap-logged-in", "false"], ["x-youtube-client-name", "1"], ["x-youtube-client-version", gver], ["origin", "https://www.youtube.com"], ["sec-fetch-dest", "empty"], ["sec-fetch-mode", "same-origin"], ["sec-fetch-site", "same-origin"]], bodyFile: gfile });
      bytes += gr.billed; out.guide = gr.status;
      try { fs.unlinkSync(gfile); } catch (e) {}
    }
  } catch (e) { out.guideErr = String(e).slice(0, 60); }
  const st = (ytcfg && ytcfg.XSRF_TOKEN) || "";
  const visitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || (pr.responseContext && pr.responseContext.visitorData) || "";
  const pt = pr.playbackTracking || {};
  const pickB = (o) => o ? (o.baseUrl || o.url) : null;
  const wtB = pickB(pt.videostatsWatchtimeUrl), pbB = pickB(pt.videostatsPlaybackUrl), qoeB = pickB(pt.qoeUrl);
  if (!wtB || !pbB) { out.noTracking = true; return out; }
  let poTokenStr = null;
  if (visitor) {
    try { const m = await Promise.race([getMinter(), new Promise((_, rej) => setTimeout(() => rej(new Error("mint timeout")), 45000))]); poTokenStr = await m.mintAsWebsafeString(visitor); out.po = !!poTokenStr; } catch (e) { out.po = false; out.mintErr = String(e).slice(0, 60); }
  }
  if (USE_SABR && sabrUrl && poTokenStr) {
    const tmpl = SABR_TEMPLATE;
    const poPos = tmpl.indexOf(OLD_PO);
    const fresh = Buffer.from(poTokenStr, "ascii");
    let body = tmpl;
    if (poPos > 0) {
      const lenPos = poPos - 1;
      const nv = fresh.length < 128 ? Buffer.from([fresh.length]) : Buffer.from([128 | (fresh.length & 127), fresh.length >> 7]);
      body = Buffer.concat([tmpl.slice(0, lenPos), nv, fresh, tmpl.slice(lenPos + 1 + OLD_PO.length)]);
    }
    const bfile = path.join(TMP, "sabr_" + idx + ".bin");
    fs.writeFileSync(bfile, body);
    try { const r = await curlFetch("POST", sabrUrl, { id: "sb" + idx, proxy: px, jar, headers: [["content-type", "application/x-www-form-urlencoded"], ["user-agent", CHROME_UA], ["origin", "https://www.youtube.com"], ["referer", WATCH_URL]], bodyFile: bfile, timeout: 60 }); bytes += r.billed; out.sabrStatus = r.status; } catch (e) { out.sabrStatus = "ERR"; }
    try { fs.unlinkSync(bfile); } catch (e2) {}
    sabrBody = body;
  }
  const nonce = cpn();
  const cval = variant === "mweb" ? "MWEB" : (variant === "embed" ? "WEB_EMBEDDED_PLAYER" : (variant === "android" ? "ANDROID" : "WEB"));
  const tail = (n, cmt, rt, lact) => {
    const base = "cpn=" + n + "&ver=2&cmt=" + cmt.toFixed(3) + "&fmt=398&fs=0&rt=" + rt.toFixed(3) + "&euri&lact=" + Math.floor(lact) + "&state=playing&volume=" + vol + "&cbr=Chrome&cbrver=" + cbrM + ".0.0.0&c=" + cval + "&mos=0";
    try {
      const gver2 = (ytcfg && ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.clientVersion) || (ytcfg && ytcfg.INNERTUBE_CLIENT_VERSION) || "";
      const clv = (ytcfg && ytcfg.PAGE_CL) || "";
      const eim = pageHtml ? pageHtml.match(/[?&]ei=([^&"'\s]+)/) : null;
      const vmm = pageHtml ? pageHtml.match(/[?&]vm=([^&"'\s]+)/) : null;
      const ofm = pageHtml ? pageHtml.match(/[?&]of=([^&"'\s]+)/) : null;
      const b64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
      let plid = "AAZ"; for (let i = 0; i < 13; i++) plid += b64[Math.floor(Math.random() * 64)];
      const ls = (pr && pr.videoDetails && pr.videoDetails.lengthSeconds) || "0";
      return base + "&cl=" + clv + "&cver=" + gver2 + "&cplayer=UNIPLAYER&cos=Windows&cosver=10.0&cplatform=DESKTOP&hl=en_US&cr=US&len=" + ls + ".000&rtn=" + Math.floor(rnd(16, 28)) + "&afmt=251&idpj=0&ldpj=-18&rti=" + Math.floor(rnd(16, 19)) + "&st=0&et=" + cmt.toFixed(3) + "&muted=1&docid=" + cfg.videoId + (eim ? "&ei=" + eim[1] : "") + "&plid=" + plid + (ofm ? "&of=" + ofm[1] : "") + (vmm ? "&vm=" + vmm[1] : "");
    } catch (e) { return base; }
  };
  await new Promise(r2 => setTimeout(r2, TEST ? rnd(300, 900) : rnd(1500, 5000)));
  if (qoeB) { try { await stats(qoeB, "fmt=398&afmt=251&cpn=" + nonce + "&el=detailpage&event=streamingstats&ns=yt", st, "ctmp=dttg%3At.1%3Bdtt.1%3Bgl.0%3Bmtm.0%3Bdtta.0%2Cuser_intent_bh%3At." + Math.floor(rnd(30, 90)) + "%3Bbh.0.0" + q1 + "%3Bth.0.0" + q2 + "%2Cesfw%3Ausbc.1%3Bhsu.1%2C"); out.qoe++; } catch (e) {} }
  for (let L = 0; L < LOOPS; L++) {
    const n = L === 0 ? nonce : cpn();
    const t0 = Date.now();
    for (let k = 0; k < 2; k++) { try { await stats(pbB, tail(n, 0.02, rnd(5, 7), rnd(5000, 7200)), st, ""); out.play++; } catch (e) {} }
    const target = VIDEO_LEN * (TEST ? 0.12 : rnd(cfg.session.retentionMin, cfg.session.retentionMax));
    const f0 = Math.floor(rnd(8, 14)), fs2 = Math.floor(rnd(26, 55)); const flushes = [f0, f0 + fs2, f0 + 2 * fs2]; for (let t = f0 + 3 * fs2; t < target; t += fs2) flushes.push(t);
    for (const ft of flushes) {
      const wait = (ft * 1000) - (Date.now() - t0); if (wait > 0) await new Promise(r2 => setTimeout(r2, wait));
      const cmt = (Date.now() - t0) / 1000; if (cmt > target) break;
      try { await stats(wtB, tail(n, Math.min(cmt, target), (Date.now() - t0) / 1000 + 6.2, (Date.now() - t0) * 1000 + 6200), st, ""); out.wt++; } catch (e) {}
      if (USE_SABR && sabrUrl && sabrBody) {
        const rbfile = path.join(TMP, "sabrr_" + idx + "_" + ft + ".bin");
        fs.writeFileSync(rbfile, sabrBody);
        try { const rr = await curlFetch("POST", sabrUrl, { id: "sbr" + idx + "_" + ft, proxy: px, jar, headers: [["content-type", "application/x-www-form-urlencoded"], ["user-agent", CHROME_UA], ["origin", "https://www.youtube.com"], ["referer", WATCH_URL]], bodyFile: rbfile, range: "0-65535", timeout: 30 }); bytes += rr.billed; } catch (e2) {}
        try { fs.unlinkSync(rbfile); } catch (e3) {}
      }
    }
    if (L < LOOPS - 1) await new Promise(r2 => setTimeout(r2, TEST ? 300 : rnd(1500, 4000)));
  }
  if (cohort === "catalog") {
    const cP = parsePage((await loadPage("https://www.youtube.com/watch?v=" + cfg.catalog.id)).body);
    if (cP.pr && cP.pr.playbackTracking && cP.pr.playbackTracking.videostatsWatchtimeUrl) {
      const b = cP.pr.playbackTracking.videostatsWatchtimeUrl.baseUrl || cP.pr.playbackTracking.videostatsWatchtimeUrl.url;
      const stC = (cP.ytcfg && cP.ytcfg.XSRF_TOKEN) || "";
      try { await stats(b, "cpn=" + cpn() + "&ver=2&cmt=" + rnd(15, 30).toFixed(3) + "&fmt=398&fs=0&rt=" + rnd(20, 36).toFixed(3) + "&lact=" + Math.floor(rnd(21000, 37000)) + "&state=playing&volume=" + vol + "&cbr=Chrome&cbrver=" + cbrVer + ".0.0.0&c=WEB", stC, ""); out.wt++; } catch (e) {}
    }
  }
  out.ok = out.play >= 1 && out.wt >= 1; out.bytes = bytes;
  try { fs.unlinkSync(jar); } catch (e) {}
  return out;
}

const usedPx = new Set();
const results = [];
let active = 0, done = 0;
async function launch(i) { active++; let r; try { r = await runSession(i); } catch (e) { r = { idx: i, err: String(e).slice(0, 300) }; } let tries = 1; while ((!r.ok) && tries < 3) { tries++; try { r = await runSession(i + tries * 100000); } catch (e2) { r = { idx: i, err: String(e2).slice(0, 300) }; } if (r && r.ok) { r.retries = tries; break; } } results.push(r); done++; active--; }
const interval = (WINDOW_MIN * 60 * 1000) / N;
let inflight = 0; const MAXINFLIGHT = Math.min(parseInt(process.env.MAXC || '450', 10), parseInt(process.env.MAXC_CLAMP || '96', 10)); // clamp: 300 concurrent + 32 chromium thrashed the 2-core/7GB runner (fix 2027-01-01)
const starters = [];
for (let i = 0; i < N; i++) {
  const d = TEST ? (i % MAXC) * 60 + Math.floor(i / MAXC) * 500 : Math.min(i * interval * rnd(0.4, 1.6), WINDOW_MIN * 60 * 1000 - 500);
  starters.push(new Promise(res => setTimeout(res, d)).then(async () => { while (inflight >= MAXINFLIGHT) await new Promise(r2 => setTimeout(r2, 250)); inflight++; try { await launch(i); } finally { inflight--; } }));
}
const t0 = Date.now();
const iv = setInterval(() => { console.error("[fleet] t+" + ((Date.now() - t0) / 1000).toFixed(0) + "s active=" + active + " done=" + done + "/" + N); }, 5000);
await Promise.all(starters);
const okN = results.filter(r => r.ok).length;
const withB = results.filter(r => r.bytes);
const avgB = Math.round(withB.reduce((a, r) => a + r.bytes, 0) / Math.max(1, withB.length));
const playStarts = results.reduce((a, r) => a + (r.play || 0), 0);
fs.writeFileSync("selftest_report.json", JSON.stringify({ total: N, ok: okN, avgBytesPerSession: avgB, totalBytes: withB.reduce((a, r) => a + r.bytes, 0), gatedPages: results.reduce((a, r) => a + (r.gated || 0), 0), playStarts: playStarts, results: TEST ? results : results.slice(0, 12) }, null, 1));
let s204 = 0, s400 = 0, sOther = 0;
for (const rr of results) { const cs = (rr.statCodes || "").split(",").filter(Boolean); for (const c of cs) { const nv = parseInt(c, 10); if (nv === 204) s204++; else if (nv === 400) s400++; else if (!isNaN(nv)) sOther++; } }
console.log("FLEETTEST " + JSON.stringify({ total: N, ok: okN, playStarts: playStarts, s204: s204, s400: s400, sOther: sOther }));
process.exit(0);
