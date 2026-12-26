import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const old = "const visitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || '';";
const neu = "const visitor = (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client && ytcfg.INNERTUBE_CONTEXT.client.visitorData) || (pr.responseContext && pr.responseContext.visitorData) || '';";
if (!src.includes(old)) { console.log('VISITOR ANCHOR NOT FOUND'); process.exit(1); }
src = src.replace(old, neu);
fs.writeFileSync('fleet.mjs', src);
console.log('VISITOR FALLBACK ADDED');
