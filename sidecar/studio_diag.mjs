// studio_diag.mjs — why is the Studio page blank?
import { chromium } from 'playwright';
import fs from 'fs';

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const context = await browser.newContext({
  storageState: 'studio_state.json',
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const resp = await page.goto('https://studio.youtube.com/video/eBkBodAO9a8/analytics', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(10000);
const url = page.url();
const text = await page.evaluate(() => document.body.innerText);
const html = await page.content();
fs.writeFileSync('studio_diag.html', html);
console.log('FINAL URL: ' + url.slice(0, 120));
console.log('HTTP: ' + (resp ? resp.status() : '?'));
console.log('TEXT LEN: ' + text.length);
console.log('TEXT HEAD: ' + text.slice(0, 300));
await browser.close();
