// studio_check.mjs — instant Studio Realtime read via the saved login
import { chromium } from 'playwright';
import fs from 'fs';

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const context = await browser.newContext({
  storageState: 'studio_state.json',
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const apiHits = [];
page.on('response', async (res) => {
  const u = res.url();
  if (/studio\.youtube\.com\/youtubei/.test(u)) {
    try {
      const j = await res.json();
      const s = JSON.stringify(j);
      if (/viewCount|"views"|Realtime|vpp/.test(s)) apiHits.push(s.slice(0, 4000));
    } catch (e) {}
  }
});
await page.goto('https://studio.youtube.com/video/eBkBodAO9a8/analytics', { waitUntil: 'domcontentloaded', timeout: 60000 });
await page.waitForTimeout(14000);
const text = await page.evaluate(() => document.body.innerText);
const lines = text.split('\n').map(l => l.trim()).filter(l => l && /view|impression|realtime|subscrib|watch/i.test(l)).slice(0, 25);
fs.writeFileSync('studio_read.txt', apiHits.join('\n---\n') + '\n===VISIBLE TEXT===\n' + lines.join('\n'));
console.log('STUDIO READ DONE: apiHits=' + apiHits.length);
await browser.close();
