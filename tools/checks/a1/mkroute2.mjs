import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a1/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const steps = String.raw`
const {g,tp,run,walk,check,pos,quiet}=T; const A=g.area; g.manual=true; quiet();
A.tracker.advanceObjective('plaza',2); A.tracker.advanceObjective('market',3); A.tracker.advanceObjective('lion',1); A.openGate('market'); A.openGate('ret'); g.manualStep(2);
let p;
tp(24.5,24,0.15,0); p=walk(['KeyW'],1.3);
check('G1 market gate -> C3 (walk -0.15)', p, p.N>27.3 && Math.abs(p.H)<0.05);
check('C3 saved on first crossing', {cp:A.cpIndex}, A.cpIndex===2);
tp(24,28.6,0,-Math.PI/2); p=walk(['KeyA'],7.3);
check('C3 -> (0,30) -> (-11,31.5) walk', p, p.E<-8 && Math.abs(p.H)<0.05);
tp(-9.2,31.5,0,-Math.PI/2);
p=run(['KeyA'],{jumpWhen:(q)=>q.E<-10.7, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('Y1 -> Y2 east face (ledge grab +2.6)', p, Math.abs(p.H-2.6)<0.05);
tp(-16,31.6,2.6,0); p=run(['KeyW'],{maxT:4, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>6});
check('Y2 -> R1 via L4 (ladder +3.8)', p, Math.abs(p.H-6.4)<0.05);
tp(-14,36,6.4,-Math.PI/2); p=run(['KeyA'],{jumpWhen:(q)=>q.E<-21.2, maxT:3});
check('R1 -> R2 west at N 36 (jump, gap 2)', p, Math.abs(p.H-6.4)<0.05 && p.E<-24);
tp(-30,37.2,6.4,Math.PI); p=run(['KeyW'],{jumpWhen:(q)=>q.N>39.4, maxT:4, stopWhen:(q,j,t)=>j&&t>0.6&&(q.st==='ground'||q.st==='land')&&q.H>8.5||t>3.8});
check('R2 -> R3 (+0.7) -> bounce -> R4 (+2.0)', p, Math.abs(p.H-9.1)<0.05);
tp(-29,48,9.1,Math.PI/2); p=run(['KeyD'],{jumpWhen:(q)=>q.E>-27.2, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('R4 -> R6 east at N 48 (ledge grab +2.2)', p, Math.abs(p.H-11.3)<0.05);
tp(-16,49,11.3,0); p=run(['KeyS'],{jumpWhen:(q)=>q.N<46.4, maxT:3});
check('R6 -> R7 south at E -16 (jump -0.9, gap 2)', p, Math.abs(p.H-10.4)<0.05);
// relay: refused before the sentries are down, smashed after
tp(-16,41.5,10.4,Math.PI); g.press('KeyJ'); g.manualStep(0.9);
const refused = !A.L.relay.broken;
A.tracker.advanceObjective('sentries',3);
tp(-16,41.5,10.4,Math.PI); g.press('KeyJ'); g.manualStep(0.9); if(!A.L.relay.broken){ g.press('KeyK'); g.manualStep(1.0); }
check('Relay refuses hits before the sentries are beaten', {refused}, refused);
check('Smash relay Q (L5 drops, Bruiser group spawns)', {broken:A.L.relay.broken, l5:g.level.ladders.includes(A.L.relayLadder.ladder), bruiser:(A.groups.bruiser||[]).length}, A.L.relay.broken && g.level.ladders.includes(A.L.relayLadder.ladder) && (A.groups.bruiser||[]).length===3);
quiet();
tp(-12.8,42,10.4,Math.PI/2); p=walk(['KeyD'],0.6); g.manualStep(1.2); p=pos();
check('R7 -> Y1 (L5 cannot be mounted from the top: a 10.4 m drop instead)', p, Math.abs(p.H)<0.05);
tp(-11.0,42,0,-Math.PI/2); p=run(['KeyA'],{maxT:1.0, stopWhen:(q)=>q.st==='ladder'}); p=run(['KeyW'],{maxT:8, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>10});
check('Y1 -> R7 up L5 after the relay (ladder +10.4)', p, Math.abs(p.H-10.4)<0.05);
// bruiser beaten -> reel -> harbor gate -> Z
const boss=A.groups.bruiser.find((t)=>t.def.boss); boss.b.x=1; boss.b.z=-44; boss.b.y=0; A.onKO(boss);
g.manualStep(2);
check('Bruiser down opens G3 and drops the reel', {gate:A.L.gates.harbor.unlocked, reel:!!A.reel}, A.L.gates.harbor.unlocked && !!A.reel);
tp(1,42.5,0,Math.PI); p=walk(['KeyW'],0.5);
check('Walk to the reel and collect it', {got:A.reel.got}, A.reel.got);
tp(3,50,0,Math.PI); p=walk(['KeyW'],2.4);
check('(3,50) -> G3 -> Z exit', {clear:!!g.clear, at:p}, !!g.clear);
return T.results;
`;
writeFileSync('tools/checks/a1/route2.json', JSON.stringify([{ url, wait: 11000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a1/route-2.json' }, { out: 'tools/checks/a1/clear.png' }]));
