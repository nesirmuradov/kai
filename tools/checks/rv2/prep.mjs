import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
mkdirSync('tools/checks/rv2', { recursive: true });
for (const name of ['lab.json', 'extra.json']) {
  const txt = readFileSync(`tools/checks/s2/${name}`, 'utf8')
    .replaceAll('127.0.0.1:5330', '127.0.0.1:5350')
    .replaceAll('tools/checks/s2/r-', 'tools/checks/rv2/r-');
  writeFileSync(`tools/checks/rv2/${name}`, txt);
}
console.log('prepared tools/checks/rv2/lab.json and extra.json');
