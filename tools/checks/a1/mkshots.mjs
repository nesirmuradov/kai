import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a1/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const S = (ms) => `await new Promise(r=>setTimeout(r,${ms}));`;
const live = (code, ms) => ({ js: `const {g,tp,quiet,go}=T; const A=g.area; g.manual=true; ${code}; g.manual=false; ${S(ms)} g.manual=true; return T.pos();`, after: 200 });
const jobs = [
  { url, wait: 11000 }, { js: H, after: 50 },
  { js: `${S(2500)} return T.pos();`, after: 100 }, { out: 'tools/checks/a1/s1-start.png' },
  live(`tp(-24,-1.2,0.15,-Math.PI/2)`, 1200), { out: 'tools/checks/a1/s1b-cinema.png' },
  // market fight
  live(`quiet(); A.tracker.advanceObjective('plaza',2); A.missionDone('plaza'); tp(24.5,17.5,0.15,Math.PI)`, 2600),
  { js: `T.g.manual=false; T.g.press('KeyJ'); await new Promise(r=>setTimeout(r,240)); T.g.manual=true; return T.pos();`, after: 150 }, { out: 'tools/checks/a1/s2-market-fight.png' },
  // catwalk
  live(`quiet(); tp(12,10.8,3.9,Math.PI/2)`, 900), { out: 'tools/checks/a1/s2b-catwalk.png' },
  // yard entry at N 28 behind the back wall
  live(`quiet(); A.tracker.advanceObjective('market',3); A.openGate('market'); A.openGate('ret'); tp(19,28.3,0,Math.PI)`, 1500),
  { js: `const L=T.g.level; return {backWallVisible:L.groups.backWall.visible, pos:T.pos()};`, after: 50 }, { out: 'tools/checks/a1/s3-yard-entry.png' },
  live(`tp(-4,28.4,0,Math.PI)`, 1200), { out: 'tools/checks/a1/s3b-yard-entry-west.png' },
  // slide nook
  live(`tp(35.6,12.5,0.15,-Math.PI/2)`, 1300), { js: `const L=T.g.level; return {iceHouseRoofVisible:L.groups.iceHouse.visible, duct:L.groups.duct.visible};`, after: 50 }, { out: 'tools/checks/a1/s4-slide-nook.png' },
  // roof ring
  live(`tp(-30,44.5,9.1,Math.PI)`, 1300), { out: 'tools/checks/a1/s5-roof-ring.png' },
  live(`tp(-16,36,6.4,Math.PI)`, 1000), { out: 'tools/checks/a1/s5b-roof-R1.png' },
  // relay
  live(`A.tracker.advanceObjective('sentries',3); tp(-16,41.2,10.4,Math.PI)`, 1200), { out: 'tools/checks/a1/s6-relay.png' },
  // shaft
  live(`tp(28.3,40,0,Math.PI)`, 1200), { out: 'tools/checks/a1/s6b-shaft.png' },
  // boss fight
  { js: `const {g,tp}=T; const A=g.area; g.manual=true; tp(-16,41.5,10.4,Math.PI); g.press('KeyJ'); g.manualStep(0.9); if(!A.L.relay.broken){g.press('KeyK'); g.manualStep(1);} tp(-1.5,37.5,0,Math.PI); g.manual=false; await new Promise(r=>setTimeout(r,2600)); g.press('KeyK'); await new Promise(r=>setTimeout(r,300)); g.manual=true; return {broken:A.L.relay.broken, n:A.groups.bruiser.length};`, after: 150 },
  { out: 'tools/checks/a1/s7-boss-fight.png' },
  // the clear screen
  { js: `const {g,tp,walk}=T; const A=g.area; g.manual=true; const boss=A.groups.bruiser.find(t=>t.def.boss); boss.takeHit(g.player,{dmg:99,heavy:true}); g.manualStep(1.5); tp(A.reel.x,-A.reel.z-0.6,0,Math.PI); walk(['KeyW'],0.3); tp(3,56,0,Math.PI); walk(['KeyW'],1.5); return !!g.clear;`, after: 600 },
  { out: 'tools/checks/a1/s8-clear.png' },
];
writeFileSync('tools/checks/a1/shots.json', JSON.stringify(jobs));
