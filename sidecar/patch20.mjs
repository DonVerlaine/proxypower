import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const from = 'if (r.status === 204) out.ok204 = (out.ok204 || 0) + 1; return r.status;';
const to = "out.statN = (out.statN || 0) + 1; out.statCodes = (out.statCodes || \"\") + r.status + \",\"; if (r.status !== 204 && !out.statErr) out.statErr = String(r.body || \"\").slice(0, 150); if (r.status === 204) out.ok204 = (out.ok204 || 0) + 1; return r.status;";
if (s.includes(from)) { s = s.split(from).join(to); fs.writeFileSync('fleet.mjs', s); console.log('STATS-CAPTURE PATCH OK v1.8.2'); } else if (s.includes('statCodes')) { console.log('STATS-CAPTURE ALREADY PRESENT'); } else { console.log('STATS-CAPTURE MISS'); process.exitCode = 1; }
