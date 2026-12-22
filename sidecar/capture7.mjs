// capture7.mjs — does loadVideoById() start a NEW playback session per call?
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
let playbackPosts = 0, watchtimePosts = 0;
const markers = [];
const t0 = Date.now();
page.on('request', (req) => {
  const u = req.url();
  if (/api\/stats\/playback/.test(u) && req.method() === 'POST') { playbackPosts++; markers.push('PLAYBACK #' + playbackPosts + ' @' + ((Date.now() - t0) / 1000).toFixed(1) + 's'); }
  if (/api\/stats\/watchtime/.test(u) && req.method() === 'POST') { watchtimePosts++; markers.push('WATCHTIME #' + watchtimePosts + ' @' + ((Date.now() - t0) / 1000).toFixed(1) + 's'); }
});
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(12000);
markers.push('--- initial playback done (1 playback expected) — starting 2 loadVideoById loops ---');
for (let k = 1; k <= 2; k++) {
  await page.evaluate(() => {
    const p = document.getElementById('movie_player');
    if (p) { p.loadVideoById({ videoId: 'eBkBodAO9a8' }); p.playVideo(); }
  });
  markers.push('--- loadVideoById loop ' + k + ' ---');
  await page.waitForTimeout(26000);
}
markers.push('TOTALS: playbackPosts=' + playbackPosts + ' watchtimePosts=' + watchtimePosts);
fs.writeFileSync('loop2_log.txt', markers.join('\n'));
console.log('LOOP2 DONE playback=' + playbackPosts + ' watchtime=' + watchtimePosts);
await browser.close();
