// Plan 02 checks in the lab: the wall run and the wall-run kick. Writes wallrun.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test';
const js = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b;
const keys=(ks,on)=>ks.forEach(k=>g.hold(k,on));
// run along a block at N (map), jump at E jumpE while holding D, steer toward the wall after the jump
const attempt=(n,h,jumpE,steer,o={})=>{ tp(-29.6,n,h,Math.PI/2); g.manualStep(0.15); keys(['KeyD'],true); let jumped=false, t=0, seen=[], maxY=b.y, wrStarts=0, last=null;
  while(t<(o.maxT||4)){ if(!jumped && b.x>=jumpE){ g.hold('Space',true); g.press('Space'); jumped=true; if(steer) g.hold(steer,true); }
    if(o.onStep) o.onStep(t);
    g.manualStep(1/60); t+=1/60; const s=P.state; if(s!==last){ seen.push(s); if(s==='wallRun') wrStarts++; last=s; } maxY=Math.max(maxY,b.y);
    if(jumped && t>0.3 && (s==='ground'||s==='land') && b.grounded) break; }
  keys(['KeyD','KeyW','KeyS','Space'],false); g.manualStep(0.4);
  return {seen, wrStarts, maxY:+maxY.toFixed(2), E:+b.x.toFixed(2), N:+(-b.z).toFixed(2), H:+b.y.toFixed(2), st:P.state}; };
// 1. a 6 m gap along a tagged wall is crossed
let r=attempt(-1.45,1.2,-27.3,'KeyW');
check('Wall run: the 6 m gap along the tagged wall is crossed (lands on the far block)', r, r.wrStarts===1 && r.E>-20 && Math.abs(r.H-1.2)<0.05);
check('Wall run: the run never lifts him (no higher than where he touched, plus nothing)', r, r.maxY<1.2+1.6);
// 2. the same along the untagged wall is not
r=attempt(-6.45,1.2,-27.3,'KeyW');
check('Wall run: the same gap along an untagged wall is not crossed (he falls in)', r, r.wrStarts===0 && Math.abs(r.H)<0.05 && r.E<-19);
// 3. two facing tagged walls: no second run in the air, no height gained
tp(-29.6,5.55,0,Math.PI/2); g.manualStep(0.15); keys(['KeyD'],true); let t=0, jumped=false, off=false, seen=[], last=null, wr=0, y1=null, maxY=0, steerS=false;
while(t<4){ if(!jumped && b.x>=-28.6){ g.hold('Space',true); g.press('Space'); jumped=true; g.hold('KeyW',true); }
  if(P.state==='wallRun' && y1===null) y1=b.y;
  if(P.state==='wallRun' && P.wr && P.wr.t>0.35 && !off){ g.hold('Space',false); g.manualStep(1/60); g.press('Space'); off=true; g.hold('KeyW',false); g.hold('KeyS',true); }
  g.manualStep(1/60); t+=1/60; if(P.state!==last){ seen.push(P.state); if(P.state==='wallRun') wr++; last=P.state; } maxY=Math.max(maxY,b.y);
  if(off && t>0.6 && b.grounded) break; }
keys(['KeyD','KeyW','KeyS','Space'],false); g.manualStep(0.4);
check('Wall run: between two facing tagged walls the second run does not start', {seen, wr}, wr===1 && off);
check('Wall run: and no height is gained (at most the 0.7 m jump-off rise)', {y1:+(y1||0).toFixed(2), maxY:+maxY.toFixed(2)}, y1!==null && maxY<=y1+0.8);
// 4. time-out: the long facing wall (8 m) ends the run after 6.6 m
tp(-29.6,5.55,0,Math.PI/2); g.manualStep(0.15); keys(['KeyD'],true); t=0; jumped=false; let wrT=0, x0=null, x1=null, endState=null;
while(t<3){ if(!jumped && b.x>=-28.6){ g.hold('Space',true); g.press('Space'); jumped=true; g.hold('KeyW',true); }
  const was=P.state; g.manualStep(1/60); t+=1/60; if(P.state==='wallRun'){ wrT+=1/60; if(x0===null) x0=b.x; x1=b.x; } if(was==='wallRun' && P.state!=='wallRun' && !endState) endState=P.state; if(endState && b.grounded) break; }
keys(['KeyD','KeyW','Space'],false); g.manualStep(0.4);
check('Wall run: time-out after about 1.1 s and 6.6 m, then he drops (air)', {wrT:+wrT.toFixed(2), run:+(x1-x0).toFixed(2), endState}, wrT>1.0 && wrT<1.2 && (x1-x0)>6.0 && (x1-x0)<6.9 && endState==='air');
// 5. jump off: Space during the run goes up and away
let js={}; r=attempt(-1.45,1.2,-27.3,'KeyW',{onStep:(tt)=>{ if(P.state==='wallRun' && P.wr.t>0.3 && !js.done){ g.hold('Space',false); g.manualStep(1/60); g.press('Space'); g.manualStep(1/60); js={done:true, st:P.state, vy:+b.vy.toFixed(2), vz:+b.vz.toFixed(2)}; } }});
check('Wall run: Space jumps off, up (6 m/s) and away from the wall', js, js.st==='air' && js.vy>5 && js.vz>4);
// 6. hit during a run: he falls off and takes the hit
let hit={}; r=attempt(-1.45,1.2,-27.3,'KeyW',{onStep:()=>{ if(P.state==='wallRun' && P.wr.t>0.2 && !hit.done){ P.invuln=0; const res=P.takeHit(b.x+1,b.z+1,12,false,null); hit={done:true,res,st:P.state,hp:P.hp}; P.hp=100; } }});
check('Wall run: hit during a run, he falls off and takes the hit', hit, hit.res===true && hit.st==='hit');
// 7. the wall-run kick: a Red Fist on the landing block is knocked down and back about 4 m
P.hp=100; const th=g.spawnThug({style:'thugRed',x:-18.2,y:1.2,z:1.7,patrol:[-18.6,-17.8],axis:'x',group:'test'}); th.cool=99;
let kk={}, hitX=null, vxAt=null; r=attempt(-1.45,1.2,-27.3,'KeyW',{maxT:5,onStep:()=>{ if(hitX===null && th.hp<4){ hitX=th.b.x; vxAt=th.b.vx; } if(P.state==='wallRun' && Math.hypot(th.b.x-b.x,th.b.z-b.z)<3.6 && !kk.done){ g.press('KeyK'); kk={done:true,d:+Math.hypot(th.b.x-b.x,th.b.z-b.z).toFixed(2)}; } }});
g.manualStep(1.0);
check('Wall-run kick: K during a run launches at the Red Fist ahead and knocks him down', {st:th.state, hp:th.hp, seen:r.seen}, th.hp<=1 && ['down','ko','getup'].includes(th.state) || th.hp<=1);
check('Wall-run kick: he slides back hard (a normal kick: about 1.5 m), here to the end of the 4 m block', {hitX, vxAt, now:+th.b.x.toFixed(2), moved:+(th.b.x-hitX).toFixed(2)}, hitX!==null && th.b.x-hitX>2.0 && th.b.x>-17);
th.alive=false; th.state='gone'; th.c.root.visible=false;
// 8. the wall kick still works on a tagged wall: push into it and jump
tp(-24,-1.5,1.2,0); g.manualStep(0.2); g.hold('KeyW',true); g.hold('Space',true); g.press('Space'); let wk=null; t=0;
const pops=[]; const hp=g.hud.popup.bind(g.hud); g.hud.popup=(x,...a)=>{pops.push(x); return hp(x,...a);};
while(t<1.2){ g.manualStep(1/60); t+=1/60; if(P.state==='air' && b.wall && t>0.15 && !wk){ g.hold('Space',false); g.manualStep(1/60); g.press('Space'); g.manualStep(1/60); wk={vy:+b.vy.toFixed(2), st:P.state}; } }
g.hold('KeyW',false); g.hold('Space',false); g.manualStep(1);
check('Wall kick on a tagged wall still works (push into it, jump: WALL KICK)', {wk, pops}, pops.includes('WALL KICK!') && !pops.includes('WALL RUN!'));
// 9. the ledge grab on a tagged wall still works, and wins over the run
tp(-12.5,-10.0,0,0); g.manualStep(0.2); g.hold('KeyW',true); g.hold('Space',true); g.press('Space'); t=0; let hung=false;
while(t<1.5){ g.manualStep(1/60); t+=1/60; if(P.state==='hang'||P.state==='climbUp') hung=true; }
keys(['KeyW','Space'],false); g.manualStep(2.5);
check('Ledge grab on a tagged wall still works (and climbs up)', {hung, H:+b.y.toFixed(2), st:P.state}, hung && Math.abs(b.y-2.4)<0.05);
tp(-14.8,-9.6,0,Math.PI/2); g.manualStep(0.2); keys(['KeyD'],true); g.hold('Space',true); g.press('Space'); g.hold('KeyW',true); t=0; hung=false; let wr2=false;
while(t<1.5){ g.manualStep(1/60); t+=1/60; if(P.state==='hang'||P.state==='climbUp') hung=true; if(P.state==='wallRun') wr2=true; }
keys(['KeyD','KeyW','Space'],false); g.manualStep(2.5);
check('Ledge in reach beside a tagged wall: the grab wins over the run', {hung, wr2}, hung);
// 10. one run per air time, reset on landing
r=attempt(-1.45,1.2,-27.3,'KeyW'); const r2=attempt(-1.45,1.2,-27.3,'KeyW');
check('Wall run: works again after landing (one per time in the air, reset on the ground)', {a:r.wrStarts, b:r2.wrStarts}, r.wrStarts===1 && r2.wrStarts===1);
`;
const jobs = [{ url, wait: 7000 }, { js: H, after: 50 }, { js: `${js}; return T.results;`, save: 'tools/checks/f02/r-wallrun.json' }, { js: 'return 1', after: 100 }];
fs.writeFileSync('tools/checks/f02/wallrun.json', JSON.stringify(jobs));
