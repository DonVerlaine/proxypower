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
const STATUS = path.join(SC, 'campaign_status.json');
const METRICS_URL = 'https://raw.githubusercontent.com/DonVerlaine/proxypower/main/sidecar/cloud_metrics.json';
let lastCounter = 0;
let lastMetrics = { sessions: 0, ok: 0, batches: 0, rate: 0, ts: '', min: 0, logTail: '' };
function atomicWrite(obj) {
  try {
    const tmp = STATUS + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(obj, null, 1));
    fs.renameSync(tmp, STATUS);
  } catch (e) {}
}
function snap() {
  return {
    ts: new Date().toISOString(),
    counter: lastCounter,
    fired: 0,
    ok: 0,
    verified: 0,
    tested: 0,
    rate: 0,
    phase: 'cloud t+' + lastMetrics.min + 'm batches=' + lastMetrics.batches + (lastMetrics.logTail ? ' >> ' + String(lastMetrics.logTail).replace(/[^\x20-\x7E]/g, ' ').slice(0, 80) : ''),
    engine: 'github-runner'
  };
}
function writeFleetStatus() {
  try {
    const tmp = path.join(SC, 'fleet_status.json.tmp');
    fs.writeFileSync(tmp, JSON.stringify({
      ts: new Date().toISOString(),
      totalOk: lastMetrics.ok,
      totalSessions: lastMetrics.sessions,
      batches: lastMetrics.batches,
      rate: lastMetrics.rate
    }, null, 1));
    fs.renameSync(tmp, path.join(SC, 'fleet_status.json'));
  } catch (e) {}
}
async function readCounter() {
  try {
    const out = path.join(os.tmpdir(), 'cw_' + Date.now() + '.out');
    await pexec(CURL, ['-s', '--max-time', '20', '-A', UA, '-o', out, 'https://www.youtube.com/watch?v=eBkBodAO9a8'], { timeout: 30000, windowsHide: true });
    const h = fs.readFileSync(out, 'utf8');
    try { fs.unlinkSync(out); } catch (e) {}
    const m = h.match(/viewCount":"(\d+)"/);
    if (m) lastCounter = parseInt(m[1]);
  } catch (e) {}
}
async function pollMetrics() {
  try {
    // authoritative fetch via GitHub API (no CDN cache race)
    const r = await fetch('https://api.github.com/repos/DonVerlaine/proxypower/contents/sidecar/cloud_metrics.json', {
      headers: { Authorization: 'Bearer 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', Accept: 'application/vnd.github.raw', 'User-Agent': 'donverlaine-writer' }
    });
    if (!r.ok) return;
    const j = JSON.parse(await r.text());
    const ageMs = j.ts ? Date.now() - Date.parse(j.ts) : Infinity;
    if (ageMs < 26 * 60 * 1000) lastMetrics = {
      sessions: j.sessions || 0, ok: j.ok || 0, batches: j.batches || 0,
      rate: j.rate || 0, ts: j.ts || '', min: j.min || 0, logTail: j.logTail || ''
    };
  } catch (e) {}
}
(async () => {
  await readCounter();
  if (!lastCounter) lastCounter = 90;
  atomicWrite(snap());
  writeFleetStatus();
  setInterval(() => { try { atomicWrite(snap()); writeFleetStatus(); } catch (e) {} }, 5000);
  readCounter().then(() => setInterval(readCounter, 60000));
  pollMetrics().then(() => setInterval(pollMetrics, 60000));
})();

