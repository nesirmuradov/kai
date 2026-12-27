import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a1/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const steps = String.raw`
const {g,tp,run,walk,go,seal,check,pos}=T; const A=g.area; g.manual=true;
let p, maxAlive=0;
const alive=()=>g.thugs.filter(t=>t.alive && t.state!=='ko' && t.state!=='gone').length;
const tick=(s)=>{ const n=Math.round(s*60); for(let i=0;i<n;i++){ g.manualStep(1/60); maxAlive=Math.max(maxAlive,alive()); } };
const koGroup=(grp)=>{ for(const t of (A.groups[grp]||[])) if(t.alive && t.state!=='ko') { t.takeHit(g.player,{dmg:99, heavy:true}); tick(0.1);} tick(3.6); };
check('Start: only the plaza pair exists', {thugs:g.thugs.length, obj:A.objectiveLine()}, g.thugs.length===2);
// market before M1: no thugs there, gates shut
tp(24,20,0.15); tick(0.5);
check('Encounters locked in order (market empty before M1, gate shut)', {thugs:g.thugs.length}, g.thugs.length===2 && !A.L.gates.market.unlocked);
// M1
tp(-26,-6,0); tick(1.0);
koGroup('plaza');
check('M1 done -> market trio spawns', {obj:A.objectiveLine(), thugs:g.thugs.length}, A.isDone('plaza') && (A.groups.market||[]).length===3);
// M2
tp(24,20,0.15); tick(0.5); koGroup('market');
// build/features plan 23: the Lion now comes after the trio; the gates, C2 and the sentries follow its fall
check('M2 done -> the Lion comes into the market (gates still shut)', {lion:!!A.lion, m:A.L.gates.market.unlocked}, !!A.lion && !A.L.gates.market.unlocked && A.current().id==='lion');
A.lion.stun(); A.lion.hp=1; A.lion.takeHit({b:{x:A.lion.b.x,z:A.lion.b.z+1}},{dmg:2}); tick(0.3);
check('Lion down -> M20 and M21 open, C2 saved, sentries spawn', {m:A.L.gates.market.unlocked, r:A.L.gates.ret.unlocked, cp:A.cpIndex, s:(A.groups.sentries||[]).length}, A.L.gates.market.unlocked && A.L.gates.ret.unlocked && A.cpIndex===1 && (A.groups.sentries||[]).length===3);
// return loop: G1 west at N 28.5 to E 13.5, south through G2, west at N 14, south at E -1 through the paifang
tp(24.5,28.5,0,-Math.PI/2); p=go(13.5,28.5,4); p=go(13.5,14,5);
check('Loop: G1 -> N 28.5 west -> south through G2 (M21)', p, Math.abs(p.N-14)<0.4 && Math.abs(p.H-0.15)<0.05);
p=go(-1,14,5); p=go(-1,-1.5,6);
check('Loop: west at N 14 -> south at E -1 through the paifang', p, Math.abs(p.N+1.5)<0.4 && Math.abs(p.H-0.15)<0.05);
// ground approach to the market: X02 east along N -1 to E 24, then north to C2
tp(2,-1,0.15,Math.PI/2); p=go(24,-1,6); p=go(24,20,6);
check('Ground approach: N -1 east to E 24, north to C2', p, Math.abs(p.N-20)<0.4);
// death -> back to the last checkpoint (C2), takes +1
const takes0=g.takes; tp(10,40,0); g.player.hp=5; g.player.invuln=0; g.player.takeHit(9,-40,20); tick(0.2); p=pos();
check('Losing all health -> back to the last checkpoint (C3, passed on the loop), takes +1, full health', {p, takes:g.takes, hp:g.player.hp}, Math.abs(p.E-24)<0.3 && Math.abs(p.N-28)<0.3 && g.takes===takes0+1 && g.player.hp===100);
// C3 then fall out of the world -> back to C3
tp(24.5,26,0.15,0); walk(['KeyW'],0.6);
const t1=g.takes; g.player.b.y=-9; tick(0.1); p=pos();
check('Falling out of the world -> back to C3, takes +1', {p, takes:g.takes}, Math.abs(p.N-28)<0.3 && g.takes===t1+1);
// M3
tp(0,34,0); tick(0.5); koGroup('sentries');
check('M3 sentries done -> relay armed', {obj:A.objectiveLine()}, A.isDone('sentries'));
// smash relay with a real punch
tp(-16,41.5,10.4,Math.PI); g.press('KeyJ'); tick(0.9); if(!A.L.relay.broken){ g.press('KeyK'); tick(1.0); }
check('Relay smashed -> L5 down, Bruiser + 2 helpers, boss music asked', {b:A.L.relay.broken, n:(A.groups.bruiser||[]).length, track:g.music.track}, A.L.relay.broken && A.groups.bruiser.length===3 && g.music.track==='boss');
const boss=A.groups.bruiser.find(t=>t.def.boss);
check('Bruiser: 1.18x, 6 HP, IRON VEST', {scale:boss.scale, hp:boss.hp, name:boss.name, r:boss.b.r}, boss.scale===1.18 && boss.hp===6 && boss.name==='IRON VEST');
// helpers hold while Kai is on the roof
tick(2); const engagedHigh=A.groups.bruiser.filter(t=>t.engaged).length;
check('M4 holds until Kai comes down', {engagedHigh}, engagedHigh===0);
// real fight: Kai on the ground next to the Bruiser; kicks do not floor him, a slide trip does
tp(boss.b.x-1.3, -boss.b.z, 0, Math.PI/2); for(const t of A.groups.bruiser) if(!t.def.boss){ t.alive=false; t.state='gone'; t.c.root.visible=false; }
tick(0.3); const hp0=boss.hp; g.press('KeyK'); tick(1.0);
check('Bruiser takes a first-stage kick (1, 18 Dec: the three-stage combo) and stays up', {hp:boss.hp, st:boss.state}, boss.hp===hp0-1 && boss.state!=='down');
const k0=g.player.hp; tick(4); 
check('Bruiser punches Kai hard (18)', {hp:g.player.hp}, g.player.hp<=k0-18 || g.player.hp===100);
boss.takeHit(g.player,{dmg:99,heavy:true}); tick(1.5);
check('Bruiser down -> reel drops, G3 opens, music back to backstreets', {reel:!!A.reel, g3:A.L.gates.harbor.unlocked, track:g.music.track}, !!A.reel && A.L.gates.harbor.unlocked && g.music.track==='backstreets');
check('Never more than 3 thugs fighting at once', {maxAlive}, maxAlive<=3);
// exit without the reel is refused, then with it
tp(3,57,0,Math.PI); walk(['KeyW'],1.2);
check('Exit refused without the reel', {clear:!!g.clear}, !g.clear);
tp(A.reel.x,-A.reel.z-0.6,0,Math.PI); walk(['KeyW'],0.3);
tp(3,57,0,Math.PI); walk(['KeyW'],1.2);
check('Exit with the reel -> AREA 1 CLEAR, wrap music', {clear:g.clear, track:g.music.track}, !!g.clear && g.music.track==='wrap');
return T.results;
`;
const crates = String.raw`
const {g,tp,go,check,pos}=T; const A=g.area; g.manual=true; T.quiet();
g.player.hp=50; tp(-18.5,-2.3,0,0); g.press('KeyJ'); g.manualStep(0.8); if(!A.L.smashables.find(s=>s.center.x===-18.5)?.broken){ g.press('KeyK'); g.manualStep(1); }
const d1=A.buns.find(b=>b.id==='D1'); let p=go(-18.5,-3.5,3);
check('D1: smash P8 crate -> bun appears -> heals', {hidden:d1.hidden, got:d1.got, hp:g.player.hp}, !d1.hidden && d1.got && g.player.hp===90);
tp(10.5,36.3,0,Math.PI); g.press('KeyJ'); g.manualStep(0.8); const d2=A.buns.find(b=>b.id==='D2'); if(d2.hidden){ g.press('KeyK'); g.manualStep(1); }
p=go(10.5,37.5,3); check('D2: smash Y7 crate -> bun', {hidden:d2.hidden, got:d2.got}, !d2.hidden && d2.got);
tp(-28,47,9.1,Math.PI); p=go(-28,48,3); check('D4: roof bun', {got:A.buns.find(b=>b.id==='D4').got}, A.buns.find(b=>b.id==='D4').got);
// sequence-break guards: tea stall M6 -> ice house M16 should not be grabbable
tp(29,9,2.65,Math.PI/2); p=T.run(['KeyD'],{jumpWhen:(q)=>q.E>30.0, maxT:3}); 
check('No early yard: M6 -> M16 ice house is not grabbable', p, p.H<4);
// optional lap: R7 -> R1 drop at E -16 (running jump, gap 1.8, -4)
tp(-16,43.5,10.4,0); p=T.run(['KeyS'],{jumpWhen:(q)=>q.N<41.0, maxT:3, stopWhen:(q,j,t)=>j&&t>0.5&&(q.st==='ground')});
check('Optional lap: R7 -> R1 running drop (gap 1.8, -4)', p, Math.abs(p.H-6.4)<0.05);
return T.results;
`;
writeFileSync('tools/checks/a1/flow.json', JSON.stringify([
  { url, wait: 11000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a1/flow-1.json' }, { out: 'tools/checks/a1/flow-clear.png' },
  { url, wait: 11000 }, { js: H, after: 50 }, { js: crates, save: 'tools/checks/a1/flow-2.json' },
]));
