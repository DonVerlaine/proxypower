import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
// 1. hoist the spliced SABR body so the flush loop can re-POST it
src = src.replace('  if (sabrUrl && out.poTokenStr) {', '  let sabrBody = null;\n  if (sabrUrl && out.poTokenStr) {');
src = src.replace('      const bfile = path.join(TMP, "sabr_" + idx + ".bin");', '      sabrBody = body;\n      const bfile = path.join(TMP, "sabr_" + idx + ".bin");');
// 2. SABR re-POSTs inside the flush loop - the stream session stays alive during the watch
const flushStats = '      try { await stats(wtB, tail(n, Math.min(cmt, target), (Date.now() - t0) / 1000 + 6.2, (Date.now() - t0) * 1000 + 6200), st, ""); out.wt++; } catch (e) {}';
if (!src.includes(flushStats)) { console.log('FLUSH ANCHOR NOT FOUND'); process.exit(1); }
const repost = flushStats + '\n      if (USE_SABR && sabrUrl && sabrBody) {\n        const rbfile = path.join(TMP, "sabrr_" + idx + "_" + ft + ".bin");\n        fs.writeFileSync(rbfile, sabrBody);\n        try { const rr = await curlFetch("POST", sabrUrl, { id: "sbr" + idx + "_" + ft, proxy: px, jar, headers: [["content-type", "application/x-www-form-urlencoded"], ["user-agent", CHROME_UA], ["origin", "https://www.youtube.com"], ["referer", WATCH_URL]], bodyFile: rbfile, range: "0-65535", timeout: 30 }); bytes += rr.billed; } catch (e2) {}\n        try { fs.unlinkSync(rbfile); } catch (e3) {}\n      }';
src = src.replace(flushStats, repost);
fs.writeFileSync('fleet.mjs', src);
console.log('V1.7 PATCHED: SABR stream-alive re-POSTs in the flush loop');
