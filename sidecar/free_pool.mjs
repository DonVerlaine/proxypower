import fs from 'fs';
import { ProxyAgent } from 'undici';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
async function getList(url) {
  try { const t = await fetch(url, { signal: AbortSignal.timeout(15000) }).then(r => r.text()); return t.split(/\r?\n/).map(s2 => s2.trim()).filter(s2 => /^\d+\.\d+\.\d+\.\d+:\d+$/.test(s2)); } catch (e) { console.log('list ERR ' + String(e).slice(0, 50)); return []; }
}
const lists = [
  'https://api.proxyscrape.com/v2/?request=displayproxies&protocol=http&timeout=10000&country=US&anonymity=all',
  'https://www.proxy-list.download/api/v1/get?type=http&country=US',
  'https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt',
  'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt'
];
const all = new Set();
for (const u of lists) { const l = await getList(u); console.log(u.slice(8, 52) + ' -> ' + l.length); for (const p of l) all.add(p); }
console.log('UNIQUE CANDIDATES: ' + all.size);
const cands = [...all].sort(() => Math.random() - 0.5).slice(0, 300);
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
const Q = String.fromCharCode(34); const BS = String.fromCharCode(92);
let done = 0, good = [];
async function test(p) {
  try {
    const agent = new ProxyAgent('http://' + p);
    const html = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { dispatcher: agent, headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(14000) }).then(r => r.text());
    const pb = extractJson(html, 'ytInitialPlayerResponse = ');
    done++;
    if (!pb) return;
    const pr = JSON.parse(pb);
    const ps = (pr.playabilityStatus || {}).status;
    const okGate = ps === 'OK' && pr.playbackTracking && pr.playbackTracking.videostatsWatchtimeUrl && pr.streamingData && pr.streamingData.serverAbrStreamingUrl;
    if (okGate) { good.push(p); console.log('GOOD ' + p + ' (total ' + good.length + ')'); }
  } catch (e) { done++; }
}
const CH = 25;
for (let i = 0; i < cands.length; i += CH) {
  await Promise.all(cands.slice(i, i + CH).map(test));
  console.log('tested ' + Math.min(i + CH, cands.length) + '/' + cands.length + ' good=' + good.length);
}
const chosen = good.slice(0, 30);
const cfg = { videoId: 'eBkBodAO9a8', pools: { free: { proxies: chosen, share: 1 } }, session: { retentionMin: 0.7, retentionMax: 1, defaultFlush: 40 }, cohorts: { solo: 1, anchor: 0, catalog: 0, search: 0 }, anchors: [], catalog: { id: 'JFJxsSID-Dk' }, loops: 2, sabr: false, logEvent: false, sticky: true };
fs.writeFileSync('config.free.json', JSON.stringify(cfg, null, 1));
console.log('WROTE config.free.json with ' + chosen.length + ' verified proxies');

process.exit(0);
