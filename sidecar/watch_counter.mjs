// watch_counter.mjs - autonomous counter watcher (75 min, every 3 min)
import fs from 'fs';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const t0 = Date.now();
if (!fs.existsSync('count_watch.csv')) fs.writeFileSync('count_watch.csv', 'elapsed_min,iso,views\n');
for (;;) {
  try {
    const html = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', { headers: { 'user-agent': UA }, signal: AbortSignal.timeout(20000) }).then(r => r.text());
    const m = html.match(/"viewCount":"(\d+)"/);
    const views = m ? m[1] : '-1';
    const el = ((Date.now() - t0) / 60000).toFixed(1);
    fs.appendFileSync('count_watch.csv', el + ',' + new Date().toISOString() + ',' + views + '\n');
    console.log('t+' + el + 'min views=' + views);
  } catch (e) { console.log('t+' + ((Date.now() - t0) / 60000).toFixed(1) + 'min ERR ' + String(e).slice(0, 60)); }
  if ((Date.now() - t0) > 75 * 60 * 1000) { console.log('WATCH COMPLETE'); break; }
  await new Promise(r => setTimeout(r, 3 * 60 * 1000));
}