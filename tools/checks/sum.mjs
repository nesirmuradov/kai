// Prints the passes and fails of every r-*.json in a feature check folder: node tools/checks/sum.mjs tools/checks/f02
import fs from 'fs';
const dir = process.argv[2];
let P = 0, F = 0;
for (const n of fs.readdirSync(dir).filter((x) => /^r-.*\.json$/.test(x)).sort()) {
  let d = JSON.parse(fs.readFileSync(`${dir}/${n}`, 'utf8')); if (!Array.isArray(d)) d = d.results || [];
  for (const r of d) { r.pass ? P++ : F++; console.log((r.pass ? 'PASS ' : 'FAIL ') + r.step + (r.pass ? '' : '  ' + JSON.stringify(r.at).slice(0, 400))); }
}
console.log(`${dir.split('/').pop()} checks: ${P} pass, ${F} fail`);
