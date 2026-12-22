// capture4.mjs ??? can innertube player calls succeed from inside a live page session?
import { chromium } from 'playwright';
import fs from 'fs';

const VIDEO_URL = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const browser = await chromium.launch({
  headless: true, channel: 'chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-blink-features=AutomationControlled'],
});
const context = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  viewport: { width: 1280, height: 720 }, locale: 'en-US', timezoneId: 'America/Los_Angeles',
});
await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const page = await context.newPage();
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(5000);

const out = await page.evaluate(async () => {
  const ytc = window.ytcfg.data_;
  const cv = ytc.INNERTUBE_CLIENT_VERSION;
  const visitor = ytc.INNERTUBE_CONTEXT.client.visitorData;
  const results = {};
  async function call(label, client, extraHeaders) {
    const r = await fetch('/youtubei/v1/player?prettyPrint=false', {
      method: 'POST',
      headers: Object.assign({ 'content-type': 'application/json', 'x-goog-api-format-version': '2' }, extraHeaders || {}),
      body: JSON.stringify({
        context: { client },
        videoId: 'eBkBodAO9a8',
        contentCheckOk: true,
        racyCheckOk: true,
      }),
    });
    const j = await r.json();
    const s = (j.playabilityStatus && j.playabilityStatus.status) || 'NO_STATUS';
    const t = (JSON.stringify(j).match(/api\/stats\//g) || []).length;
    results[label] = s + ' | tracking:' + t + ' | bytes:' + JSON.stringify(j).length + ' | reason:' + ((j.playabilityStatus && j.playabilityStatus.reason) || '').slice(0, 40);
  }
  const base = { clientName: 'WEB', clientVersion: cv, hl: 'en', gl: 'US' };
  await call('plain', Object.assign({}, base));
  await call('visitor', Object.assign({}, base, { visitorData: visitor }));
  await call('visitor+xgooghdr', Object.assign({}, base, { visitorData: visitor }), { 'x-goog-visitor-id': visitor });
  const withPo = Object.assign({}, base, { visitorData: visitor, poToken: (window.ytPlayerPOT || null) });
  await call('visitor+po(ifany)', withPo, { 'x-goog-visitor-id': visitor });
  return { visitor: visitor.slice(0, 30), results };
});

fs.writeFileSync('extract4_log.txt', JSON.stringify(out, null, 1));
console.log('DONE');
await browser.close();
