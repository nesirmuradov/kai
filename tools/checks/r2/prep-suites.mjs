import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

for (const d of ['s2', 'a2', 'a1']) mkdirSync(`tools/checks/r2/suites/${d}`, { recursive: true });

const rewrite = (src, dst, prefixFrom, prefixTo) => {
  const jobs = JSON.parse(readFileSync(src, 'utf8')).map((j) => {
    const out = { ...j };
    if (out.url) out.url = out.url.replace(/127\.0\.0\.1:(5330|5340|5310)/g, '127.0.0.1:5350');
    if (out.save) out.save = out.save.replace(prefixFrom, prefixTo);
    if (out.out) out.out = out.out.replace(prefixFrom, prefixTo);
    return out;
  });
  writeFileSync(dst, JSON.stringify(jobs));
};

const S2 = `${process.env.HOME}/orca/workspaces/kai-stunts/orch-stage2-engine/tools/checks/s2`;   // (no home path written out)
for (const name of ['lab', 'extra']) {
  rewrite(`${S2}/${name}.json`, `tools/checks/r2/suites/s2/${name}.json`, 'tools/checks/s2/', 'tools/checks/r2/suites/s2/');
}
for (const name of ['phys', 'flow', 'survey', 'review']) {
  rewrite(`tools/checks/a2/${name}.json`, `tools/checks/r2/suites/a2/${name}.json`, 'tools/checks/a2/', 'tools/checks/r2/suites/a2/');
}
for (const name of ['route', 'route2', 'flow', 'leak', 'shaft', 'seals']) {
  rewrite(`tools/checks/a1/${name}.json`, `tools/checks/r2/suites/a1/${name}.json`, 'tools/checks/a1/', 'tools/checks/r2/suites/a1/');
}
console.log('prepared all 3 suites');
