// Plan 18 checks in the lab: pushed without passing through, never crushed (slide out, or the mover
// waits), hurt by the tricycle after its bell, carried by a belt (and a thug too), thugs and movers.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const js = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, D=g.dyn, MV=g.level.movers;
const place=(x,z,y=0)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.invuln=0; };
const inside=(c)=>{ const cx=Math.max(c.minX,Math.min(b.x,c.maxX)), cz=Math.max(c.minZ,Math.min(b.z,c.maxZ)); return (b.x-cx)**2+(b.z-cz)**2 < (b.r-0.03)**2 && b.y < c.maxY-0.05; };
// 1. the pusher meets Kai standing in its lane: he is pushed along, never inside it
const pu=MV.pusher; D.resetPlatform(pu); place(22.0,13.6); let maxIn=false, x0=b.x, t=0;
while(t<4.5){ g.manualStep(1/60); t+=1/60; if(inside(pu.collider)) maxIn=true; }
check('Pusher: Kai standing in its lane is pushed along, never inside it', {moved:+(b.x-x0).toFixed(2), wasInside:maxIn, pushes:D.log.pushes}, !maxIn && b.x-x0>1.5 && D.log.pushes>0);
// 2. against the short end wall: slid out sideways, no damage
D.resetPlatform(pu); place(27.66,13.6); P.hp=100; const cs0=D.log.crushSaves; t=0; let inWall=false;
while(t<6){ g.manualStep(1/60); t+=1/60; if(inside(pu.collider)) inWall=true; }
check('No crush: pinned against a wall, Kai is slid out sideways (no damage)', {crushSaves:D.log.crushSaves-cs0, hp:P.hp, wasInside:inWall, z:+b.z.toFixed(2)}, D.log.crushSaves>cs0 && P.hp===100 && !inWall && Math.abs(b.z-13.6)>0.4);
// 3. in the dead-end corridor there is nowhere to slide: the mover waits until he moves
const co=MV.corridor; D.resetPlatform(co); place(29.05,26.5); const w0=D.log.waits; t=0; let coIn=false;
while(t<7){ g.manualStep(1/60); t+=1/60; if(inside(co.collider)) coIn=true; }
const waited=D.log.waits-w0, stopAt=+co.collider.maxX.toFixed(2);
place(24,20); g.manualStep(0.5); const after=co.collider.maxX;
check('No crush: with nowhere to slide, the mover waits (and Kai is never inside it, no damage)', {waited, stopAt, wasInside:coIn, hp:P.hp}, waited>10 && !coIn && P.hp===100 && stopAt<28.89);
check('No crush: once Kai moves away, the mover carries on', {after:+after.toFixed(2), before:stopAt}, after!==stopAt);
// 4. the tricycle: a bell first, then a hit on contact (10 damage, thrown aside)
const tr=MV.trike; D.resetPlatform(tr); place(23.5,18.45); P.hp=100; const bell0=D.log.bells, h0=D.log.hurts; let bellAt=null, hitAt=null, zAt=b.z; t=0;
while(t<6){ g.manualStep(1/60); t+=1/60; if(bellAt===null && D.log.bells>bell0) bellAt=t; if(hitAt===null && D.log.hurts>h0){ hitAt=t; } }
check('Tricycle: rings its bell before it leaves', {bellAt, hitAt}, bellAt!==null && hitAt!==null && bellAt<hitAt-1);
check('Tricycle: hits Kai on contact at 4 m/s (10 damage) and throws him aside', {hp:P.hp, dz:+(b.z-zAt).toFixed(2)}, P.hp===90 && Math.abs(b.z-zAt)>0.5);
// 5. the belt: standing still is carried at 2 m/s; running with it is fast, against it slow
place(19,22.75,0.3); g.manualStep(0.1); const bx0=b.x; g.manualStep(2);
check('Belt: standing on it, Kai is carried at 2 m/s', {moved:+(b.x-bx0).toFixed(2)}, Math.abs((b.x-bx0)-4)<0.25);
place(19,22.75,0.3); g.manualStep(0.1); g.hold('KeyD',true); g.manualStep(0.6); let x1=b.x; g.manualStep(1); const withV=b.x-x1; g.hold('KeyD',false);
place(27,22.75,0.3); g.manualStep(0.1); g.hold('KeyA',true); g.manualStep(0.6); x1=b.x; g.manualStep(1); const againstV=x1-b.x; g.hold('KeyA',false); g.manualStep(0.3);
check('Belt: running with it is faster (7 m/s), against it slower (3 m/s)', {withV:+withV.toFixed(2), againstV:+againstV.toFixed(2)}, withV>6.5 && againstV<3.5);
// 6. a thug on the belt is carried too
const th=g.spawnThug({style:'thugRed',x:20,y:0.3,z:22.75,patrol:[19,40],axis:'x',group:'test'}); th.cool=99; place(10,30); g.manualStep(0.2); const tx0=th.b.x; g.manualStep(1.5);
check('Belt: a thug standing on it is carried too (walking 1 m/s plus the belt 2 m/s)', {moved:+(th.b.x-tx0).toFixed(2)}, th.b.x-tx0>3.8);
th.alive=false; th.state='gone'; th.c.root.visible=false;
// 7. the tricycle knocks a thug down (2 damage)
D.resetPlatform(tr); const t2=g.spawnThug({style:'thugRed',x:23.5,y:0,z:18.45,patrol:[23.4,23.6],axis:'x',group:'test'}); t2.cool=99; const thp=t2.hp; t=0; let downSeen=false;
while(t<6){ g.manualStep(1/60); t+=1/60; if(t2.state==='down'||t2.state==='ko') downSeen=true; }
check('Tricycle: knocks a thug down (2 damage)', {hp:t2.hp, from:thp, downSeen}, downSeen && thp-t2.hp===2);
t2.alive=false; t2.state='gone'; t2.c.root.visible=false;
`;
const jobs = [{ url: 'http://localhost:5310/kai-stunts/index.html?area=lab&test', wait: 7000 }, { js: H, after: 50 }, { js: `${js}; return T.results;`, save: 'tools/checks/f18/r-lab.json' }];
fs.writeFileSync('tools/checks/f18/job-lab.json', JSON.stringify(jobs));
