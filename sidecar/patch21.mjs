import fs from 'fs';
let src = fs.readFileSync('fleet.mjs', 'utf8');
const re = /headers: \[\["accept", "text\/html"\].*?\]\]/;
if (!re.test(src)) { console.log('LOADPAGE HEADERS NOT FOUND'); process.exit(1); }
const full = 'headers: [["accept", "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8"], ["accept-language", "en-US,en;q=0.9"], ["user-agent", CHROME_UA], ["sec-fetch-dest", "document"], ["sec-fetch-mode", "navigate"], ["sec-fetch-site", "none"], ["sec-fetch-user", "?1"], ["upgrade-insecure-requests", "1"], ["sec-ch-ua", \'"Chromium";v="124", "Google Chrome";v="124", "Not-A.Brand";v="99"\'], ["sec-ch-ua-mobile", "?0"], ["sec-ch-ua-platform", \'"Windows"\']]';
src = src.replace(re, full);
fs.writeFileSync('fleet.mjs', src);
console.log('FULL CHROME HEADERS APPLIED to loadPage');
