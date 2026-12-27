// pingwindow.mjs v3 — live session results + counter trend (the real test results, instant)
import http from 'http';
import fs from 'fs';
import path from 'path';
const PORT = 8788;
const DIR = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname.slice(1)));

const HTML = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>CAMPAIGN LIVE</title>
<style>
body{background:#06090d;color:#dce8f2;font-family:Consolas,monospace;margin:0;padding:20px}
h1{color:#6ee7b7;font-size:16px;letter-spacing:2px;margin:0 0 2px}
.sub{color:#3b5a78;font-size:11px;margin-bottom:12px}
.sec{margin:10px 0}
.sechead{color:#7dd3fc;font-size:12px;letter-spacing:1px;margin:8px 0 4px}
.session{padding:6px 10px;background:#0a141d;border-left:3px solid #1d4ed8;margin:4px 0;font-size:13px;border-radius:0 4px 4px 0}
.session .g{color:#22d3ee;font-size:10px}
.ok{border-left-color:#10b981}.fail{border-left-color:#ef4444}
.count{font-size:20px;color:#fbbf24;margin:4px 0}
.log{background:#0a121a;border:1px solid #1a2a3a;padding:8px;font-size:11px;color:#8ab4d8;max-height:160px;overflow-y:auto;margin-top:8px}
</style></head><body>
<h1>CAMPAIGN LIVE — ENGINE RESULTS</h1>
<div class="sub">per-session verdicts as they happen + counter trend</div>
<div class="sec"><div class="sechead">COUNTER</div><div class="count" id="counter">—</div></div>
<div class="sec"><div class="sechead">SESSIONS</div><div id="sessions"></div></div>
<div class="sec"><div class="sechead">LOG</div><div class="log" id="log"></div></div>
<script>
const tick=async()=>{try{
const r=await fetch('/state');const j=await r.json();
document.getElementById('counter').textContent='COUNTER: '+(j.counter||'—')+'  (baseline 37)';
const se=document.getElementById('sessions');se.innerHTML='';
(j.sessions||[]).slice(-14).forEach(x=>{const d=document.createElement('div');d.className='session '+(x.ok?'ok':'fail');
d.innerHTML='<span class=g>'+x.idx+' '+x.pool+' '+x.cohort+'</span> — '+(x.ok?'PASSED':'FAILED')+' — play:'+x.play+' wt:'+x.wt+' qoe:'+x.qoe+' sabr:'+(x.sabrStatus||'-')+' po:'+(x.po||false)+' bytes:'+x.bytes+(x.gated?' gated:'+x.gated:'')+(x.retries?' retried:'+x.retries:'')+(x.err?' ERR:'+x.err:'');se.appendChild(d);});
document.getElementById('log').innerHTML=(j.log||[]).slice(-10).map(l=>'<div>&gt; '+l+'</div>').join('');
}catch(e){}};
tick();setInterval(tick,1000);
</script></body></html>`;

const server = http.createServer((req, res) => {
  if (req.url === '/state') {
    let fleet = ''; try { fleet = fs.readFileSync(path.join(DIR, 'fleet_err.txt'), 'utf8'); } catch (e) {}
    let watch = ''; try { watch = fs.readFileSync(path.join(DIR, 'count_watch.csv'), 'utf8'); } catch (e) {}
    let state = '{}'; try { state = fs.readFileSync(path.join(DIR, 'campaign_state.json'), 'utf8'); } catch (e) {}
    const wLines = watch.trim().split('\n').slice(-6);
    const counter = (wLines[wLines.length - 1] || '').split(',')[2] || '—';
    const dbg = fleet.split('\n').filter(l => l.includes('[dbg]'));
    const sessions = dbg.map(l => {
      const v = l.match(/visitorLen=(\d+)/); const ps = l.match(/prStatus=(\w+)/);
      return { visitor: v ? v[1] : '', status: ps ? ps[1] : '' };
    });
    let rep = {}; try { rep = JSON.parse(fs.readFileSync(path.join(DIR, 'selftest_report.json'), 'utf8')); } catch (e) {}
    const sessOut = rep.results ? rep.results.map(x => ({ idx: x.idx, pool: x.pool, cohort: x.cohort, ok: x.ok, play: x.play || 0, wt: x.wt || 0, qoe: x.qoe || 0, sabrStatus: x.sabrStatus || '-', po: x.po || false, bytes: x.bytes || 0, gated: x.gated || 0, retries: x.retries || 0, err: x.err || '' })) : [];
    const log = fleet.split('\n').filter(l => l.includes('[fleet]'));
    const s = { counter: counter, sessions: sessOut, log: log.slice(-10), reportTotal: rep.total || 0, reportOk: rep.ok || 0, playStarts: rep.playStarts || 0 };
    res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(s));
    return;
  }
  res.writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' });
  res.end(HTML);
});
server.listen(PORT, () => console.log('campaign window live on http://localhost:' + PORT));
