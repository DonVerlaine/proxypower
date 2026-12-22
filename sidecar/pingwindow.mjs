// pingwindow.mjs ??? live deployment console. Browser: http://localhost:8788
import http from 'http';
import fs from 'fs';
import path from 'path';

const PORT = 8788;
const STATE_FILE = path.join(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname.slice(1))), 'progress.json');

const HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>OPERATION NIGHT SPIKE ??? BUILD CONSOLE</title>
<style>
body{background:#0b0f14;color:#cde3f5;font-family:Consolas,monospace;margin:0;padding:24px}
h1{color:#7fd4ff;font-size:20px;letter-spacing:2px;margin:0 0 4px}
.sub{color:#5b7a94;font-size:12px;margin-bottom:18px}
.barwrap{background:#132030;border:1px solid #23405c;height:34px;border-radius:4px;overflow:hidden;position:relative}
.bar{background:linear-gradient(90deg,#0e6b8f,#17b8e8);height:100%;width:0%;transition:width .8s}
.pct{position:absolute;top:6px;left:12px;font-size:15px;color:#eaf7ff;text-shadow:0 0 6px #000}
.stage{margin:6px 0;font-size:14px}
.done{color:#59e08b}.active{color:#ffd76a}.pending{color:#44607a}
.log{background:#0d141b;border:1px solid #1c3348;padding:10px;height:190px;overflow-y:auto;font-size:12px;color:#9fd0e8;margin-top:14px}
.spin{display:inline-block;width:12px;height:12px;border:2px solid #17b8e8;border-top-color:transparent;border-radius:50%;animation:sp 0.8s linear infinite;vertical-align:-2px;margin-right:6px}
@keyframes sp{to{transform:rotate(360deg)}}
.final{display:none;background:#0e3a1f;border:2px solid #59e08b;color:#8bffb4;padding:18px;font-size:22px;text-align:center;border-radius:6px;margin-top:16px;letter-spacing:2px}
.note{color:#44607a;font-size:11px;margin-top:10px}
</style></head><body>
<h1>&#9889; OPERATION NIGHT SPIKE &mdash; BUILD CONSOLE</h1>
<div class="sub">Bimmerbaby campaign deployment &middot; live feed &middot; refreshes every 1.5s</div>
<div class="barwrap"><div class="bar" id="bar"></div><div class="pct" id="pct">0%</div></div>
<div id="stages" style="margin-top:14px"></div>
<div class="log" id="log"></div>
<div class="final" id="final">&#9989; DEPLOYED &mdash; FLEET ARMED. SHUT YOUR LAPTOP OFF. SPIKE FIRES 16:47 PT TOMORROW.</div>
<div class="note">progress source: progress.json &middot; poll interval 1.5s</div>
<script>
const render=(s)=>{document.getElementById('bar').style.width=(s.pct||0)+'%';document.getElementById('pct').textContent=(s.pct||0)+'% ??? '+(s.stage||'');
const st=document.getElementById('stages');st.innerHTML='';
(s.stages||[]).forEach(x=>{const d=document.createElement('div');d.className=x.state;
d.innerHTML=(x.state==='done'?'[OK]  ':x.state==='active'?'<span class=spin></span>':'[ ]  ')+x.name;st.appendChild(d);});
document.getElementById('log').innerHTML=(s.log||[]).map(l=>'<div>&gt; '+l+'</div>').join('');
const logEl=document.getElementById('log');logEl.scrollTop=logEl.scrollHeight;
document.getElementById('final').style.display=(s.final?'block':'none');};
const tick=async()=>{try{const r=await fetch('/state');render(await r.json());}catch(e){}};
tick();setInterval(tick,1500);
</script></body></html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/state') {
    let s = '{}';
    try { s = fs.readFileSync(STATE_FILE, 'utf8'); } catch (e) { /* keep {} */ }
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(s);
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
  res.end(HTML);
});

server.listen(PORT, () => console.log('ping window live on http://localhost:' + PORT));
