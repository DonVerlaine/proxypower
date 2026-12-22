// capture5.mjs ??? which innertube client returns a FULL player response in Dec 2026?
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
    let j = null;
    try { j = await r.json(); } catch (e) { results[label] = 'HTTP ' + r.status + ' nonjson'; return; }
    const s = (j.playabilityStatus && j.playabilityStatus.status) || 'NO_STATUS';
    const t = (JSON.stringify(j).match(/api\/stats\//g) || []).length;
    results[label] = s + ' | tracking:' + t + ' | bytes:' + JSON.stringify(j).length + ' | reason:' + ((j.playabilityStatus && j.playabilityStatus.reason) || '').slice(0, 40);
  }
  const MOBILE_UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
  await call('MWEB', { clientName: 'MWEB', clientVersion: cv, hl: 'en', gl: 'US', visitorData: visitor, userAgent: MOBILE_UA }, { 'x-youtube-client-name': '2', 'x-youtube-client-version': cv, 'x-goog-visitor-id': visitor });
  await call('EMBED', { clientName: 'WEB_EMBEDDED_PLAYER', clientVersion: '1.20261221.01.00', hl: 'en', gl: 'US', visitorData: visitor, clientScreen: 'EMBED' }, { 'x-goog-visitor-id': visitor });
  await call('TVHTML5', { clientName: 'TVHTML5', clientVersion: '7.20261221.00.00', hl: 'en', gl: 'US', visitorData: visitor }, { 'x-goog-visitor-id': visitor });
  await call('WEB_EMBEDDED_PLAYER_v2', { clientName: 'WEB_EMBEDDED_PLAYER', clientVersion: '1.20261221.01.00', clientScreen: 'EMBED', hl: 'en', gl: 'US', visitorData: visitor, thirdParty: { embedUrl: 'https://www.youtube.com/' } }, { 'x-goog-visitor-id': visitor });
  return { cv, visitor: visitor.slice(0, 24), results };
});

fs.writeFileSync('extract5_log.txt', JSON.stringify(out, null, 1));
console.log('DONE');
await browser.close();
