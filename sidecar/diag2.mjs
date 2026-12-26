// diag2.mjs — inspect the extracted spans and the raw page's visitor markers
import fs from 'fs';
import os from 'os';
import path from 'path';
const html = fs.readFileSync(path.join(os.tmpdir(), 'diag_page.html'), 'utf8');
function ex(html, marker) {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  let start = html.indexOf('{', i);
  if (start < 0) return null;
  let d = 0, inStr = false, q = '';
  for (let j = start; j < html.length; j++) {
    const ch = html[j];
    if (inStr) { if (ch === '\\') { j++; continue; } if (ch === q) inStr = false; continue; }
    if (ch === '"' || ch === "'") { inStr = true; q = ch; continue; }
    if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); }
  }
  return null;
}
const yb = ex(html, 'ytcfg.set(');
const pb = ex(html, 'ytInitialPlayerResponse = ');
console.log('YTCFG HEAD: ' + (yb ? yb.slice(0, 160) : 'null'));
console.log('PR HEAD: ' + (pb ? pb.slice(0, 160) : 'null'));
console.log('INNERTUBE_CONTEXT in page: ' + html.includes('INNERTUBE_CONTEXT'));
console.log('visitorData in page: ' + html.includes('visitorData'));
const vm = html.match(/visitorData[^,]{0,80}/);
if (vm) console.log('VISITOR CTX: ' + vm[0].slice(0, 110));
const em = html.match(/EMERGENCY[\s\S]{0,100}/);
if (em) console.log('EMERGENCY CTX: ' + em[0]);
