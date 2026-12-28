import fs from 'fs';
import { ProxyAgent } from 'undici';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const WATCH = 'https://www.youtube.com/watch?v=eBkBodAO9a8';
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === '\\') { j++; continue; } if (ch === '"') inStr = false; continue; } if (ch === '"') inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
async function main() {
  const log = m => { try { fs.appendFileSync('C:/Users/Don Verlaine/Documents/proxypower/sidecar/multiview_log.txt', new Date().toISOString().slice(11, 19) + ' ' + m + '\n'); } catch (e) {} };
  const t = await fetch('https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt', { signal: AbortSignal.timeout(15000) }).then(r => r.text());
  const cands = t.split(/\r?\n/).map(s => s.trim()).filter(p => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(p));
  log('candidates=' + cands.length);
  let seen = 0;
  for (const p of cands.slice(0, 60)) {
    if (seen >= 4) break;
    try {
      const agent = new ProxyAgent('http://' + p);
      const resp = await fetch(WATCH, { dispatcher: agent, headers: { 'user-agent': UA }, signal: AbortSignal.timeout(11000) });
      const html = await resp.text();
      if (html.length < 100000) { log(p + ' shortpage=' + html.length); continue; }
      const pb2 = extractJson(html, 'ytInitialPlayerResponse = ');
      const pr = pb2 ? JSON.parse(pb2) : null;
      const vc = pr && pr.videoDetails ? pr.videoDetails.viewCount : 'none';
      log(p + ' viewCount=' + vc);
      seen++;
    } catch (e) {}
  }
  log('MULTIVIEW DONE seen=' + seen);
}
main();
