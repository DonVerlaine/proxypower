import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
if (src.includes('mint timeout')) { console.log('already patched'); process.exit(0); }
const anchor = 'if (sabrUrl && out.poTokenStr) {';
if (!src.includes(anchor)) { console.log('SABR ANCHOR NOT FOUND'); process.exit(1); }
const mintLine = "try { const m = await Promise.race([getMinter(), new Promise((_, rej) => setTimeout(() => rej(new Error('mint timeout')), 45000))]); if (visitor) { out.poTokenStr = await m.mintAsWebsafeString(visitor); out.po = !!out.poTokenStr; } } catch (e) { out.po = false; out.mintErr = String(e).slice(0, 60); }";
src = src.replace(anchor, mintLine + '\n  ' + anchor);
fs.writeFileSync('fleet.mjs', src);
console.log('MINT LINE RESTORED with 45s race timeout');
