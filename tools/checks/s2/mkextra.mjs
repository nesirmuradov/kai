import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync(new URL('./helpers.js', import.meta.url), 'utf8');
const X = readFileSync(new URL('./mklab.mjs', import.meta.url), 'utf8').match(/const X = String.raw`([\s\S]*?)`;/)[1];
const base = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked&noslowmo';   // (build step 21: &noslowmo, the lab checks were written before plan 05)
const J = [];
const add = (name, url, js, wait = 7000) => J.push({ url, wait }, { js: H, after: 50 }, { js: X, after: 50 }, { js, save: `tools/checks/s2/r-${name}.json` });

add('twins', base + '&twins', String.raw`
const {g,tp,check,st}=T; const tw=g.area.twins;
const bar=g.bossBar();
check('Twin Suits: two Suits with the boss flag share one boss bar', {names:tw.map(t=>t.name), boss:tw.map(t=>t.boss), bar}, tw.length===2 && tw.every(t=>t.boss && t.def.style==='thugSuit' && t.blockChance===0.4) && bar.name==='TWIN SUITS' && bar.max===12);
tw[0].takeHit(g.player,{dmg:99,heavy:true}); st(0.1);
check('Twin Suits: the bar drops as one twin falls and stays for the other', g.bossBar(), g.bossBar() && g.bossBar().hp===6);
tw[1].takeHit(g.player,{dmg:99,heavy:true}); st(4);
check('Twin Suits: the bar goes when both are down', g.bossBar(), !g.bossBar());
return T.results;`);

add('noride', base, String.raw`
const {g,tp,check,st}=T; const red=T.th('red'); T.off([red]);
const cr=g.level.crane, c=cr.collider; g.dyn.resetPlatform(cr);
T.place(red,(c.minX+c.maxX)/2,11.5,1.0,0); red.setState('patrol'); red.cool=99;
tp(0,-6,0,Math.PI); st(0.5); const x0=red.b.x; st(4.5);
check('Thugs do not ride: a thug left on the crane is not carried; it drops off to the floor', {x0:+x0.toFixed(2), x:+red.b.x.toFixed(2), y:+red.b.y.toFixed(2), crane:+((c.minX+c.maxX)/2).toFixed(2)}, red.b.y<0.05 && Math.abs(((c.minX+c.maxX)/2)-red.b.x)>3);
// a thug chasing Kai does not step onto a platform: Kai stands on the crane at rest, thug on the deck edge
g.dyn.resetPlatform(cr); T.place(red,26,11.5,1.0,-Math.PI/2); red.setState('circle'); red.cool=99; tp(22,11.5,1.0,Math.PI/2); st(2.0);
check('Thugs do not step onto a platform even when Kai is on it', {E:+red.b.x.toFixed(2), H:+red.b.y.toFixed(2)}, red.b.x>24.9 && Math.abs(red.b.y-1)<0.05);
return T.results;`);

add('fallback', base + '&drop=knockdown,block,roll,vault,getUp', String.raw`
const {g,tp,check,st}=T; const red=T.th('red'); T.off([red]);
const m=g.moves;
check('Fallback: with knockdown, block, roll, vault and getUp clips removed the moves are absent', Object.keys(m).filter(k=>['knockdown','blockRaise','roll','vault','getUp'].includes(k)), !m.knockdown && !m.blockRaise && !m.roll && !m.vault && !m.getUp);
tp(0,0,0,Math.PI); T.place(red,0,1.2,0,0); red.setState('circle'); red.cool=99; red.hp=red.maxHp=20; for(let i=0;i<3;i++){ g.press('KeyK'); st(0.42); } st(0.4);
check('Fallback: a knockdown uses hitHeavy + the lying pose', {st:red.state, cur:red.c.current, proc:+red.c.procWeight.toFixed(2)}, red.state==='down' && red.c.current==='hitHeavy' && red.c.procWeight>0.5);
st(2.5);
check('Fallback: he gets up through guard (no getUp clip)', red.state, ['getup','circle','approach','hit','attack','recover'].includes(red.state));
red.cool=99; g.hold('KeyQ',true); st(0.3);
check('Fallback: guard uses the Fighting Idle clip', {st:g.player.state, cur:g.player.c.current}, g.player.state==='guard' && g.player.c.current==='guard');
g.hold('KeyQ',false); st(0.3);
tp(16,29.2,5.5,Math.PI); let seen=[]; g.hold('KeyW',true); for(let i=0;i<150;i++){ g.manualStep(1/60); const s=g.player.state; if(seen[seen.length-1]!==s) seen.push(s);} g.hold('KeyW',false); st(0.6);
check('Fallback: no roll clip -> the old heavy landing', seen, seen.includes('land') && !seen.includes('roll'));
tp(-6,1.2,0,Math.PI); seen=[]; g.hold('KeyW',true); for(let i=0;i<90;i++){ g.manualStep(1/60); const s=g.player.state; if(seen[seen.length-1]!==s) seen.push(s);} g.hold('KeyW',false); st(0.4);
check('Fallback: no vault clip -> the vault still works with the jump pose', {seen, p:T.pos()}, seen.includes('vault') && T.pos().N>4.9);
red.takeHit(g.player,{dmg:99,heavy:true}); st(0.5);
check('Fallback: a K.O. uses hitHeavy + lying', {st:red.state, cur:red.c.current}, red.state==='ko' && red.c.current==='hitHeavy');
return T.results;`);

add('lane', base, String.raw`
const {g,tp,check,st}=T; T.off();
const takes0=g.takes; let p=T.go(0,49,16);
check('Lab: walking the painted lane from the start to the arena door costs no take, and the door opens', {p, takes:g.takes, takes0, door:g.level.door.unlocked}, g.takes===takes0 && g.level.door.unlocked && p.N>47);
tp(0,46,0,Math.PI); st(0.3); const cp=g.area.cp.id; const t1=g.takes;
p=T.go(0,44.5,3); st(1.0); p=T.go(-0.6,43,3); st(0.5);
check('Lab: with C5 saved, standing beside the pit near C5 never resets Kai', {cp, takes:g.takes, t1, p}, cp==='C5' && g.takes===t1);
// a thug led across the floor next to the pit is not rung out on flat ground
const red=T.th('red'); red.alive=true; red.state='patrol'; red.c.root.visible=true; red.hp=red.maxHp; T.place(red,0.2,43,0,0); red.setState('circle'); red.cool=99; st(1.0);
check('Lab: a thug on the floor beside the pit is not rung out', {alive:red.alive, ringOut:red.ringOut||null}, red.alive && !red.ringOut);
return T.results;`);

add('lethal', base, String.raw`
const {g,tp,check,st}=T; const red=T.th('red'); T.off([red]);
red.hp=4; T.place(red,-23,33.2,0,Math.PI); tp(-23,32.0,0,Math.PI); red.setState('circle'); red.cool=9;
for(let i=0;i<3;i++){ g.press('KeyK'); st(0.42); } st(2.5);   // (18 Dec: the third kick beats him and carries him off)
const mine=T.kos.filter(k=>k[0]===red.name);
check('Ring-out: a thug knocked out by the hit and carried into the water counts as exactly one K.O.', {kos:T.kos, ringOut:red.ringOut, pops:T.pops}, mine.length===1 && red.ringOut==='water' && T.pops.includes('RING OUT!'));
return T.results;`);

add('hang', base, String.raw`
const {g,tp,check,st}=T; T.off();
const D=g.dyn, lf=g.level.lift, c=lf.collider;
D.resetPlatform(lf); lf.running=false; lf.clock=2+1.0/1.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock));
tp(16,19.9,0,Math.PI);
const top0=c.maxY; let p=T.run(['KeyW'],{jumpWhen:(q,t)=>t>0.05, maxT:1.2, stopWhen:(q)=>q.st==='hang', settle:0.05});
const hung=g.player.state==='hang';
lf.running=true; const y0=g.player.b.y; st(0.8);
const L=g.player.ledge;
check('Platform hang: Kai grabs the lift lip and the hang rises with the lift', {hung, top0:+top0.toFixed(2), topNow:+c.maxY.toFixed(2), ledgeTop:L&&+L.top.toFixed(2), dy:+(g.player.b.y-y0).toFixed(2), st:g.player.state}, hung && g.player.state==='hang' && Math.abs(L.top-c.maxY)<0.01 && g.player.b.y-y0>0.5);
return T.results;`);

// frame rate, live (not stepped): platforms + water, then the boss fight with helpers
add('fps', base, String.raw`
const {g,check}=T; g.manual=false;
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
await wait(3500); const f1=g.fps;
return [{step:'Lab runs at about 60 fps (live, platforms and water moving)', pass:f1>55, at:{fps:+f1.toFixed(1), verts:g.counts.verts, bakeMs:g.counts.bake}}];`, 7000);
add('fpsboss', base.replace('area=lab', 'area=lab&boss&bosshp=9'), String.raw`
const {g}=T; const B=g.thugs.find(t=>t.isLeung); g.player.invuln=999; B.takeHit(g.player,{dmg:3}); g.manual=false;
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
await wait(4000);
return [{step:'Boss fight (phase 2, Leung + 2 helpers, shockwaves) runs at about 60 fps', pass:g.fps>55, at:{fps:+g.fps.toFixed(1), phase:B.phase, thugs:g.thugs.filter(t=>t.alive).length}}];`, 7000);
// the default page and Area 1 numbers
add('default', 'http://localhost:5310/kai-stunts/index.html?test&baked', String.raw`
const g=window.__kai, L=g.level;
const at={verts:g.counts.verts, thugs:g.thugs.length, dragons:g.dragons.length, colliders:L.colliders.length, lights:L.lights.length, zones:L.zones.length, dyn:g.dyn.active, props:g.props.items.length, fps:+g.fps.toFixed(1)};
return [{step:'Default test street unchanged (21,296 verts, 3 thugs, 4 dragons, 51 colliders, 22 lights, 7 zones), no stage 2 parts', pass: at.verts===21296 && at.thugs===3 && at.dragons===4 && at.colliders===51 && at.lights===22 && at.zones===7 && !at.dyn && at.props===0, at}];`, 7000);
add('area1', 'http://localhost:5310/kai-stunts/index.html?area=1&test&baked', String.raw`
const g=window.__kai; await new Promise(r=>setTimeout(r,1500));
const at={verts:g.counts.verts, dyn:g.dyn.active, fps:+g.fps.toFixed(1), suits:g.thugs.filter(t=>t.def.style==='thugSuit').map(t=>t.blockChance)};
return [{step:'Area 1 loads under the 58,000 vertex guide (raised from 48,000 at build step 29: the bouncers\' and buildings\' new look add about 7,000; 38,000 before build step 28; 24,770 at stage 2), 60 fps, the real limit (since plan 18 it has a mover)', pass: at.verts<58000 && at.fps>55, at}];`, 9000);
// (18 Dec: in two files: the test browser hung at the frame-rate jobs after the long row before them)
const cut = J.findIndex((x) => (x.save || '').includes('r-fps.json')), from = J.findLastIndex((x, i) => i <= cut && x.url);
writeFileSync(new URL('./extra.json', import.meta.url), JSON.stringify(J.slice(0, from)));
writeFileSync(new URL('./extra2.json', import.meta.url), JSON.stringify(J.slice(from)));
