import { ProxyAgent, fetch as pfetch } from 'undici';
import fs from 'fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const seq = ['residential', 'datacenter', 'residential', 'datacenter', 'residential', 'datacenter'];
for (let i = 0; i < seq.length; i++) {
  const p = pools[seq[i]];
  try {
    const dispatcher = new ProxyAgent('http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823));
    const r = await pfetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { accept: 'text/html', 'accept-language': 'en-US,en;q=0.9', 'user-agent': UA }, dispatcher, signal: AbortSignal.timeout(35000) });
    const html = await r.text();
    const ps = (html.match(/"playabilityStatus":\{"status":"([A-Z_]+)"/) || [])[1] || 'NONE';
    const tr = html.includes('playbackTracking') ? 'Y' : 'N';
    const em = html.includes('EMERGENCY') ? 'EMERGENCY!' : 'real';
    console.log(i + ' [' + seq[i] + '] status=' + ps + ' tracking=' + tr + ' ' + em + ' bytes=' + html.length);
  } catch (e) { console.log(i + ' [' + seq[i] + '] ERR ' + String(e).slice(0, 70)); }
}