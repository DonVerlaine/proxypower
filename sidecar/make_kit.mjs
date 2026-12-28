import fs from 'fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
function ex(h, m) { const i = h.indexOf(m); if (i < 0) return null; let s = h.indexOf('{', i + m.length - 1); if (s < 0) return null; let d = 0, q = false; for (let j = s; j < h.length; j++) { const c = h[j]; if (q) { if (c === '\\') { j++; continue; } if (c === '"') q = false; continue; } if (c === '"') q = true; else if (c === '{') d++; else if (c === '}') { d--; if (d === 0) return h.slice(s, j + 1); } } return null; }
const r = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': UA } });
const h = await r.text();
const pr = JSON.parse(ex(h, 'ytInitialPlayerResponse = '));
const yc = JSON.parse(ex(h, 'ytcfg.set({'));
const kit = {
  pbB: pr.playbackTracking.videostatsPlaybackUrl.baseUrl || pr.playbackTracking.videostatsPlaybackUrl.url,
  wtB: pr.playbackTracking.videostatsWatchtimeUrl.baseUrl || pr.playbackTracking.videostatsWatchtimeUrl.url,
  token: yc.XSRF_TOKEN || '',
  apiKey: yc.INNERTUBE_API_KEY || '',
  clientVersion: (yc.INNERTUBE_CLIENT_VERSION) || '',
  clientName: (yc.INNERTUBE_CONTEXT && yc.INNERTUBE_CONTEXT.client && yc.INNERTUBE_CONTEXT.client.clientName) || 'WEB'
};
fs.writeFileSync('stats_kit.json', JSON.stringify(kit));
console.log('kit saved pbB=' + kit.pbB.slice(0, 80));
