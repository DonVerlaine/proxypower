import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const from = 'out.statErr = String(r.body || "").slice(0, 150);';
const to = 'out.statErr = String(r.body || "").slice(0, 600);';
if (s.includes(from)) { s = s.split(from).join(to); fs.writeFileSync('fleet.mjs', s); console.log('STATERR-600 PATCH OK v1.8.3'); } else if (s.includes('slice(0, 600)')) { console.log('STATERR-600 ALREADY PRESENT'); } else { console.log('STATERR-600 MISS'); process.exitCode = 1; }
