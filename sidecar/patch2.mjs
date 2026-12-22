import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
if (src.includes('SABR_BYTES')) { console.log('already patched'); process.exit(0); }
src = src.replace("const cfg = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url)));", "const cfg = JSON.parse(fs.readFileSync(new URL('./config.json', import.meta.url)));\nconst SABR_BODY = Buffer.from(fs.readFileSync(new URL('./sabr_template.b64', import.meta.url), 'utf8').trim(), 'base64');");
const anchor = "  try { const m = await getMinter(); if (visitor) out.po = !!(await m.mintAsWebsafeString(visitor)); } catch (e) { out.po = false; }";
if (!src.includes(anchor)) { console.log('ANCHOR NOT FOUND'); process.exit(1); }
const sabrBlock = anchor + "\n  const sabrUrl = pr.streamingData && pr.streamingData.serverAbrStreamingUrl;\n  if (sabrUrl && SABR_BYTES.length) {\n    try {\n      const r = await f(sabrUrl, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': CHROME_UA, cookie: cookie(), origin: 'https://www.youtube.com', referer: WATCH_URL }, body: SABR_BYTES });\n      out.sabrStatus = r.statusCode || r.status; track(r);\n      const reader = r.body.getReader(); let got = 0;\n      while (got < 65536) { const c = await reader.read(); if (c.done) break; got += c.value.length; }\n      try { await r.body.cancel(); } catch (e2) {}\n      out.sabrBytes = got;\n    } catch (e) { out.sabrStatus = 'ERR'; }\n  }";
src = src.replace(anchor, sabrBlock);
fs.writeFileSync('fleet.mjs', src);
console.log('PATCH2 APPLIED, SABR refs: ' + (src.match(/SABR/g) || []).length);