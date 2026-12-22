import { chromium } from 'playwright';
import fs from 'fs';
const VIDEO_URL = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const context = await browser.newContext({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36', viewport: { width: 1280, height: 720 }, locale: 'en-US' });
await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const page = await context.newPage();
const logEvents = [];
const sabrBodies = [];
page.on('request', (req) => {
  const u = req.url();
  if (/youtubei\/v1\/log_event/.test(u) && req.method() === 'POST') {
    const pd = req.postData() || '';
    logEvents.push({ url: u.slice(0, 150), b64: Buffer.from(pd, 'binary').toString('base64'), len: pd.length });
  }
  if (/videoplayback/.test(u) && req.method() === 'POST' && sabrBodies.length < 1) {
    sabrBodies.push({ url: u.slice(0, 250), b64: Buffer.from(req.postData() || '', 'binary').toString('base64') });
  }
});
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(35000);
fs.writeFileSync('le_log.txt', JSON.stringify({ count: logEvents.length, logEvents: logEvents.slice(0, 3), sabrBodies }, null, 1));
console.log('LOG_EVENT CAPTURE DONE: ' + logEvents.length + ' events');
await browser.close();