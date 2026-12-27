// Plan 12 checks: the bouncers in the lab (heights, jump bonus, guard cancel, flip, fold, soft mattress, the
// car alarm and its lure, the dumpster lid and bag, a thug bouncing once, not breakable) and each placed
// bouncer in the areas (its launch, and the skip check: what its height brings into reach).
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const P=g.player, b=P.b, BS=g.bouncers;
const drop=(x,z,y)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:false}); P.setState('air'); P.invuln=1e9; P.peakFall=0; P.lastBounce=null; };
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
// drop onto it, and measure the peak of the launch above its top
const launch=(r,from=1)=>{ drop(r.x, r.z, r.top+from); until(()=>P.lastBounce && b.vy>0,3); const lb=P.lastBounce; let peak=b.y; until(()=>{ peak=Math.max(peak,b.y); return b.vy<0; },3); return {lb, peak:+(peak-r.top).toFixed(3), anim:P.airAnim}; };
const settle=()=>{ g.hold('KeyQ',true); until(()=>b.grounded && P.state!=='air',4); g.hold('KeyQ',false); g.manualStep(0.2); };
`;
const skipLib = String.raw`
const skip=(ok)=>{ const L=g.level, out=[], gates=[];
  for (const r of BS.list) { const v=r.col.bounceSpeed||12, reach=r.top+(1.1*v)*(1.1*v)/50+2.45, normal=r.y+2.45, R=5.5;
    const d=(c)=>{ const dx=Math.max(c.minX-r.x,0,r.x-c.maxX), dz=Math.max(c.minZ-r.z,0,r.z-c.maxZ); return Math.hypot(dx,dz); };
    for (const c of L.colliders) { if (c.active===false || c.tag==='breakable' || c.bouncer || c===r.col || c.maxX-c.minX<0.4 || c.maxZ-c.minZ<0.4) continue;   // (bouncers reaching bouncers are the point)
      if (c.maxY>normal+0.01 && c.maxY<=reach && d(c)<=R) out.push({b:r.kind, at:[+r.x.toFixed(1),+(-r.z).toFixed(1)], E:[+c.minX.toFixed(1),+c.maxX.toFixed(1)], N:[+(-c.maxZ).toFixed(1),+(-c.minZ).toFixed(1)], top:+c.maxY.toFixed(2)}); }
    // a locked gate counts only if the bounce could clear it: its top, or the wall built above it
    for (const [k,sc] of Object.entries(L.shortcuts||{})) { const c=sc.collider||sc.entry&&sc.entry.collider; if(!c||sc.unlocked) continue; if(d(c)>R+1) continue;
      let top=c.maxY; for (const w of L.colliders) if (w!==c && w.active!==false && w.minX<c.maxX && w.maxX>c.minX && w.minZ<c.maxZ && w.maxZ>c.minZ && w.minY<=top+0.1) top=Math.max(top,w.maxY);
      if (reach>top-0.5) gates.push({b:r.kind, gate:k, top}); } }
  const left=out.filter(t=>!ok.some(k=>t.top===k.top && Math.abs(t.E[0]-k.E[0])<0.2 && Math.abs(t.N[0]-k.N[0])<0.2));
  return {left, all:out.length, gates}; };
`;
const jobs = {
  heights: String.raw`
    const B=g.level.swingRigs.bounce, want={umbrella:2.0, mattress:1.1, car:1.6, dumpster:1.3, drum:2.4};
    const res={}; for (const k of Object.keys(want)) { const r=B[k]; const m=launch(r, k==='mattress'?3:1); res[k]={peak:m.peak, v:m.lb&&m.lb.v, anim:m.anim}; settle(); g.manualStep(1.7); }
    for (const k of Object.keys(want)) check('Lab: the '+k+' launches to '+want[k]+' m above its top (within 0.1 m)', res[k], Math.abs(res[k].peak-want[k])<=0.1);
    const aw=launch(B.awning); settle();
    check('Lab: the awning still launches as before (12 m/s, about 2.8 m)', {peak:aw.peak, v:aw.lb&&aw.lb.v}, aw.lb && aw.lb.v===12 && Math.abs(aw.peak-2.78)<0.1);
    check('The flip plays from 9 m/s up (umbrella, car, drum, awning) and not below (mattress, dumpster)', res, ['umbrella','car','drum'].every(k=>res[k].anim==='flip') && ['mattress','dumpster'].every(k=>res[k].anim!=='flip') && aw.anim==='flip');
    // holding jump at the moment of contact adds 10%
    g.manualStep(1.7); g.hold('Space',true); const j=launch(B.drum); g.hold('Space',false); settle();
    check('Holding jump at contact adds 10% (drum: 11 -> 12.1 m/s)', {v:j.lb&&+j.lb.v.toFixed(2), peak:j.peak}, j.lb && Math.abs(j.lb.v-12.1)<0.01 && j.peak>2.6);
    // holding guard cancels the bounce: he just lands
    g.hold('KeyQ',true); drop(B.car.x, B.car.z, B.car.top+1); until(()=>b.grounded,3); g.manualStep(0.1); g.hold('KeyQ',false);
    check('Holding guard cancels the bounce (he lands on the car roof)', {y:+b.y.toFixed(2), top:B.car.top, st:P.state, bounced:!!P.lastBounce}, !P.lastBounce && Math.abs(b.y-B.car.top)<0.05);
  `,
  kinds: String.raw`
    const B=g.level.swingRigs.bounce;
    // the umbrella folds for 1.5 s: landing on it again in time, he drops through
    launch(B.umbrella); const folded=!B.umbrella.col.active; until(()=>b.vy<0 && b.y<B.umbrella.top+0.5,3); until(()=>b.grounded,3);
    const fell=b.y<0.5; g.manualStep(1.6);
    check('The umbrella folds for 1.5 s after a bounce: landing on it again in time, he drops through to the floor', {folded, fell, y:+b.y.toFixed(2), back:B.umbrella.col.active}, folded && fell && B.umbrella.col.active);
    // the mattress: a 12 m fall is a soft landing (a little throw, then no roll, no heavy landing, no damage)
    P.hp=100; P.hardLand=false; drop(B.mattress.x, B.mattress.z, B.mattress.top+12); P.invuln=0; const sts=[]; until(()=>{ if(sts[sts.length-1]!==P.state) sts.push(P.state); return b.grounded && P.lastBounce && P.state!=='air'; },6); g.manualStep(0.3); sts.push(P.state);
    check('A 12 m fall onto a mattress: a soft landing (no roll, no heavy landing) and no damage', {sts, hp:P.hp, hard:P.hardLand}, P.hp===100 && !sts.includes('roll') && !P.hardLand);
    // a small hop onto it doesn't throw him: it only throws him back up from a real fall
    Object.assign(b,{x:B.mattress.x,y:B.mattress.top,z:B.mattress.z,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.lastBounce=null; g.press('Space'); until(()=>b.grounded&&P.t>0.2&&P.state!=='squat'&&P.state!=='air',2);
    check('A hop on the mattress lands softly without a throw', {bounced:!!P.lastBounce, st:P.state}, !P.lastBounce);
    // the car: alarm for 4 s, lights blinking; an idle thug within 12 m walks over, one further away and a boss don't
    const near=g.spawnThug({style:'thugRed', x:B.car.x+9, y:0, z:B.car.z+2, patrol:[B.car.x+9,B.car.x+9.2], axis:'x', group:'zz'});
    const far=g.spawnThug({style:'thugRed', x:B.car.x-15, y:0, z:B.car.z+1, patrol:[B.car.x-15,B.car.x-14.8], axis:'x', group:'zz'});
    const boss=g.spawnThug({style:'thugSuit', x:B.car.x+6, y:0, z:B.car.z-4, patrol:[B.car.x+6,B.car.x+6.2], axis:'x', group:'zz', boss:true});
    const d0=Math.hypot(near.b.x-B.car.x,near.b.z-B.car.z), f0=Math.hypot(far.b.x-B.car.x,far.b.z-B.car.z), b0=Math.hypot(boss.b.x-B.car.x,boss.b.z-B.car.z);
    launch(B.car); settle(); Object.assign(b,{x:B.car.x-6,y:0,z:B.car.z+10}); P.setState('ground');
    let blink=0, lastVis=null; const L0=B.car.lights[0]; for(let i=0;i<120;i++){ g.manualStep(1/60); if(L0.mesh && L0.mesh.visible!==lastVis){ blink++; lastVis=L0.mesh.visible; } }
    const d1=Math.hypot(near.b.x-B.car.x,near.b.z-B.car.z), f1=Math.hypot(far.b.x-B.car.x,far.b.z-B.car.z), b1=Math.hypot(boss.b.x-B.car.x,boss.b.z-B.car.z);
    check('Car roof: the alarm goes off for 4 s and the lights blink', {alarms:BS.log.alarms, blink, left:+B.car.alarmT.toFixed(2)}, BS.log.alarms>=1 && blink>=4);
    check('... an idle thug within 12 m walks over to it; one further away and a boss do not', {near:[+d0.toFixed(1),+d1.toFixed(1)], far:[+f0.toFixed(1),+f1.toFixed(1)], boss:[+b0.toFixed(1),+b1.toFixed(1)]}, d1<d0-1.5 && Math.abs(f1-f0)<1 && Math.abs(b1-b0)<1);
    for (const t of [near,far,boss]) { t.alive=false; t.state='gone'; t.c.root.visible=false; }
    // the dumpster: the lid flips open after one bounce; the inside is a soft landing; out with a rubbish bag
    g.manualStep(4); const l=launch(B.dumpster); const open=!B.dumpster.col.active && B.dumpster.open; settle();
    check('Dumpster: one bounce (8 m/s) and the lid flips open; he lands inside, softly', {v:l.lb&&l.lb.v, open, y:+b.y.toFixed(2), inside:b.ground&&b.ground.bounceKind, hard:P.hardLand}, l.lb && l.lb.v===8 && open && b.ground && b.ground.bounceKind==='binSoft' && !P.hardLand);
    g.hold('KeyS',true); g.press('Space'); g.hold('Space',true); g.manualStep(0.4); g.hold('Space',false); until(()=>b.grounded && b.y<0.2,2); g.hold('KeyS',false); g.manualStep(0.1); const bag=BS.bagT>0 && !!BS.bag && BS.bag.parent===P.c.root; g.manualStep(2.2);
    check('... he climbs out with a rubbish bag on his shoulder, gone after 2 s', {bag, after:!!(BS.bag&&BS.bag.parent), bags:BS.log.bags}, bag && !(BS.bag&&BS.bag.parent) && BS.log.bags>=1);
    // the drum: a boom (and 11 m/s)
    const dr=launch(B.drum); settle();
    check('Drum: 11 m/s with a boom', {v:dr.lb&&dr.lb.v, drums:BS.log.bounces.drum}, dr.lb && dr.lb.v===11 && BS.log.bounces.drum>=1);
    // a thug knocked onto a bouncer bounces once and lands knocked down
    const t=g.spawnThug({style:'thugRed', x:B.car.x, y:B.car.top+2.5, z:B.car.z, patrol:[B.car.x,B.car.x+0.1], axis:'x', group:'zz'}); t.cool=99; t.setState('hit'); t.b.vy=0;
    let ups=0, wasUp=false; for(let i=0;i<150;i++){ g.manualStep(1/60); const up=t.b.vy>0.5; if(up&&!wasUp) ups++; wasUp=up; }
    check('A thug knocked onto a bouncer bounces once and lands knocked down', {ups, st:t.state, n:BS.log.thugBounces}, ups===1 && ['down','getup','ko'].includes(t.state));
    // not breakable
    const inList=g.breakables.list.some(s=>BS.list.some(r=>r.col===s.collider)), inSmash=g.level.smashables.some(s=>BS.list.some(r=>r.col===s.collider||r.entry===s));
    check('Bouncers are not breakable', {inList, inSmash}, !inList && !inSmash);
  `,
};
const areaJobs = {
  area1: ['1', String.raw`
    const kinds=BS.list.map(r=>r.kind).sort().join(',');
    check('Area 1 has 2 umbrellas, 2 cars, a dumpster and 2 mattresses', {kinds}, kinds==='car,car,dumpster,mattress,mattress,umbrella,umbrella');
    const bad=[]; for (const r of BS.list) { const m=launch(r, r.kind==='mattress'?2:1); const want=(r.col.bounceSpeed)**2/50; if(!m.lb || Math.abs(m.peak-want)>0.15) bad.push([r.kind,m.peak,+want.toFixed(2)]); settle(); g.manualStep(1.7); }
    check('Area 1: each placed bouncer launches as in the lab', bad, bad.length===0);
    // known reachable: the alley blocks and roofs around the market alley (2.55/2.62/2.75/3.9/2.05), the east
    // street's low roofs (M7 2.45, M6 2.65, the 3.75 roof), the yard's low roofs and containers (2.6/5.2/6.4), R7 itself
    const ok=[{top:2.55,E:[18,22],N:[13,16]},{top:2.62,E:[-3.4,0.6],N:[18.2,21.8]},{top:2.5,E:[-3.4,0.6],N:[18.2,21.8]},{top:2.75,E:[3.4,9.6],N:[15.8,18.2]},{top:3.9,E:[9,19],N:[9.5,12]},{top:2.05,E:[19,21],N:[9.5,12]},
      {top:2.45,E:[17,21],N:[3,8]},{top:2.65,E:[27,31],N:[1,10]},{top:3.75,E:[1.5,13],N:[1,7]},{top:5,E:[2,12],N:[19.6,23]},{top:2.6,E:[-19,-12],N:[30,33]},{top:6.4,E:[-22,-12],N:[33,39]},{top:2.6,E:[27,30],N:[10,11]},{top:4.3,E:[12.7,13],N:[1,7]}];
    const sk=skip(ok);
    check('Area 1 skip check: every surface a bouncer brings into reach is one Kai can already reach, and no locked gate is in reach', sk, sk.left.length===0 && sk.gates.length===0);
  `],
  area2: ['2', String.raw`
    const bad=[]; for (const r of BS.list) { const m=launch(r, r.kind==='mattress'?2:1); const want=(r.col.bounceSpeed)**2/50; if(!m.lb || Math.abs(m.peak-want)>0.15) bad.push([r.kind,m.peak,+want.toFixed(2)]); settle(); g.manualStep(1.7); }
    check('Area 2: the warehouse mattress and the two pier drums launch as in the lab', {bad, n:BS.list.length}, bad.length===0 && BS.list.length===3);
    // (the 2.8 block E 7..11 is in the freight hall, behind the warehouse's full-height east wall)
    const ok=[{top:2.75,E:[0,4],N:[14,18]},{top:2.65,E:[13,17],N:[37,41]},{top:2.25,E:[-6,3],N:[32,33.6]},{top:2.8,E:[7,11],N:[22,26]}];
    const sk=skip(ok);
    check('Area 2 skip check: every surface a bouncer brings into reach is one Kai can already reach, and no locked gate is in reach', sk, sk.left.length===0 && sk.gates.length===0);
  `],
  area3: ['3', String.raw`
    const bad=[]; for (const r of BS.list) { const m=launch(r, r.kind==='mattress'?2:1); const want=(r.col.bounceSpeed)**2/50; if(!m.lb || Math.abs(m.peak-want)>0.15) bad.push([r.kind,m.peak,+want.toFixed(2)]); settle(); g.manualStep(1.7); }
    // (plan 16 added three crash mattresses on the annexe roof under the bamboo run)
    check('Area 3: the two festival drums on the hotel roof and the three mattresses under the bamboo run launch as in the lab', {bad, kinds:BS.list.map(r=>r.kind).sort().join(',')}, bad.length===0 && BS.list.map(r=>r.kind).sort().join(',')==='drum,drum,mattress,mattress,mattress');
    // the hotel board's top (11) and the cedar tank (12) are already reachable: ladder L2 runs up the tank from this roof
    // (and the annexe mattresses reach the bamboo run itself and the scaffold roof E6 it starts from: both reachable)
    const ok=[{top:11,E:[-26,-22],N:[25.5,26]},{top:8.4,E:[-13.2,-12.4],N:[17.2,18]},{top:8.8,E:[-14.95,-13.05],N:[23.05,24.95]},{top:12,E:[-21,-15],N:[26,32]},{top:6.8,E:[12,30],N:[24,33]},{top:7,E:[-27,-12],N:[16,26]}];
    const sk=skip(ok); sk.left=sk.left.filter(t=>!(t.top===6.8 && t.N[0]>=26 && t.N[1]<=29.1));
    check('Area 3 skip check: every surface a drum brings into reach is one Kai can already reach, and none reaches Hook\'s clamps', {...sk, clampsN:20}, sk.left.length===0 && sk.gates.length===0 && BS.list.every(r=>Math.abs(-r.z-20)>2.5));
  `],
};
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test';
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f12/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f12/r-${name}.json` }]));
for (const [name, [a, body]] of Object.entries(areaJobs)) fs.writeFileSync(`tools/checks/f12/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${skipLib}; ${body}; return T.results;`, save: `tools/checks/f12/r-${name}.json` }]));
