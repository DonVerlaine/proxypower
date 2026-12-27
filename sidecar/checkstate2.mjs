// checkstate2.mjs — what cookies did the setup capture?
import fs from 'fs';
const st = JSON.parse(fs.readFileSync('studio_state.json', 'utf8'));
console.log('cookies: ' + st.cookies.length + ' | origins: ' + (st.origins || []).length);
const names = st.cookies.map(c => c.name);
console.log('SID-family cookies: ' + names.filter(n => /SID|SAPISID|HSID|SSID/i.test(n)).join(', '));
console.log('all cookie names: ' + names.join(', ').slice(0, 400));
const yt = st.cookies.filter(c => /youtube|google/.test(c.domain));
console.log('youtube/google domains: ' + [...new Set(yt.map(c => c.domain))].join(', '));
