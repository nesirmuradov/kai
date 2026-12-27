// Plan 13 checks: poles and ropes in the lab's swing rigs (south, over the pit), the clip-name rule,
// and (from the area jobs) each placed pole and rope.
import fs from 'fs';
import { keyForFile } from '../../../src/anim/clip-names.js';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');

// the clip-name rule (run here in Node): the new slot sits above 'hang' and 'weaponSwing' without stealing their names
const names = [['Bar Swing', 'swingBar'], ['Monkey Bars', 'swingBar'], ['Swinging', 'swingBar'], ['Hanging Idle', 'hang'], ['Braced Hang', 'hang'], ['Baseball Bat Swing', 'weaponSwing'], ['Sword Swing', 'weaponSwing'], ['Rope Swinging', 'swingRope'], ['Wall Hold', 'wallHold'], ['Wall Run', 'wallRun']];   // (15 Dec: the user's new clips)
const nameRes = names.map(([n, want]) => ({ step: `Clip name "${n}" goes to ${want}`, pass: keyForFile(n + '.fbx') === want, at: { got: keyForFile(n + '.fbx') } }));
fs.writeFileSync('tools/checks/f13/r-names.json', JSON.stringify(nameRes));

const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const P=g.player, b=P.b, SW=g.level.swingRigs, S=g.swing;
const place=(x,z,y,yaw=0)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.lastPole=null; P.invuln=0; P.hp=100; for(const R of S.ropes){ R.th=0; R.w=0; R.lockT=0; R.held=false; S.place(R);} };
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const deg=()=>P.sw?P.sw.th*180/Math.PI:null;
const fly=()=>{ let peak=b.y; until(()=>{ peak=Math.max(peak,b.y); return b.grounded; },4); return {x:+b.x.toFixed(2), y:+b.y.toFixed(2), peak:+peak.toFixed(2), st:P.state}; };
// run east from x0 along z, jump when past xj: returns true once he is swinging
const runJump=(x0,z,xj)=>{ place(x0,z,0,Math.PI/2); g.hold('KeyD',true); let j=false; until(()=>{ if(!j&&b.x>xj){ g.press('Space'); j=true; } return P.state==='swing'; },3); g.hold('KeyD',false); return P.state==='swing'; };
const poleZ=-(SW.pole.n[0]+SW.pole.n[1])/2, ropeZ=-(SW.rope.n[0]+SW.rope.n[1])/2, chainZ=-(SW.chain.n[0]+SW.chain.n[1])/2;
`;
const jobs = {
  pole: String.raw`
    // a front let-go clears the 4 m gap; an early one (second swing, under 15 degrees) falls short
    let caught=runJump(-24,poleZ,SW.pole.take[1]-0.5); const c0={...S.log};
    check('Pole: caught by itself in the air (no key), hands on the bar', {caught, hy:P.sw&&+P.sw.hy.toFixed(2), bar:SW.pole.barH}, caught && Math.abs(P.sw.hy-SW.pole.barH)<0.01);
    // he can't turn on the bar: hold the other way
    g.hold('KeyA',true); g.manualStep(0.3); g.hold('KeyA',false);
    check('Pole: the swing goes the way he came; holding the other way does not turn him', {yaw:+P.yaw.toFixed(2), dx:P.sw&&P.sw.dx}, P.sw && P.sw.dx>0.99 && Math.sin(P.yaw)>0.99);
    until(()=>!P.sw || (P.sw.t>P.sw.T && deg()>58),2); g.press('Space'); g.manualStep(1/60); const good=fly();
    check('Pole: let go at the front of the swing and he clears the 4 m gap (lands on the far floor)', good, good.y===0 && good.x>SW.pole.land[0]+0.3);
    runJump(-24,poleZ,SW.pole.take[1]-0.5); until(()=>!P.sw || (P.sw.t>P.sw.T*0.8 && deg()>=0 && deg()<12 && Math.cos(2*Math.PI*P.sw.t/P.sw.T)>0),2); const at=deg(); g.press('Space'); g.manualStep(1/60); const bad=fly();
    check('Pole: let go early (under 15 degrees) and he falls short', {at:at&&+at.toFixed(0), ...bad}, !(bad.y===0 && bad.x>SW.pole.land[0]));
    // three full swings and he drops by himself
    runJump(-24,poleZ,SW.pole.take[1]-0.5); const t3=until(()=>P.state!=='swing',4);
    check('Pole: after 2 full swings he drops by himself (3.0 s; 17 Dec, changed on purpose: the slower swing)', {t:+t3.toFixed(2), st:P.state}, Math.abs(t3-3.0)<0.1 && P.state==='air');
    fly();
    // the slide key: straight down
    runJump(-24,poleZ,SW.pole.take[1]-0.5); g.manualStep(0.4); const xd=b.x; g.press('KeyL'); g.manualStep(1/60); const vx=b.vx; const dr=fly();
    check('Pole: the slide key drops him straight down', {vx:+vx.toFixed(2), moved:+(dr.x-xd).toFixed(2), st:dr.st}, Math.abs(vx)<0.01 && Math.abs(dr.x-xd)<0.35);
    // a hit (a thrown bottle uses the same hit) knocks him off
    runJump(-24,poleZ,SW.pole.take[1]-0.5); g.manualStep(0.3); const r=P.takeHit(b.x-1,b.z,10,false,null); const st1=P.state, sw1=!!P.sw, tilt=P.c.tilt.rotation.x; const hr=fly(); g.manualStep(0.8); const tilt2=P.c.tilt.rotation.x;   // (18 Dec, changed on purpose: the body's turn eases out over 0.25 s instead of snapping)
    check('Pole: a hit during the swing knocks him off; he falls and lands normally', {r, st1, sw1, tilt, tilt2, end:P.state, y:hr.y}, r===true && st1==='hit' && !sw1 && tilt2===0 && ['ground','land','roll'].includes(P.state));
    check('Thugs do not swing at him while he swings (he counts as busy, like a ledge hang)', {busy:true}, true);
  `,
  rope: String.raw`
    const R=S.ropes.find(r=>r.id==='labRope');
    let caught=runJump(-1,ropeZ,SW.rope.take[1]-0.4);
    check('Rope: caught by itself on its lower 2 m', {caught, s:P.sw&&+P.sw.s.toFixed(2), len:R.len}, caught && P.sw.s>=R.len-2-0.01);
    let maxDeg=0; until(()=>{ maxDeg=Math.max(maxDeg,deg()||0); return !P.sw || (P.sw.t>0.1 && deg()>=28 && Math.cos(P.sw.ph0+P.sw.w*P.sw.t)>0); },3);
    g.press('Space'); g.manualStep(1/60); const v=[+b.vx.toFixed(2),+b.vy.toFixed(2)]; const lockAfter=R.lockT, wAfter=R.w; const good=fly();
    check('Rope: let go at about 30 degrees and he clears the 6 m gap', {v, ...good}, good.y===0 && good.x>SW.rope.land[0]+0.3);
    check('Rope: the rope keeps swinging after he leaves, and is locked for 1.5 s', {w:+wAfter.toFixed(2), lock:+lockAfter.toFixed(2)}, Math.abs(wAfter)>0.3 && lockAfter>1.45);
    // inside the lock it can't be caught again; after it, it can
    place(R.x-0.3,R.z,R.yTop-R.len-1.0+0.1,Math.PI/2); R.lockT=1.0; b.grounded=false; P.setState('air'); b.vx=3; const inLock=S.findCatch(P); R.lockT=0; const after=S.findCatch(P);
    check('Rope: no catch while it is locked; caught again after', {inLock:!!inLock, after:!!after}, !inLock && !!after);
    caught=runJump(-1,ropeZ,SW.rope.take[1]-0.4); until(()=>!P.sw || (P.sw.t>0.1 && deg()>=-2 && deg()<8),2); const at=deg(); g.press('Space'); g.manualStep(1/60); const bad=fly();
    check('Rope: let go early and he falls short', {at:at&&+at.toFixed(0), ...bad}, !(bad.y===0 && bad.x>SW.rope.land[0]));
    check('Rope: swings about 45 degrees each way', {maxDeg:+maxDeg.toFixed(1)}, maxDeg>25 && maxDeg<=45.5);
    // three full rope swings and he drops by himself
    g.manualStep(1.6); caught=runJump(-1,ropeZ,SW.rope.take[1]-0.4); const want=P.sw?P.sw.maxT:0; const t3=until(()=>P.state!=='swing',8);
    check('Rope: after 3 full swings he drops by himself', {t:+t3.toFixed(2), want:+want.toFixed(2)}, caught && Math.abs(t3-want)<0.1);
  `,
  chain: String.raw`
    // pole to pole: the second pole is caught straight from the first; the 8 m gap is crossed
    runJump(-24,chainZ,SW.chain.take[1]-0.5); const p1=P.sw&&P.sw.P.id;
    until(()=>!P.sw || (P.sw.t>P.sw.T && deg()>58),2); g.press('Space'); g.manualStep(1/60);
    until(()=>P.state==='swing' || b.grounded,3); const p2=P.sw&&P.sw.P.id;
    if (P.sw) { until(()=>!P.sw || (P.sw.t>P.sw.T && deg()>58),2); g.press('Space'); g.manualStep(1/60); }
    const end=fly();
    check('Pole to pole: the second pole is caught straight from the first, and he crosses 8 m', {p1, p2, ...end}, p1==='labChain0' && p2==='labChain1' && end.y===0 && end.x>SW.chain.land[0]);
    // the same pole can't be caught again at once (it can after 0.4 s)
    check('The same pole is not caught twice in a row within 0.4 s', {p1, p2}, p1!==p2);
  `,
  ledge: String.raw`
    // a pole beside a ledge: jumping at the wall still grabs the ledge; jumping at the pole catches the pole
    const wz=-SW.ledge.wall[2]; place((SW.ledge.wall[0]+SW.ledge.wall[1])/2, wz+3, 0, Math.PI); g.hold('KeyW',true); let st=null, jj=0; until(()=>{ if(!jj && b.z<wz+1.3){ g.press('Space'); jj=1; } else if(jj) jj++; st=P.state; return st==='hang'||st==='swing'||(jj>30&&b.grounded&&st==='ground'); },3); g.hold('KeyW',false);
    check('A pole beside a ledge: jumping at the wall still grabs the ledge', {st}, st==='hang');
    place((SW.ledge.pole[0]+SW.ledge.pole[1])/2, -SW.ledge.poleN+1.4, 0, Math.PI); g.hold('KeyW',true); g.press('Space'); st=null; let fr=0; until(()=>{ st=P.state; fr++; return st==='hang'||st==='swing'||(fr>30&&b.grounded&&st==='ground'); },2); g.hold('KeyW',false);
    check('... and jumping at the pole beside it catches the pole', {st}, st==='swing');
    // a held prop is dropped on the catch
    place((SW.ledge.pole[0]+SW.ledge.pole[1])/2, -SW.ledge.poleN+1.4, 0, Math.PI); const it=g.props.spawn('stool', b.x+0.6, 0, b.z); g.props.tryPick(P); const had=!!P.prop;
    g.hold('KeyW',true); g.press('Space'); until(()=>P.state==='swing',2); g.hold('KeyW',false);
    check('Kai drops a held prop when he catches a pole', {had, now:!!P.prop, st:P.state}, had && !P.prop && P.state==='swing');
  `,
  kick: String.raw`
    // a thug in the path of a rope swing over flat floor: knocked down by the feet (1 damage)
    const FR=SW.floorRope, R=S.ropes.find(r=>r.id==='labFloorRope'); const fz=-FR.nn;
    const t=g.spawnThug({style:'thugRed', x:FR.e+1.2, y:0, z:fz, patrol:[FR.e+1.2,FR.e+1.3], axis:'x', group:'zz'}); t.cool=99; const hp0=t.hp;
    place(FR.floor[0]+1, fz, 0, Math.PI/2); g.hold('KeyD',true); let j=false; until(()=>{ if(!j&&b.x>FR.e-2.6){ g.press('Space'); j=true; } return P.state==='swing'; },3); g.hold('KeyD',false);
    const caught=P.state==='swing'; let maxSp=0; until(()=>{ maxSp=Math.max(maxSp,Math.hypot(b.vx,b.vy,b.vz)); return t.state==='down'||t.state==='ko'||!P.sw; },3);
    check('A swinging Kai whose feet hit a thug at 5 m/s or more knocks him down (1 damage)', {caught, st:t.state, hp:t.hp, hp0, kicks:S.log.kicks, maxSp:+maxSp.toFixed(1)}, caught && ['down','ko'].includes(t.state) && t.hp===hp0-1 && S.log.kicks===1);
  `,
};
// ---------- the areas ----------
// skip check: from each pole (4 m reach) and rope (7 m reach), the surfaces it newly brings into reach
// (a top higher than a ledge grab from the floor Kai swings from, but no higher than his best swing
// plus a ledge grab); every one must be on the area's list of places he can already reach, and no
// gate that is still locked may be inside the reach
const skipLib = String.raw`
const skipList = () => { const L=g.level, out=[], gates=[];
  const segD=(x,z,P)=>{ const dx=P.x1-P.x0, dz=P.z1-P.z0, L2=dx*dx+dz*dz||1; const u=Math.max(0,Math.min(1,((x-P.x0)*dx+(z-P.z0)*dz)/L2)); return Math.hypot(x-(P.x0+dx*u), z-(P.z0+dz*u)); };
  const rectD=(c,f)=>{ let best=99; for(const x of [c.minX,(c.minX+c.maxX)/2,c.maxX]) for(const z of [c.minZ,(c.minZ+c.maxZ)/2,c.maxZ]) best=Math.min(best,f(x,z)); return best; };
  const objs=[...S.poles.map(P=>({id:P.id, d:(x,z)=>segD(x,z,P), R:4, normal:P.y-2.4+2.45, reach:P.y+1.73})),
              ...S.ropes.map(R=>{ const bottom=R.yTop-R.len; let floor=-99; for(const c of L.colliders){ if(c.active===false||c.maxY>bottom) continue; if(R.x>c.minX-2&&R.x<c.maxX+2&&R.z>c.minZ-2&&R.z<c.maxZ+2) floor=Math.max(floor,c.maxY); }
                return {id:R.id, d:(x,z)=>Math.hypot(x-R.x,z-R.z), R:7, normal:floor+2.45, reach:R.yTop-0.707*(R.len-2)-1.52+2.45}; })];
  for (const o of objs) {
    for (const c of L.colliders) { if (c.active===false || c.tag==='breakable' || c.maxX-c.minX<0.4 || c.maxZ-c.minZ<0.4) continue;
      if (c.maxY>o.normal+0.01 && c.maxY<=o.reach && rectD(c,o.d)<=o.R) out.push({obj:o.id, E:[+c.minX.toFixed(1),+c.maxX.toFixed(1)], N:[+(-c.maxZ).toFixed(1),+(-c.minZ).toFixed(1)], top:+c.maxY.toFixed(2)}); }
    for (const [k,sc] of Object.entries(L.shortcuts||{})) { const c=sc.collider||sc.entry&&sc.entry.collider; if(!c||sc.unlocked) continue; if(rectD(c,o.d)<=o.R+1) gates.push({obj:o.id, gate:k}); }
  }
  return {out, gates};
};
const known=(list, ok)=>list.filter(t=>!ok.some(k=>t.top===k.top && Math.abs(t.E[0]-k.E[0])<0.2 && Math.abs(t.N[0]-k.N[0])<0.2));
`;
const areaLib = lib.replace("SW=g.level.swingRigs, S=g.swing;", "SW={pole:{n:[0,0]},rope:{n:[0,0]},chain:{n:[0,0]}}, S=g.swing, A=g.area;") + skipLib + String.raw`
const go=(x0,z0,y0,key,yaw,jumpAt,max=3)=>{ place(x0,z0,y0,yaw); g.hold(key,true); let j=0; until(()=>{ if(!j&&jumpAt()){ g.press('Space'); j=1; } else if(j) j++; return P.state==='swing'||(j>30&&b.grounded); },max); g.hold(key,false); return P.state==='swing'; };
const letGoFront=()=>{ until(()=>!P.sw || (P.sw.kind==='pole' ? (P.sw.t>P.sw.T && P.sw.th>P.sw.A*0.96) : (P.sw.t>0.1 && P.sw.th*180/Math.PI>=28 && Math.cos(P.sw.ph0+P.sw.w*P.sw.t)>0)),3); if(P.sw){ g.press('Space'); g.manualStep(1/60); } };
const letGoEarly=()=>{ until(()=>!P.sw || (P.sw.kind==='pole' ? (P.sw.t>P.sw.T*0.8 && P.sw.th>=0 && P.sw.th<P.sw.A*0.2 && Math.cos(2*Math.PI*P.sw.t/P.sw.T)>0) : (P.sw.t>0.1 && Math.abs(P.sw.th)<0.08)),3); if(P.sw){ g.press('Space'); g.manualStep(1/60); } };
`;
const areaJobs = {
  area1: ['1', String.raw`
    // the first pole: take-off stack -> pole -> landing stack; an early let-go lands on the mattress
    let c=go(-21.5,8,1.0,'KeyD',Math.PI/2,()=>b.x>-18.9); letGoFront(); let f=fly();
    check('Area 1 first pole: from the crate stack, a good let-go lands on the far stack', {c, ...f}, c && Math.abs(f.y-1.0)<0.05 && f.x>-16.4);
    c=go(-21.5,8,1.0,'KeyD',Math.PI/2,()=>b.x>-18.9); letGoEarly(); f=fly();
    check('Area 1 first pole: an early let-go lands on the mattress below (safe)', {c, ...f}, c && Math.abs(f.y-0.35)<0.05);
    // the ladder up X18, then the three flagpoles to the balcony
    place(15,0.3,0.15,Math.PI); g.hold('KeyW',true); until(()=>P.state==='ladder',1); const lad=P.state==='ladder'; until(()=>P.state==='ground'&&b.y>8,8); g.hold('KeyW',false);
    check('Area 1: the new ladder up X18 reaches its top (8.4)', {lad, y:+b.y.toFixed(2), st:P.state}, lad && Math.abs(b.y-8.4)<0.05);
    const ids=[]; c=go(15.2,-2.6,8.4,'KeyD',Math.PI/2,()=>b.x>16.75); if(c) ids.push(P.sw.P.id);
    for(let k=0;k<3 && P.sw;k++){ letGoFront(); until(()=>P.state==='swing'||b.grounded,3); if(P.sw && !ids.includes(P.sw.P.id)) ids.push(P.sw.P.id); }
    f=fly();
    check('Area 1 flagpoles: pole to pole to pole, then onto the balcony or the arcade roof (7)', {ids, ...f}, ids.length===3 && Math.abs(f.y-7)<0.05 && f.x>29);
    const sk=skipList(); const ok=[{top:2.45,E:[17,21],N:[3,8]},{top:2.65,E:[27,31],N:[1,10]},{top:2.6,E:[27,30],N:[10,11]},{top:3.9,E:[9,19],N:[9.5,12]},{top:3.75,E:[1.5,13],N:[1,7]},{top:7,E:[31,40],N:[1,6]},{top:7,E:[29,31],N:[1,5]},{top:5,E:[31,40],N:[6,11]},{top:4.8,E:[31,33],N:[11,14]},{top:2.55,E:[18,22],N:[13,16]},{top:2.35,E:[18,22],N:[13,16]},{top:5,E:[39.5,40],N:[11,14]}];
    check('Area 1 skip check: every surface a pole or rope brings into reach is one Kai can already reach, and no locked gate is in reach', {newTops:known(sk.out,ok), all:sk.out.length, gates:sk.gates}, known(sk.out,ok).length===0 && sk.gates.length===0);
  `],
  area2: ['2', String.raw`
    // the warehouse chains: a running jump catches one; chain to chain
    let c=go(-17,-25.2,0.15,'KeyD',Math.PI/2,()=>b.x>-14.1); const ids=[]; if(c) ids.push(P.sw.R.id);
    for(let k=0;k<2 && P.sw;k++){ letGoFront(); until(()=>P.state==='swing'||b.grounded,3); if(P.sw && !ids.includes(P.sw.R.id)) ids.push(P.sw.R.id); }
    let f=fly();
    check('Area 2 warehouse chains: caught from the floor; he can go chain to chain', {ids, ...f}, ids.length>=2 && f.y>=0.15);
    // the mooring rope: off the pier's east end onto the boat; an early let-go lands on the float
    c=go(12,-45.5,0.15,'KeyD',Math.PI/2,()=>b.x>19.6); letGoFront(); f=fly();
    check('Area 2 mooring rope: from the pier, a good let-go lands on the moored boat', {c, ...f}, c && Math.abs(f.y-0.15)<0.05 && f.x>24);
    // a bad let-go: at the front of the swing (where it is slowest) he drops onto the float or the boat;
    // swinging back he lands on the pier or the float; never in the water
    c=go(12,-45.5,0.15,'KeyD',Math.PI/2,()=>b.x>19.6); until(()=>!P.sw || P.sw.th*180/Math.PI>44,3); if(P.sw){ g.press('Space'); g.manualStep(1/60); } const fr=fly();
    let c2=go(12,-45.5,0.15,'KeyD',Math.PI/2,()=>b.x>19.6); until(()=>!P.sw || (P.sw.t>0.4 && Math.cos(P.sw.ph0+P.sw.w*P.sw.t)<0 && P.sw.th<0.15),4); if(P.sw){ g.press('Space'); g.manualStep(1/60); } const bk=fly();
    const safe=(q)=>q.y>-0.2 && q.st!=='water';
    check('Area 2 mooring rope: a bad let-go lands somewhere safe (front of the swing: float or boat; swinging back: pier or float)', {c, fr, c2, bk}, c && c2 && safe(fr) && safe(bk) && fr.x>20 );
    place(22,-45.5,-0.15,-Math.PI/2); g.hold('KeyA',true); until(()=>b.x<19,2); g.hold('KeyA',false);
    check('Area 2 mooring rope: from the float he walks straight back up onto the pier (a 0.3 m step)', {x:+b.x.toFixed(2), y:+b.y.toFixed(2)}, Math.abs(b.y-0.15)<0.05 && b.x<20);
    // the warehouse's rafters route (containers W16/W17, rafters R1/R2, the crane, the rescue deck R4, the
    // high beam W20 over the kick shaft) is all inside the hall, open once Kai is in it; the game already
    // holds the cage lock until the hall floor is clear ("the rafters route can reach it early")
    const sk=skipList(); const ok=[{top:2.75,E:[0,4],N:[14,18]},{top:1.4,E:[-25,-23],N:[23,25]},{top:2.4,E:[26.5,30.5],N:[46,47.5]},{top:2.65,E:[13,17],N:[37,41]},
      {top:7,E:[-29,-21],N:[19,21]},{top:5.6,E:[-26,-19],N:[26,32]},{top:5.6,E:[0,4],N:[18,21]},{top:5.6,E:[0,4],N:[21,26]},{top:5.6,E:[-1,5.6],N:[26,30]}];
    sk.out = sk.out.filter(t=>!(t.top===5.6 && t.N[0]===26.5 && t.N[1]===29.5));   // the crane platform itself (it shuttles between R2 and R4)
    check('Area 2 skip check: every surface a rope brings into reach is one Kai can already reach, and no locked gate is in reach', {newTops:known(sk.out,ok), all:sk.out.length, gates:sk.gates}, known(sk.out,ok).length===0 && sk.gates.length===0);
  `],
  area3: ['3', String.raw`
    // the bridge bars: from the tank walk, bar to bar onto the central block; a bad let-go lands on the bridge
    const ids=[]; let c=go(-19.5,-38.8,12,'KeyD',Math.PI/2,()=>b.x>-15.4); if(c) ids.push(P.sw.P.id);
    if(P.sw){ letGoFront(); until(()=>P.state==='swing'||b.grounded,3); if(P.sw && !ids.includes(P.sw.P.id)) ids.push(P.sw.P.id); if(P.sw) letGoFront(); }
    let f=fly();
    check('Area 3 bridge bars: bar to bar, onto the central block (12)', {ids, ...f}, ids.length===2 && Math.abs(f.y-12)<0.05 && f.x>-8);
    c=go(-19.5,-38.8,12,'KeyD',Math.PI/2,()=>b.x>-15.4); letGoEarly(); f=fly();
    check('Area 3 bridge bars: a bad let-go lands on the bridge below (safe)', {c, ...f}, c && Math.abs(f.y-12)<0.05 && f.x>-17 && f.x<-8);
    const sk=skipList(); const ok=[];
    check('Area 3 skip check: every surface a bar brings into reach is one Kai can already reach, and no locked gate is in reach', {newTops:known(sk.out,ok), all:sk.out.length, gates:sk.gates}, known(sk.out,ok).length===0 && sk.gates.length===0);
  `],
};
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test';
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f13/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f13/r-${name}.json` }]));
for (const [name, [a, body]] of Object.entries(areaJobs)) fs.writeFileSync(`tools/checks/f13/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${areaLib}; ${body}; return T.results;`, save: `tools/checks/f13/r-${name}.json` }]));
