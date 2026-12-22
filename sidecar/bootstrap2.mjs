// bootstrap2.mjs — watch-page session flow (cookies + ytcfg + challenge from ONE page load)
import { JSDOM } from 'jsdom';
import { buildURL, getHeaders, USER_AGENT, parseLooseJSON } from 'bgutils-js/utils';
import { BotGuardClient } from 'bgutils-js/botguard';
import { WebPoMinter } from 'bgutils-js/webpo';

const VIDEO_ID = 'eBkBodAO9a8';
const REQUEST_KEY = 'O43z0dpjhgX20SCx4KAo';
const WATCH_URL = 'https://www.youtube.com/watch?v=' + VIDEO_ID;

const dom = new JSDOM('<!DOCTYPE html><html lang="en"><head><title></title></head><body></body></html>', {
  url: 'https://www.youtube.com/', referrer: 'https://www.youtube.com/',
  resources: { userAgent: USER_AGENT },
});
Object.assign(globalThis, {
  window: dom.window, document: dom.window.document,
  location: dom.window.location, origin: dom.window.origin,
});
if (!Reflect.has(globalThis, 'navigator')) {
  Object.defineProperty(globalThis, 'navigator', { value: dom.window.navigator });
}

// 1. Load the WATCH PAGE like a browser (cookies + config + challenge)
const pageResp = await fetch(WATCH_URL, {
  headers: {
    accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
    'accept-language': 'en-US,en;q=0.9', 'user-agent': USER_AGENT,
    'sec-fetch-dest': 'document', 'sec-fetch-mode': 'navigate', 'sec-fetch-site': 'none',
  },
});
const page = await pageResp.text();
const setCookies = pageResp.headers.getSetCookie ? pageResp.headers.getSetCookie() : [];
const cookieHeader = setCookies.map((c) => c.split(';')[0]).join('; ');
console.error('[boot2] page bytes: ' + page.length + ' | cookies: ' + setCookies.length);

const ytcfgMatch = page.match(/ytcfg\.set\(({[\s\S]+?})\);/);
if (!ytcfgMatch) { console.error('[boot2] no ytcfg on watch page'); process.exit(1); }
const ytcfg = JSON.parse(ytcfgMatch[1]);
const clientVersion = ytcfg.INNERTUBE_CLIENT_VERSION;
const pageVisitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || '';
globalThis.yt = { config_: ytcfg };
globalThis.window.yt = globalThis.yt;
console.error('[boot2] clientVersion: ' + clientVersion + ' | pageVisitor: ' + (pageVisitor || 'NONE').slice(0, 26) + ' | EVENT_ID: ' + (ytcfg.EVENT_ID || 'MISSING'));

const attMatch = page.match(/window\.ytAtN\(\s*({[\s\S]*?})\s*\)/);
if (!attMatch) { console.error('[boot2] no ytAtN challenge on watch page'); process.exit(1); }
const bgChallenge = parseLooseJSON(attMatch[1]).R.bgChallenge;
console.error('[boot2] challenge globalName: ' + bgChallenge.globalName);

async function playerCall(visitorData, poToken) {
  const client = Object.assign({
    clientName: 'WEB', clientVersion, hl: 'en', gl: 'US',
    userAgent: USER_AGENT, platform: 'DESKTOP', clientFormFactor: 'UNKNOWN_FORM_FACTOR',
    browserName: 'Chrome', browserVersion: '124.0.0.0', osName: 'Windows', osVersion: '10.0',
    originalUrl: WATCH_URL, screenPixelDensity: 1, screenDensityPoints: 1,
    utcOffsetMinutes: -480, userInterfaceTheme: 'USER_INTERFACE_THEME_LIGHT',
  }, visitorData ? { visitorData } : {});
  if (poToken) client.poToken = poToken;
  const r = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'content-type': 'application/json', 'user-agent': USER_AGENT,
      'x-youtube-client-name': '1', 'x-youtube-client-version': clientVersion,
      'x-origin': 'https://www.youtube.com', 'origin': 'https://www.youtube.com',
      'x-goog-api-format-version': '2', 'cookie': cookieHeader, 'referer': WATCH_URL,
    },
    body: JSON.stringify({
      context: { client, request: { useSsl: true, internalExperimentFlags: [] }, user: { lockedSafetyMode: false } },
      videoId: VIDEO_ID, contentCheckOk: true, racyCheckOk: true,
    }),
  });
  const j = await r.json();
  const s = (j.playabilityStatus && j.playabilityStatus.status) || 'NO_STATUS';
  const reason = (j.playabilityStatus && j.playabilityStatus.reason) || '';
  const visitor = (j.responseContext && j.responseContext.visitorData) || '';
  const tracking = (JSON.stringify(j).match(/api\/stats\//g) || []).length;
  const views = (JSON.stringify(j).match(/"viewCount":"(\d+)"/) || [])[1] || '';
  return { status: s, reason, visitor, tracking, views, bytes: JSON.stringify(j).length, j };
}

// 2. Player with cookies + page visitor (pre-attestation)
const p1 = await playerCall(pageVisitor || null, null);
console.error('[boot2] cookies+visitor: ' + p1.status + ' | ' + (p1.reason || '').slice(0, 50) + ' | tracking: ' + p1.tracking + ' | views: ' + p1.views + ' | bytes: ' + p1.bytes);

// 3. Mint PO token bound to the page visitor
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
if (!itData[0]) { console.error('[boot2] no integrity token'); process.exit(1); }
const binding = pageVisitor || (p1.visitor || '');
if (!binding) { console.error('[boot2] no visitor binding available'); process.exit(1); }
const minter = await WebPoMinter.create({
  integrityToken: itData[0],
  estimatedTtlSecs: itData[1],
  mintRefreshThreshold: itData[2],
  websafeFallbackToken: itData[3],
}, webPoSignalOutput);
const poToken = await minter.mintAsWebsafeString(binding);
console.error('[boot2] minted PO token, length: ' + poToken.length);

// 4. Player with cookies + visitor + poToken
const p2 = await playerCall(binding, poToken);
console.error('[boot2] cookies+visitor+poToken: ' + p2.status + ' | ' + (p2.reason || '').slice(0, 50) + ' | tracking: ' + p2.tracking + ' | views: ' + p2.views + ' | bytes: ' + p2.bytes);

if (p2.status === 'OK') {
  const wt = (p2.j.playbackTracking && p2.j.playbackTracking.videostatsWatchtimeUrlBase) || null;
  console.error('[boot2] WATCHTIME URL: ' + (wt ? JSON.stringify(wt).slice(0, 160) : 'none'));
}
console.log(p2.status);
