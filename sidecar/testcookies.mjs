import { ProxyAgent, fetch as pfetch } from 'undici';
const VIDEO_URL = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
import fs from 'fs';
const variants = [
  ['no-cookie', null],
  ['SOCS=CAI', 'SOCS=CAI'],
  ['SOCS=CAE', 'SOCS=CAE'],
];
for (const [label, cookie] of variants) {
  for (let t = 1; t <= 2; t++) {
    try {
      const pool = t === 1 ? pools.residential : pools.datacenter;
      const dispatcher = new ProxyAgent('http://' + pool.user + ':' + pool.pass + '@' + pool.gateway + ':' + (pool.rotatingPort || 823));
      const headers = { accept: 'text/html', 'accept-language': 'en-US,en;q=0.9', 'user-agent': UA };
      if (cookie) headers.cookie = cookie;
      const r = await pfetch(VIDEO_URL, { headers, dispatcher, signal: AbortSignal.timeout(35000) });
      const html = await r.text();
      const ps = (html.match(/"playabilityStatus":\{"status":"([A-Z_]+)"/) || [])[1] || 'NONE';
      const tr = html.includes('playbackTracking') ? 'YES' : 'NO';
      console.log(label + ' #' + t + ' [' + (t === 1 ? 'res' : 'dc') + '] status=' + ps + ' tracking=' + tr + ' bytes=' + html.length);
    } catch (e) { console.log(label + ' #' + t + ' ERR ' + String(e).slice(0, 80)); }
  }
}