// builds lab.json: scripted checks of every stage 2 feature in ?area=lab
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync(new URL('./helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked&noslowmo';   // (build step 21: &noslowmo, the lab checks were written before plan 05)
// extra helpers on top of stage 1's T
const X = String.raw`
const {g}=T; g.manual=true;
T.st=(s)=>g.manualStep(s);
T.off=(keep=[])=>{for(const t of g.thugs){ if(keep.includes(t)) continue; t.alive=false;t.state='gone';t.c.root.visible=false;}};
T.th=(lab)=>g.thugs.find(t=>t.def.lab===lab);
T.place=(t,e,n,h,yaw)=>{Object.assign(t.b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0}); if(yaw!==undefined) t.yaw=yaw; t.c.root.position.set(t.b.x,t.b.y,t.b.z);};
T.pops=[]; const _pp=g.hud.popup.bind(g.hud); g.hud.popup=(t,c)=>{T.pops.push(t); return _pp(t,c);};
T.kos=[]; const _ko=g.onKO; g.onKO=(t,how)=>{T.kos.push([t.name,how||'ko']); return _ko(t,how);};
T.until=(f,max=6)=>{let t=0; while(t<max && !f()){g.manualStep(1/60); t+=1/60;} return t;};
'ok';`;

const crane = String.raw`
const {g,tp,check,pos,st,off}=T; off();
const D=g.dyn, cr=g.level.crane, c=cr.collider;
D.resetPlatform(cr);
tp(26.2,11.5,1.0,-Math.PI/2);
let p=T.run(['KeyA'],{jumpWhen:(q)=>q.E<25.5, maxT:2, settle:0.3});
check('Crane: jump from the east deck onto R3 at its east stop (gap 1.5)', {p, phase:D.phaseOf(cr)}, g.player.b.ground===c && Math.abs(p.H-1.0)<0.05);
st(0.4);
const off0=g.player.b.x-(c.minX+c.maxX)/2, offz=g.player.b.z;
let bad=0, maxDrift=0, camGap=0, moved=0, x0=g.player.b.x;
for(let i=0;i<16*60;i++){ g.manualStep(1/60); const b=g.player.b; if(!(b.grounded && b.ground===c)) bad++; const d=Math.abs((b.x-(c.minX+c.maxX)/2)-off0)+Math.abs(b.z-offz); maxDrift=Math.max(maxDrift,d); camGap=Math.max(camGap,Math.abs(g.cam.focus.x-b.x)); moved=Math.max(moved,Math.abs(b.x-x0)); }
check('Crane: Kai rides a full 16 s cycle, grounded on it every frame, no slipping', {framesOff:bad, maxDrift:+maxDrift.toFixed(4), travelled:+moved.toFixed(2)}, bad===0 && maxDrift<0.01 && moved>11.5);
check('Crane: the camera follows the rider', {maxCamGapX:+camGap.toFixed(2)}, camGap<2.5);
T.until(()=>D.phaseOf(cr)==='holdEnd', 12); st(0.2);
const wStop=(c.minX+c.maxX)/2;
p=T.run(['KeyA'],{jumpWhen:(q)=>q.E<c.minX+0.45, maxT:3, settle:0.3});
check('Crane: at the west stop (centre E -4 offset) jump off onto the west deck (gap 1.5)', {p, wStop}, Math.abs(wStop-10)<0.05 && Math.abs(p.H-1.0)<0.05 && p.E<7);
return T.results;`;

const lift = String.raw`
const {g,tp,check,pos,st,off}=T; off();
const D=g.dyn, lf=g.level.lift, c=lf.collider;
D.resetPlatform(lf);
tp(16,17.6,1.0,Math.PI);
let p=T.run(['KeyW'],{jumpWhen:(q)=>q.N>18.55, maxT:2, settle:0.3});
check('Lift: jump north from the low deck onto T3 at its low stop (gap 1.5)', p, g.player.b.ground===c && Math.abs(p.H-1.0)<0.05);
st(0.3);
let bad=0, maxDrift=0, top=0, camY=0; const x0=g.player.b.x, z0=g.player.b.z;
for(let i=0;i<10*60;i++){ g.manualStep(1/60); const b=g.player.b; if(!(b.grounded && b.ground===c)) bad++; maxDrift=Math.max(maxDrift, Math.abs(b.x-x0)+Math.abs(b.z-z0)+Math.abs(b.y-c.maxY)); top=Math.max(top,b.y); camY=Math.max(camY,Math.abs(g.cam.focus.y-(b.y+1.1))); }
check('Lift: Kai rides a full 10 s cycle (1.0 -> 5.5 -> 1.0), grounded every frame, no slipping', {framesOff:bad, maxDrift:+maxDrift.toFixed(4), top:+top.toFixed(2)}, bad===0 && maxDrift<0.01 && Math.abs(top-5.5)<0.02);
check('Lift: the camera follows him up and down', {maxCamGapY:+camY.toFixed(2)}, camY<1.6);
T.until(()=>D.phaseOf(lf)==='holdEnd', 10); st(0.15);
p=T.run(['KeyW'],{jumpWhen:(q)=>q.N>24.05, maxT:3, settle:0.3});
check('Lift: at the top stop jump north onto the high deck (H 5.5, gap 1.5)', p, Math.abs(p.H-5.5)<0.05 && p.N>26);
return T.results;`;

const planks = String.raw`
const {g,tp,check,pos,st,off,walk}=T; off();
const D=g.dyn, K=g.level.planksList;
tp(-12,11.3,1.0,Math.PI);
let p=walk(['KeyW'],1.9);
check('Planks: run the 3-board chain from the launch block to the landing (keep running)', {p, states:K.map(k=>k.state)}, Math.abs(p.H-1.0)<0.05 && p.N>19 && p.N<22.2);
check('Planks: every board was triggered by Kai', K.map(k=>k.state), K.every(k=>k.state!=='idle'));
st(1.2);
check('Planks: 1.0 s after the first step each board drops out of collision', K.map(k=>[k.state,k.collider.active]), K.every(k=>k.state==='fallen' && !k.collider.active));
st(4.6);
check('Planks: 4.5 s after falling they come back', K.map(k=>[k.state,k.collider.active, +(k.mesh.position.y).toFixed(2)]), K.every(k=>k.state==='idle' && k.collider.active && k.mesh.position.y===0));
tp(-12,16,1.0,Math.PI); st(0.2);
check('Planks: standing on a board, it shakes first', {st:K[1].state, p:pos()}, K[1].state==='shaking' && Math.abs(pos().H-1)<0.05);
st(1.3); p=pos();
check('Planks: ... then drops Kai to the floor below', p, Math.abs(p.H)<0.05);
return T.results;`;

const water = String.raw`
const {g,tp,check,pos,st,off}=T; const red=T.th('red'); off([red]);
T.place(red,-23,33.2,0,Math.PI); tp(-23,32.0,0,Math.PI);
red.setState('circle'); red.cool=9; red.hp=red.maxHp=20;   // (18 Dec, changed on purpose here and below: the third kick of the combo is the one that sends him flying)
for(let i=0;i<3;i++){ g.press('KeyK'); st(0.42); } st(2.0);
check('Water: a Red Fist kicked off the pier edge is rung out in the water', {ringOut:red.ringOut, alive:red.alive, kos:T.kos, y:+red.b.y.toFixed(2)}, red.ringOut==='water');
check('Water: it counts as a K.O. (onKO with "ringout") and shows RING OUT!', {kos:T.kos, pops:T.pops}, T.kos.some(k=>k[1]==='ringout') && T.pops.includes('RING OUT!'));
st(1.0);
check('Water: he is gone a moment later', {alive:red.alive, st:red.state}, !red.alive && red.state==='gone');
// Kai falls in: back to the pier checkpoint, one more take
tp(-20,26,0,Math.PI); st(0.3);
const cp=g.area.cp.id, takes0=g.takes;
tp(-23,33.3,0,Math.PI); g.hold('KeyW',true); T.until(()=>g.takes!==takes0,3); g.hold('KeyW',false); st(0.3);
const p=pos();
check('Water: Kai walking off the pier into the water goes back to the last checkpoint (C3 pier), takes +1', {cp, p, takes:g.takes, takes0}, cp==='C3' && Math.abs(p.E+20)<0.3 && Math.abs(p.N-26)<0.3 && g.takes===takes0+1);
return T.results;`;

const roof = String.raw`
const {g,tp,check,pos,st,off}=T; const suit=T.th('suit'); off([suit]);
T.place(suit,-5.0,43,3.0,-Math.PI/2); tp(-6.5,43,3.0,Math.PI/2);
suit.setState('circle'); suit.cool=9; suit.hp=suit.maxHp=20;
for(let i=0;i<3;i++){ g.press('KeyK'); st(0.42); } st(2.0);
check('Roof: an Enforcer kicked off the roof edge is rung out', {ringOut:suit.ringOut, kos:T.kos, x:+suit.b.x.toFixed(2), y:+suit.b.y.toFixed(2)}, suit.ringOut==='edge' && T.kos.some(k=>k[1]==='ringout'));
// Kai off the same edge: back to the roof checkpoint
tp(-8,43,3.0,Math.PI); st(0.3);
const cp=g.area.cp.id, takes0=g.takes;
tp(-4.6,43,3.0,Math.PI/2); T.walk(['KeyD'],1.0); st(0.4);
const p=pos();
check('Roof: Kai falling off the edge (below the fall height) goes back to C4 on the roof, takes +1', {cp, p, takes:g.takes, takes0}, cp==='C4' && Math.abs(p.H-3)<0.05 && g.takes===takes0+1);
return T.results;`;

const guard = String.raw`
const {g,tp,check,pos,st,off}=T; const red=T.th('red'); off([red]);
tp(0,0,0,Math.PI); T.place(red,0,1.3,0,0); red.setState('circle'); red.cool=0.3;
g.hold('KeyQ',true); st(0.1);
const gst=g.player.state;
let hp0=g.player.hp; T.until(()=>g.player.hp!==hp0, 6); const guarded=hp0-g.player.hp;
g.hold('KeyQ',false); st(1.2); red.cool=0.3;
hp0=g.player.hp; T.until(()=>g.player.hp!==hp0, 6); const open=hp0-g.player.hp;
check('Guard: holding U puts Kai in guard', gst, gst==='guard');
check('Guard: a 12-damage punch does 4 while guarding (70% less), 12 without', {guarded, open}, guarded===4 && open===12);
return T.results;`;

const parry = String.raw`
const {g,tp,check,pos,st,off}=T; const red=T.th('red'); off([red]);
tp(0,0,0,Math.PI); T.place(red,0,1.3,0,0); red.setState('circle'); red.cool=0.3;
const s=g.moves.thugPunch.strikes[0];
T.until(()=>red.state==='attack' && red.c.time>=s.t-0.03-0.12, 6);
g.press('KeyQ'); g.hold('KeyQ',false);
const hp0=g.player.hp; T.until(()=>red.struck, 1);
st(0.05);
const res={state:red.state, kaiHp:g.player.hp, pops:[...T.pops], vul:red.vulnerable};
check('Parry: tapping guard just before the punch lands deflects it (no damage, STUNT PARRY!)', res, g.player.hp===hp0 && T.pops.includes('STUNT PARRY!'));
check('Parry: the attacker staggers open', res, red.state==='stagger' && red.vulnerable);
// (18 Dec, changed on purpose: a punch into the opening does double damage but never floors him, a kick does)
const h0=red.hp; g.press('KeyJ'); st(0.5);
check('Parry: a punch into the opening does double damage, and he stays up', {hp:red.hp, h0, st:red.state}, h0-red.hp===2 && red.state!=='down');
st(1.2); red.hp=red.maxHp=8; red.setState('stagger'); red.vulnerable=true; const h1=red.hp; T.place(red,g.player.b.x,-g.player.b.z+1.2,0,0); red.setState('stagger'); red.vulnerable=true; g.press('KeyK'); st(0.6);
check('Parry: a kick into the opening floors him', {hp:red.hp, h1, st:red.state}, h1-red.hp===4 && red.state==='down');
return T.results;`;

const prop = String.raw`
const {g,tp,check,pos,st,off}=T; const red=T.th('red'); off([red]);
red.hp=red.maxHp=99;
tp(2.2,1.4,0,Math.PI); T.place(red,2.2,6.0,0,0); red.cool=99;
g.press('KeyE'); st(0.5);
const held=!!g.player.prop, type=g.player.prop&&g.player.prop.type;
check('Prop: punch next to the stool picks it up', {held,type}, held && type==='stool');
const hits=[]; let swings=0;
for(let i=0;i<8 && g.player.prop;i++){
  T.place(red,g.player.b.x,-(g.player.b.z)+1.7,0,0); red.setState('circle'); red.cool=99; st(0.05);
  const h0=red.hp; g.press('KeyJ'); swings++; st(0.9); hits.push(h0-red.hp); st(1.2);
}
const it=g.props.items.find(i=>i.type==='stool');
check('Prop: each swing reaches 1.45 m and hits heavy for 2', hits, hits.slice(0,3).every(h=>h===2));
check('Prop: it breaks after 3 hits (Kai empty-handed again)', {hits, swings, state:it.state, held:!!g.player.prop, pops:T.pops.filter(p=>p.includes('SMASH'))}, it.state==='broken' && !g.player.prop && hits.length===3);
return T.results;`;

const arch = String.raw`
const {g,tp,check,pos,st,off}=T; const red=T.th('red'), suit=T.th('suit'), br=T.th('bruiser');
off([red,suit,br]);
const park=(t)=>{T.place(t,-28,-8,0,0); t.setState('patrol'); t.cool=99; if(g.token===t) g.token=null;};
const face=(t)=>{T.place(t,0,1.15,0,0); t.setState('circle'); t.cool=99; t.recent=0; t.recentT=0;};
park(red); park(suit); park(br);
// Enforcer: blocks the first front punch (roll forced), a quick follow-up and a kick get through
tp(0,0,0,Math.PI); face(suit); g.rng=()=>0; st(0.1);
let h0=suit.hp; g.press('KeyJ'); st(0.45);
const blocked = suit.hp===h0 && T.pops.includes('BLOCKED!');
check('Enforcer: blocks the first front punch (40% chance, roll forced for the test)', {hp:suit.hp,h0,pops:T.pops}, blocked);
st(0.2); h0=suit.hp; g.press('KeyJ'); st(0.8);
check('Enforcer: a quick follow-up punch gets through', {hp:suit.hp,h0}, suit.hp===h0-1);
st(2.0); face(suit); st(0.05); h0=suit.hp; g.press('KeyK'); st(0.6);
check('Enforcer: a kick is never blocked (guard break; the first kick does 1)', {hp:suit.hp,h0,st:suit.state}, suit.hp===h0-1);
g.rng=()=>0.99; st(2.5); face(suit); st(0.05); h0=suit.hp; g.press('KeyJ'); st(0.45);
check('Enforcer: when the roll fails the punch lands', {hp:suit.hp,h0}, suit.hp===h0-1);
// slide breaks the guard too
park(suit); st(0.1);
// Red Fist never blocks
g.rng=()=>0; tp(0,0,0,Math.PI); face(red); st(0.05); h0=red.hp; g.press('KeyJ'); st(0.45);
check('Red Fist: never blocks, flinches on a punch', {hp:red.hp,h0,st:red.state}, red.hp===h0-1 && red.state==='hit');
park(red);
// Iron Vest: super-armour on the first jab, flinch on the second, slow heavy swing
st(1.5); tp(0,0,0,Math.PI); face(br); br.recent=0; st(0.05); h0=br.hp; g.press('KeyJ'); st(0.4);
const s1=br.state;
check('Iron Vest: takes the first jab without flinching (super-armour)', {hp:br.hp,h0,st:s1}, br.hp===h0-1 && s1!=='hit');
g.press('KeyJ'); st(0.45);
check('Iron Vest: the second jab of the chain makes him flinch', {hp:br.hp,st:br.state}, br.hp===h0-2 && br.state==='hit');
st(2.5); face(br); st(0.05); br.hp=br.maxHp=20; h0=br.hp; for(let i=0;i<3;i++){ g.press('KeyK'); st(0.42); } st(0.2);
check('Iron Vest: the third kick knocks him down (1 + 1 + 2)', {hp:br.hp,h0,st:br.state}, br.hp===h0-4 && br.state==='down');
// telegraph times: from the start of the swing to the strike frame
const tele=(t)=>{ tp(0,0,0,Math.PI); face(t); t.cool=0; t.inRange=1; g.player.invuln=0; g.player.hp=100; T.until(()=>t.state==='attack',4); let s=0; T.until(()=>{s+=1/60; return t.struck;},2); return +s.toFixed(2); };
st(3.0); g.player.invuln=99;
const tr=tele(red); park(red); st(1.0);
const hpb=g.player.hp; g.player.invuln=0; const tb=tele(br); const dmgB=100-g.player.hp;
check('Iron Vest: slower, longer telegraph than a Red Fist, and a 20-damage swing', {redTelegraph:tr, bruiserTelegraph:tb, dmgB}, tb>tr+0.12 && dmgB===20);
check('Speeds differ by archetype (walk m/s)', {red:red.walkSpeed, suit:suit.walkSpeed, bruiser:br.walkSpeed, hp:[red.maxHp,suit.maxHp,br.maxHp]}, red.walkSpeed===1.5 && suit.walkSpeed===1.85 && br.walkSpeed===1.15);
return T.results;`;

const roll = String.raw`
const {g,tp,check,pos,st,off}=T; off();
tp(16,29.2,5.5,Math.PI);
let seen=[]; g.hold('KeyW',true); for(let i=0;i<150;i++){ g.manualStep(1/60); const s=g.player.state; if(seen[seen.length-1]!==s) seen.push(s);} g.hold('KeyW',false); st(0.8);
check('Roll: running off the 5.5 m deck lands in Falling To Roll and runs on', {seen, p:pos()}, seen.includes('roll') && !seen.includes('land') && pos().st==='ground');
tp(16,28,5.5,Math.PI); Object.assign(g.player.b,{z:-30.5,vx:0,vy:0,vz:0}); seen=[];
for(let i=0;i<120;i++){ g.manualStep(1/60); const s=g.player.state; if(seen[seen.length-1]!==s) seen.push(s);}
check('Roll: dropping with no direction held keeps the old heavy landing', seen, seen.includes('land') && !seen.includes('roll'));
// vault
tp(-6,1.2,0,Math.PI); seen=[]; g.hold('KeyW',true); for(let i=0;i<90;i++){ g.manualStep(1/60); const s=g.player.state; if(seen[seen.length-1]!==s) seen.push(s);} g.hold('KeyW',false); st(0.5);
let p=pos();
check('Vault: running into the 1.0 m vault box vaults over it (Vault One Hand)', {seen,p}, seen.includes('vault') && p.N>4.9 && Math.abs(p.H)<0.05);
tp(-6,3.0,0,Math.PI); g.hold('KeyW',true); st(1.0); g.hold('KeyW',false); st(0.3); p=pos();
check('Vault: walking up to it from a standstill does not vault (needs a run-up)', p, p.N<4.1);
tp(1,4.3,0,Math.PI); g.hold('KeyW',true); st(0.6); g.hold('KeyW',false); st(0.2);
return T.results;`;

const boss = String.raw`
const {g,tp,check,pos,st}=T;
const B=g.thugs.find(t=>t.isLeung), P=g.player;
for(const t of g.thugs) if(!t.isLeung){t.alive=false;t.state='gone';t.c.root.visible=false;}
check('Leung: spawns in the arena with his own body and a boss bar', {name:B.name, style:B.def.style, hp:B.hp, bar:g.bossBar&&g.bossBar()}, B.def.style==='bossLeung' && !!g.bossBar() && B.maxHp===9);
P.invuln=99; tp(0,52,0,Math.PI); T.place(B,0,53.4,0,0); B.setState('circle'); B.cool=99; st(0.2);
// phase 1: a third raw punch in a row is blocked
const hp0=B.hp; let blocks=0;
for(let i=0;i<3;i++){ T.until(()=>['circle','approach'].includes(B.state),2); T.place(B,P.b.x,-P.b.z+1.15,0,0); B.cool=99; const before=T.pops.filter(x=>x==='BLOCKED!').length; g.press('KeyJ'); st(0.4); if(T.pops.filter(x=>x==='BLOCKED!').length>before) blocks++; }
check('Leung phase 1: blocks the third raw punch in a row', {hp:B.hp, hp0, blocks}, blocks===1 && B.hp===hp0-2);
// phase 1: parry his punch
P.invuln=99; st(1.2); P.invuln=0; P.hp=100; B.answer=false; B.recent=0; g.rng=()=>0.3; T.place(B,P.b.x,-P.b.z+1.4,0,0); B.setState('circle'); B.cool=0;   // (build/features: his pick pinned to a punch for this step; it was random and the check missed about 4 times in 10)
const s=g.moves.thugPunch.strikes[0];
T.until(()=>B.state==='punch' && B.c.time>=s.t-0.15, 4); g.press('KeyQ'); g.hold('KeyQ',false); st(0.3);
check('Leung phase 1: his punch can be parried (he staggers)', {st:B.state, hp:P.hp, pops:T.pops.slice(-3)}, B.state==='stagger' && P.hp===100);
g.rng=null;
// to phase 2
st(1.4); B.takeHit(P,{dmg:2}); st(1.5); T.until(()=>B.state==='taunt'||B.phase===2,3);
const helpers=B.helpers.filter(h=>h.alive);
check('Leung phase 2 (at two-thirds): taunt and 2 Red Fist Brawlers called once', {phase:B.phase, hp:B.hp, helpers:helpers.length, styles:helpers.map(h=>h.def.style)}, B.phase===2 && helpers.length===2);
for(const h of helpers){h.cool=99;}
// leap: dodge the landing, stand in the wave -> hit
st(1.6); P.invuln=0; P.hp=100; tp(-4.5,56,0,Math.PI); T.place(B,1.5,56,0,-Math.PI/2); B.setState('circle'); B.cool=0;
const leapNow=()=>{ for(let k=0;k<5&&B.state!=='leap';k++){ T.until(()=>['circle','approach'].includes(B.state),3); for(const h of helpers){ h.cool=99; } g.token=null; B.answer=false; tp(-4.5,56,0,Math.PI); T.place(B,1.5,56,0,-Math.PI/2); B.setState('circle'); B.cool=0; T.until(()=>B.state==='leap',3); } };   // (18 Dec: he can be busy with another move first)
const marked=true; leapNow(); const tgt={x:B.leap.x1,z:B.leap.z1};
Object.assign(P.b,{x:tgt.x+1.8,z:tgt.z,vx:0,vz:0});
for(const h of helpers){h.cool=99; if(g.token===h) g.token=null;}
const hpA=P.hp; T.until(()=>!!B.shock,2); const ringSeen=B.ring.visible; T.until(()=>!B.shock,1.5);
const waveDmg=hpA-P.hp;
check('Leung phase 2: leaping drop kick marks the landing, then the shockwave hits Kai on the floor', {waveDmg, ringSeen, pops:T.pops.slice(-3)}, waveDmg===15);
// second leap: jump the wave -> no damage
st(1.0); P.invuln=0; P.hp=100; tp(-4.5,56,0,Math.PI); T.place(B,1.5,56,0,-Math.PI/2); B.setState('circle'); B.cool=0;
leapNow(); const t2={x:B.leap.x1,z:B.leap.z1};
Object.assign(P.b,{x:t2.x+1.8,z:t2.z,vx:0,vz:0});
for(const h of helpers){h.cool=99; if(g.token===h) g.token=null;}
T.until(()=>!!B.shock,2); T.until(()=>B.shock && B.shock.t>0.12,1); g.hold('Space',true); g.press('Space'); T.until(()=>!B.shock,1.5); g.hold('Space',false); st(0.8);
check('Leung phase 2: jumping over the shockwave avoids it', {hp:P.hp}, P.hp===100);
// to phase 3
P.invuln=99; T.until(()=>['circle','approach','recover'].includes(B.state),3); B.takeHit(P,{dmg:B.hp-3}); st(1.5); T.until(()=>B.phase===3,3); st(0.3);
check('Leung phase 3 (at one-third): helpers dismissed, faster', {phase:B.phase, hp:B.hp, helpersAlive:B.helpers.filter(h=>h.alive).length}, B.phase===3 && B.helpers.every(h=>!h.alive));
// phase 3 chain: punch -> cross -> kick
g.rng=()=>0.5;   // (build/features: phase 3 leaps 22% of the time, so his pick is pinned to the chain for this step)
B.setState('circle'); B.cool=0; T.place(B,P.b.x,-P.b.z+1.4,0,0); const seq=[]; for(let i=0;i<200;i++){ g.manualStep(1/60); if(seq[seq.length-1]!==B.state) seq.push(B.state);}
check('Leung phase 3: chains punch -> punch -> kick', seq, seq.join(',').includes('punch,cross,kick'));
g.rng=null;
// final blow
st(0.5); T.until(()=>!['taunt','leap'].includes(B.state),3); B.takeHit(P,{dmg:B.hp, heavy:true}); st(0.6);
check('Leung: the final blow floors him and drops Film Reel 3', {st:B.state, reel:!!g.area.reel, pops:T.pops.slice(-4)}, B.state==='ko' && !!g.area.reel);
st(4.0);
check('Leung: he stays down (does not vanish like a thug)', {vis:B.c.root.visible, st:B.state}, B.c.root.visible && B.state==='ko');
const r=g.area.reel; P.invuln=0; Object.assign(P.b,{x:r.x,z:r.z+0.5}); st(0.3);
check('Leung: Kai picks up the reel', {got:r.got, obj:g.area.objectiveLine()}, r.got);
return T.results;`;

const jobs = [];
const add = (name, url, steps, shot) => {
  jobs.push({ url, wait: 7000 }, { js: H, after: 50 }, { js: X, after: 50 }, { js: steps, save: `tools/checks/s2/r-${name}.json` });
  if (shot) jobs.push({ js: shot.js || 'return 1;', after: shot.after ?? 300 }, { out: `tools/checks/s2/${name}.png` });
};
add('crane', base, crane);
add('lift', base, lift);
add('planks', base, planks);
add('water', base, water);
add('roof', base, roof);
add('guard', base, guard);
add('parry', base, parry);
add('prop', base, prop);
add('arch', base, arch);
add('roll', base, roll);
add('boss', base.replace('area=lab', 'area=lab&boss&bosshp=9'), boss);
writeFileSync(new URL('./lab.json', import.meta.url), JSON.stringify(jobs));
console.log('jobs', jobs.length);
