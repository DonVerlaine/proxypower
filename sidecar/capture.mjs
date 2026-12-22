// capture.mjs ??? record the real playback telemetry a genuine Chromium session emits
import { chromium } from 'playwright';
import fs from 'fs';

const VIDEO_URL = 'https://www.youtube.com/watch?v=eBkBodAO9a8';

const browser = await chromium.launch({ channel: 'chrome',
  headless: true,
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-blink-features=AutomationControlled'],
});
const context = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  viewport: { width: 1280, height: 720 },
  locale: 'en-US',
  timezoneId: 'America/Los_Angeles',
});
await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);

const page = await context.newPage();
const calls = [];
page.on('request', (req) => {
  const u = req.url();
  if (/youtube\.com\/api\/stats|youtubei\/v1\/(log_event|player|next)|gstatic|playbacktracking/i.test(u) && u.includes('youtube')) {
    let line = req.method() + ' ' + u.slice(0, 200);
    const pd = req.postData();
    if (pd) line += ' | body: ' + pd.slice(0, 160);
    calls.push(line);
  }
});
page.on('response', (res) => {
  const u = res.url();
  if (/api\/stats\/|log_event/.test(u)) {
    calls.push('   <- ' + res.status() + ' ' + u.slice(0, 110));
  }
});

await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
console.error('[capture] page loaded, waiting for playback telemetry...');
await page.waitForTimeout(28000);
const playing = await page.evaluate(() => {
  const v = document.querySelector('video');
  return v ? { currentTime: v.currentTime, paused: v.paused } : { currentTime: -1, paused: null };
});
console.error('[capture] video state: ' + JSON.stringify(playing));

fs.writeFileSync('capture_log.txt', calls.join('\n'));
console.log('CAPTURED ' + calls.length + ' calls');
await browser.close();
