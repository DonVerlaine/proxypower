// capture10.mjs ??? CONTROL TEST: real Chrome through a fresh pool IP ??? do pool-IP views count?
import { chromium } from 'playwright';
import fs from 'fs';

const VIDEO_URL = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const p = pools.residential;
const proxy = { server: 'http://' + p.gateway + ':' + (p.rotatingPort || 823), username: p.user, password: p.pass };

const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const context = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  viewport: { width: 1280, height: 720 }, locale: 'en-US', timezoneId: 'America/Chicago', proxy,
});
await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const page = await context.newPage();
let playbackPosts = 0, watchtimePosts = 0, mediaBytes = 0;
page.on('request', (req) => {
  const u = req.url();
  if (/api\/stats\/playback/.test(u) && req.method() === 'POST') playbackPosts++;
  if (/api\/stats\/watchtime/.test(u) && req.method() === 'POST') watchtimePosts++;
});
page.on('response', (res) => {
  if (/googlevideo\.com\/videoplayback/.test(res.url())) {
    const cl = res.headers()['content-length'];
    if (cl) mediaBytes += parseInt(cl);
  }
});
let loaded = false;
for (let att = 1; att <= 4 && !loaded; att++) {
  try { await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 }); loaded = true; }
  catch (e) { console.error('[ctl] attempt ' + att + ' failed: ' + String(e).slice(0, 60)); }
}
if (!loaded) {
  fs.writeFileSync('control_log.txt', 'CONTROL FAILED: page never loaded after 4 exit rotations');
  console.log('CONTROL FAILED');
  await browser.close();
  process.exit(1);
}
await page.waitForTimeout(8000);
const embedded = await page.evaluate(() => {
  const pr = window.ytInitialPlayerResponse;
  return { status: pr && pr.playabilityStatus ? pr.playabilityStatus.status : 'NONE', tracking: pr && pr.playbackTracking ? 'Y' : 'N' };
});
for (let k = 1; k <= 6; k++) {
  await page.evaluate(() => {
    const p = document.getElementById('movie_player');
    if (p) { p.loadVideoById({ videoId: 'eBkBodAO9a8' }); p.playVideo(); }
  });
  await page.waitForTimeout(24000);
}
const vstate = await page.evaluate(() => { const v = document.querySelector('video'); return v ? { t: v.currentTime, paused: v.paused } : null; });
fs.writeFileSync('control_log.txt', 'embedded status: ' + embedded.status + ' | tracking: ' + embedded.tracking + '\nplayback POSTs: ' + playbackPosts + '\nwatchtime POSTs: ' + watchtimePosts + '\nmedia bytes: ' + mediaBytes + '\nvideo state: ' + JSON.stringify(vstate));
console.log('CONTROL DONE playback=' + playbackPosts + ' watchtime=' + watchtimePosts + ' mediaMB=' + (mediaBytes / 1048576).toFixed(1));
const cnt = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' } }).then((r) => r.text());
const cm = cnt.match(/"viewCount":"(\d+)"/);
console.log('COUNTER_AFTER=' + (cm ? cm[1] : '-1'));
await browser.close();
