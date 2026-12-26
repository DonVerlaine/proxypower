// capture11.mjs — DIRECT home-IP test: 4 playback sessions via loadVideoById, counter before/after
import { chromium } from 'playwright';
import fs from 'fs';

const VIDEO_URL = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const context = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  viewport: { width: 1280, height: 720 }, locale: 'en-US', timezoneId: 'America/Chicago',
});
await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const page = await context.newPage();
let playbackPosts = 0;
page.on('request', (req) => { if (/api\/stats\/playback/.test(req.url()) && req.method() === 'POST') playbackPosts++; });
const before = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }).then((r) => r.text());
const beforeViews = (before.match(/"viewCount":"(\d+)"/) || [])[1] || '?';
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(9000);
for (let k = 1; k <= 4; k++) {
  await page.evaluate(() => { const p = document.getElementById('movie_player'); if (p) { p.loadVideoById({ videoId: 'eBkBodAO9a8' }); p.playVideo(); } });
  await page.waitForTimeout(30000);
}
const after = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' } }).then((r) => r.text());
const afterViews = (after.match(/"viewCount":"(\d+)"/) || [])[1] || '?';
fs.writeFileSync('direct_log.txt', 'counter before: ' + beforeViews + '\nplayback POSTs: ' + playbackPosts + '\ncounter after: ' + afterViews + '\n');
console.log('DIRECT TEST DONE: before=' + beforeViews + ' playbackPOSTs=' + playbackPosts + ' after=' + afterViews);
await browser.close();
