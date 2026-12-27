const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const html = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' } }).then(r => r.text());
function extractJson(html, marker) { const i = html.indexOf(marker); if (i < 0) return null; let start = html.indexOf('{', i + marker.length - 1); if (start < 0) return null; let d = 0, inStr = false; for (let j = start; j < html.length; j++) { const ch = html[j]; if (inStr) { if (ch === BS_BS) { j++; continue; } if (ch === Q) inStr = false; continue; } if (ch === Q) inStr = true; else if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); } } return null; }
const Q = String.fromCharCode(34); const BS_BS = String.fromCharCode(92);
const pb = extractJson(html, 'ytInitialPlayerResponse = ');
if (!pb) { console.log('NO_PLAYER_RESPONSE len=' + html.length); process.exit(0); }
const pr = JSON.parse(pb);
const ps = pr.playabilityStatus || {};
console.log('status=' + ps.status);
console.log('reason=' + JSON.stringify(ps.reason || ''));
const sr = ps.errorScreen && ps.errorScreen.playerErrorMessageRenderer && ps.errorScreen.playerErrorMessageRenderer.subreason;
console.log('subreason=' + JSON.stringify(sr ? (sr.simpleText || (sr.runs || []).map(r2 => r2.text).join('')) : ''));
console.log('tracking=' + (pr.playbackTracking ? (pr.playbackTracking.videostatsWatchtimeUrl ? 'Y' : 'TRACKING_NO_WATCHTIME') : 'N'));
console.log('sabrUrl=' + (pr.streamingData && pr.streamingData.serverAbrStreamingUrl ? 'Y' : 'N'));
const vc = html.match(new RegExp('"viewCount' + String.fromCharCode(34) + ':("?)' + '(\\d+)'));
console.log('viewCount=' + (vc ? vc[2] : '-1'));
