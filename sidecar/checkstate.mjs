import fs from 'fs';
const s = fs.readFileSync('fleet.mjs', 'utf8');
console.log('extractJson(page) in getMinter: ' + s.includes('extractJson(page'));
console.log('module-level extractor: ' + s.includes('function extractJson(html, marker) {'));
console.log('extractJson total refs: ' + (s.match(/extractJson/g) || []).length);
