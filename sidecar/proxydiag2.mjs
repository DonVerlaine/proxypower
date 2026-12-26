import { chromium } from 'playwright';
import fs from 'fs';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const p = pools.residential;
const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const context = await browser.newContext({ proxy: { server: 'http://' + p.gateway + ':' + (p.rotatingPort || 823), username: p.user, password: p.pass } });
const page = await context.newPage();
try {
  const r = await page.goto('https://api.ipify.org?format=json', { timeout: 25000 });
  console.log('HTTPS IPIFY OK: ' + (await r.text()).slice(0, 80));
} catch (e) { console.log('HTTPS IPIFY FAIL: ' + String(e).slice(0, 90)); }
await browser.close();