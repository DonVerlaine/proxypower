import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const old = "function stickyUrl(p) { const port = p.stickyPorts[0] + Math.floor(Math.random() * (p.stickyPorts[1] - p.stickyPorts[0])); return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + port; }";
const neu = "function stickyUrl(p) { const port = p.rotatingPort || 823; return 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + port; }";
if (!src.includes(old)) { console.log('STICKY ANCHOR NOT FOUND'); process.exit(1); }
src = src.replace(old, neu);
fs.writeFileSync('fleet.mjs', src);
console.log('ROTATING MODE APPLIED');