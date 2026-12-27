import fs from 'fs';
const BS = String.fromCharCode(92);
let s = fs.readFileSync('fleet.mjs', 'utf8');
const from = "const cfg = JSON.parse(fs.readFileSync(process.env.FLEET_CONFIG || new URL('./config.json', import.meta.url), 'utf8'));";
const to = "const cfg = JSON.parse(fs.readFileSync(process.env.FLEET_CONFIG || new URL('./config.json', import.meta.url), 'utf8').replace(/^" + BS + "uFEFF/, ''));";
if (s.includes(from)) { s = s.split(from).join(to); fs.writeFileSync('fleet.mjs', s); console.log('BOM-TOLERANT CFG READ APPLIED'); } else if (s.includes('uFEFF')) { console.log('BOM-TOLERANT ALREADY PRESENT'); } else { console.log('BOM-TOLERANT MISS'); process.exitCode = 1; }
