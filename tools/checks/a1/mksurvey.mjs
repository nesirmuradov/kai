import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a1/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const spots = [
  ['c01-yard-E35', 35, 28.6, 0, 'market'], ['c02-yard-E30', 30, 30, 0, 'market'], ['c03-L1-ladder', -7.05, -0.75, 1.6, null],
  ['c04-fire-escape-P1', -10, 0.3, 3.3, null], ['c05-alley-behind-shop', 6, 8.2, 0.15, null], ['c06-X19-top', 5, 17.4, 2.75, null],
  ['c07-X21-shed-north', -1.5, 22.6, 0.15, null], ['c08-booth', -37.5, -2.6, 0, null], ['c09-east-of-deck', 22.2, 10.8, 0.15, null],
  ['c10-behind-noodles', 20, 16.6, 0.15, null], ['c11-Y2-east-face', -11.3, 31.5, 0, 'market'], ['c12-R7-slot', -16, 45, 0, 'market'],
  ['c13-L5-base', -11.4, 42, 0, 'market'], ['c14-yard-north-Y4', 16, 43.5, 0, 'market'], ['c15-exit-lane', 3, 56, 0, 'market'],
];
const jobs = [{ url, wait: 11000 }, { js: H, after: 50 }];
for (const [name, e, n, h, gate] of spots) {
  const pre = gate ? "if(!A.L.gates.market.unlocked){A.tracker.advanceObjective('plaza',2); A.tracker.advanceObjective('market',3); A.openGate('market'); A.openGate('ret');}" : '';
  jobs.push({ js: `const {g,tp,quiet}=T; const A=g.area; g.manual=true; quiet(); ${pre} tp(${e},${n},${h},Math.PI); g.manualStep(1.2); return T.pos();`, after: 350 });
  jobs.push({ out: `tools/checks/a1/${name}.png` });
}
writeFileSync('tools/checks/a1/survey.json', JSON.stringify(jobs));
writeFileSync('tools/checks/a1/survey-list.txt', spots.map((s) => s[0]).join('\n'));
