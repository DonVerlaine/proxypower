// diag_streaming.mjs — does the pool-served page carry streamingData/serverAbrStreamingUrl?
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import os from 'os';
import path from 'path';
const xfile = promisify(execFile);
const CURL = process.platform === 'win32' ? 'C:\\Windows\\System32\\curl.exe' : 'curl';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const p = pools.residential;
const px = 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823);
const jar = path.join(os.tmpdir(), 'ds_jar.txt');
const out = path.join(os.tmpdir(), 'ds_page.html');
const r = await xfile(CURL, ['-s', '--compressed', '--max-time', '45', '-x', px, '-b', jar, '-c', jar, '-H', 'accept: text/html', '-H', 'accept-language: en-US,en;q=0.9', '-H', 'user-agent: ' + UA, '-o', out, 'https://www.youtube.com/watch?v=eBkBodAO9a8'], { maxBuffer: 12 * 1024 * 1024 });
const html = fs.readFileSync(out, 'utf8');
console.log('page bytes: ' + html.length);
function extractJson(html, marker) {
  const i = html.indexOf(marker);
  if (i < 0) return null;
  let start = html.indexOf('{', i + marker.length - 1);
  if (start < 0) return null;
  let d = 0, inStr = false;
  for (let j = start; j < html.length; j++) {
    const ch = html[j];
    if (inStr) { if (ch === '\\') { j++; continue; } if (ch === '"') inStr = false; continue; }
    if (ch === '"') inStr = true;
    if (ch === '{') d++;
    else if (ch === '}') { d--; if (d === 0) return html.slice(start, j + 1); }
  }
  return null;
}
const pb = extractJson(html, 'ytInitialPlayerResponse = ');
console.log('playerResponse extracted: ' + (pb ? pb.length + ' chars' : 'NULL'));
if (pb) {
  try {
    const pr = JSON.parse(pb);
    console.log('PR status: ' + (pr.playabilityStatus ? pr.playabilityStatus.status : 'NONE'));
    const sd = pr.streamingData;
    console.log('streamingData: ' + (sd ? 'YES' : 'MISSING'));
    if (sd) {
      console.log('sd keys: ' + Object.keys(sd).join(','));
      console.log('serverAbrStreamingUrl: ' + (sd.serverAbrStreamingUrl ? sd.serverAbrStreamingUrl.slice(0, 150) : 'MISSING'));
    }
    console.log('playbackTracking: ' + (pr.playbackTracking ? 'YES' : 'NO'));
    console.log('visitor in responseContext: ' + ((pr.responseContext && pr.responseContext.visitorData || 'EMPTY').slice(0, 30)));
  } catch (e) { console.log('PR parse err: ' + String(e).slice(0, 90)); }
} else {
  console.log('page head: ' + html.slice(0, 200));
}
