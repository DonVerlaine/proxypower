import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
if (src.includes('LE0_BODY')) { console.log('already patched'); process.exit(0); }
src = src.replace("const USE_SABR = cfg.sabr === true;", "const USE_SABR = cfg.sabr === true;\nconst LE_BODY = Buffer.from(fs.readFileSync(new URL('./le0.b64', import.meta.url), 'utf8').trim(), 'base64');");
const anchor = "  if (cohort === 'catalog') {";
if (!src.includes(anchor)) { console.log('ANCHOR NOT FOUND'); process.exit(1); }
const leBlock = "  try {\n    const lefile = path.join(TMP, 'le_' + idx + '.bin');\n    fs.writeFileSync(lefile, LE_BODY);\n    const r = await curlFetch('POST', 'https://www.youtube.com/youtubei/v1/log_event?alt=json', { id: 'le' + idx, proxy: px, jar, headers: [['content-type', 'application/x-www-form-urlencoded'], ['user-agent', CHROME_UA], ['origin', 'https://www.youtube.com'], ['referer', WATCH_URL], ['x-goog-api-format-version', '2']], bodyFile: lefile });\n    bytes += r.billed; out.leStatus = r.status;\n    try { fs.unlinkSync(lefile); } catch (e2) {}\n  } catch (e) { out.leStatus = 'ERR'; }\n" + anchor;
src = src.replace(anchor, leBlock);
fs.writeFileSync('fleet.mjs', src);
console.log('PATCH6 APPLIED, LE refs: ' + (src.match(/LE_BODY|leStatus/g) || []).length);