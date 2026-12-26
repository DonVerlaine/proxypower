import fs from 'fs';
const b = Buffer.from(fs.readFileSync('sabr_template.b64', 'utf8').trim(), 'base64');
fs.writeFileSync('sabr_template.bin', b);
console.log('sabr_template.bin: ' + b.length + ' bytes');
