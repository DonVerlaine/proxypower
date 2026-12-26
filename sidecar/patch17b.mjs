import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
if (s.includes('extractJson(page')) { console.log('already patched'); process.exit(0); }
const DQ = String.fromCharCode(34);
const SQ = String.fromCharCode(39);
const BS = String.fromCharCode(92);
const lines = [
  'function extractJson(html, marker) {',
  '  const i = html.indexOf(marker);',
  '  if (i < 0) return null;',
  '  let start = html.indexOf(' + SQ + '{' + SQ + ', i + marker.length - 1);',
  '  if (start < 0) return null;',
  '  let d = 0, inStr = false;',
  '  for (let j = start; j < html.length; j++) {',
  '    const ch = html[j];',
  '    if (inStr) { if (ch === ' + SQ + BS + BS + SQ + ') { j++; continue; } if (ch === ' + SQ + DQ + SQ + ') inStr = false; continue; }',
  '    if (ch === ' + SQ + DQ + SQ + ') inStr = true;',
  '    if (ch === ' + SQ + '{' + SQ + ') d++;',
  '    else if (ch === ' + SQ + '}' + SQ + ') { d--; if (d === 0) return html.slice(start, j + 1); }',
  '  }',
  '  return null;',
  '}'
].join('\n');
const anchor = 'let minter = null';
s = s.replace(anchor, lines + '\n' + anchor);
const yi = s.indexOf('const ytcfg = JSON.parse(page.match(');
if (yi < 0) { console.log('YTCFG LINE NOT FOUND'); process.exit(1); }
const ye = s.indexOf(';', yi);
s = s.slice(0, yi) + 'const ytcfg = JSON.parse(extractJson(page, ' + SQ + 'ytcfg.set({' + SQ + '));' + s.slice(ye + 1);
const bi = s.indexOf('const bgc = parseLooseJSON(page.match(');
if (bi < 0) { console.log('YTATN LINE NOT FOUND'); process.exit(1); }
const be = s.indexOf(');', bi) + 1;
const bgLine = s.slice(bi, be);
const innerEnd = bgLine.lastIndexOf(')');
s = s.slice(0, bi) + 'const bgc = parseLooseJSON(extractJson(page, ' + SQ + 'window.ytAtN(' + SQ + ')).R.bgChallenge;' + s.slice(be);
fs.writeFileSync('fleet.mjs', s);
console.log('applied: extractor=' + s.includes('extractJson(page') + ' ytcfgFixed=' + s.includes('extractJson(page, ' + SQ + 'ytcfg.set({'));
