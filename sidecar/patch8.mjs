import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
if (src.includes('poSplice')) { console.log('already patched'); process.exit(0); }
// 1. store the minted token string
src = src.replace(
  "try { const m = await getMinter(); if (visitor) out.po = !!(await m.mintAsWebsafeString(visitor)); } catch (e) { out.po = false; }",
  "try { const m = await getMinter(); if (visitor) { out.poTokenStr = await m.mintAsWebsafeString(visitor); out.po = !!out.poTokenStr; } } catch (e) { out.po = false; }"
);
// 2. SABR block: splice the session's own token into the template body
const oldSabr = "    if (sabrUrl) {\n      try { const m = await getMinter(); if (visitor) await m.mintAsWebsafeString(visitor); } catch (e) {}\n      const b64 = fs.existsSync('sabr_template.b64') ? fs.readFileSync('sabr_template.b64', 'utf8').trim() : '';\n      if (b64) {\n        const bfile = path.join(TMP, 'sabr_' + idx + '.bin');\n        fs.writeFileSync(bfile, Buffer.from(b64, 'base64'));\n        try { const r = await curlFetch('POST', sabrUrl, { id: 'sb' + idx, proxy: px, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', CHROME_UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH_URL]], bodyFile: bfile, timeout: 60 }); bytes += r.billed; out.sabrStatus = r.status; } catch (e) { out.sabrStatus = 'ERR'; }\n        try { fs.unlinkSync(bfile); } catch (e2) {}\n      }\n    }";
if (!src.includes(oldSabr)) { console.log('SABR ANCHOR NOT FOUND'); process.exit(1); }
const newSabr = [
  "    if (sabrUrl && out.poTokenStr) {",
  "      const tmpl = fs.readFileSync('sabr_template.bin');",
  "      const oldPo = Buffer.from('CAMSGxUeuLbJDJUC0pQOug8Engy8DM0BwAHjBbrcBA==', 'ascii');",
  "      const poPos = tmpl.indexOf(oldPo);",
  "      const fresh = Buffer.from(out.poTokenStr, 'ascii');",
  "      let body;",
  "      if (poPos > 0) {",
  "        const lenPos = poPos - 1;",
  "        const nv = fresh.length < 128 ? Buffer.from([fresh.length]) : Buffer.from([0x80 | (fresh.length & 0x7f), fresh.length >> 7]);",
  "        body = Buffer.concat([tmpl.slice(0, lenPos), nv, fresh, tmpl.slice(lenPos + 1 + oldPo.length)]);",
  "      } else { body = tmpl; }",
  "      const bfile = path.join(TMP, 'sabr_' + idx + '.bin');",
  "      fs.writeFileSync(bfile, body);",
  "      try { const r = await curlFetch('POST', sabrUrl, { id: 'sb' + idx, proxy: px, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', CHROME_UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH_URL]], bodyFile: bfile, timeout: 60 }); bytes += r.billed; out.sabrStatus = r.status; } catch (e) { out.sabrStatus = 'ERR'; }",
  "      try { fs.unlinkSync(bfile); } catch (e2) {}",
  "    }"
].join('\n');
src = src.replace(oldSabr, newSabr);
// 3. write the fresh template bin at startup
src = src.replace("const TMP = os.tmpdir();", "const TMP = os.tmpdir();\nconst SABR_TEMPLATE_BIN = path.join(__dirname_now || '.', 'sabr_template.bin');");
src = src.replace("const SABR_TEMPLATE_BIN = path.join(__dirname_now || '.', 'sabr_template.bin');", "const SABR_TEMPLATE_BIN = 'sabr_template.bin';");
fs.writeFileSync('fleet.mjs', src);
console.log('V1.5 PATCHED: poSplice refs=' + (src.match(/poTokenStr/g) || []).length);
