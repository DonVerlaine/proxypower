import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
const SC = path.dirname(fileURLToPath(import.meta.url));
const POOL = path.join(SC, 'pool_live.json');
const BSTAT = path.join(SC, 'browser_status.json');
const BLOG = path.join(SC, 'browser_fleet_log.txt');
const VIDEO_IDS = (process.env.VIDEO_IDS || process.env.VIDEO_ID || 'eBkBodAO9a8').split(',').map(s => s.trim()).filter(Boolean);
const PULSE_SHARE = parseFloat(process.env.PULSE_SHARE || '0.15');
const FUNNEL_PCT = parseFloat(process.env.FUNNEL_PCT || '0.3');
const WORKERS = parseInt(process.env.WORKERS || '20', 10);
const RUN_CAP = parseInt(process.env.BRUN_CAP || '43200000', 10);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';
const rnd = (a, b) => a + Math.random() * (b - a);
const log = m => { try { fs.appendFileSync(BLOG, new Date().toISOString().slice(11, 19) + ' ' + m + '\n'); } catch (e) {} };
const S = { sessions: 0, ok: 0, fail: 0, started: Date.now() };
setInterval(() => { try { const dt = (Date.now() - S.started) / 3600000; S.rate = dt > 0.002 ? Math.round(S.ok / dt) : 0; S.activeWorkers = WORKERS; fs.writeFileSync(BSTAT, JSON.stringify(S)); } catch (e) {} }, 5000);
let pool = [];
const t0 = Date.now();
while (Date.now() - t0 < 25 * 60 * 1000) {
  try { pool = JSON.parse(fs.readFileSync(POOL, 'utf8')); } catch (e) {}
  if (Array.isArray(pool) && pool.length >= WORKERS) break;
  log('waiting for pool ' + (Array.isArray(pool) ? pool.length : 0) + '/' + WORKERS);
  await new Promise(r => setTimeout(r, 15000));
}
if (!Array.isArray(pool) || pool.length < WORKERS) { log('pool never filled; exit'); process.exit(0); }
log('browser fleet start workers=' + WORKERS + ' pool=' + pool.length + ' video=' + VIDEO_ID);
const claim = new Set();
let poolIdx = 0;
function nextProxy() {
  for (let t = 0; t < pool.length; t++) { const p = pool[poolIdx++ % pool.length]; if (!claim.has(p)) { claim.add(p); return p; } }
  return pool[poolIdx++ % pool.length];
}
async function worker(w) {
  let proxy = nextProxy();
  let browser = null;
  const wDeadline = Date.now() + RUN_CAP;
  while (Date.now() < wDeadline) {
    if (!browser) {
      try {
        browser = await chromium.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--mute-audio', '--disable-blink-features=AutomationControlled'], proxy: { server: 'http://' + proxy } });
        log('w' + w + ' browser up via ' + proxy);
      } catch (e) { log('w' + w + ' launch fail ' + String(e).slice(0, 60)); claim.delete(proxy); proxy = nextProxy(); await new Promise(r => setTimeout(r, 3000)); continue; }
    }
    const t0s = Date.now();
    try {
      const page = await browser.newPage();
      await page.setExtraHTTPHeaders({ 'accept-language': 'en-US,en;q=0.9' });
      const target = (VIDEO_IDS.length > 1 && Math.random() < PULSE_SHARE) ? VIDEO_IDS[VIDEO_IDS.length - 1] : VIDEO_IDS[0];
      const funnel = target !== VIDEO_IDS[0] && Math.random() < FUNNEL_PCT;
      await page.goto('https://www.youtube.com/watch?v=' + target, { timeout: 45000, waitUntil: 'domcontentloaded' });
      try { const btn = await page.$('button[aria-label*="Accept" i], button[aria-label*="Accept all"]'); if (btn) { await btn.click({ timeout: 3000 }); } } catch (e) {}
      await page.waitForSelector('video', { timeout: 20000 });
      await page.evaluate(() => { const v = document.querySelector('video'); if (v) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); } });
      await new Promise(r => setTimeout(r, rnd(5000, 9000)));
      await page.evaluate(() => { const v = document.querySelector('video'); if (v) { const p = v.play(); if (p && p.catch) p.catch(() => {}); } });
      // sourced engagement moves (Bazing89/video-bot youtube_player.py): scroll depth + comments expand = engagement signals
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.3)).catch(() => {});
      await new Promise(r => setTimeout(r, rnd(2500, 6000)));
      try {
        const cbtn = await page.$('ytd-comments #expander button, #comments #expand.button, ytd-item-section-renderer #spinner');
        if (cbtn) { await cbtn.click({ timeout: 2500 }).catch(() => {}); }
        else { await page.evaluate(() => { const c = document.querySelector('ytd-comments'); if (c) c.scrollIntoView({ block: 'start' }); }); }
      } catch (e) {}
      await new Promise(r => setTimeout(r, rnd(25000, 70000)));
      if (funnel) {
        try {
          await page.goto('https://www.youtube.com/watch?v=' + VIDEO_IDS[0], { timeout: 45000, waitUntil: 'domcontentloaded', referer: 'https://www.youtube.com/watch?v=' + target });
          await page.waitForSelector('video', { timeout: 15000 }).catch(() => {});
          await page.evaluate(() => { const v = document.querySelector('video'); if (v) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); } });
          await new Promise(r => setTimeout(r, rnd(15000, 30000)));
          S.funnel = (S.funnel || 0) + 1;
        } catch (e2) {}
      }
      await page.close().catch(() => {});
      S.sessions++; S.ok++;
      log('w' + w + ' ok via ' + proxy + ' t=' + ((Date.now() - t0s) / 1000).toFixed(0) + 's');
    } catch (e) {
      S.sessions++; S.fail++;
      log('w' + w + ' fail via ' + proxy + ' ' + String(e).message || String(e).slice(0, 60));
      try { if (browser) { await browser.close().catch(() => {}); } } catch (e2) {}
      browser = null;
      claim.delete(proxy);
      proxy = nextProxy();
    }
  }
  try { if (browser) await browser.close().catch(() => {}); } catch (e) {}
}
const workers = [];
for (let i = 0; i < WORKERS; i++) workers.push(worker(i).catch(e => log('w' + i + ' crashed ' + String(e).slice(0, 80))));
await Promise.all(workers);
log('browser fleet end ' + JSON.stringify({ ok: S.ok, fail: S.fail }));