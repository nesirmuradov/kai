// Reads the in-play word test results (words-*.json) and the film-off flow results (flowfilm-*.json).
import fs from 'fs';
import { bannedWord } from '../../../src/game/strings.js';
const { CREDITS } = await import('../../../src/game/menus.js');
const credits = new Set(CREDITS.map((r) => r[0]));
const res = [];
const dir = 'tools/checks/f00';
const files = fs.readdirSync(dir).filter((n) => /^words-.*\.json$/.test(n)).sort();
let all = new Set();
for (const n of files) {
  const d = JSON.parse(fs.readFileSync(`${dir}/${n}`, 'utf8'));
  res.push({ step: `In play (${n}): film mode is off`, pass: d.film === false, at: d.film });
  for (const l of d.lines) all.add(l);
}
const bad = [...all].filter((l) => !credits.has(l) && bannedWord(l));
res.push({ step: `In play: ${all.size} different lines shown across the three areas' mission flows, none with a banned word`, pass: files.length >= 5 && bad.length === 0, at: { files: files.length, bad } });
// the old flows still pass with the cover words
let P = 0, F = 0;
for (const n of fs.readdirSync(dir).filter((x) => /^flowfilm-.*\.json$/.test(x))) {
  let d = JSON.parse(fs.readFileSync(`${dir}/${n}`, 'utf8')); if (!Array.isArray(d)) d = d.results || [];
  for (const r of d) r.pass ? P++ : F++;
}
res.push({ step: `The old mission flows pass with film mode off too (${P} pass, ${F} fail)`, pass: P > 0 && F === 0, at: { P, F } });
fs.writeFileSync(`${dir}/r-words.json`, JSON.stringify(res, null, 1));
for (const r of res) console.log(r.pass ? 'PASS' : 'FAIL', r.step, r.pass ? '' : JSON.stringify(r.at).slice(0, 600));
