// bootstrap.mjs — full session bootstrap test (stub -> visitor -> mint -> attested player)
// Direct fetch (no proxy) — validates the attestation chain itself.
import { JSDOM } from 'jsdom';
import { buildURL, getHeaders, USER_AGENT, parseLooseJSON } from 'bgutils-js/utils';
import { BotGuardClient } from 'bgutils-js/botguard';
import { WebPoMinter } from 'bgutils-js/webpo';

const VIDEO_ID = 'eBkBodAO9a8';
const REQUEST_KEY = 'O43z0dpjhgX20SCx4KAo';

// 0. DOM environment
const dom = new JSDOM('<!DOCTYPE html><html lang="en"><head><title></title></head><body></body></html>', {
  url: 'https://www.youtube.com/',
  referrer: 'https://www.youtube.com/',
  resources: { userAgent: USER_AGENT },
});
Object.assign(globalThis, {
  window: dom.window,
  document: dom.window.document,
  location: dom.window.location,
  origin: dom.window.origin,
});
if (!Reflect.has(globalThis, 'navigator')) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator });
}

// 1. Homepage: client version + ytcfg (EVENT_ID) + challenge
const page = await fetch('https://www.youtube.com', {
  headers: { accept: '*/*', 'accept-language': 'en-US,en;q=0.7', 'user-agent': USER_AGENT },
}).then((r) => r.text());

const ytcfgMatch = page.match(/ytcfg\.set\(({[\s\S]+?})\);/);
if (!ytcfgMatch) { console.error('[boot] no ytcfg'); process.exit(1); }
const ytcfg = JSON.parse(ytcfgMatch[1]);
const clientVersion = ytcfg.INNERTUBE_CLIENT_VERSION;
globalThis.yt = { config_: ytcfg };
globalThis.window.yt = globalThis.yt;
console.error('[boot] clientVersion: ' + clientVersion + ' | EVENT_ID: ' + (ytcfg.EVENT_ID || 'MISSING'));

const attMatch = page.match(/window\.ytAtN\(\s*({[\s\S]*?})\s*\)/);
if (!attMatch) { console.error('[boot] no ytAtN challenge'); process.exit(1); }
const bgChallenge = parseLooseJSON(attMatch[1]).R.bgChallenge;
console.error('[boot] challenge globalName: ' + bgChallenge.globalName);

async function playerCall(visitorData, poToken, variant) {
  const client = { clientName: 'WEB', clientVersion, hl: 'en', gl: 'US' };
  if (visitorData) client.visitorData = visitorData;
  const ctx = { client };
  if (poToken && variant === 'A') client.poToken = poToken;
  if (poToken && variant === 'B') ctx.serviceIntegrityDimensions = { poToken };
  const r = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': USER_AGENT,
      'x-youtube-client-name': '1',
      'x-youtube-client-version': clientVersion,
      'x-origin': 'https://www.youtube.com',
      'origin': 'https://www.youtube.com',
      'x-goog-api-format-version': '2',
    },
    body: JSON.stringify({ context: ctx, videoId: VIDEO_ID, contentCheckOk: true, racyCheckOk: true }),
  });
  const j = await r.json();
  const s = (j.playabilityStatus && j.playabilityStatus.status) || 'NO_STATUS';
  const reason = (j.playabilityStatus && j.playabilityStatus.reason) || '';
  const visitor = (j.responseContext && j.responseContext.visitorData) || '';
  const tracking = (JSON.stringify(j).match(/api\/stats\//g) || []).length;
  const views = (JSON.stringify(j).match(/"viewCount":"(\d+)"/) || [])[1] || '';
  return { status: s, reason, visitor, tracking, views, bytes: JSON.stringify(j).length, j };
}

// 2. Stub call — receive visitorData
const p1 = await playerCall(null, null, null);
console.error('[boot] step1 stub: ' + p1.status + ' | reason: ' + (p1.reason || '').slice(0, 50) + ' | visitor: ' + (p1.visitor || 'NONE').slice(0, 26));
if (!p1.visitor) { console.error('[boot] FATAL: no visitorData'); process.exit(1); }
const visitorData = p1.visitor;

// 3. Mint PO token bound to this visitor
const wrapped = bgChallenge.interpreterUrl.privateDoNotAccessOrElseTrustedResourceUrlWrappedValue;
const interpreterJS = await fetch('https:' + wrapped).then((r) => r.text());
new Function(interpreterJS)();
const bgClient = await BotGuardClient.create({
  program: bgChallenge.program,
  globalName: bgChallenge.globalName,
  globalObject: globalThis,
});
const webPoSignalOutput = [];
const botguardResponse = await bgClient.snapshot({ webPoSignalOutput });
const itResp = await fetch(buildURL('GenerateIT'), {
  method: 'POST',
  headers: getHeaders(),
  body: JSON.stringify([REQUEST_KEY, botguardResponse]),
});
const itData = await itResp.json();
if (!itData[0]) { console.error('[boot] no integrity token: ' + JSON.stringify(itData).slice(0, 120)); process.exit(1); }
const minter = await WebPoMinter.create({
  integrityToken: itData[0],
  estimatedTtlSecs: itData[1],
  mintRefreshThreshold: itData[2],
  websafeFallbackToken: itData[3],
}, webPoSignalOutput);
const poToken = await minter.mintAsWebsafeString(visitorData);
console.error('[boot] minted PO token, length: ' + poToken.length);

// 4. Variant A: context.client.poToken
const pA = await playerCall(visitorData, poToken, 'A');
console.error('[boot] variant A (client.poToken): ' + pA.status + ' | reason: ' + (pA.reason || '').slice(0, 45) + ' | tracking: ' + pA.tracking + ' | views: ' + pA.views + ' | bytes: ' + pA.bytes);

// 5. Variant B: serviceIntegrityDimensions.poToken
const pB = await playerCall(visitorData, poToken, 'B');
console.error('[boot] variant B (serviceIntegrityDimensions): ' + pB.status + ' | reason: ' + (pB.reason || '').slice(0, 45) + ' | tracking: ' + pB.tracking + ' | views: ' + pB.views + ' | bytes: ' + pB.bytes);

// 6. Verdict
const winner = pA.status === 'OK' ? 'A' : (pB.status === 'OK' ? 'B' : 'NONE');
console.error('[boot] WINNER: ' + winner);
if (winner !== 'NONE') {
  const w = winner === 'A' ? pA : pB;
  const wt = (w.j.playbackTracking && w.j.playbackTracking.videostatsWatchtimeUrlBase) || null;
  console.error('[boot] WATCHTIME URL: ' + (wt ? JSON.stringify(wt).slice(0, 150) : 'none'));
  const fs = (JSON.stringify(w.j).match(/"itag"/g) || []).length;
  console.error('[boot] format entries: ' + fs);
}
console.log(winner);
