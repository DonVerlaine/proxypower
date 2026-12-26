import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
// module-level string-aware extractor (shared by getMinter and parsePage)
if (!src.includes('function extractJson(html, marker) {')) {
  const extractor = [
    'function extractJson(html, marker) {',
    '  const i = html.indexOf(marker);',
    '  if (i < 0) return null;',
    '  let start = html.indexOf(\\'{\\', i + marker.length - 1);',
    '  if (start < 0) return null;',
    '  let d = 0, inStr = false, q = \\'\\"\\';',
    '  for (let j = start; j < html.length; j++) {',
    '    const ch = html[j];',
    '    if (inStr) { if (ch === \\'\\\\\\\\\\') { j++; continue; } if (ch === q) inStr = false; continue; }',
    '    if (ch === \\'\\"\\') { inStr = true; q = ch; continue; }',
    '    if (ch === \\'{\\') d++;',
    '    else if (ch === \\'}\\') { d--; if (d === 0) return html.slice(start, j + 1); }',
    '  }',
    '  return null;',
    '}',
    ''
  ].join('\n');
  const anchor = 'let minter = null, mintChain = Promise.resolve();';
  src = src.replace(anchor, extractor + '\n' + anchor);
}
// getMinter: replace the broken regex parses with the string-aware extractor
const oldYtcfg = \"const ytcfg = JSON.parse(page.match(/ytcfg\\\\.set\\\\(([\\\\s\\\\S]+?)\\\\);/)[1]);\";
if (!src.includes(oldYtcfg)) { console.log('YTCFG LINE NOT FOUND'); process.exit(1); }
src = src.replace(oldYtcfg, \"const ytcfg = JSON.parse(extractJson(page, 'ytcfg.set({'));\");
const oldAtN = \"const bgc = parseLooseJSON(page.match(/window\\\\.ytAtN\\\\(\\\\s*({[\\\\s\\\\S]*?})\\\\s*\\\\)/)[1]).R.bgChallenge;\";
if (!src.includes(oldAtN)) { console.log('YTATN LINE NOT FOUND'); process.exit(1); }
src = src.replace(oldAtN, \"const bgc = parseLooseJSON(extractJson(page, 'window.ytAtN(')).R.bgChallenge;\");
fs.writeFileSync('fleet.mjs', src);
console.log('GETMINTER FIXED: extractJson at module scope + string-aware parses');
