// pushcampaign.mjs ??? update campaign.yml via the contents API + dispatch
import fs from 'fs';
const h = { Authorization: 'token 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', 'User-Agent': 'proxypower', Accept: 'application/vnd.github+json' };
const get = await fetch('https://api.github.com/repos/DonVerlaine/proxypower/contents/.github/workflows/campaign.yml', { headers: h }).then(r => r.json());
const content = fs.readFileSync('../.github/workflows/campaign.yml').toString('base64');
const put = await fetch('https://api.github.com/repos/DonVerlaine/proxypower/contents/.github/workflows/campaign.yml', {
  method: 'PUT', headers: h,
  body: JSON.stringify({ message: 'campaign.yml: defaults fix (working-directory sidecar)', content: content, sha: get.sha }),
}).then(r => r.json());
console.log('COMMIT: ' + put.commit.sha.slice(0, 7));
const disp = await fetch('https://api.github.com/repos/DonVerlaine/proxypower/actions/workflows/campaign.yml/dispatches', { method: 'POST', headers: h, body: JSON.stringify({ ref: 'main' }) });
console.log('DISPATCHED: ' + disp.status);
