import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const from = 'port: (px.match(/:(\\d+)$/) || ["", null])[1]';
const to = 'port: (px ? (px.match(/:(\\d+)$/) || ["", null])[1] : null)';
if (s.includes(from)) { s = s.split(from).join(to); fs.writeFileSync('fleet.mjs', s); console.log('PORT GUARD APPLIED'); } else if (s.includes(to)) { console.log('PORT GUARD ALREADY PRESENT'); } else { console.log('PORT GUARD MISS'); process.exitCode = 1; }
