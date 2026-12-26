// read_counter.mjs — public counter read
const html = await fetch('https://www.youtube.com/watch?v=eBkBodAO9a8', {
  headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' },
}).then((r) => r.text());
const m = html.match(/"viewCount":"(\d+)"/);
console.log('COUNTER=' + (m ? m[1] : '-1'));
