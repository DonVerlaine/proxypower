import { chromium } from 'playwright';
import fs from 'fs';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const p = pools.residential;
const browser = await chromium.launch({ headless: true, channel: 'chrome', args: ['--disable-quic', '--disable-features=EncryptedClientHello,HttpsUpgrades,AsyncDns'] });
const context = await browser.newContext({ proxy: { server: 'http://' + p.gateway + ':' + (p.rotatingPort || 823), username: p.user, password: p.pass } });
const page = await context.newPage();
try {
  const r = await page.goto('https://www.youtube.com/watch?v=eBkBodAO9a8', { timeout: 20000, waitUntil: 'commit' });
  console.log('YT COMMIT OK: status ' + r.status());
  await page.waitForTimeout(10000);
  const pr = await page.evaluate(() => { const pr = window.ytInitialPlayerResponse; return pr && pr.playabilityStatus ? pr.playabilityStatus.status : 'NONE'; });
  console.log('YT EMBEDDED AFTER 10s: ' + pr);
} catch (e) { console.log('YT FAIL: ' + String(e).slice(0, 200)); }
await browser.close();