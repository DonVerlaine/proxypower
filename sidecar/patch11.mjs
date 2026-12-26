import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const DQ = String.fromCharCode(34);
const mline = 'extractJson(html, ' + DQ + 'ytcfg.set(' + DQ + ')';
if (s.includes(mline)) s = s.replace(mline, 'extractJson(html, ' + DQ + 'ytcfg.set({' + DQ + ')');
fs.writeFileSync('fleet.mjs', s);
console.log('ytcfgBrace now: ' + s.includes('ytcfg.set({'));
