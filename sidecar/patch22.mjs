import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
if (src.includes('dbg2')) { console.log('already'); process.exit(0); }
const anchor = 'if (USE_SABR && visitor) {';
if (!src.includes(anchor)) { console.log('ANCHOR NOT FOUND'); process.exit(1); }
const dbg2 = 'console.error("[dbg2] block entered | sabrUrl=" + (pr.streamingData && pr.streamingData.serverAbrStreamingUrl ? "Y" : "N") + " | streamingData=" + (pr.streamingData ? "Y" : "N") + " | poTokenStrSet=" + !!out.poTokenStr);';
src = src.replace(anchor, anchor + '\n  ' + dbg2);
fs.writeFileSync('fleet.mjs', src);
console.log('DBG2 ADDED');
