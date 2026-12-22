// capture8b.mjs ??? full SABR request body + embedded streamingData structure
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
let sabrUrl = null, sabrBodyB64 = null, sabrRespBytes = 0;
page.on('request', (req) => {
  const u = req.url();
  if (/videoplayback/.test(u) && req.method() === 'POST' && !sabrUrl) {
    sabrUrl = u;
    sabrBodyB64 = Buffer.from(req.postData() || '', 'binary').toString('base64');
  }
});
page.on('response', async (res) => {
  const u = res.url();
  if (/videoplayback/.test(u) && req_url_is_sabr(u) && sabrRespBytes === 0) {
    try { const b = await res.body(); sabrRespBytes = b.length; } catch (e) {}
  }
  function req_url_is_sabr(uu) { return uu === sabrUrl; }
});
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(9000);

const streamInfo = await page.evaluate(() => {
  const pr = window.ytInitialPlayerResponse;
  const sd = pr && pr.streamingData;
  return {
    status: pr && pr.playabilityStatus ? pr.playabilityStatus.status : null,
    sdKeys: sd ? Object.keys(sd) : null,
    serverAbr: sd && sd.serverAbrStreamingUrl ? sd.serverAbrStreamingUrl.slice(0, 250) : null,
    adaptiveCount: sd && sd.adaptiveFormats ? sd.adaptiveFormats.length : 0,
    expires: sd && sd.expiresInSeconds ? sd.expiresInSeconds : null,
  };
});
fs.writeFileSync('sabr_log.txt', JSON.stringify({ streamInfo, sabrUrl: sabrUrl ? sabrUrl.slice(0, 400) : null, sabrBodyB64: sabrBodyB64 || null, sabrRespBytes }, null, 1));
console.log('SABR CAPTURE DONE');
await browser.close();
