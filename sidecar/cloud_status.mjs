import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { execFile } from 'child_process';
import { promisify } from 'util';
const pexec = promisify(execFile);
const BS = String.fromCharCode(92);
const SC = path.dirname(fileURLToPath(import.meta.url));
const CURL = 'C:' + BS + 'Windows' + BS + 'System32' + BS + 'curl.exe';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const RUN = 52409341992;
const TOK = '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';
const HDR = { authorization: 'Bearer ' + TOK, 'user-agent': 'proxypower-local-writer' };
let lastCounter = 90, lastCloud = { totalOk: 0, totalSessions: 0, batches: 0, rate: 0, step: 'starting' };
function writeStatus() {
  try {
    fs.writeFileSync(path.join(SC, 'campaign_status.json'), JSON.stringify({
      ts: new Date().toISOString(), counter: lastCounter,
      fired: lastCloud.totalSessions, ok: lastCloud.totalOk, verified: lastCloud.totalOk,
      tested: 0, rate: lastCloud.rate, phase: 'cloud: ' + lastCloud.step, engine: 'github-runner'
    }, null, 1));
  } catch (e) {}
}
async function readCounter() {
  try {
    const out = path.join(os.tmpdir(), 'cs_' + Date.now() + '.out');
    await pexec(CURL, ['-s', '--max-time', '20', '-A', UA, '-o', out, 'https://www.youtube.com/watch?v=eBkBodAO9a8'], { timeout: 30000, windowsHide: true });
    const h = fs.readFileSync(out, 'utf8');
    try { fs.unlinkSync(out); } catch (e) {}
    const m = h.match(/viewCount":"(\d+)"/);
    if (m) lastCounter = parseInt(m[1]);
  } catch (e) {}
}
async function pollCloud() {
  try {
    const j = await (await fetch('https://api.github.com/repos/DonVerlaine/proxypower/actions/runs/' + RUN + '/jobs?per_page=5', { headers: HDR })).json();
    const job = (j.jobs || [])[0];
    if (!job) return;
    const act = (job.steps || []).filter(s => s.status === 'in_progress').map(s => s.name);
    lastCloud.step = act[0] || job.status || 'running';
    let logText = '';
    try {
      const r = await fetch('https://api.github.com/repos/DonVerlaine/proxypower/actions/jobs/' + job.id + '/logs', { headers: HDR, redirect: 'follow' });
      if (r.ok) logText = await r.text();
    } catch (e) {}
    const fm = logText.match(/\{[^\n]*totalOk[^\n]*\}/);
    if (fm) {
      try {
        const k = JSON.parse(fm[0]);
        lastCloud.totalOk = k.totalOk || 0;
        lastCloud.totalSessions = k.totalSessions || 0;
        lastCloud.batches = k.batches || 0;
        lastCloud.rate = k.rate || 0;
      } catch (e) {}
    }
    const cm = logText.match(/counter=(\d+)/g);
    if (cm) {
      const v = parseInt(cm[cm.length - 1].split('=')[1]);
      if (v > 0) lastCounter = v;
    }
  } catch (e) {}
}
writeStatus();
setInterval(writeStatus, 5000);
readCounter().then(() => setInterval(readCounter, 60000));
pollCloud().then(() => setInterval(pollCloud, 120000));
