import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const idx = src.indexOf('const visitor = (ytcfg.INNERTUBE_CONTEXT');
const lineEnd = src.indexOf('\n', idx);
const dbg = 'console.error("[dbg] visitorLen=" + visitor.length + " prStatus=" + ((pr.playabilityStatus && pr.playabilityStatus.status) || "NONE") + " useSABR=" + USE_SABR + " ytcfgKeys=" + Object.keys(ytcfg).length + " INNERTUBE=" + (ytcfg.INNERTUBE_CONTEXT ? "Y" : "N") + " xsrfLen=" + ((ytcfg.XSRF_TOKEN || "").length) + " poTokenStrSet=" + !!out.poTokenStr);';
src = src.slice(0, lineEnd + 1) + '  ' + dbg + '\n' + src.slice(lineEnd + 1);
fs.writeFileSync('fleet.mjs', src);
console.log('DBG ADDED after visitor line');
