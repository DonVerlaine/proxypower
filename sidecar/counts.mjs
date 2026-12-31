const ids = ['NtvF_KPUU-Y','mSeXTKI8Dzs','j7yp95pBxmU','17z54q0UI-I','Uozx2U2vC1Y','JFJxsSID-Dk','eBkBodAO9a8'];
const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
for (const id of ids) {
  try {
    const r = await fetch('https://www.youtube.com/watch?v=' + id, { headers: { 'user-agent': ua, 'accept-language': 'en-US,en;q=0.9' } });
    const t = await r.text();
    const m = t.match(/"viewCount":"(\d+)"/);
    console.log('CNT', id, m ? m[1] : 'NOVIEW');
  } catch (e) { console.log('CNT', id, 'ERR ' + e.message); }
}