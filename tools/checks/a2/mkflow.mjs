// Area 2 main path and mission flow, with real movement for every route row (fights are KO'd by script).
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a2/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=2&test&noextras&nohazards&noentrances';
const pre = String.raw`
const {g,tp,run,walk,seal,check,pos}=T; const A=g.area, L=A.L; g.manual=true; T.watch();
let p, maxAlive=0;
const alive=()=>g.thugs.filter(t=>t.alive && t.state!=='ko' && t.state!=='gone').length;
const tick=(s)=>{ const n=Math.round(s*60); for(let i=0;i<n;i++){ g.manualStep(1/60); maxAlive=Math.max(maxAlive,alive()); } };
const go=(e,n,maxT=8)=>{ let t=0; while(t<maxT){ const b=g.player.b, dx=e-b.x, dn=n-(-b.z); if(Math.hypot(dx,dn)<0.25) break;
  g.hold('KeyD',dx>0.12); g.hold('KeyA',dx<-0.12); g.hold('KeyW',dn>0.12); g.hold('KeyS',dn<-0.12); g.manualStep(1/60); t+=1/60; maxAlive=Math.max(maxAlive,alive()); }
  for(const k of ['KeyW','KeyA','KeyS','KeyD']) g.hold(k,false); tick(0.3); return pos(); };
const ko=(t)=>{ if(t.alive && t.state!=='ko'){ t.invulnT=0; t.state=t.state==='down'?'circle':t.state; t.takeHit(g.player,{dmg:99, heavy:true}); tick(0.1);} };
const koGroup=(grp)=>{ for(const t of (A.groups[grp]||[])) ko(t); tick(3.6); };
const gnd=(q,j,t)=>j&&t>0.5&&(q.st==='ground');
const W=-Math.PI/2, E=Math.PI/2, Nn=Math.PI, S=0;
const live=(grp)=>(A.groups[grp]||[]).filter(t=>t.alive&&t.state!=='ko'&&t.state!=='gone').length;
const punch=(n=2)=>{ for(let i=0;i<n;i++){ g.press('KeyJ'); tick(0.45);} tick(0.5); };
`;
const wrap = (body) => pre + 'try {' + body.replace(/return T.results;\s*$/, '') + '} catch (e) { T.check("EXCEPTION: " + e.message, String(e.stack).slice(0, 300), false); } return T.results;';
const steps = wrap(String.raw`
check('Start: A at (3, -8), CP1 live, only the dining pair', {p:pos(), thugs:A.groups.dining.length, cp:A.cpIndex, obj:A.objectiveLine()}, Math.abs(pos().N+8)<0.1 && A.groups.dining.length===2 && !A.groups.kitchen && A.cpIndex===0);
check('Start music is harbor', {track:g.music.track}, g.music.track==='harbor');
// encounter rule: Kai already in the kitchen when the dining pair falls -> the kitchen pair spawns at once
p=go(-3,0); check('Main: A -> (-3, 0)', p, Math.abs(p.E+3)<0.3 && Math.abs(p.N)<0.3);
p=go(10.8,0); tick(0.3);
check('Kitchen stays empty while the dining pair lives', {k:!!A.groups.kitchen}, !A.groups.kitchen);
koGroup('dining');
check('Dining pair down while Kai stands in the kitchen -> kitchen pair spawns at once', {k:(A.groups.kitchen||[]).length}, (A.groups.kitchen||[]).length===2);
check('Main: dining -> (10, 0) through the 6 m opening', p, p.E>10.3);
check('K11 shut before the kitchen pair is down', {u:L.gates.cold.unlocked}, !L.gates.cold.unlocked);
p=go(19,0); koGroup('kitchen');
// build/features plan 23: the Head Chef now comes after the kitchen pair; K11 opens when he falls
check('Four K.O.s (T1-T4) bring the Head Chef (K11 still shut)', {chef:!!A.chef, u:L.gates.cold.unlocked}, !!A.chef && !L.gates.cold.unlocked);
A.chef.hp=1; A.chef.part=2; A.chef.setState('stunned'); A.chef.takeHit(g.player,{dmg:2}); tick(0.3);
check('The Head Chef down opens K11 (and his counter is gone)', {u:L.gates.cold.unlocked, counter:L.counter.collider.active}, L.gates.cold.unlocked && !L.counter.collider.active);
tick(1.5); p=go(23,9.2);
check('Main: kitchen -> (23, 9.5) via K11', p, Math.abs(p.N-9.2)<0.3);
tp(23,7.2,0.15,Nn); p=run(['KeyW'],{slideWhen:(q)=>q.N>8.7, maxT:3, stopWhen:(q,j,t)=>t>1.0&&q.st==='ground'});
check('Main: C4 south -> slide -> (23, 11.4)', p, p.N>10.9);
p=go(23,13.0); tp(23,13.0,0.15,Nn); p=run(['KeyW'],{slideWhen:(q)=>q.N>14.2, maxT:3, stopWhen:(q,j,t)=>t>1.0&&q.st==='ground'});
check('Main: stand and run -> C5 -> slide -> (23, 17)', p, p.N>16.4);
check('Bay pair not spawned before entering the bay', {b:!!A.groups.bay}, !A.groups.bay);
p=go(18,25);
check('Main: into the bay -> trio spawns', {n:(A.groups.bay||[]).length}, (A.groups.bay||[]).length===3);
// the fuse is dead until the trio is down
tp(17,32.9,0.15,Nn); punch(2);
check('Fuse box refuses before the trio is down', {broken:L.fuse.broken}, !L.fuse.broken);
koGroup('bay');
p=go(17,33); tp(17,32.9,0.15,Nn); punch(2);
check('Main: (17, 33) smash F -> W7 and W3 open, CP2 saved', {f:L.fuse.broken, w7:L.gates.freight.unlocked, w3:L.gates.service.unlocked, cp:A.cpIndex}, L.fuse.broken && L.gates.freight.unlocked && L.gates.service.unlocked && A.cpIndex===1);
tick(2.5);
p=go(18,27); p=go(12,21); p=go(4.8,21); p=go(4.8,23);
check('Main: F -> CP2 -> (12, 21) -> (4.8, 21) through W7 -> (4.8, 23)', p, Math.abs(p.E-4.8)<0.3 && Math.abs(p.N-23)<0.3);
check('CP3 saved on the first step into the warehouse', {cp:A.cpIndex}, A.cpIndex===2);
check('Hall pair spawns on entering', {n:(A.groups.hall||[]).length}, (A.groups.hall||[]).length===2);
p=go(-3,23);
// lock refuses while the hall pair lives (reached early by the rafters)
tp(-20.4,29,5.6,W); punch(2);
check('Cage lock refuses before the hall floor is clear', {b:L.lock.broken}, !L.lock.broken);
tp(-3,23,0.15,W); koGroup('hall');
p=go(-2,12); p=go(2,12.6);
check('Main: clear hall -> (-2, 12) -> (2, 13)', p, Math.abs(p.E-2)<0.3);
p=run(['KeyW'],{jumpWhen:(q)=>q.N>13.2, maxT:4, stopWhen:gnd});
check('Main: W1 -> W16 south lip (+2.6)', p, Math.abs(p.H-2.75)<0.05);
p=go(2,17.0); p=run(['KeyW'],{jumpWhen:(q)=>q.N>17.2, maxT:4, stopWhen:gnd});
check('Main: W16 -> W17 south lip (+2.85)', p, Math.abs(p.H-5.6)<0.05);
p=go(2,24); p=go(-0.5,28);
check('Main: W17 -> R1 -> R2 at (-0.5, 28)', p, Math.abs(p.H-5.6)<0.05);
const C=L.crane, dyn=g.dyn; const until=(fn,max)=>{ let t=0; while(t<max && !fn()){ tick(1/60); t+=1/60; } return t; };
until(()=>dyn.phaseOf(C)==='back',20); until(()=>dyn.phaseOf(C)==='holdStart',10);
p=run(['KeyA'],{jumpWhen:(q)=>q.E<-0.7, maxT:2, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground', settle:0.05});
check('Main: R2 -> R3 at the east stop (jump, gap 1.5)', p, g.player.b.ground===C.collider);
until(()=>dyn.phaseOf(C)==='holdEnd',10);
check('Main: ride R3 east -> west stop', pos(), g.player.b.ground===C.collider && pos().E<-14);
p=run(['KeyA'],{jumpWhen:(q)=>q.E<C.collider.minX+0.45, maxT:2.5, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground'});
check('Main: R3 -> R4 at the west stop (jump, gap 1.5)', p, Math.abs(p.H-5.6)<0.05 && p.E<-19);
p=go(-20.45,29); tp(-20.45,29,5.6,W); punch(2);
check('Main: R4 -> (-20.5, 29), smash Q -> Wing free, V1-V3 spawn, boss music', {b:L.lock.broken, n:(A.groups.boss||[]).length, track:g.music.track, bar:g.bossBar&&g.bossBar()}, L.lock.broken && A.groups.boss.length===3 && g.music.track==='boss');
tick(4);
check('Wing kicks L1 down', {u:L.wingLadder.unlocked, inList:L.ladders.includes(L.wingLadder.ladder), wing:A.wing.state}, L.wingLadder.unlocked && L.ladders.includes(L.wingLadder.ladder));
check('Bosses wait while Kai is up on R4', {eng:A.bosses.filter(t=>t.engaged).length}, A.bosses.filter(t=>t.engaged).length===0);
check('Boss bar: one bar for the Twin Suits', g.bossBar(), g.bossBar() && g.bossBar().name==='TWIN SUITS' && g.bossBar().max===12);
tp(-20,26.7,5.6,S); p=walk(['KeyS'],0.6); tick(1.2); p=pos();
check('Main: R4 -> W1 by L1 (drop -5.45: ladders are climbed up only)', p, Math.abs(p.H-0.15)<0.05);
tp(-20,25.4,0.15,Nn); p=run(['KeyW'],{maxT:6, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>5});
check('Return after rescue: W1 -> R4 via L1 (ladder +5.45)', p, Math.abs(p.H-5.6)<0.05);
tp(-11,22,0.15,Nn); tick(0.5);
// CP3 respawn during the boss fight: living bosses back on their marks
for (const t of A.bosses) { t.b.x+=2; t.b.z+=2; }
const takes0=g.takes; g.player.hp=5; g.player.invuln=0; g.player.takeHit(-11,-21,20); tick(0.3); p=pos();
const offMarks=A.bosses.map((t,i)=>+Math.hypot(t.b.x-A.bossMarks[i].x,t.b.z-A.bossMarks[i].z).toFixed(2));
check('Losing all health in M4 -> CP3, takes +1, bosses back on their marks', {p, takes:g.takes, offMarks}, Math.abs(p.E+3)<0.3 && Math.abs(p.N-23)<0.3 && g.takes===takes0+1 && offMarks.every(d=>d<0.6));
p=go(-11,18);
check('Main: L1 -> (-11, 18)', p, Math.abs(p.E+11)<0.3);
ko(A.twins[0]); ko(A.twins[1]); tick(0.5);
check('Twins down -> boss bar switches to IRON VEST', g.bossBar(), g.bossBar() && g.bossBar().name==='IRON VEST');
check('Pier gate shut until the last boss falls', {u:L.gates.pier.unlocked, reel:!!A.reel}, !L.gates.pier.unlocked && !A.reel);
const v3=A.bruiser; const oko=g.onKO; g.onKO=(t,h)=>{ if(t===v3) A.koAt={x:t.b.x,z:t.b.z}; oko(t,h); }; ko(v3); tick(1.2); g.onKO=oko;
check('Last boss K.O. -> Film Reel 2 drops there, W10 opens, music back to harbor', {reel:A.reel&&[A.reel.x,A.reel.z], at:A.koAt, w10:L.gates.pier.unlocked, track:g.music.track}, !!A.reel && Math.hypot(A.reel.x-A.koAt.x,A.reel.z-A.koAt.z)<0.01 && L.gates.pier.unlocked && g.music.track==='harbor');
tick(2.5);
// the lift refuses without the reel
tp(4.5,42.5,0.15,Nn); p=go(4.5,45); tick(0.3);
check('Lift Z refuses without the reel', {clear:!!g.clear}, !g.clear);
tp(-11,22,0.15,Nn); p=go(A.reel.x,-A.reel.z);
check('Main: take the reel', {got:A.reel.got}, A.reel.got);
p=go(-11,30); p=go(-11,36);
check('Main: -> W10 at E -11 onto the pier', p, p.N>35 && Math.abs(p.H-0.15)<0.05);
check('Pier pair spawns on the pier (optional fight)', {n:(A.groups.pier||[]).length}, (A.groups.pier||[]).length===2);
// ring out: knock T10 off the west edge into the water
const t10=A.groups.pier[0]; Object.assign(t10.b,{x:-19.5,z:-41,vx:0,vz:0}); t10.setState('circle'); tick(0.05);
const atk={b:{x:-18.6,y:0.15,z:-41}}; t10.takeHit(atk,{dmg:1, heavy:true}); tick(1.4);
check('Ring-out: a guard knocked off the pier edge into the water is out', {ring:t10.ringOut, alive:t10.alive, y:+t10.b.y.toFixed(2)}, t10.ringOut==='water');
ko(A.groups.pier[1]); tick(0.5);
p=go(-7,40); p=go(4.5,40);
check('Main: pier -> (-7, 40) -> (4.5, 40)', p, Math.abs(p.E-4.5)<0.3 && Math.abs(p.N-40)<0.3);
// falling into the water -> CP3 with a take (gates, reel and K.O.s kept)
const tk=g.takes; tp(19.6,38,0.15,E); walk(['KeyD'],0.8); tick(1.5); p=pos();
check('Falling in the water -> back to CP3, takes +1, reel and gates kept', {p, takes:g.takes, reel:A.isDone('reel'), w10:L.gates.pier.unlocked}, Math.abs(p.E+3)<0.3 && Math.abs(p.N-23)<0.3 && g.takes===tk+1 && A.isDone('reel') && L.gates.pier.unlocked);
tp(4.5,40,0.15,Nn); p=go(4.5,45,4); tick(0.3);
check('Main: -> Z with Reel 2 -> AREA 2 CLEAR, wrap music', {clear:g.clear, track:g.music.track}, !!g.clear && g.clear.title==='AREA 2 CLEAR' && g.music.track==='wrap');
check('Never more than 3 thugs fighting at once', {maxAlive}, maxAlive<=3);
check('Camera: Kai never hidden on any frame of the main path ('+T.watchFrames()+' frames)', {n:T.hidden.length, at:T.hidden.slice(0,12)}, T.hidden.length===0);
return T.results;
`);
const loop = wrap(String.raw`
T.quiet(); for (const k of ['cold','service','freight']) A.openGate(k,null); A.reachCheckpoint(2); tick(2.5);
tp(-3,23,0.15,Nn); p=go(-8,10); p=go(-8,7.0); p=go(-8,0);
check('Loop: CP3 -> (-8, 10) -> W3 -> dining at (-8, 0)', p, Math.abs(p.E+8)<0.3 && Math.abs(p.N)<0.3);
p=go(10.8,0); p=go(23,0); p=go(23,7.2);
check('Loop: dining -> kitchen -> C4 approach', p, Math.abs(p.E-23)<0.3 && Math.abs(p.N-7.2)<0.3);
tp(23,7.2,0.15,Nn); p=run(['KeyW'],{slideWhen:(q)=>q.N>8.7, maxT:3, stopWhen:(q,j,t)=>t>1.0&&q.st==='ground'});
check('Loop: through C4 (slide)', p, p.N>10.9);
p=go(23,13.0); check('Loop: run to C5', p, Math.abs(p.N-13)<0.3);
tp(23,13.0,0.15,Nn); p=run(['KeyW'],{slideWhen:(q)=>q.N>14.2, maxT:3, stopWhen:(q,j,t)=>t>1.0&&q.st==='ground'});
check('Loop: through C5 (slide)', p, p.N>16.4);
p=go(23,21); p=go(12.4,24); check('Loop: C5 -> bay -> (11.5, 24)', p, Math.abs(p.N-24)<0.3);
tp(12.4,24,0.15,W); p=run(['KeyA'],{jumpWhen:(q)=>q.E<11.75, maxT:4, stopWhen:gnd});
check('Loop: bay -> B9 east lip (+2.65)', p, Math.abs(p.H-2.8)<0.05);
p=go(10,25.0); p=run(['KeyW'],{jumpWhen:(q)=>q.N>25.2, maxT:4, stopWhen:gnd});
check('Loop: B9 -> B10 south lip (+2.8)', p, Math.abs(p.H-5.6)<0.05);
p=go(6.8,28); p=run(['KeyA'],{jumpWhen:(q)=>q.E<6.6, maxT:3, stopWhen:gnd});
check('Loop: B10 -> R2 across W7 at N 28 (jump, gap 0.4)', p, Math.abs(p.H-5.6)<0.05 && p.E<5.6);
// buns
g.player.hp=40; tp(6.5,-6.4,0.15,S); punch(2); const h1=A.buns.find(b=>b.id==='H1'); p=go(6.5,-7.5,3);
check('H1: break D17 -> bun -> heals 40', {hidden:h1.hidden, got:h1.got, hp:g.player.hp}, h1.got && g.player.hp===80);
tp(27.5,20.6,0.15,Nn); punch(2); const h2=A.buns.find(b=>b.id==='H2'); p=go(27.5,21.5,3);
check('H2: break B7 oil drum -> bun', {hidden:h2.hidden, got:h2.got}, h2.got);
tp(1,15,2.75,Nn); p=go(1,16,3); check('H3: bun on W16', {got:A.buns.find(b=>b.id==='H3').got}, A.buns.find(b=>b.id==='H3').got);
tp(-15,35.2,0.15,Nn); punch(2); const h4=A.buns.find(b=>b.id==='H4'); p=go(-15,37,3);
check('H4: break P6 fish case -> bun', {hidden:h4.hidden, got:h4.got}, h4.got);
// props
tp(5,-3.2,0.15,Nn); g.press('KeyE'); tick(0.8);
check('U1: E next to the stool picks it up', {prop:!!g.player.prop}, !!g.player.prop);
check('Camera: Kai never hidden on any frame of the return loop ('+T.watchFrames()+' frames)', {n:T.hidden.length, at:T.hidden.slice(0,12)}, T.hidden.length===0);
return T.results;
`);
writeFileSync('tools/checks/a2/flow.json', JSON.stringify([
  { url, wait: 10000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a2/flow-1.json' }, { out: 'tools/checks/a2/flow-clear.png' },
  { url, wait: 10000 }, { js: H, after: 50 }, { js: loop, save: 'tools/checks/a2/flow-2.json' },
]));
