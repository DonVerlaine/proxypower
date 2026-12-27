// studio_setup.mjs — ONE-TIME: opens visible Chrome, you log into YouTube,
// the session is saved permanently. After this: instant Studio reads forever.
import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: false, channel: 'chrome', args: ['--start-maximized'] });
const context = await browser.newContext({ viewport: null });
const page = await context.newPage();
await page.goto('https://accounts.google.com/signin/v2/identifier?service=youtube&continue=https%3A%2F%2Fstudio.youtube.com%2F');
console.log('SETUP: the login window is open on your screen. Log in with the channel account. The session saves automatically when Studio loads.');
try {
  await page.waitForURL('**/studio.youtube.com/**', { timeout: 600000 });
  await page.waitForTimeout(6000);
  await page.waitForTimeout(9000).then(() => context.storageState({ path: 'studio_state.json' }));
  console.log('SETUP COMPLETE: studio_state.json saved. All future verifications are instant.');
} catch (e) {
  console.log('SETUP: ' + String(e).slice(0, 100) + ' — if you already logged in, the session may still be saved. Run studio_check.mjs to test.');
  try { await context.storageState({ path: 'studio_state.json' }); console.log('state saved anyway'); } catch (e2) {}
}
await browser.close();
