import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const old = "const visitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || '';".replace('|| ', '|| (X) || ');
const target = "const visitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || '';";
if (!src.includes(target)) { console.log('ANCHOR NOT FOUND'); process.exit(1); }
const dbg = "console.error('[dbg] ytcfgKeys=' + Object.keys(ytcfg).length + ' INNERTUBE=' + (ytcfg.INNERTUBE_CONTEXT ? 'Y' : 'N') + ' xsrfLen=' + ((ytcfg.XSRF_TOKEN || '').length) + ' prVisitorLen=' + ((pr.responseContext && pr.responseContext.visitorData || '').length) + ' visitorLen=' + visitor.length + ' prStatus=' + ((pr.playabilityStatus && pr.playabilityStatus.status) || 'NONE'));";
src = src.replace(target, target + "\n  " + dbg);
fs.writeFileSync('fleet.mjs', src);
console.log('DEBUG LINE ADDED');
