import { chromium } from 'playwright';
import fs from 'fs';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const p = pools.residential;
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const context = await browser.newContext({ proxy: { server: 'http://' + p.gateway + ':' + (p.rotatingPort || 823), username: p.user, password: p.pass } });
const page = await context.newPage();
try {
  const r = await page.goto('http://ip-api.com/json/?fields=country,isp,query', { timeout: 25000 });
  const body = await r.text();
  console.log('IPIFY-STYLE OK: ' + body.slice(0, 120));
} catch (e) { console.log('SIMPLE PAGE FAIL: ' + String(e).slice(0, 100)); }
try {
  const r2 = await page.goto('https://www.youtube.com/watch?v=eBkBodAO9a8', { timeout: 45000, waitUntil: 'commit' });
  console.log('YT COMMIT OK: ' + r2.status());
  await page.waitForTimeout(12000);
  const pr = await page.evaluate(() => { const pr = window.ytInitialPlayerResponse; return pr && pr.playabilityStatus ? pr.playabilityStatus.status : 'NONE'; });
  console.log('YT EMBEDDED STATUS AFTER 12s: ' + pr);
} catch (e) { console.log('YT FAIL: ' + String(e).slice(0, 100)); }
await browser.close();