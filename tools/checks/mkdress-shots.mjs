// Plan 32: before/after pictures of each area at three places (node tools/checks/mkdress-shots.mjs <tag> [extra query])
import fs from 'fs';
const H = fs.readFileSync(new URL('./a1/helpers.js', import.meta.url), 'utf8');
const tag = process.argv[2] || 'now', extra = process.argv[3] || '';
const base = 'http://localhost:5310/kai-stunts/index.html';
const SPOTS = { '1': [['street', -22, -3, 0], ['market', 24, 14, 0.15], ['market2', 31, 18, 0.15], ['yard', 20, 44, 0]],
  '2': [['dining', -8, 0, 0.15], ['dining2', -15, -2, 0.15], ['kitchen', 20, 0, 0.15], ['warehouse', -20, 20, 0.15], ['pier', 2, 40, 0.15]],
  '3': [['tenements', -8, 11, 3], ['scaffold', 20, 27, 6.8], ['summit', 2, 38.5, 12]] };
const jobs = [];
for (const [a, list] of Object.entries(SPOTS)) {
  jobs.push({ url: `${base}?area=${a}&test&noextras${extra}`, wait: 8000 }, { js: H, after: 50 });
  for (const [name, e, n, h] of list) {
    jobs.push({ js: `const {g,tp,quiet}=T; g.manual=true; quiet(); g.thugs.forEach(t=>{t.alive=false; if(t.root) t.root.visible=false; if(t.c&&t.c.root) t.c.root.visible=false;}); tp(${e},${n},${h},Math.PI); for(let i=0;i<90;i++) g.manualStep(1/60); return 1;`, after: 400 },
      { out: `plans/dressing/${tag}-a${a}-${name}.png` });
  }
}
fs.writeFileSync('/tmp/kai/scratchpad/dress-shots.json', JSON.stringify(jobs));
