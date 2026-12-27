import fs from 'fs';
let s = fs.readFileSync('fleet.mjs', 'utf8');
const from = 'fs.writeFileSync(bfile, "session_token=" + encodeURIComponent(sessionToken) + (body ? "&" + body : ""));';
const to = 'fs.writeFileSync(bfile, "session_token=" + sessionToken + (body ? "&" + body : ""));';
if (s.includes(from)) { s = s.split(from).join(to); fs.writeFileSync('fleet.mjs', s); console.log('RAW-TOKEN PATCH OK v1.8.5'); } else if (s.includes('session_token=" + sessionToken +')) { console.log('RAW-TOKEN ALREADY'); } else { console.log('RAW-TOKEN MISS'); process.exitCode = 1; }
