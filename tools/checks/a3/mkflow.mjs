// Area 3 missions and the finale: encounters (warning, roof activation, 3-thug cap), generators,
// kick-down ladders, checkpoints and lanes, the lift interlock, a failed duel and its reset, and the
// whole Leung duel to Film Reel 3 and THE END. Fights are KO'd by script except the duel.
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a3/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=3&test&noextras&nohazards&noentrances&noending&bosshp=9';
const pre = String.raw`
const {g,tp,run,walk,seal,check,pos}=T; const A=g.area, L=A.L; g.manual=true; T.watch();
// seeded randomness for the duel (stages 2 and 3 saw random Leung flakes)
let sd=12345; g.rng=()=>{ sd=(sd+0x6d2b79f5)|0; let t=Math.imul(sd^(sd>>>15),1|sd); t=(t+Math.imul(t^(t>>>7),61|t))^t; return ((t^(t>>>14))>>>0)/4294967296; };
let p, maxFight=0;
const live=(t)=>t.alive&&t.state!=='ko'&&t.state!=='gone';
const fighting=()=>g.thugs.filter(t=>live(t)&&!t.suspended).length;
const tick=(s)=>{ const n=Math.round(s*60); for(let i=0;i<n;i++){ g.manualStep(1/60); maxFight=Math.max(maxFight,fighting()); } };
const go=(e,n,maxT=8)=>{ let t=0; while(t<maxT){ const b=g.player.b, dx=e-b.x, dn=n-(-b.z); if(Math.hypot(dx,dn)<0.25) break;
  g.hold('KeyD',dx>0.12); g.hold('KeyA',dx<-0.12); g.hold('KeyW',dn>0.12); g.hold('KeyS',dn<-0.12); g.manualStep(1/60); t+=1/60; maxFight=Math.max(maxFight,fighting()); }
  for(const k of ['KeyW','KeyA','KeyS','KeyD']) g.hold(k,false); tick(0.3); return pos(); };
const ko=(t)=>{ if(live(t)){ t.state=t.state==='down'?'circle':t.state; t.takeHit(g.player,{dmg:99, heavy:true}); tick(0.1);} };
const koGroup=(grp)=>{ for(const t of (A.groups[grp]||[])) ko(t); tick(3.6); };
const punch=(n=2)=>{ for(let i=0;i<n;i++){ g.press('KeyJ'); tick(0.45);} tick(0.5); };
const W=-Math.PI/2, E=Math.PI/2, Nn=Math.PI, S=0;
const cpId=()=>A.cp.id;
const safe=()=>{ g.player.invuln=0.5; };
`;
const wrap = (body) => pre + 'try {' + body + '} catch (e) { T.check("EXCEPTION: " + e.message, String(e.stack).slice(0, 300), false); } T.check("Never more than 3 thugs fighting at once (max "+maxFight+")", {maxFight}, maxFight<=3); return T.results;';

const main = wrap(String.raw`
check('Start: A at (4.5, -4) facing north, C1 live, no thugs yet', {p:pos(), cp:cpId(), thugs:g.thugs.length, yaw:g.player.yaw}, Math.abs(pos().N+4)<0.1 && cpId()==='C1' && g.thugs.length===0);
check('Music: rooftops in play', {track:g.music.track}, g.music.track==='rooftops');
check('Lift T3 locked at its low stop', {locked:L.lift.motion.locked, top:L.lift.collider.maxY}, L.lift.motion.locked && Math.abs(L.lift.collider.maxY-12)<0.01);
// encounter warning: stepping onto the tenement, a warning first, the pair after about 1.3 s
tp(4.5,8.2,3,Nn); tick(0.3);
check('Tenement: a clear warning first, nobody spawned yet', {warn:A.warn&&A.warn.group, msg:A.msg&&A.msg.text, n:(A.groups.tenement||[]).length}, A.warn && A.warn.group==='tenement' && !A.groups.tenement);
tick(0.5); tp(16,12,3,Nn); tick(0.5);
check('Leaving during the warning cancels it', {warn:A.warn, g:!!A.groups.tenement}, !A.warn && !A.groups.tenement);
tp(4.5,8.2,3,Nn); tick(1.6);
check('Back on the tenement: F1 (Red Fist) and F2 (Suit) spawn', {n:(A.groups.tenement||[]).length, styles:(A.groups.tenement||[]).map(t=>t.def.style)}, (A.groups.tenement||[]).length===2);
p=go(10,10); check('C6 saves on contact (retry point)', {cp:cpId()}, cpId()==='C6');
koGroup('tenement');
check('Tenement pair down', {c:A.cleared('tenement')}, A.cleared('tenement'));
// C2 lane, then the scaffold
tp(16.5,15.5,4.2,Nn); tick(0.3); check('C2 saves on its lane (E1 before the boards)', {cp:cpId()}, cpId()==='C2');
tp(16,24.8,6.8,Nn); tick(0.3); check('C3 saves on contact (main save)', {cp:cpId()}, cpId()==='C3');
tick(1.6);
check('Scaffold: F4 (Suit) and F5 (Red Fist) spawn after the warning', {n:(A.groups.scaffold||[]).length}, (A.groups.scaffold||[]).length===2);
tp(14,29.75,6.8,Nn); safe(); punch(2);
check('G1 refuses while its guards stand', {b:L.generators.g1.broken}, !L.generators.g1.broken);
// a ring-out off E6's east edge counts for the group
const f5=A.groups.scaffold.find(t=>t.def.style==='thugRed'); const f4=A.groups.scaffold.find(t=>t!==f5);
Object.assign(f5.b,{x:29.4,z:-27,vx:0,vz:0}); f5.setState('circle'); tp(28.5,27,6.8,E); f5.takeHit(g.player,{dmg:1,heavy:true}); tick(1.5);
check('Ring-out: F5 knocked off E6 east is out and counts (RING OUT)', {ro:f5.ringOut, st:f5.state, alive:f5.alive, y:+f5.b.y.toFixed(2)}, f5.ringOut==='edge');
ko(f4); tick(3.6);
check('Scaffold guards down', {c:A.cleared('scaffold')}, A.cleared('scaffold'));
tp(14,29.75,6.8,Nn); safe(); punch(2);
check('G1 smashed once its guards are down', {b:L.generators.g1.broken}, L.generators.g1.broken);
check('G1 drops K1 (L1 visible and climbable)', {u:L.ladders2.K1.unlocked, inList:L.ladders.includes(L.ladders2.K1.ladder)}, L.ladders2.K1.unlocked && L.ladders.includes(L.ladders2.K1.ladder));
check('G1 lights one half of the lift indicator', {g1:L.indicator.g1.visible, g2:L.indicator.g2.visible}, L.indicator.g1.visible && !L.indicator.g2.visible);
check('Objective: SMASH THE GENERATORS 1/2', {o:A.objectiveLine()}, A.objectiveLine()==='SMASH THE GENERATORS 1/2');
// the terrace stays empty with one generator
tp(0,34,12,Nn); tick(3);
check('Terrace pair does not appear with only one generator down', {t:!!A.groups.terrace, warn:A.warn}, !A.groups.terrace && !A.warn);
// C8 lane on W5, C7 lane on E13
tp(-16.8,38.8,12,W); tick(0.3); check('C8 saves on its lane (west bridge)', {cp:cpId()}, cpId()==='C8');
tp(25.2,37.7,12,E); tick(0.3); check('C7 saves on its lane (sign walk start)', {cp:cpId()}, cpId()==='C7');
// hotel: spawn, then leave mid-fight: they are suspended (patrol at home) until Kai returns
tp(-20,20,7,Nn); tick(1.6);
check('Hotel: F6 (Red Fist) and F7 (Suit) spawn after the warning', {n:(A.groups.hotel||[]).length}, (A.groups.hotel||[]).length===2);
tick(1.5);
tp(-15,11,3,Nn); tick(2.0);
check('Leaving the hotel roof: its pair is suspended, nobody fights Kai', {f:fighting(), st:A.groups.hotel.map(t=>t.state), susp:A.groups.hotel.map(t=>t.suspended)}, fighting()===0 && A.groups.hotel.every(t=>t.suspended));
check('Suspended thugs stay on their home roof', {pos:A.groups.hotel.map(t=>[+t.b.x.toFixed(1),+(-t.b.z).toFixed(1),+t.b.y.toFixed(1)])}, A.groups.hotel.every(t=>Math.abs(t.b.y-7)<0.1));
tp(-20,20,7,Nn); tick(0.5);
check('Back on the hotel roof: the pair is active again', {f:fighting()}, fighting()===2);
tp(-26,22,7,W); tick(0.3); check('C4 saves on its lane (W7 run-up)', {cp:cpId()}, cpId()==='C4');
koGroup('hotel');
// build/features plan 23: G2 is caged until Hook's crane drops its hook (three clamps); break the cage here
check('G2 is caged until the crane falls', {crane:!!A.crane, cage:L.g2cage.collider.active}, !!A.crane && L.g2cage.collider.active);
if (A.crane) A.crane.fall();
tp(-14,22.75,7,Nn); safe(); punch(2);
check('G2 smashed once its guards are down (and the cage is broken)', {b:L.generators.g2.broken}, L.generators.g2.broken);
check('Both halves of the lift indicator lit', {g1:L.indicator.g1.visible, g2:L.indicator.g2.visible}, L.indicator.g1.visible && L.indicator.g2.visible);
check('The lift stays locked until the gauntlet falls', {locked:L.lift.motion.locked}, L.lift.motion.locked);
// the gauntlet
tp(-3,36,12,Nn); tick(0.3);
check('Terrace: a warning first', {warn:A.warn&&A.warn.group}, A.warn && A.warn.group==='terrace');
tick(1.4);
check('Gauntlet: F8 (Iron Vest) and F9 (Suit) spawn', {styles:(A.groups.terrace||[]).map(t=>t.def.style)}, (A.groups.terrace||[]).length===2 && A.groups.terrace.some(t=>t.def.style==='thugBruiser'));
tp(0,39,12,Nn); tick(0.3);
check('C5 does not arm before the gauntlet is beaten', {cp:cpId()}, cpId()!=='C5');
koGroup('gauntlet' in A.groups ? 'gauntlet' : 'terrace');
check('Gauntlet down: C5 armed and current, lift unlocked', {cp:cpId(), locked:L.lift.motion.locked}, cpId()==='C5' && !L.lift.motion.locked);
check('Objective: RIDE THE CRANE LIFT', {o:A.objectiveLine()}, A.objectiveLine()==='RIDE THE CRANE LIFT');
// a fall from the lift gap comes back to C5, and the empty lift goes back to its low stop
tp(16,25,6.8,Nn); tick(0.3); tp(0,39.4,12,Nn); tick(0.2);
check('Touching C5 again makes it current', {cp:cpId()}, cpId()==='C5');
const dyn=g.dyn, C=L.lift;
const rideUp=()=>{ tp(0,39.4,12,Nn); tick(0.2);
  p=run(['KeyW'],{jumpWhen:(q)=>q.N>39.7, maxT:2, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground', settle:0.05, release:(q)=>q.N>42.6});
  let n=0; while(dyn.phaseOf(C)!=='holdEnd' && n<700){ g.manualStep(1/60); n++; } return pos(); };
const jumpOff=()=>run(['KeyW'],{jumpWhen:(q)=>q.N>45.0, maxT:2.5, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground', release:(q)=>q.N>46.9});
const ride=()=>{ rideUp(); return jumpOff(); };
p=rideUp();
check('Lift mission done at the top stop; Leung waits on his mark at M while Kai rides', {p, lift:A.isDone('lift'), leung:!!A.leung, st:A.leung&&A.leung.state, duel:A.duel, at:A.leung&&[A.leung.b.x,-A.leung.b.z,A.leung.b.y]}, Math.abs(p.H-16.5)<0.06 && A.isDone('lift') && A.leung && A.leung.state==='intro' && A.duel==='waiting');
p=jumpOff();
check('T3 -> D1 by the south notch', p, Math.abs(p.H-16.5)<0.06 && p.N>47);
// break a case before the duel? no: step in to start the duel
p=go(0,49.5); tick(0.5);
check('Phase 1 starts as Kai steps into the court', {duel:A.duel, st:A.leung.state, music:g.music.track, notch:L.notch.active, bar:g.bossBar&&g.bossBar()}, A.duel==='fight' && g.music.track==='leung' && L.notch.active && !!g.bossBar());   // (build step 31, changed on purpose: the duel has its own track now)
// knockback clamp at the notch
tp(0,47.6,16.5,S); g.player.takeHit(0,-50,1,true,null); tick(1.0); p=pos();
check('The notch is shut during the duel (heavy knockback towards it)', p, Math.abs(p.H-16.5)<0.06 && p.N>47);
// break the SW case (bun H4), then fail the duel
tp(-12,50.7,16.5,S); safe(); punch(2);
check('Case D7 breaks and shows bun H4', {broken:L.cases[0].broken, bun:!A.buns[3].hidden}, L.cases[0].broken && !A.buns[3].hidden);
const pre=A.preDuelHp, tk=g.takes;
g.player.invuln=0; g.player.hp=5; g.player.state='ground'; g.player.takeHit(A.leung.b.x,A.leung.b.z,50,true,null); tick(0.5); p=pos();
check('Failed duel: Kai back at C5 with one more take', {p, takes:g.takes-tk}, Math.abs(p.E)<0.3 && Math.abs(p.N-39)<0.3 && Math.abs(p.H-12)<0.1 && g.takes===tk+1);
check('Failed duel: Leung reset (full health, phase 1, on his mark, waiting)', {hp:A.leung.hp, max:A.leung.maxHp, ph:A.leung.phase, st:A.leung.state, at:[+A.leung.b.x.toFixed(2),+(-A.leung.b.z).toFixed(2)]}, A.leung.hp===A.leung.maxHp && A.leung.phase===1 && A.leung.state==='intro' && Math.abs(A.leung.b.x)<0.01 && Math.abs(A.leung.b.z+56)<0.01);
check('Failed duel: the four cases are whole again, bun H4 back inside', {cases:L.cases.map(c=>c.broken), bun:A.buns[3].hidden, got:A.buns[3].got}, L.cases.every(c=>!c.broken && c.collider.active) && A.buns[3].hidden && !A.buns[3].got);
check('Failed duel: pre-duel health restored, gauntlet still beaten', {hp:g.player.hp, pre, g:A.isDone('gauntlet')}, g.player.hp===pre && A.isDone('gauntlet'));
check('Failed duel: lift back at its low stop, empty, waiting; notch open; music back to rooftops', {top:C.collider.maxY, running:C.running, notch:L.notch.active, music:g.music.track, duel:A.duel}, Math.abs(C.collider.maxY-12)<0.01 && !C.running && !L.notch.active && g.music.track==='rooftops' && A.duel==='waiting');
// second attempt: the whole duel to the reel
p=ride(); p=go(0,50); tick(0.3);
check('Second attempt: the duel starts again', {duel:A.duel}, A.duel==='fight');
const THREE_clamp=(v,a,b)=>Math.max(a,Math.min(b,v)); const Lg=A.leung, seen={phases:new Set([1]), helpers:0, maxHelpers:0, mark:false, ring:false, helpersGone:false};
let t=0, k=0;
while(t<120 && Lg.state!=='ko'){
  const pb=g.player.b; g.player.invuln=0.3; if(g.player.hp<40) g.player.hp=100;
  seen.phases.add(Lg.phase); if(Lg.mark.visible) seen.mark=true; if(Lg.ring.visible) seen.ring=true;
  const hl=Lg.helpers.filter(live).length; seen.maxHelpers=Math.max(seen.maxHelpers,hl); if(Lg.phase===3 && Lg.helpers.length && hl===0) seen.helpersGone=true;
  // stand next to him, face him, and strike every 0.4 s (punch, punch, kick)
  const dx=Lg.b.x-pb.x, dz=Lg.b.z-pb.z, d=Math.hypot(dx,dz);
  // in phase 2, keep away until he leaps once (the square and the wave), then close in again
  const away=Lg.phase>=2 && !seen.ring;
  if(away){ if(['ground','land'].includes(g.player.state) && Lg.state!=='leap' && Lg.state!=='leapWind'){ pb.x=THREE_clamp(Lg.b.x-dx/d*4.2,-9,9); pb.z=THREE_clamp(Lg.b.z-dz/d*4.2,-61,-49); } }
  else if(d>1.3 && ['ground','land'].includes(g.player.state)){ pb.x=Lg.b.x-dx/d*1.0; pb.z=Lg.b.z-dz/d*1.0; }
  g.player.yaw=Math.atan2(dx,dz);
  if(!away && k%24===0) g.press(k%72===48?'KeyK':'KeyJ');
  g.manualStep(1/60); maxFight=Math.max(maxFight,fighting()); t+=1/60; k++;
}
check('Duel: Leung goes through all three phases and is beaten', {st:Lg.state, phases:[...seen.phases], t:+t.toFixed(1)}, Lg.state==='ko' && seen.phases.has(2) && seen.phases.has(3));
check('Duel: F10 and F11 join once at two-thirds, and leave at one-third', {max:seen.maxHelpers, gone:seen.helpersGone, n:Lg.helpers.length}, seen.maxHelpers===2 && seen.helpersGone && Lg.helpers.length===2);
check('Duel: the leap shows its flashing square and the shockwave ring', {mark:seen.mark, ring:seen.ring}, seen.mark && seen.ring);
check('Duel: Leung stayed inside the court', {at:[+Lg.b.x.toFixed(2),+(-Lg.b.z).toFixed(2)]}, Math.abs(Lg.b.x)<=10.01 && -Lg.b.z>=47.99 && -Lg.b.z<=62.01);
tick(1.0);
check('Beaten: Film Reel 3 drops at his feet, music back to rooftops, notch open', {reel:!!A.reel, d:A.reel&&Math.hypot(A.reel.x-Lg.b.x,A.reel.z-Lg.b.z), music:g.music.track, notch:L.notch.active, duel:A.duel}, A.reel && A.duel==='won' && g.music.track==='rooftops' && !L.notch.active);
// walking over the reel does not take it; J does
const r=A.reel; tp(r.x,-r.z,16.5,Nn); tick(0.5);
check('Walking onto the reel shows the prompt but does not take it', {got:r.got, msg:A.msg&&A.msg.text}, !r.got && A.msg && /PRESS E/.test(A.msg.text));
g.press('KeyE'); tick(0.2);
check('E takes Film Reel 3: THE END screen, music wrap, the game stops', {got:r.got, clear:g.clear, frozen:g.frozen, music:g.music.track}, r.got && g.clear && g.clear.title==='THE END' && g.frozen && g.music.track==='wrap');
check('Clear screen leads nowhere further (no next area)', {next:g.clear&&g.clear.next}, !g.clear.next);
`);
writeFileSync('tools/checks/a3/flow.json', JSON.stringify([
  { url, wait: 9000 }, { js: H, after: 50 }, { js: main, save: 'tools/checks/a3/flow-1.json' }, { out: 'tools/checks/a3/flow-end.png' },
]));
