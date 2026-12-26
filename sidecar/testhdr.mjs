// testhdr.mjs — full Chrome headers: does the page carry streamingData?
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
const jar = path.join(os.tmpdir(), 'th_jar.txt');
const out = path.join(os.tmpdir(), 'th_page.html');
const headers = [
  'accept: text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8',
  'accept-language: en-US,en;q=0.9',
  'user-agent: ' + UA,
  'sec-fetch-dest: document',
  'sec-fetch-mode: navigate',
  'sec-fetch-site: none',
  'sec-fetch-user: ?1',
  'upgrade-insecure-requests: 1',
  'sec-ch-ua: "Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"',
  'sec-ch-ua-mobile: ?0',
  'sec-ch-ua-platform: "Windows"',
];
const r = await xfile(CURL, ['-s', '--compressed', '--max-time', '45', '-x', px, '-b', jar, '-c', jar, ...headers.flatMap(h => ['-H', h]), '-o', out, 'https://www.youtube.com/watch?v=eBkBodAO9a8'], { maxBuffer: 12 * 1024 * 1024 });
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
const pr = JSON.parse(extractJson(html, 'ytInitialPlayerResponse = '));
console.log('PR status: ' + (pr.playabilityStatus ? pr.playabilityStatus.status : 'NONE'));
const sd = pr.streamingData;
console.log('streamingData: ' + (sd ? 'YES' : 'MISSING'));
if (sd) {
  console.log('serverAbrStreamingUrl: ' + (sd.serverAbrStreamingUrl ? 'PRESENT' : 'MISSING'));
  console.log('adaptiveFormats: ' + (sd.adaptiveFormats ? sd.adaptiveFormats.length : 0));
}
console.log('playbackTracking: ' + (pr.playbackTracking ? 'YES' : 'NO'));
console.log('visitor: ' + ((pr.responseContext && pr.responseContext.visitorData || 'EMPTY').slice(0, 30)));
