// h2test.mjs — does the innertube player API return a FULL response over curl-HTTP/2?
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
const xfile = promisify(execFile);
const CURL = process.platform === 'win32' ? 'C:\\Windows\\System32\\curl.exe' : 'curl';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
const pools = JSON.parse(fs.readFileSync('config.json', 'utf8')).pools;
const p = pools.residential;
const px = 'http://' + p.user + ':' + p.pass + '@' + p.gateway + ':' + (p.rotatingPort || 823);

// 1. homepage for fresh client version
const home = await xfile(CURL, ['-s', '--compressed', '--max-time', '30', '-x', px, '-H', 'user-agent: ' + UA, '-H', 'accept: text/html', 'https://www.youtube.com'], { maxBuffer: 12 * 1024 * 1024 });
const cv = (home.stdout.match(/"INNERTUBE_CLIENT_VERSION":"([0-9.]+)"/) || [])[1];
console.log('clientVersion: ' + cv);

// 2. innertube player POST over curl (h2)
const body = JSON.stringify({ context: { client: { clientName: 'WEB', clientVersion: cv, hl: 'en', gl: 'US' } }, videoId: 'eBkBodAO9a8', contentCheckOk: true, racyCheckOk: true });
const bfile = 'h2test_body.json';
fs.writeFileSync(bfile, body);
const r = await xfile(CURL, ['-s', '--compressed', '--max-time', '30', '-x', px, '-H', 'Content-Type: application/json', '-H', 'user-agent: ' + UA, '-H', 'X-Youtube-Client-Name: 1', '-H', 'X-Youtube-Client-Version: ' + cv, '-H', 'X-Origin: https://www.youtube.com', '-H', 'Origin: https://www.youtube.com', '-H', 'X-Goog-Api-Format-Version: 2', '-X', 'POST', '--data-binary', '@' + bfile, '-o', 'h2test_resp.json', '-w', '\\nHTTP=%{http_code} BYTES=%{size_download}', 'https://www.youtube.com/youtubei/v1/player?prettyPrint=false'], { maxBuffer: 12 * 1024 * 1024 });
console.log('transport line: ' + r.stdout.trim().split('\n').pop());

const j = JSON.parse(fs.readFileSync('h2test_resp.json', 'utf8'));
console.log('playabilityStatus: ' + (j.playabilityStatus ? j.playabilityStatus.status : 'NONE'));
console.log('reason: ' + ((j.playabilityStatus && j.playabilityStatus.reason) || '').slice(0, 60));
console.log('has playbackTracking: ' + (JSON.stringify(j).includes('playbackTracking')));
console.log('has serverAbrStreamingUrl: ' + (JSON.stringify(j).includes('serverAbrStreamingUrl')));
console.log('viewCount: ' + ((JSON.stringify(j).match(/"viewCount":"(\d+)"/) || [])[1] || '?'));
console.log('response bytes: ' + JSON.stringify(j).length);
