// capture2.mjs — extract playbackTracking + session_token from inside a live watch page
import { chromium } from 'playwright';
import fs from 'fs';

const VIDEO_URL = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const browser = await chromium.launch({
  headless: true,
  channel: 'chrome',
  args: ['--autoplay-policy=no-user-gesture-required', '--mute-audio', '--disable-blink-features=AutomationControlled'],
});
const context = await browser.newContext({
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
  viewport: { width: 1280, height: 720 }, locale: 'en-US', timezoneId: 'America/Los_Angeles',
});
await context.addCookies([{ name: 'SOCS', value: 'CAI', domain: '.youtube.com', path: '/' }]);
const page = await context.newPage();
await page.goto(VIDEO_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(6000);

const info = await page.evaluate(() => {
  const pr = window.ytInitialPlayerResponse || null;
  const pt = pr && pr.playbackTracking ? pr.playbackTracking : null;
  const ytc = (window.ytcfg && window.ytcfg.data_) ? window.ytcfg.data_ : null;
  const pick = (o) => (o && o.baseUrl) ? o.baseUrl : (o ? JSON.stringify(o).slice(0, 250) : null);
  return {
    hasPR: !!pr,
    status: pr && pr.playabilityStatus ? pr.playabilityStatus.status : null,
    ptKeys: pt ? Object.keys(pt) : null,
    watchtimeBase: pt ? pick(pt.videostatsWatchtimeUrlBase) : null,
    playbackBase: pt ? pick(pt.videostatsPlaybackUrlBase) : null,
    qoeBase: pt ? pick(pt.qoeUrlBase) : null,
    atrBase: pt ? pick(pt.atrUrlBase) : null,
    ytcTokenKeys: ytc ? Object.keys(ytc).filter((k) => /token|session/i.test(k)) : null,
    playerVarsKeys: (ytc && ytc.PLAYER_VARS) ? Object.keys(ytc.PLAYER_VARS) : null,
    visitor: (ytc && ytc.INNERTUBE_CONTEXT && ytc.INNERTUBE_CONTEXT.client) ? ytc.INNERTUBE_CONTEXT.client.visitorData : null,
    clientVersion: ytc ? ytc.INNERTUBE_CLIENT_VERSION : null,
    eventTrailers: ytc ? (JSON.stringify(ytc).match(/"SESSION_INDEX"[^,]*/g) || [null])[0] : null,
  };
});

// also the stats POST bodies actually sent (session_token source confirmation)
const bodies = [];
page.on('request', (req) => {
  const u = req.url();
  if (/api\/stats\/(watchtime|playback)/.test(u) && req.method() === 'POST') {
    bodies.push(u.split('?')[0] + ' | ' + (req.postData() || '').slice(0, 130));
  }
});
await page.waitForTimeout(12000);

fs.writeFileSync('extract_log.txt', JSON.stringify(info, null, 1) + '\n---STATS POSTS---\n' + bodies.join('\n'));
console.log('EXTRACTED, stats posts: ' + bodies.length);
await browser.close();
