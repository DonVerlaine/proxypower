import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
if (src.includes('ENGAGEMENT_TYPE_UNBOUND')) { console.log('already patched'); process.exit(0); }
const start = src.indexOf('    const bgc = parseLooseJSON(extractJson(page, ');
const endMarker = '    const it = await fetch(buildURL(';
if (start < 0 || endMarker < 0 || endMarker <= start) { console.log('ANCHORS MISSING s=' + start + ' e=' + endMarker); process.exit(1); }
const block = [
  '    let bgc = null;',
  '    try { const atn = extractJson(page, "window.ytAtN("); const atd = atn ? JSON.parse(atn) : null; if (atd && atd.R && atd.R.bgChallenge) bgc = atd.R.bgChallenge; } catch (e) {}',
  '    if (!bgc) {',
  '      const cv2 = ytcfg.INNERTUBE_CLIENT_VERSION;',
  '      const attResp = await fetch("https://www.youtube.com/youtubei/v1/att/get?prettyPrint=false", { method: "POST", headers: { "content-type": "application/json", "user-agent": CHROME_UA, "x-goog-api-format-version": "2" }, body: JSON.stringify({ context: { client: { clientName: "WEB", clientVersion: cv2, hl: "en", gl: "US" } }, engagementType: "ENGAGEMENT_TYPE_UNBOUND" }), signal: AbortSignal.timeout(20000) }).then(r => r.json());',
  '      bgc = attResp.bgChallenge;',
  '    }',
  '    if (!bgc || !bgc.program) throw new Error("no bgChallenge");',
  '    const ijs = await fetch("https:" + bgc.interpreterUrl.privateDoNotAccessOrElseTrustedResourceUrlWrappedValue, { signal: AbortSignal.timeout(20000) }).then(r => r.text());',
  '    new Function(ijs)();',
  '    const bgClient = await BotGuardClient.create({ program: bgc.program, globalName: bgc.globalName, globalObject: globalThis });',
  '    const wpo = []; const bgr = await bgClient.snapshot({ webPoSignalOutput: wpo });',
  '    const it = await fetch(buildURL("GenerateIT"), { method: "POST", headers: getHeaders(), body: JSON.stringify([REQUEST_KEY, bgr]) }).then(r => r.json());',
  '    if (!it[0]) throw new Error("no integrity token");',
  '    minter = await WebPoMinter.create({ integrityToken: it[0], estimatedTtlSecs: it[1], mintRefreshThreshold: it[2], websafeFallbackToken: it[3] }, wpo);',
  '    console.error("[fleet] minter ready via att/get");',
  ''
].join('\n');
src = src.slice(0, start) + block + src.slice(endMarker);
fs.writeFileSync('fleet.mjs', src);
console.log('V1.6 PATCHED: att/get challenge flow');
