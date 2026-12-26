import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const oldY = 'const ytcfg = JSON.parse(page.match(/ytcfg\\.set\\(([\\s\\S]+?)\\);/)[1]);';
const oldB = 'const bgc = parseLooseJSON(page.match(/window\\.ytAtN\\(\\s*({[\\s\\S]*?})\\s*\\)/)[1]).R.bgChallenge;';
if (!src.includes(oldY)) { console.log('Y ANCHOR MISSING'); process.exit(1); }
if (!src.includes(oldB)) { console.log('B ANCHOR MISSING'); process.exit(1); }
src = src.replace(oldY, 'const ytcfg = JSON.parse(extractJson(page, \'ytcfg.set({\'));');
src = src.replace(oldB, 'const bgc = parseLooseJSON(extractJson(page, \'window.ytAtN(\')).R.bgChallenge;');
fs.writeFileSync('fleet.mjs', src);
console.log('GETMINTER PARSES FIXED');
