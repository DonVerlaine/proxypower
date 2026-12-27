import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const from = 'function proxyUrl(p) { if (!p || !p.gateway) return null;';
const to = 'function proxyUrl(p) { if (!p || !p.gateway) return null; if (p.proxies && p.proxies.length) return p.proxies[Math.floor(Math.random() * p.proxies.length)];';
if (s.includes(from)) { s = s.split(from).join(to); fs.writeFileSync('fleet.mjs', s); console.log('PROXIES-POOL SUPPORT OK'); } else if (s.includes('p.proxies && p.proxies.length')) { console.log('PROXIES-POOL ALREADY PRESENT'); } else { console.log('PROXIES-POOL MISS'); process.exitCode = 1; }
