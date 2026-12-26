// status.mjs — full state read
import fs from 'fs';
let line = '';
try {
  const st = fs.statSync('selftest_report.json');
  const r = JSON.parse(fs.readFileSync('selftest_report.json', 'utf8'));
  line = 'REPORT mtime=' + st.mtime.toISOString().slice(11, 19) + ' total=' + r.total + ' ok=' + r.ok + ' poTokenStr=' + r.results.filter(x => x.poTokenStr).length + ' SABR200s=' + r.results.filter(x => x.sabrStatus === 200).length + ' mintErrs=' + r.results.filter(x => x.mintErr).length + ' playStarts=' + r.results.reduce((a, x) => a + (x.play || 0), 0);
} catch (e) { line = 'report read err'; }
console.log(line);
const html = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' } }).then(r => r.text());
const m = html.match(/"viewCount":"(\d+)"/);
console.log('COUNTER=' + (m ? m[1] : '-1'));
