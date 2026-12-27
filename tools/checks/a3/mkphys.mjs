// Area 3 physics routes: every movement row of answer section 6 that needs a real move, with the
// per-frame camera watch. Encounters and Leung are switched off here (mkflow.mjs covers them).
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a3/helpers.js', 'utf8').replace("'installed';", "return 'installed';");

const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=3&test&noextras&nohazards&noentrances';
const pre = String.raw`
const {g,tp,run,walk,go,seal,check,pos}=T; const A=g.area, L=A.L; g.manual=true;
A.updateEncounters=()=>{}; A.spawnLeung=()=>{};
T.watch(); g.manualStep(1.5);
let p; const W=-Math.PI/2, E=Math.PI/2, Nn=Math.PI, S=0;
const gnd=(q,j,t)=>j&&t>0.5&&(q.st==='ground');
const near=(a,b,e=0.06)=>Math.abs(a-b)<e;
const takes0=()=>g.takes;
`;
const wrap = (body) => pre + 'try {' + body + '} catch (e) { T.check("EXCEPTION: " + e.message, String(e.stack).slice(0, 300), false); } check("Camera: Kai never hidden on any frame of these routes ("+T.watchFrames()+" frames)", {n:T.hidden.length, at:T.hidden.slice(0,12)}, T.hidden.length===0); return T.results;';

const part1 = wrap(String.raw`
// --- arrival: A -> north lip, A1 -> A2 (+1), bounce through S1 onto A3
tp(4.5,-4,0,Nn); p=go(4.5,-0.6); check('A -> north lip at E 4.5 (walk)', p, near(p.H,0) && p.N>-0.9);
tp(4.5,-3.6,0,Nn); let tk=g.takes;
p=run(['KeyW'],{jumpWhen:(q)=>q.N>-1.9, maxT:4, stopWhen:(q,j,t)=>j&&t>0.9&&q.st==='ground'});
check('A1 -> A2 (jump +1) -> bounce +2 -> A3 at about (4.5, 3.3)', {p, takes:g.takes-tk}, near(p.H,3) && p.N>2.7 && p.N<6.4 && g.takes===tk);
check('Seal 1: S1 taken in flight on the bounce arc (airborne, swept)', {got:seal('S1')}, seal('S1'));
// --- slide under the duct
tp(4.5,4.2,3,Nn); p=run(['KeyW'],{slideWhen:(q)=>q.N>5.3, maxT:3, stopWhen:(q,j,t)=>t>1.0&&q.st==='ground'});
check('Run north -> (4.5, 6) -> slide under A4 (1.2 m) -> (4.5, 8)', p, p.N>7.5 && near(p.H,3));
tp(4.5,5.6,3,Nn); p=walk(['KeyW'],1.2);
check('A4 blocks walking (needs the slide)', p, p.N<6.4);
// --- C6 -> (16.5, 12.5) -> E1 at C2
tp(10,10,3,E); p=go(16.5,10.5); check('C6 -> (16.5, 10.5) on A5 (walk; 18 Dec: the stairs start at N 11.2)', p, near(p.H,3) && Math.abs(p.E-16.5)<0.3);
tp(13.2,9,3,Nn); p=run(['KeyW'],{jumpWhen:(q)=>q.N>10.9, maxT:3, stopWhen:gnd, release:(q)=>q.N>14});
check('A5 -> E1 at C2 (jump +1.2)', p, near(p.H,4.2));
// --- (18 Dec, changed on purpose: the falling boards and the 2.6 m wall are one solid stairway now) the stairs
tp(16.5,10.4,3,Nn); tk=g.takes; p=run(['KeyW'],{maxT:6, stopWhen:(q)=>q.N>25});
check('The stairs: from the roof (3) to the scaffold (6.8) by running, no jump', {p, takes:g.takes-tk}, near(p.H,6.8) && p.N>24.5 && g.takes===tk);
A.setCheckpoint(L.checkpoints.find(c=>c.id==='C2'));
tp(16.5,17.5,4.2,Nn); tk=g.takes; g.manualStep(4); p=pos();
check('Standing still on the walkway: nothing falls', {p, takes:g.takes-tk}, near(p.H,4.2) && g.takes===tk);
p=run(['KeyD','KeyW'],{maxT:3, stopWhen:(q)=>q.N>24.6}); check('Running up against the rail, he stays on the stairs', {p}, p.H>4 && g.takes===tk);
// --- E5 -> E6 ledge grab
tp(13.2,22.7,4.2,Nn); p=run(['KeyW'],{jumpWhen:(q)=>q.N>23.0, maxT:4, stopWhen:gnd});
check('E5 -> E6 at C3 (ledge grab +2.6)', p, near(p.H,6.8));
// --- L1: kicked down by G1; climb E1 -> E7, and back down (a drop: ladders are up-only)
A.dropLadder(L.ladders2.K1); g.manualStep(1);
tp(19.2,15,4.2,E); p=run(['KeyD','KeyW'],{maxT:5, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>6.5});
check('E1 -> E7 via L1 (ladder +2.6)', p, near(p.H,6.8) && p.E>20);
tp(21.5,25,6.8,Nn); p=go(21.5,24.2); p=go(21.5,15.5);
check('Optional return: E6 -> E7 at (21.5, 15.5) (walk)', p, near(p.H,6.8) && p.N<16);
tp(20.7,15,6.8,W); p=walk(['KeyA'],0.6); g.manualStep(0.8); p=pos();
check('E7 -> E1 below L1 (drop -2.6, ladders are up-only)', p, near(p.H,4.2) && p.E<20);
// --- K3 from E15, drop to E6, climb back up
tp(22,39,12,Nn); p=go(25,34.6); p=go(25,33.7);
check('C7 -> E15: stepping onto the hatch kicks L3 down', {p, u:L.ladders2.K3.unlocked}, L.ladders2.K3.unlocked);
g.manualStep(1); p=walk(['KeyS'],0.7); g.manualStep(1.2); p=pos();
check('E15 -> E6 below L3 (drop -5.2, ladders are up-only)', p, near(p.H,6.8));
tp(25,32.3,6.8,Nn); p=run(['KeyW'],{maxT:6, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>11});
check('E6 -> E15 via L3 (ladder +5.2)', p, near(p.H,12));
// --- falls
tp(11.5,-3,0,E); tk=g.takes; A.setCheckpoint(L.checkpoints[0]); p=walk(['KeyD'],0.8); g.manualStep(1.5); p=pos();
check('Walking off A1 east: back at C1 with a take', {p, takes:g.takes-tk}, g.takes===tk+1 && Math.hypot(p.E-4.5,p.N+4)<1.6 && near(p.H,0));
tp(0,39.5,12,Nn); tk=g.takes; g.manualStep(0.2);
p=walk(['KeyW'],1.0); g.manualStep(1.5); p=pos();
// (17 Dec, changed on purpose, review 2: steel lips close the lift gaps to 0.2 m, so walking north off T1 steps onto the waiting lift)
check('Walking off T1 north: he steps onto the waiting lift (no fall, no take)', {p, takes:g.takes-tk}, g.takes===tk && near(p.H,12) && p.N>41.5);
`);

const part2 = wrap(String.raw`
// --- the brick shaft (optional): E10 -> wall kicks -> atop E8 (+5.2), through S3
const P=g.player, b=P.b, out=[];
const attempt=(startE,firstKey,label)=>{
  tp(startE,35,6.8, firstKey==='KeyD'?E:W);
  let key=firstKey; g.hold(key,true);
  let t=0, mx=0, kicks=0, lastKickT=-1, log=[];
  g.hold('Space',true); g.press('Space');
  while(t<7){
    g.manualStep(1/60); t+=1/60; mx=Math.max(mx,b.y);
    const st=P.state;
    if (st==='air' && b.wall && t-lastKickT>0.2) { g.press('Space'); lastKickT=t; kicks++; g.hold(key,false); key=b.wall.nx>0?'KeyD':'KeyA'; g.hold(key,true); log.push(b.y.toFixed(2)+(b.wall.nx>0?'W':'E')); }
    if ((st==='ground'||st==='land') && t>0.4) break;
  }
  ['KeyA','KeyD','Space'].forEach(k=>g.hold(k,false)); g.manualStep(0.8);
  const p=pos(); out.push({label,kicks,max:+mx.toFixed(2),end:p,log:log.join(' ')}); return p;
};
tp(16,25,6.8,Nn); p=go(19.3,32); p=go(19.3,34.5);
check('C3 -> G1 side -> (19.3, 32) -> E10 shaft floor (walk)', p, near(p.H,6.8) && p.N>33.5);
p=attempt(18.4,'KeyD','start west, jump at E9 first');
let ok=near(p.H,12);
check('Shaft: wall kicks E8 <-> E9 up to H 12 (+5.2 in a 2.6 m shaft)', {p,out:out[0]}, ok);
if(!(ok && p.E<18.1)){ tp(19.3,34.5,6.8,Nn); p=attempt(20.2,'KeyA','start east, jump at E8 first'); ok=near(p.H,12); check('Shaft: second try from the east side', {p,out:out[1]}, ok); }
check('Shaft finishes atop E8 at about N 35', {p,out}, near(p.H,12) && p.E<18.1);
check('Seal 3: S3 taken mid-shaft (airborne, swept)', {got:seal('S3')}, seal('S3'));
p=go(p.E,38.5); p=go(22,39); check('E8 -> E11 -> C7 (walk)', p, near(p.H,12) && Math.abs(p.E-22)<0.3);
// --- seal 4: behind the cinema board
p=go(25.6,37.7); p=go(33,37.7); check('Seal 4: C7 -> E13, along N 37.7 behind E12', p, seal('S4') && near(p.H,12));
// --- crossing: E15 -> E11 -> E14 -> T1 -> W5 -> W4 -> W3
tp(25,34,12,Nn); p=go(22,38.8); p=go(12.5,38.8); p=go(9.5,38.8); p=go(-8.5,38.8);
check('E15 -> E11 -> E14 -> T1 west at N 38.8 (walk)', p, near(p.H,12) && p.E<-8);
p=go(-12,38.8); p=go(-17.5,38.8); p=go(-19,36); p=go(-19,30);
check('T1 -> W5 -> W4 -> W3 via E -19 (walk)', p, near(p.H,12) && p.N<32);
// --- seal 5: tank rim
p=go(-20,31); check('Seal 5: W3 -> (-20, 31) along the west rim', p, seal('S5'));
// --- W3 -> W2 via L2: a 5 m drop (ladders are up-only); then up L2
p=go(-18,26.7); p=walk(['KeyS'],0.6); g.manualStep(1.2); p=pos();
check('W3 -> W2 at the L2 head (drop -5, ladders are up-only)', p, near(p.H,7));
tp(-18,25.2,7,Nn); p=run(['KeyW'],{maxT:6, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>11});
check('W2 -> W3 via L2 (ladder +5)', p, near(p.H,12));
// --- the reverse walks and the ladder feet
tp(-18,27.5,12,Nn); p=go(-19,32.5); p=go(-19,38.8); p=go(-16.5,38.8); p=go(-8.5,38.8);
check('W3 -> W4 -> W5 -> T1 (walk)', p, near(p.H,12) && p.E>-9);
p=go(8.5,38.8); p=go(10.5,38.8); p=go(13,38.8); p=go(22,38.6); p=go(25,35.5);
check('T1 -> E14 -> E11 -> E15 (walk)', p, near(p.H,12) && p.E>24 && p.N<37);
tp(-14,22.6,7,Nn); p=go(-18,25.3); check('G2 -> L2 foot (walk)', p, near(p.H,7) && Math.abs(p.N-25.3)<0.3);
tp(14,29.6,6.8,Nn); p=go(25,32.3); check('G1 -> L3 foot (walk)', p, near(p.H,6.8) && Math.abs(p.E-25)<0.3);
// --- seal 7: T1 -> T2
tp(4.2,31.5,12,E); p=run(['KeyD'],{jumpWhen:(q)=>q.E>4.3, maxT:3, stopWhen:gnd, release:(q)=>q.E>5.6});
check('Seal 7: T1 -> (4.5, 31.5) -> T2 (jump +1.1)', p, near(p.H,13.1));
p=go(6.5,31.5); check('Seal 7 taken', p, seal('S7'));
`);

const part3 = wrap(String.raw`
// --- west first: A3 -> A6 -> W1 -> W2
tp(-5,12,3,W); p=go(-15,12); check('A3 after the duct -> A6 at (-15, 12) (walk)', p, near(p.H,3));
tp(-15,9,3,Nn); p=run(['KeyW'],{jumpWhen:(q)=>q.N>10.9, maxT:3, stopWhen:gnd, release:(q)=>q.N>14});
check('A6 -> W1 (jump +1.2)', p, near(p.H,4.2));
tp(-16,15.0,4.2,Nn); p=run(['KeyW'],{jumpWhen:(q)=>q.N>15.25, maxT:4, stopWhen:gnd});
check('W1 -> W2 at C4 (ledge grab +2.8)', p, near(p.H,7));
// --- seal 6: W2 -> W7 (+1) -> bounce -> W8 (+2), W8 -> W9, W9 -> W10 -> W2
let tk=g.takes;
tp(-23.5,22,7,W); p=run(['KeyA'],{jumpWhen:(q)=>q.E<-25.15, maxT:4, stopWhen:(q,j,t)=>j&&t>0.9&&q.st==='ground'});
check('Seal 6: W2 -> W7 facing west (jump +1) -> bounce +2 -> W8 at about (-31.3, 22)', {p, takes:g.takes-tk}, near(p.H,10) && p.E<-30 && g.takes===tk);
p=go(-31.5,22); check('Seal 6 taken on the lone pier', p, seal('S6'));
p=go(-31.5,20.6); p=run(['KeyS'],{jumpWhen:(q)=>q.N<20.4, maxT:3, stopWhen:gnd});
check('W8 -> W9 south (jump -3, gap 1)', p, near(p.H,7) && p.N<19);
p=go(-31.5,17.75); p=go(-28.5,17.75); p=go(-25.5,17.75);
check('W9 -> W10 -> W2 east at N 17.75 (walk)', p, near(p.H,7) && p.E>-26);
// --- seal 2: C6 -> A5 -> A7 at N 9.7 -> A8 -> S2
tp(10,10,3,E); p=go(19.5,9.7); p=go(24.5,9.7); p=go(32,12);
check('Seal 2: C6 -> A5 -> A7 at N 9.7 -> A8 -> S2 (walk)', p, seal('S2') && near(p.H,3));
// --- the lift: unlocked, board at the low stop, ride, leave by the south notch
const C=L.lift, dyn=g.dyn; dyn.unlock(C);
tp(0,39.4,12,Nn); g.manualStep(0.3);
check('T3 waits at its low stop until boarded', {ph:dyn.phaseOf(C), top:C.collider.maxY, running:C.running}, near(C.collider.maxY,12) && !C.running);
p=run(['KeyW'],{jumpWhen:(q)=>q.N>39.7, maxT:2, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground', settle:0.05, release:(q)=>q.N>42.6});
const on=()=>g.player.b.ground===C.collider;
check('T1 -> T3 at the low stop (jump, gap 1.5)', {p, on:on()}, on() && near(p.H,12));
let grounded=true, frames=0, rise=0;
while(dyn.phaseOf(C)!=='holdEnd' && frames<900){ g.manualStep(1/60); frames++; if(!on()) grounded=false; if(dyn.phaseOf(C)==='out') rise++; }
p=pos();
check('T3 low -> high: first hold 2 s from boarding, then a 3 s rise (1.5 m/s), carried on every frame', {p, grounded, frames, rise, clock:+C.clock.toFixed(2), top:C.collider.maxY}, grounded && near(C.collider.maxY,16.5) && Math.abs(rise/60-3)<0.05 && Math.abs(C.clock-5)<0.05);
let topHold=0; while(dyn.phaseOf(C)==='holdEnd'){ g.manualStep(1/60); topHold++; }
check('T3 top hold 2 s, then it goes back down (10 s cycle)', {topHold, period:C.period}, Math.abs(topHold/60-2)<0.05 && C.period===10);
while(dyn.phaseOf(C)!=='holdEnd') g.manualStep(1/60); tp(0,43,16.5,Nn); g.manualStep(0.05);
p=run(['KeyW'],{jumpWhen:(q)=>q.N>45.1, maxT:2.5, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground'});
check('T3 -> D1 via the south notch (jump, gap 1.5)', p, near(p.H,16.5) && p.N>47);
// and back down: D1 -> T3 at the top stop, ride down
while(dyn.phaseOf(C)!=='holdEnd') g.manualStep(1/60);
tp(0,47.4,16.5,S); while(dyn.phaseOf(C)!=='holdEnd') g.manualStep(1/60);
p=run(['KeyS'],{jumpWhen:(q)=>q.N<47.2, maxT:2, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground', settle:0.05, release:(q)=>q.N<44.8});
check('Return: D1 -> T3 at the top stop (gap 1.5)', {p,on:on()}, on());
frames=0; grounded=true; while(dyn.phaseOf(C)!=='holdStart' && frames<600){ g.manualStep(1/60); frames++; if(!on()) grounded=false; }
check('Return: ride T3 down to the low stop, carried', {p:pos(), grounded, frames}, grounded && near(C.collider.maxY,12));
// --- seal 8: D1 -> D17 west face -> S8, drop back
tp(13.2,55,16.5,E); p=run(['KeyD'],{jumpWhen:(q)=>q.E>13.3, maxT:4, stopWhen:gnd});
check('Seal 8: D1 -> D17 west face (ledge grab +2.4)', p, near(p.H,18.9));
p=go(18,55); check('Seal 8 taken on the cab', p, seal('S8'));
p=go(14.4,55); p=walk(['KeyA'],0.6); g.manualStep(0.8); p=pos();
check('D17 -> D1 west (drop -2.4)', p, near(p.H,16.5) && p.E<14);
// buns: H1 heals; the NE case D10 holds H5
g.player.hp=40; tp(8,14,3,Nn); p=go(8,15); check('Bun H1 on the tenement heals 40', {hp:g.player.hp}, g.player.hp===80);
tp(12,61.2,16.5,Nn); g.player.invuln=1; g.press('KeyJ'); g.manualStep(0.5); g.press('KeyJ'); g.manualStep(0.9);
check('Case D10 breaks and shows bun H5', {broken:L.cases[3].broken, hidden:A.buns[4].hidden}, L.cases[3].broken && !A.buns[4].hidden);
g.player.hp=50; p=go(12,62.6); check('Bun H5 heals', {hp:g.player.hp}, g.player.hp===90);
// health gone outside the duel: back at the current checkpoint with full health and a take
A.setCheckpoint(L.checkpoints.find(c=>c.id==='C4')); tk=g.takes; g.player.invuln=0; g.player.state='ground'; g.player.hp=5; g.player.takeHit(0,-50,20,true,null); g.manualStep(0.3); p=pos();
check('Health gone: back at C4 with full health and a take', {p, hp:g.player.hp, takes:g.takes-tk}, Math.abs(p.E+16)<0.3 && Math.abs(p.N-17)<0.3 && g.player.hp===100 && g.takes===tk+1);
// the kerbs keep Kai on the deck
tp(-12,56,16.5,W); p=walk(['KeyA'],1.5); check('Kerb D2 keeps Kai on the deck', p, near(p.H,16.5) && p.E>-13.8);
`);
writeFileSync('tools/checks/a3/phys.json', JSON.stringify([
  { url, wait: 9000 }, { js: H, after: 50 }, { js: part1, save: 'tools/checks/a3/phys-1.json' },
  { url, wait: 9000 }, { js: H, after: 50 }, { js: part2, save: 'tools/checks/a3/phys-2.json' },
  { url, wait: 9000 }, { js: H, after: 50 }, { js: part3, save: 'tools/checks/a3/phys-3.json' },
]));
