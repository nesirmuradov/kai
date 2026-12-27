// Plan 16 checks: the bamboo scaffold (chained planks) in the lab and the Area 3 run.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const P=g.player, b=P.b, D=g.dyn;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const stand=(x,z,y,yaw)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.invuln=0; P.hp=100; };
// run the scaffold west: slide at the bar, jump the gap, jump off the end (key: 'KeyA' west); stop for 'stopFor' s at x=stopAt
const runIt=(S, o={})=>{ const bar=S.bars[0], barX=bar?(bar.minX+bar.maxX)/2:null; const gapI=S.bays.indexOf(null), gapX0=S.xStart+S.dir*2*gapI; let slid=false, jumped=false, endJ=false, stopped=0, minGap=99, t=0, caught=false;
  const ch=D.chains[S.id]; g.hold('KeyA',true);
  while(t<9){ const x=b.x;
    if(o.stopAt!==undefined && !stopped && x<o.stopAt){ g.hold('KeyA',false); stopped=1; }
    if(stopped===1){ if((stopped_t=(typeof stopped_t==='number'?stopped_t:0)+1/60)>=o.stopFor){ g.hold('KeyA',true); stopped=2; } }
    if(barX!==null && !slid && x<barX+1.0 && x>barX){ g.press('KeyL'); slid=true; }
    if(!jumped && x<gapX0+0.6){ g.press('Space'); g.hold('Space',true); jumped=true; }
    if(jumped && x<gapX0-2.5) g.hold('Space',false);
    if(!endJ && o.corner && x<S.xEnd+2.3){ g.hold('KeyS',true); if(x<S.xEnd+1.6) g.hold('KeyA',false); if(-b.z<25.6){ endJ=true; } }
    else if(!endJ && !o.corner && x<S.xEnd+0.6){ endJ=true; g.press('Space'); g.hold('Space',true); }
    g.manualStep(1/60); t+=1/60; if(o.look && Math.round(t*60)%3===0) o.look(); if(o.trace && Math.round(t*60)%12===0) o.trace.push([+t.toFixed(2),+b.x.toFixed(2),+(-b.z).toFixed(2),+b.y.toFixed(2),P.state,ch.started?+((b.x-S.xStart)*S.dir-ch.front).toFixed(2):null]);
    if(ch.started && P.state!=='air' && b.y>S.y-0.2) minGap=Math.min(minGap,(b.x-S.xStart)*S.dir-ch.front);
    if(b.y<S.y-1){ caught=true; break; }
    if(endJ && b.grounded && P.t>0.1) break; }
  ['KeyA','KeyS','Space'].forEach(k=>g.hold(k,false)); stopped_t=undefined;
  return {caught, x:+b.x.toFixed(2), y:+b.y.toFixed(2), gap:ch.front!==undefined?+((b.x-S.xStart)*S.dir-ch.front).toFixed(2):null, minGap:+minGap.toFixed(2), st:P.state}; };
var stopped_t;
`;
const camLib = String.raw`
const THREE = await import('three');
const L=g.level, scene=P.c.root.parent, rc=new THREE.Raycaster(); const hidden=[]; let frames=0;
const solid=()=>{ const roots=new Set([P.c.root, ...g.thugs.map(t=>t.c.root)]); const out=[];
  scene.traverse(o=>{ if(!o.isMesh) return; for(let x=o;x;x=x.parent){ if(roots.has(x)||!x.visible) return; } const m=Array.isArray(o.material)?o.material[0]:o.material; if(m&&(m.transparent||m.opacity<1)) return; if(L.W&&L.W.mats&&L.W.mats.fence&&m===L.W.mats.fence.material) return; out.push(o); }); return out; };
const look=()=>{ const cam=g.cam.cam; cam.updateMatrixWorld(); scene.updateMatrixWorld(true); const ms=solid(), cp=cam.position.clone(), by=[];
  for (const [dy,dx] of [[1.5,0],[0.95,0],[0.3,0],[1.0,-0.28],[1.0,0.28]]) { const to=new THREE.Vector3(b.x+dx,b.y+dy,b.z), d=to.clone().sub(cp), len=d.length(); rc.set(cp,d.normalize()); rc.near=0.05; rc.far=len-0.35; const h=rc.intersectObjects(ms,false)[0]; by.push(h?[h.point.x.toFixed(1),(-h.point.z).toFixed(1),h.point.y.toFixed(1)].join(','):null); }
  frames++; if(by.every(Boolean)) hidden.push({E:+b.x.toFixed(2),N:+(-b.z).toFixed(2),H:+b.y.toFixed(2),by:by[1]}); };
`;
const jobs = {
  lab: ['lab', String.raw`
    const S=g.level.swingRigs.scaffold, ch=D.chains.labScaffold;
    check('Lab: a 24 m scaffold of 2 m bays, a cross-bar, a missing bay and a bucket, chained', {bays:S.bays.length, bars:S.bars.length, gaps:S.bays.filter(x=>!x).length, buckets:S.buckets.length, chain:ch.planks.length}, S.bays.length===12 && S.bars.length===1 && S.bays.filter(x=>!x).length===1 && S.buckets.length===1 && ch.planks.length===11);
    // standing on the first bay short of its 1 m mark: nothing falls
    stand(S.xStart-0.5, -(-53.55), 3, -Math.PI/2); b.z=53.55; g.manualStep(2);
    check('Standing on the first bay before its 1 m mark: nothing falls', {started:ch.started, fallen:ch.planks.filter(k=>k.state!=='idle').length}, !ch.started && ch.planks.every(k=>k.state==='idle'));
    // a clean run: the collapse about 2 m behind at the end
    stand(27.6,53.55,3,-Math.PI/2); P.invuln=1e9; const r=runIt(S);
    check('Running without stopping reaches the end block with the collapse 1.5 to 3.5 m behind', r, !r.caught && Math.abs(r.y-3)<0.05 && r.x<0.3 && r.gap>1.5 && r.gap<3.5);
    const bk=g.breakables.list.find(s=>s.scaffoldBay); check('The bucket breaks as he runs through it (or with its bay)', {broken:bk&&bk.broken}, bk && bk.broken);
    // the whole chain comes back together 6 s after its last bay falls
    until(()=>ch.done>=0,4); const t6=until(()=>!ch.started,8);
    check('The whole chain comes back together 6 s after the last bay falls', {t:+t6.toFixed(2), idle:ch.planks.every(k=>k.state==='idle')}, Math.abs(t6-6)<0.2 && ch.planks.every(k=>k.state==='idle'));
    // stopping for 1 s: caught; he lands on a mattress or the floor below, unhurt, and can retry
    stand(27.6,53.55,3,-Math.PI/2); P.invuln=0; const s=runIt(S,{stopAt:22, stopFor:1}); until(()=>b.grounded,3); g.manualStep(0.3);
    check('Stopping for 1 s gets him caught: he drops to the mattresses / floor below, unhurt', {...s, land:+b.y.toFixed(2), on:b.ground&&(b.ground.bounceKind||b.ground.tag), hp:P.hp}, s.caught && b.y<0.7 && P.hp===100);
    // a retry (back to a checkpoint) brings the scaffold back at once
    P.respawn('RETRY'); g.manualStep(0.1);
    check('A retry brings the scaffold back at once', {started:ch.started, idle:ch.planks.every(k=>k.state==='idle')}, !ch.started && ch.planks.every(k=>k.state==='idle'));
    // a bay doesn't come back while he is inside its space
    stand(27.6,53.55,3,-Math.PI/2); g.hold('KeyA',true); until(()=>ch.started,2); g.hold('KeyA',false); until(()=>b.y<1,4); until(()=>ch.done>=0,6);
    const k0=ch.planks[1]; Object.assign(b,{x:(k0.collider.minX+k0.collider.maxX)/2, y:k0.collider.minY-0.5, z:(k0.collider.minZ+k0.collider.maxZ)/2, vx:0,vy:0,vz:0}); const keepY=b.y; let held=true; for(let i=0;i<7*60;i++){ b.y=keepY; b.vy=0; g.manualStep(1/60); if(k0.state==='idle') { held=false; break; } }
    Object.assign(b,{x:27.6,y:0,z:56}); const back=until(()=>ch.planks.every(k=>k.state==='idle'),2);
    check('A bay does not come back while he is inside its space (then the chain does)', {held, idleAfter:ch.planks.every(k=>k.state==='idle')}, held && ch.planks.every(k=>k.state==='idle'));
    // a thug knocked onto the scaffold falls with the bays
    P.respawn('RETRY'); g.manualStep(0.1); const k2=ch.planks[3], tz=(k2.collider.minZ+k2.collider.maxZ)/2;
    const t=g.spawnThug({style:'thugRed', x:(k2.collider.minX+k2.collider.maxX)/2, y:3, z:tz, patrol:[0,0.1], axis:'x', group:'zz'}); t.cool=99; t.setState('down'); const ty=t.b.y;
    stand(27.6,53.55,3,-Math.PI/2); P.invuln=1e9; g.hold('KeyA',true); until(()=>ch.started,2); g.hold('KeyA',false); Object.assign(b,{x:27.6,y:3,z:53.55}); until(()=>k2.state==='fallen',4); g.manualStep(1.2);
    check('A thug knocked onto the scaffold falls with the bays', {from:ty, now:+t.b.y.toFixed(2)}, t.b.y<1);
    // the vertex budget: bays, bars, poles and rails at 24 a box
    const boxes=S.bays.filter(Boolean).length+S.bars.length+(S.bays.length+1)*2+3;
    check('The scaffold stays under 1,500 vertices (boxes x 24)', {boxes, verts:boxes*24}, boxes*24<=1500);
  `],
  area3: ['3', String.raw`
    const S=D.scaffolds.find(s=>s.id==='bambooRun'), ch=D.chains.bambooRun;
    check('Area 3: the bamboo run is on the central block\'s south face, 26 m from the scaffold roof (E6) west', {bays:S.bays.length, x0:S.xStart, x1:S.xEnd, y:S.y}, S.bays.length===13 && S.xStart===12 && S.xEnd===-14 && S.y===6.8);
    stand(14,-28.45,6.8,-Math.PI/2); b.z=-(-28.45); b.z=28.45*-1; P.invuln=1e9; b.z=-28.45;
    const tr=[]; g.cam.snap(b.x,b.y,b.z); const r=runIt(S,{corner:true, trace:tr, look}); r.trace=tr;
    delete r.trace;
    check('Area 3: a clean run west, round the corner bay and up onto the hotel roof (7) with the collapse behind', r, !r.caught && Math.abs(r.y-7)<0.05 && -b.z<26);
    check('Area 3: the camera sees Kai on every frame of the run ('+frames+' frames)', {n:hidden.length, at:hidden.slice(0,5)}, hidden.length===0 && frames>60);
    // stopping: caught, he lands on the annexe roof (3) or a mattress on it: a safe floor, not a fall zone
    P.respawn('RETRY'); g.manualStep(0.1); stand(14,-28.45,6.8,-Math.PI/2); P.invuln=0; const s=runIt(S,{stopAt:7, stopFor:1}); until(()=>b.grounded,3); g.manualStep(0.5);
    check('Area 3: stopping gets him caught; he lands on the annexe roof or its mattresses, unhurt, with no restart', {...s, land:+b.y.toFixed(2), x:+b.x.toFixed(2), hp:P.hp, takes:g.takes}, s.caught && b.y>=2.95 && b.y<3.7 && P.hp===100);
    // and climbs back up to E6 by the ladder
    Object.assign(b,{x:11.4,y:3,z:-26.5,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=Math.PI/2; g.hold('KeyD',true); until(()=>P.state==='ladder',1.5); const lad=P.state==='ladder'; g.hold('KeyD',false); g.hold('KeyW',true); until(()=>P.state==='ground'&&b.y>6.5,6); g.hold('KeyW',false);
    check('Area 3: the ladder up E6\'s west face takes him back to the start', {lad, y:+b.y.toFixed(2)}, lad && Math.abs(b.y-6.8)<0.05);
  `],
};
for (const [name, [a, body]] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f16/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${name==='area3'?camLib:''}; ${body}; return T.results;`, save: `tools/checks/f16/r-${name}.json` }]));
