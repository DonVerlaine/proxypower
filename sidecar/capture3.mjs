// capture3.mjs — full tracking URLs + session_token source hunt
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
const bodies = [];
page.on('request', (req) => {
  if (/api\/stats\/(watchtime|playback|qoe|atr)/.test(req.url()) && req.method() === 'POST') {
    bodies.push(req.url().split('?')[0] + ' | ' + (req.postData() || '').slice(0, 120));
  }
});
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(14000);

const html = await page.content();
const info = await page.evaluate(() => {
  const pr = window.ytInitialPlayerResponse;
  const pt = pr.playbackTracking;
  const u = (o) => (o && o.url) ? o.url : JSON.stringify(o || {}).slice(0, 300);
  return {
    status: pr.playabilityStatus.status,
    watchtimeUrl: u(pt.videostatsWatchtimeUrl),
    playbackUrl: u(pt.videostatsPlaybackUrl),
    qoeUrl: u(pt.qoeUrl),
    atrUrl: u(pt.atrUrl),
    scheduledFlush: pt.videostatsScheduledFlushWalltimeSeconds,
    defaultFlush: pt.videostatsDefaultFlushIntervalSeconds,
    visitor: pr.responseContext ? pr.responseContext.visitorData : null,
  };
});
// hunt the session_token in page HTML
let stHit = null;
const stMatch = html.match(/session_token[\"']?\s*[:=]\s*[\"']([^\"']{20,120})/);
if (stMatch) stHit = stMatch[1];
const xsrf = html.match(/\"XSRF_TOKEN\":\"([^\"]{20,80})/);
fs.writeFileSync('extract3_log.txt',
  JSON.stringify(info, null, 1) +
  '\n---SESSION_TOKEN IN PAGE: ' + (stHit || 'NOT FOUND') +
  '\n---XSRF: ' + (xsrf ? xsrf[1] : 'NOT FOUND') +
  '\n---STATS POSTS---\n' + bodies.join('\n'));
console.log('DONE, posts: ' + bodies.length);
await browser.close();
