import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const from = "function proxyUrl(p) { if (!p || !p.gateway) return null; if (p.proxies && p.proxies.length) return p.proxies[Math.floor(Math.random() * p.proxies.length)];";
const to = "function proxyUrl(p) { if (!p) return null; if (p.proxies && p.proxies.length) return p.proxies[Math.floor(Math.random() * p.proxies.length)]; if (!p.gateway) return null;";
if (s.includes(from)) { s = s.split(from).join(to); fs.writeFileSync('fleet.mjs', s); console.log('PROXY-PRIORITY PATCH OK v1.8.6'); } else if (s.includes('if (!p) return null; if (p.proxies')) { console.log('ALREADY PATCHED'); } else { console.log('MISS'); process.exitCode = 1; }
