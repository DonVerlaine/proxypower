// diag_visitor.mjs — inspect a curl-h2 page for visitor sources
import fs from 'fs';
import { execFile } from 'child_process';
import { promisify } from 'util';
import path from 'path';
import os from 'os';
const xfile = promisify(execFile);
const CURL = process.platform === 'win32' ? 'C:\\Windows\\System32\\curl.exe' : 'curl';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const p = pools.residential;
const px = 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823);
const jar = path.join(os.tmpdir(), 'diag_jar.txt');
const out = path.join(os.tmpdir(), 'diag_page.html');
const r = await xfile(CURL, ['-s', '--compressed', '--max-time', '45', '-x', px, '-b', jar, '-c', jar, '-H', 'accept: text/html', '-H', 'accept-language: en-US,en;q=0.9', '-H', 'user-agent: ' + UA, '-o', out, 'https://www.youtube.com/watch?v=eBkBodAO9a8'], { maxBuffer: 12 * 1024 * 1024 });
const html = fs.readFileSync(out, 'utf8');
console.log('page bytes: ' + html.length + ' | transport: ' + r.stderr.trim().slice(0, 40));
const ym = html.match(/ytcfg\.set\(([\s\S]+?)\);/);
console.log('ytcfg matched: ' + !!ym);
if (ym) {
  try {
    const ytcfg = JSON.parse(ym[1]);
    console.log('ytcfg keys: ' + Object.keys(ytcfg).length);
    console.log('INNERTUBE_CONTEXT: ' + (ytcfg.INNERTUBE_CONTEXT ? 'YES' : 'NO'));
    if (ytcfg.INNERTUBE_CONTEXT && ytcfg.INNERTUBE_CONTEXT.client) console.log('visitorData in ytcfg: ' + ((ytcfg.INNERTUBE_CONTEXT.client.visitorData || '').slice(0, 30) || 'EMPTY'));
    console.log('XSRF: ' + ((ytcfg.XSRF_TOKEN || '').slice(0, 20) || 'NONE'));
    console.log('clientVersion: ' + (ytcfg.INNERTUBE_CLIENT_VERSION || 'NONE'));
  } catch (e) { console.log('ytcfg parse ERR: ' + String(e).slice(0, 80)); }
} else {
  console.log('page head: ' + html.slice(0, 200));
}
const pm = html.match(/ytInitialPlayerResponse\s*=\s*/);
console.log('playerResponse marker: ' + !!pm);
if (pm) {
  let i = pm.index + pm[0].length, d = 0, j = i;
  for (; j < html.length; j++) { const ch = html[j]; if (ch === '{') d++; else if (ch === '}') { d--; if (d === 0) break; } }
  try {
    const pr = JSON.parse(html.slice(i, j + 1));
    console.log('PR status: ' + (pr.playabilityStatus ? pr.playabilityStatus.status : 'NONE'));
    console.log('PR responseContext: ' + (pr.responseContext ? 'YES' : 'NO'));
    if (pr.responseContext) console.log('PR visitorData: ' + ((pr.responseContext.visitorData || '').slice(0, 30) || 'EMPTY'));
    console.log('PR tracking: ' + (pr.playbackTracking ? 'YES' : 'NO'));
  } catch (e) { console.log('PR parse ERR: ' + String(e).slice(0, 80)); }
}
