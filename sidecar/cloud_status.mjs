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
const LIFETIME = path.join(SC, 'fired_lifetime.json');
let life = { carry: 16740, carryOk: 0, lastSessions: 0, lastOk: 0, lastMin: 0 };
try { const j = JSON.parse(fs.readFileSync(LIFETIME, 'utf8')); if (typeof j.carry === 'number') life = j; } catch (e) {}
function persistLife() {
  try {
    const tmp = LIFETIME + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(life));
    fs.renameSync(tmp, LIFETIME);
  } catch (e) {}
}
function lifetimeFired() { return life.carry + (lastMetrics.sessions || 0); }
function lifetimeOk() { return life.carryOk + (lastMetrics.ok || 0); }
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
    fired: lifetimeFired(),
    ok: lifetimeOk(),
    verified: 0,
    tested: 0,
    rate: lastMetrics.rate || 0,
    phase: 'cloud t+' + lastMetrics.min + 'm batches=' + lastMetrics.batches + (lastMetrics.logTail ? ' >> ' + String(lastMetrics.logTail).replace(/[^\x20-\x7E]/g, ' ').slice(0, 80) : ''),
    engine: 'github-runner'
  };
}
function writeFleetStatus() {
  try {
    const tmp = path.join(SC, 'fleet_status.json.tmp');
    fs.writeFileSync(tmp, JSON.stringify({
      ts: new Date().toISOString(),
      totalOk: lifetimeOk(),
      totalSessions: lifetimeFired(),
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
    if (ageMs < 26 * 60 * 1000) {
      const min = j.min || 0, sess = j.sessions || 0, ok = j.ok || 0;
      // new run detected: min resets (e.g. 148 -> 2) -> bank the finished run's totals
      if (life.lastMin > 10 && min < life.lastMin - 5) {
        life.carry += life.lastSessions;
        life.carryOk += life.lastOk;
      }
      if (min >= life.lastMin) {
        life.lastSessions = Math.max(life.lastSessions, sess);
        life.lastOk = Math.max(life.lastOk, ok);
      } else {
        life.lastSessions = sess; life.lastOk = ok;
      }
      life.lastMin = min;
      persistLife();
      lastMetrics = {
        sessions: sess, ok, batches: j.batches || 0,
        rate: j.rate || 0, ts: j.ts || '', min, logTail: j.logTail || ''
      };
    }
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

