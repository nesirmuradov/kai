// Plan 03: the old route checks again with every breakable already broken (?broken), so a broken
// thing can never open or close a route. (With none broken is the normal old run.) Writes broken.json.
import fs from 'fs';
const sets = [['a1', ['route', 'route2', 'seals', 'shaft', 'leak']], ['a2', ['phys', 'flow']], ['a3', ['phys', 'flow']]];
for (const [a, names] of sets) for (const n of names) {
  const jobs = [];
  const src = JSON.parse(fs.readFileSync(`tools/checks/${a}/${n}.json`, 'utf8'));
  let part = 0;
  for (const j of src) {
    if (j.url) { jobs.push({ ...j, url: j.url.replace('&test', '&test&broken') }); continue; }
    if (j.out) continue;
    if (j.save) { part++; jobs.push({ ...j, save: `tools/checks/f03/broken-${a}-${n}-${part}.json` }); continue; }
    jobs.push(j);
  }
  fs.writeFileSync(`tools/checks/f03/job-broken-${a}-${n}.json`, JSON.stringify(jobs));
}
