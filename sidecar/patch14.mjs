import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
// 1. timeout the minter's homepage fetch
src = src.replace(
  "const page = await fetch('https://www.youtube.com', { headers: { accept: '*/*', 'user-agent': CHROME_UA } }).then(r => r.text());",
  "const page = await fetch('https://www.youtube.com', { headers: { accept: '*/*', 'user-agent': CHROME_UA }, signal: AbortSignal.timeout(20000) }).then(r => r.text());"
);
// 2. timeout the mint chain per session (graceful proceed without po on timeout)
src = src.replace(
  "try { const m = await getMinter(); if (visitor) { out.poTokenStr = await m.mintAsWebsafeString(visitor); out.po = !!out.poTokenStr; } } catch (e) { out.po = false; }",
  "try { const m = await Promise.race([getMinter(), new Promise((_, rej) => setTimeout(() => rej(new Error('mint timeout')), 45000))]); if (visitor) { out.poTokenStr = await m.mintAsWebsafeString(visitor); out.po = !!out.poTokenStr; } } catch (e) { out.po = false; out.mintErr = String(e).slice(0, 60); }"
);
fs.writeFileSync('fleet.mjs', src);
console.log('MINT TIMEOUTS ADDED: homepage-signal=' + src.includes('signal: AbortSignal.timeout(20000)') + ' race=' + src.includes('mint timeout'));
