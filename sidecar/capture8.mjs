// capture8.mjs — capture the REAL media/SABR flow: googlevideo + player + log_event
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
const calls = [];
const t0 = Date.now();
page.on('request', (req) => {
  const u = req.url();
  if (/googlevideo\.com|youtubei\/v1\/(player|log_event)|\/videoplayback|sabr/i.test(u)) {
    let line = '@' + ((Date.now() - t0) / 1000).toFixed(1) + 's ' + req.method() + ' ' + u.slice(0, 170);
    const pd = req.postData();
    if (pd) line += ' | body[' + pd.length + ']: ' + pd.slice(0, 110);
    calls.push(line);
  }
});
page.on('response', (res) => {
  const u = res.url();
  if (/googlevideo\.com|youtubei\/v1\/player/i.test(u)) {
    calls.push('   <- ' + res.status() + ' ' + u.slice(0, 110));
  }
});
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(40000);
const vstate = await page.evaluate(() => { const v = document.querySelector('video'); return v ? { t: v.currentTime, paused: v.paused } : null; });
calls.push('--- video state: ' + JSON.stringify(vstate) + ' ---');
fs.writeFileSync('media_log.txt', calls.join('\n'));
console.log('MEDIA CAPTURE DONE: ' + calls.length + ' calls');
await browser.close();
