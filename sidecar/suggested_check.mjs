const Q = String.fromCharCode(34);
const BS = String.fromCharCode(92);
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const TARGET = 'eBkBodAO9a8';
function extractJson(html, marker) {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  let start = html.indexOf('{', i + marker.length - 1);
  if (start < 0) return null;
  let d = 0, inStr = false;
  for (let j = start; j < html.length; j++) {
    const ch = html[j];
    if (inStr) { if (ch === BS) { j++; continue; } if (ch === Q) inStr = false; continue; }
    if (ch === Q) inStr = true;
    else if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); }
  }
  return null;
}
const anchors = ['NtvF_KPUU-Y', 'mSeXTKI8Dzs', 'j7yp95pBxmU', '17z54q0UI-I', 'Uozx2U2vC1Y', 'JFJxsSID-Dk'];
console.log('SUGGESTED-PLACEMENT CHECK target=' + TARGET + ' at ' + new Date().toISOString());
for (const a of anchors) {
  try {
    const html = await fetch('https://www.youtube.com/watch?v=' + a, { headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(20000) }).then(r => r.text());
    const data = extractJson(html, 'var ytInitialData = ');
    if (!data) { console.log(a + ' NO_INITIAL_DATA'); continue; }
    const needle = '"videoId":"' + TARGET + '"';
    const idx = data.indexOf(needle);
    if (idx < 0) { console.log(a + ' NOT_IN_RAIL'); continue; }
    const before = data.slice(0, idx);
    const rank = (before.match(new RegExp('"videoId":"' + Q, 'g')) || []).length;
    console.log(a + ' FOUND approx_rank=' + rank);
  } catch (e) { console.log(a + ' ERR ' + String(e).slice(0, 60)); }
}
try {
  const html = await fetch('https://www.youtube.com/watch?v=' + TARGET, { headers: { 'user-agent': UA, 'accept-language': 'en-US,en;q=0.9' }, signal: AbortSignal.timeout(20000) }).then(r => r.text());
  for (const a of anchors) { if (html.indexOf('"videoId":"' + a + '"') >= 0) console.log('TARGET_RECOMMENDS ' + a); }
} catch (e) { console.log('TARGET ERR ' + String(e).slice(0, 60)); }
console.log('CHECK DONE');
