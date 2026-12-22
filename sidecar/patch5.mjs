import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const oldStart = src.indexOf('  function parsePage(html) {');
const oldEnd = src.indexOf('  async function stats(', oldStart);
if (oldStart < 0 || oldEnd < 0) { console.log('ANCHORS MISSING'); process.exit(1); }
const replacement = [
  '  function extractJson(html, marker) {',
  '    const i = html.indexOf(marker);',
  '    if (i < 0) return null;',
  '    let start = html.indexOf(\'{\', i);',
  '    if (start < 0) return null;',
  '    let d = 0, inStr = false, q = \"\";',
  '    for (let j = start; j < html.length; j++) {',
  '      const ch = html[j];',
  '      if (inStr) { if (ch === \"\\\\\\\"\") { j++; continue; } if (ch === q) inStr = false; continue; }',
  '      if (ch === \"\\\"\" || ch === \"\'\") { inStr = true; q = ch; continue; }',
  '      if (ch === \"{\") d++;',
  '      else if (ch === \"}\") { d--; if (d === 0) return html.slice(start, j + 1); }',
  '    }',
  '    return null;',
  '  }',
  '  function parsePage(html) {',
  '    let ytcfg = {};',
  '    try { const yb = extractJson(html, \"ytcfg.set(\"); if (yb) ytcfg = JSON.parse(yb); } catch (e) {}',
  '    let pr = null;',
  '    try { const pb = extractJson(html, \"ytInitialPlayerResponse = \"); if (pb) pr = JSON.parse(pb); } catch (e) {}',
  '    return { ytcfg, pr };',
  '  }',
  ''
].join('\n');
src = src.slice(0, oldStart) + replacement + src.slice(oldEnd);
fs.writeFileSync('fleet.mjs', src);
console.log('PARSER PATCHED');