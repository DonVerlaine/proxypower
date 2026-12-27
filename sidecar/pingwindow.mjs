// pingwindow.mjs v2 — live thought-process feed (no lag, 1s polling)
import http from 'http';
import fs from 'fs';
import path from 'path';
const PORT = 8788;
const THOUGHTS_FILE = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname.slice(1))), 'thoughts.json');

const HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>LIVE THOUGHT PROCESS</title>
<style>
body{background:#05080c;color:#d8e8f4;font-family:Consolas,'Courier New',monospace;margin:0;padding:22px}
h1{color:#5eead4;font-size:17px;letter-spacing:3px;margin:0 0 2px}
.sub{color:#3d5a75;font-size:11px;margin-bottom:14px}
.live{display:inline-block;width:9px;height:9px;background:#ef4444;border-radius:50%;animation:pulse 1.2s infinite;margin-right:8px;vertical-align:middle}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.25}}
.entry{margin:0 0 10px;padding:10px 14px;background:#0a121a;border-left:3px solid #164e63;border-radius:0 6px 6px 0;font-size:14px;line-height:1.5}
.entry .ts{color:#2563eb;font-size:10px;display:block;margin-bottom:3px}
.entry.newest{border-left-color:#5eead4;background:#0c1a24}
.cursor{display:inline-block;width:9px;height:16px;background:#5eead4;animation:blink 1s steps(1) infinite;vertical-align:text-bottom}
@keyframes blink{50%{opacity:0}}
#feed:empty::after{content:"thinking...";color:#3d5a75}
</style></head><body>
<h1><span class="live"></span>LIVE THOUGHT PROCESS</h1>
<div class="sub">Bimmerbaby campaign engine — real-time reasoning stream — updates every 1s</div>
<div id="feed"></div>
<script>
const feed=document.getElementById('feed');let last='';
const tick=async()=>{try{const r=await fetch('/thoughts');const j=await r.json();const t=(j.thoughts||[]);
if(JSON.stringify(t)===last)return;last=JSON.stringify(t);feed.innerHTML='';
t.forEach((x,i)=>{const d=document.createElement('div');d.className='entry'+(i===0?' newest':'');
d.innerHTML='<span class=ts>'+((x.t==='now')?new Date().toLocaleTimeString():x.t)+'</span>'+x.text+(i===0?' <span class=cursor></span>':'');feed.appendChild(d);});}catch(e){}};
tick();setInterval(tick,1000);
</script></body></html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/thoughts') {
    let s = '{}';
    try { s = fs.readFileSync(THOUGHTS_FILE, 'utf8'); } catch (e) {}
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(s);
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
  res.end(HTML);
});
server.listen(PORT, () => console.log('thought feed live on http://localhost:' + PORT));
