// testextract.mjs ??? apply the fleet's FIXED extractor to the HOMEPAGE (getMinter's source)
import fs from 'fs';
const html = fs.readFileSync('yt_home.html', 'utf8');
function extractJson(html, marker) {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  let start = html.indexOf('{', i + marker.length - 1);
  if (start < 0) return null;
  let d = 0, inStr = false, q = '"';
  for (let j = start; j < html.length; j++) {
    const ch = html[j];
    if (inStr) { if (ch === '\\') { j++; continue; } if (ch === q) inStr = false; continue; }
    if (ch === '"') { inStr = true; q = ch; continue; }
    if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); }
  }
  return null;
}
console.log('homepage bytes: ' + html.length);
console.log('ytcfg.set( occurrences: ' + (html.match(/ytcfg\.set\(/g) || []).length);
const yb = extractJson(html, 'ytcfg.set({');
console.log('ytcfg extracted: ' + (yb ? yb.length + ' chars' : 'NULL'));
if (yb) {
  console.log('YTCFG HEAD: ' + yb.slice(0, 160));
  try {
    const ytcfg = JSON.parse(yb);
    console.log('ytcfg PARSED, keys: ' + Object.keys(ytcfg).length);
    console.log('INNERTUBE_CONTEXT: ' + (ytcfg.INNERTUBE_CONTEXT ? 'YES' : 'NO'));
    console.log('XSRF: ' + ((ytcfg.XSRF_TOKEN || 'NONE').slice(0, 20)));
  } catch (e) { console.log('PARSE ERR: ' + String(e).slice(0, 120)); }
  const em = yb.match(/EMERGENCY[\s\S]{0,80}/);
  if (em) console.log('EMERGENCY CTX: ' + em[0]);
}
const bg = extractJson(html, 'window.ytAtN(');
console.log('ytAtN extracted: ' + (bg ? bg.length + ' chars' : 'NULL'));
if (bg) { console.log('YTATN HEAD: ' + bg.slice(0, 120)); try { const j = JSON.parse(bg); console.log('YTATN PARSED, R.bgChallenge: ' + (j.R && j.R.bgChallenge ? 'YES' : 'NO')); } catch (e) { console.log('YTATN PARSE ERR: ' + String(e).slice(0, 100)); } }
