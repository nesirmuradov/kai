import fs from 'fs';
const dir = 'tools/checks/f03';
let P = 0, F = 0; const fails = []; const files = fs.readdirSync(dir).filter((n) => /^broken-.*\.json$/.test(n));
for (const n of files) { let d = JSON.parse(fs.readFileSync(`${dir}/${n}`, 'utf8')); if (!Array.isArray(d)) d = d.results || []; for (const r of d) { if (r.pass) P++; else { F++; fails.push(n + ': ' + r.step); } } }
const res = [{ step: `The old route checks pass with every breakable broken (${P} pass, ${F} fail, ${files.length} result files)`, pass: F === 0 && P > 150 && files.length >= 11, at: { P, F, fails: fails.slice(0, 10) } }];
fs.writeFileSync(`${dir}/r-broken.json`, JSON.stringify(res, null, 1));
console.log(res[0].pass ? 'PASS' : 'FAIL', res[0].step, F ? JSON.stringify(fails.slice(0, 10)) : '');
