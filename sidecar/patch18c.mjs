import fs from 'fs';
const BS = String.fromCharCode(92);
let s = fs.readFileSync('fleet.mjs', 'utf8');
let miss = 0;
function rep(from, to, tag) { if (!s.includes(from)) { console.log('MISS ' + tag); miss = 1; return; } s = s.split(from).join(to); console.log('OK ' + tag); }
rep('port: (px.match(/:(d+)$/) || ["", null])[1]', 'port: (px ? (px.match(/:(' + BS + 'd+)$/) || ["", null])[1] : null)', 'portguard');
rep(".replace(/s+/g, ' ')", ".replace(/" + BS + "s+/g, ' ')", 'regexfix');
fs.writeFileSync('fleet.mjs', s);
console.log(miss ? 'PATCH18C INCOMPLETE' : 'PATCH18C OK');
