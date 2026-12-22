import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
if (src.includes('if (cfg.logEvent) {')) { console.log('already wrapped'); process.exit(0); }
src = src.replace("  try {\n    const lefile = path.join(TMP, 'le_'", "  if (cfg.logEvent) {\n  try {\n    const lefile = path.join(TMP, 'le_'");
src = src.replace("catch (e) { out.leStatus = 'ERR'; }\n" + String.fromCharCode(39).slice(0,0), "catch (e) { out.leStatus = 'ERR'; } }");
src = src.replace("out.leStatus = 'ERR'; }\n  if (cohort === 'catalog')", "out.leStatus = 'ERR'; } }\n  if (cohort === 'catalog')");
fs.writeFileSync('fleet.mjs', src);
console.log('LE WRAPPED: ' + src.includes('if (cfg.logEvent) {'));