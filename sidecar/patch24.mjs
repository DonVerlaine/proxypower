import fs from 'fs';
let s = fs.readFileSync('supervisor2.ps1', 'utf8');
const from = '$Floor = 55; $MaxDeploy = 3; $CooldownMin = 12';
const to = 'param([int]$Floor = 55, [int]$MaxDeploy = 3, [int]$CooldownMin = 12)';
if (s.includes(from)) { s = s.replace(from, to); fs.writeFileSync('supervisor2.ps1', s); console.log('SUPERVISOR FLOOR PARAM OK'); } else if (s.includes('param([int]$Floor')) { console.log('ALREADY PARAM'); } else { console.log('MISS'); process.exitCode = 1; }
