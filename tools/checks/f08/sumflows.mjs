// Plan 08: the old mission flows rerun with every move unlocked (flowall-*.json) -> one check in r-flows.json
import fs from 'fs';
const dir = 'tools/checks/f08';
let P = 0, F = 0; const fails = [];
const files = fs.readdirSync(dir).filter((x) => /^flowall-.*\.json$/.test(x));
for (const n of files) {
  let d = JSON.parse(fs.readFileSync(`${dir}/${n}`, 'utf8')); if (!Array.isArray(d)) d = d.results || [];
  for (const r of d) { if (r.pass) P++; else { F++; fails.push(`${n}: ${r.step}`); } }
}
const res = [{ step: `The old mission flows pass with every move unlocked too, second wind spent (${P} pass, ${F} fail, ${files.length} result files)`, pass: P > 0 && F === 0 && files.length >= 5, at: { P, F, fails } }];
fs.writeFileSync(`${dir}/r-flows.json`, JSON.stringify(res, null, 1));
