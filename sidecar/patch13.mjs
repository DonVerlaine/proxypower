import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const re = /const visitor = \(ytcfg\.INNERTUBE_CONTEXT[\s\S]*?;\r?\n/;
const m = src.match(re);
if (!m) { console.log('REGEX NOT FOUND'); process.exit(1); }
console.log('FOUND: ' + m[0].replace(/\r?\n/g, ' | ').slice(0, 160));
const visitorExpr = "const visitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || (pr.responseContext && pr.responseContext.visitorData) || '';";
const dbg = "console.error('[dbg] ytcfgKeys=' + Object.keys(ytcfg).length + ' INNERTUBE=' + (ytcfg.INNERTUBE_CONTEXT ? 'Y' : 'N') + ' xsrfLen=' + ((ytcfg.XSRF_TOKEN || '').length) + ' prVisitorLen=' + ((pr.responseContext && pr.responseContext.visitorData || '').length) + ' visitorLen=' + visitor.length + ' prStatus=' + ((pr.playabilityStatus && pr.playabilityStatus.status) || 'NONE'));";
src = src.replace(m[0], visitorExpr + '\n  ' + dbg + '\n');
fs.writeFileSync('fleet.mjs', src);
console.log('VISITOR+FALLBACK+DEBUG PATCHED');
