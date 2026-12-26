import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
src = src.replace("const tail = (cmt, rt, lact) => 'cpn=' + nonce +", "const tail = (n, cmt, rt, lact) => 'cpn=' + n +");
const start = src.indexOf('  const t0 = Date.now();');
const endMarker = src.indexOf("  if (cohort === 'catalog') {");
if (start < 0 || endMarker < 0 || endMarker <= start) { console.log('ANCHORS NOT FOUND start=' + start + ' end=' + endMarker); process.exit(1); }
const block = [
  '  const LOOPS = TEST ? 2 : (cfg.loops || 3);',
  '  for (let L = 0; L < LOOPS; L++) {',
  '    const n = L === 0 ? nonce : cpn();',
  '    const t0 = Date.now();',
  "    for (let k = 0; k < 2; k++) { try { await stats(pbB, tail(n, 0.02, rnd(5, 7), rnd(5000, 7200)), st, ''); out.play++; } catch (e) {} }",
  '    const target = VIDEO_LEN * (TEST ? 0.12 : rnd(cfg.session.retentionMin, cfg.session.retentionMax));',
  '    const flushes = [10, 20, 30]; for (let t = 30 + (cfg.session.defaultFlush || 40); t < target; t += (cfg.session.defaultFlush || 40)) flushes.push(t);',
  '    for (const ft of flushes) {',
  '      const wait = (ft * 1000) - (Date.now() - t0); if (wait > 0) await new Promise(r2 => setTimeout(r2, wait));',
  '      const cmt = (Date.now() - t0) / 1000; if (cmt > target) break;',
  "      try { await stats(wtB, tail(n, Math.min(cmt, target), (Date.now() - t0) / 1000 + 6.2, (Date.now() - t0) * 1000 + 6200), st, ''); out.wt++; } catch (e) {} }",
  '    if (L < LOOPS - 1) await new Promise(r2 => setTimeout(r2, TEST ? 300 : rnd(1500, 4000)));',
  '  }',
].join('\n');
src = src.slice(0, start) + block + src.slice(endMarker);
fs.writeFileSync('fleet.mjs', src);
console.log('PATCHED. LOOPS refs: ' + (src.match(/LOOPS/g) || []).length);
const cfg = JSON.parse(fs.readFileSync('config.json', 'utf8'));
cfg.loops = 3;
fs.writeFileSync('config.json', JSON.stringify(cfg, null, 2));
console.log('config.loops = 3');