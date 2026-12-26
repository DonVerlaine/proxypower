import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const DQ = String.fromCharCode(34);
const SQ = String.fromCharCode(39);
// 1. brace scan starts AT the brace adjacent to the marker end
s = s.replace('let start = html.indexOf(' + SQ + '{' + SQ + ', i);', 'let start = html.indexOf(' + SQ + '{' + SQ + ', i + marker.length - 1);');
// 2. quote handling: JSON only has double quotes - drop single-quote tracking
const qline = 'if (ch === ' + SQ + DQ + SQ + ' || ch === ' + SQ + SQ + SQ + ') { inStr = true; q = ch; continue; }';
if (s.includes(qline)) s = s.replace(qline, 'if (ch === ' + SQ + DQ + SQ + ') { inStr = true; q = ch; continue; }');
// 3. ytcfg marker includes the brace
const mline = 'extractJson(html, ' + SQ + 'ytcfg.set(' + SQ + ')';
if (s.includes(mline)) s = s.replace(mline, 'extractJson(html, ' + SQ + 'ytcfg.set({' + SQ + ')');
fs.writeFileSync('fleet.mjs', s);
console.log('patched | markerFix: ' + s.includes('i + marker.length - 1') + ' | ytcfgBrace: ' + s.includes('ytcfg.set({') + ' | sqGone: ' + !s.includes('ch === ' + SQ + SQ + SQ));
