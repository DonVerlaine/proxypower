import { JSDOM } from 'jsdom';
import { buildURL, getHeaders, USER_AGENT, parseLooseJSON } from 'bgutils-js/utils';
import { BotGuardClient } from 'bgutils-js/botguard';
import { WebPoMinter } from 'bgutils-js/webpo';

const REQUEST_KEY = 'O43z0dpjhgX20SCx4KAo';
const visitorData = process.env.VISITOR_DATA;
if (!visitorData) { console.error('NO_VISITOR_DATA'); process.exit(1); }

// 0. DOM environment (BotGuard probes document/window)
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

// 1. Homepage: ytcfg (EVENT_ID) + window.ytAtN challenge pair
const page = await fetch('https://www.youtube.com', {
  headers: { accept: '*/*', 'accept-language': 'en-US,en;q=0.7', 'user-agent': USER_AGENT },
}).then((r) => r.text());

const ytcfgMatch = page.match(/ytcfg\.set\(({[\s\S]+?})\);/);
if (ytcfgMatch) {
  const ytObj = { config_: JSON.parse(ytcfgMatch[1]) };
  globalThis.yt = ytObj;
  globalThis.window.yt = ytObj;
  console.error('[mint] ytcfg ok, EVENT_ID: ' + (ytObj.config_.EVENT_ID || 'MISSING'));
} else {
  console.error('[mint] no ytcfg found');
}

const attMatch = page.match(/window\.ytAtN\(\s*({[\s\S]*?})\s*\)/);
if (!attMatch) { console.error('[mint] no ytAtN challenge in page'); process.exit(1); }
const attData = parseLooseJSON(attMatch[1]);
const bgChallenge = attData && attData.R && attData.R.bgChallenge;
if (!bgChallenge || !bgChallenge.program || !bgChallenge.interpreterUrl) {
  console.error('[mint] ytAtN payload missing bgChallenge');
  process.exit(1);
}
console.error('[mint] challenge ok, globalName: ' + bgChallenge.globalName);

// 2. Interpreter JS into globals
const wrapped = bgChallenge.interpreterUrl.privateDoNotAccessOrElseTrustedResourceUrlWrappedValue;
const interpreterJS = await fetch('https:' + wrapped).then((r) => r.text());
console.error('[mint] interpreter bytes: ' + interpreterJS.length);
new Function(interpreterJS)();

// 3. BotGuard client
const bgClient = await BotGuardClient.create({
  program: bgChallenge.program,
  globalName: bgChallenge.globalName,
  globalObject: globalThis,
});

// 4. Snapshot
const webPoSignalOutput = [];
const botguardResponse = await bgClient.snapshot({ webPoSignalOutput });
console.error('[mint] signalOutput length: ' + webPoSignalOutput.length);
const bgrHead = (typeof botguardResponse === 'string') ? botguardResponse.slice(0, 80) : JSON.stringify(botguardResponse).slice(0, 120);
console.error('[mint] botguardResponse head: ' + bgrHead);

// 5. GenerateIT
const integrityTokenResp = await fetch(buildURL('GenerateIT'), {
  method: 'POST',
  headers: getHeaders(),
  body: JSON.stringify([REQUEST_KEY, botguardResponse]),
});
const itData = await integrityTokenResp.json();
console.error('[mint] GenerateIT: ' + JSON.stringify(itData).slice(0, 140));
const integrityToken = itData[0];
if (!integrityToken) { console.error('[mint] empty integrity token'); process.exit(1); }

// 6. Minter
const minter = await WebPoMinter.create({
  integrityToken: integrityToken,
  estimatedTtlSecs: itData[1],
  mintRefreshThreshold: itData[2],
  websafeFallbackToken: itData[3],
}, webPoSignalOutput);

// 7. Mint
const poToken = await minter.mintAsWebsafeString(visitorData);
if (!poToken) { console.error('[mint] empty POT'); process.exit(1); }
console.error('[mint] SUCCESS, token length: ' + poToken.length);
console.log(poToken);