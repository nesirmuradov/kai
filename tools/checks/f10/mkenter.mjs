// Plan 10 checks: each entrance in the lab (the warning, hidden first, the enemy fights afterwards, no attack
// for 0.5 s), the rules (Kai on the spot: wait, then the spare spot; a hit in view ends it; hidden can't be
// hit; a restart replays it; the van waits while Kai is in its lane and fades when he's behind it), every
// placed group in the three areas (each enters and ends near its spot; a knockout during an entrance counts),
// and where each was placed (never south of its spot, drops with 4 m of clear air on a fixed floor, no van
// line across a gate).
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; g.token=null;
const P=g.player, b=P.b, EN=g.entrances;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.hp=100; };
const pops=[]; { const hp=g.hud.popup.bind(g.hud); g.hud.popup=(t,c)=>{ pops.push([t,+g.time.toFixed(2)]); return hp(t,c); }; }
// a spec as W.entrance makes it (map numbers)
const spec=(kind,e,h,n,o={})=>{ const s={kind,x:e,y:h,n,...o}; if(o.at){ if(kind==='crate'){s.cx=o.at[0];s.cn=o.at[1];} if(kind==='table'){s.tx=o.at[0];s.tn=o.at[1];} if(kind==='pole'){s.px=o.at[0];s.pn=o.at[1];} } return s; };
const spawn=(e,n,h,ent,style='thugRed')=>g.spawnThug({style, x:e, y:h, z:-n, patrol:[e-0.5,e+0.5], axis:'x', group:'f10', entrance:ent});
// run an entrance to its end, then up to 4 s more: when did it end, when did he first attack
const watch=(t,max=10)=>{ let hid0=t.hidden, sawHidden=!!t.hidden, endAt=null, atk=null, el=0, endPos=null;
  until(()=>{ el+=1/60; if(t.hidden) sawHidden=true; if(endAt===null && t.state!=='entering'){ endAt=el; endPos=[+t.b.x.toFixed(2), +(-t.b.z).toFixed(2), +t.b.y.toFixed(2)]; } if(endAt!==null && atk===null && ['attack','windup','throwwind','swingwind','leapwind','grab'].includes(t.state)) atk=el; return endAt!==null && (atk!==null || el>endAt+4); }, max);
  return { hid0, sawHidden, end:endAt&&+endAt.toFixed(2), atk:atk&&+atk.toFixed(2), gap:atk&&endAt?+(atk-endAt).toFixed(2):null, st:t.state, e:endPos?endPos[0]:null, n:endPos?endPos[1]:null, h:endPos?endPos[2]:null }; };
const gone=(list)=>{ for(const t of list){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; };
`;
const jobs = {};

// ---------------------------------------------------------------- the lab: each kind
jobs.kinds = [`${base}?area=lab&test&noextras`, String.raw`
  T.quiet(); P.invuln=1e9;
  const kinds=[
    ['door', -24, 30.5, spec('door',-24,0,31.6,{yaw:0})],
    ['drop', -22, 29.5, spec('drop',-22,0,29.5)],
    ['crate', -22, 29.5, spec('crate',-22,0,29.5,{at:[-22,30.7],yaw:0})],
    ['table', -23, 30, spec('table',-23,0,30,{at:[-23,29],yaw:0})],
    ['pole', -22, 29.5, spec('pole',-22,0,29.5,{at:[-21.5,30.4],top:4.2})],
    ['run', -21, 29.5, spec('run',-21,0,29.5,{from:[-29,29.5]})],
  ];
  const rows=[];
  for (const [k,e,n,s] of kinds) {
    place(-23,26,0,Math.PI); pops.length=0; const t=spawn(e,n,0,s); const r=watch(t);
    rows.push([k, r.sawHidden, pops.some(p=>p[0]==='!'), r.end, r.gap, (k==='crate' ? Math.hypot(r.e+22, r.n-29.7)<0.3 : Math.hypot(r.e-e, r.n-n)<0.3) && Math.abs(r.h)<0.05, EN.log.at(-1)&&EN.log.at(-1).kind, r.st]);
    gone([t]); g.manualStep(0.5);
  }
  check('Each entrance plays in the lab: hidden first, the "!" warning, then he comes out and ends near his spot', {rows}, rows.every(r=>r[1] && r[2] && r[3]!==null && r[5]));
  check('After each entrance the enemy fights (attacks Kai), but not in the first 0.5 s', {gaps:rows.map(r=>[r[0],r[4]])}, rows.every(r=>r[4]!==null && r[4]>=0.5));
`];
jobs.van = [`${base}?area=lab&test&noextras`, String.raw`
  T.quiet(); P.invuln=1e9;
  const vs={vanId:'labVan', from:[-18.6,31.4], to:[-26.4,31.4], near:14};
  // Kai in the van's lane: it waits at its start
  place(-22,31.4,0,Math.PI);
  const kids=[spawn(-21.5,28.4,0,spec('van',-21.5,0,28.4,vs)), spawn(-23.5,28.0,0,spec('van',-23.5,0,28.0,vs),'thugSuit')];
  g.manualStep(1.5); const V=EN.vans.get('labVan'); const waited=V.state, vx0=V.pos.x;
  // he steps out of the lane: it drives in, stops, the doors open, they climb out one after another
  place(-23,25.8,0,Math.PI); const outs=[]; let el=0;
  until(()=>{ el+=1/60; kids.forEach((k,i)=>{ if(!outs[i] && !k.hidden) outs[i]=+el.toFixed(2); }); return kids.every(k=>k.state!=='entering'); },12);
  check('The van waits at its start while Kai is in its lane', {waited, moved:+(vx0-(-18.6)).toFixed(2)}, waited==='wait' && Math.abs(vx0+18.6)<0.01);
  check('The van drives in, stops at its mark, and they climb out 0.5 s apart', {state:V.state, at:[+V.pos.x.toFixed(2), +(-V.pos.z).toFixed(2)], outs, ends:kids.map(k=>k.state)}, V.state==='parked' && Math.abs(V.pos.x+26.4)<0.05 && outs.length===2 && Math.abs((outs[1]-outs[0])-0.5)<0.1 && kids.every(k=>k.state!=='entering'));
  // parked, it's solid; Kai just north of it: it fades (the camera rule)
  const c=V.collider; place((c.minX+c.maxX)/2, -c.minZ+0.8, 0, Math.PI); g.manualStep(0.1); const faded=!V.mesh.visible; place(-23,25.8,0); g.manualStep(0.1);
  check('Parked, the van is solid, and it fades while Kai stands just behind it', {solid:c.active, faded, back:V.mesh.visible}, c.active && faded && V.mesh.visible);
  gone(kids);
`];
jobs.rules = [`${base}?area=lab&test&noextras`, String.raw`
  T.quiet(); P.invuln=1e9;
  // Kai on the spot: it waits up to 3 s, then the spare spot
  place(-22,29.5,0); let t=spawn(-22,29.5,0,spec('drop',-22,0,29.5,{spare:{e:-25,n:30,kind:'drop'}}));
  g.manualStep(2.0); const waiting=t.ent&&t.ent.phase, hidden=t.hidden; until(()=>t.state!=='entering',5);
  check('Kai standing on the spot: the entrance waits (up to 3 s), then uses the spare spot', {waiting, hidden, spare:EN.log.at(-1).spare, at:[+t.b.x.toFixed(2), +(-t.b.z).toFixed(2)]}, waiting==='check' && hidden && EN.log.at(-1).spare===true && Math.hypot(t.b.x+25, -t.b.z-30)<0.3);
  gone([t]); g.manualStep(0.3);
  // hidden he can't be hit; once in view, a hit ends his entrance (and lands)
  place(-23,26,0); t=spawn(-21,29.5,0,spec('run',-21,0,29.5,{from:[-29,29.5]}));
  const r0=t.takeHit(P,{dmg:1}); until(()=>!t.hidden,3); g.manualStep(0.2); const hp=t.hp, r1=t.takeHit(P,{dmg:1});
  check('Hidden (before his entrance) he cannot be hit; in view a hit lands and ends his entrance', {r0, r1, dmg:hp-t.hp, st:t.state, hit:EN.log.at(-1).hit}, r0===false && r1===true && hp-t.hp===1 && t.state!=='entering' && EN.log.at(-1).hit===true);
  gone([t]); g.manualStep(0.3);
  // a checkpoint restart during an entrance replays it (the door panel back on its hinges)
  place(-21,25.5,0); const ds=spec('door',-24,0,31.6,{yaw:0}); t=spawn(-24,27.2,0,ds); until(()=>t.ent&&t.ent.phase==='act',3); g.manualStep(0.15);
  const flew=ds.panel.position.distanceTo(ds.home.pos)>0.3; P.respawn('X'); g.manualStep(1/60);
  const back=ds.panel.position.distanceTo(ds.home.pos)<0.01, again=t.ent&&t.ent.phase, hid=t.hidden;
  place(-21,25.5,0); until(()=>t.state!=='entering',5);
  check('A checkpoint restart during an entrance replays it: hidden again, the door back, then it plays to the end', {flew, back, again, hid, end:t.state}, flew && back && hid && ['idle','check','warn'].includes(again) && t.state!=='entering');
  gone([t]);
`];

// ---------------------------------------------------------------- the three areas: every group with an entrance
jobs.area1 = [`${base}?area=1&test&noextras&nohazards`, String.raw`
  P.invuln=1e9; const A=g.area;
  // the plaza pair: the Suit's door is 14 m from the start, so he waits; a knockout during his run-out counts
  for (const t of g.thugs) if (t.def.group==='plaza' && t.state==='entering') EN.restart();
  place(-36.5,-5,0,Math.PI/2); g.manualStep(0.3); const suit=A.groups.plaza.find(t=>t.def.style==='thugSuit'), red=A.groups.plaza.find(t=>t.def.style==='thugRed');
  const waitedFar=suit.state==='entering' && suit.hidden;
  place(-26,-3,0,0); until(()=>suit.ent && suit.ent.phase==='act' && !suit.hidden,4); g.manualStep(0.1);
  const midway=suit.state==='entering'; suit.takeHit(P,{dmg:99, heavy:true}); red.takeHit(P,{dmg:99, heavy:true}); g.manualStep(0.5);
  check('Area 1 plaza: the cinema-door Suit waits until Kai is near; knocked out during his entrance, he counts (plaza done)', {waitedFar, midway, done:A.isDone('plaza')}, waitedFar && midway && A.isDone('plaza'));
  // the market trio (spawned now): two crate pops and a run-in, seen from the market's south side
  place(23,12,0.15,0); const mk=A.groups.market; until(()=>mk.every(t=>t.state!=='entering'),8);
  check('Area 1 market: the trio pop from crates and run in, and end near their spots', {st:mk.map(t=>t.state), at:mk.map(t=>[+t.b.x.toFixed(1),+(-t.b.z).toFixed(1)]), kinds:EN.log.slice(-3).map(l=>l.kind)}, mk.every(t=>t.state!=='entering' && !t.hidden) && EN.log.slice(-3).map(l=>l.kind).sort().join()==='crate,crate,run');
  for (const t of mk) t.takeHit(P,{dmg:99,heavy:true}); g.manualStep(0.5);
  // the yard sentries by van (Kai at the market gate, out of its lane)
  A.spawnGroup('sentries'); place(22,29.2,0,Math.PI/2); const se=A.groups.sentries; const V=()=>EN.vans.get('yardVan');
  until(()=>se.every(t=>t.state!=='entering'),14);
  check('Area 1 yard: the sentries come by van: it drives in from the east, parks, and all three climb out and fight', {van:V()&&V().state, at:V()&&[+V().pos.x.toFixed(1), +(-V().pos.z).toFixed(1)], st:se.map(t=>t.state)}, V() && V().state==='parked' && Math.abs(V().pos.x-9.7)<0.1 && se.every(t=>t.state!=='entering' && !t.hidden));
  for (const t of se) t.takeHit(P,{dmg:99,heavy:true}); g.manualStep(0.5);
  // the Iron Vest's helpers drop from above once Kai is down in the court
  A.spawnGroup('bruiser'); place(0,38,0,Math.PI); const br=A.groups.bruiser.filter(t=>!t.def.boss); until(()=>br.every(t=>t.state!=='entering'),6);
  check('Area 1 court: the Iron Vest\'s two helpers drop from above and land on their spots', {st:br.map(t=>t.state), at:br.map(t=>[+t.b.x.toFixed(1),+(-t.b.z).toFixed(1),+t.b.y.toFixed(2)])}, br.every(t=>t.state!=='entering' && Math.hypot(t.b.x-t.def.x, t.b.z-t.def.z)<0.5 && Math.abs(t.b.y-t.def.y)<0.1));
`];
jobs.area2 = [`${base}?area=2&test&noextras&nohazards`, String.raw`
  P.invuln=1e9; const A=g.area;
  place(3,-8,0.15,Math.PI); until(()=>A.groups.dining && A.groups.dining.every(t=>t.state!=='entering'),6); const di=A.groups.dining||[];
  check('Area 2 dining: the pair kick their tables over and stand up behind them', {st:di.map(t=>t.state), kinds:EN.log.map(l=>l.kind)}, di.length===2 && di.every(t=>t.state!=='entering' && !t.hidden) && EN.log.filter(l=>l.kind==='table').length===2);
  A.spawnGroup('bay'); place(23,20,0.15,Math.PI); const bay=A.groups.bay; until(()=>bay.every(t=>t.state!=='entering'),8);
  check('Area 2 bay: two run in (the forklift lane, the east wall) and one pops from a cargo crate', {st:bay.map(t=>t.state), kinds:EN.log.slice(-3).map(l=>l.kind)}, bay.every(t=>t.state!=='entering' && !t.hidden) && EN.log.slice(-3).map(l=>l.kind).sort().join()==='crate,run,run');
  A.spawnGroup('hall'); place(-11,13.5,0.15,Math.PI); const ha=A.groups.hall; until(()=>ha.every(t=>t.state!=='entering'),8);
  check('Area 2 hall: the pair slide down the rack poles', {st:ha.map(t=>t.state), kinds:EN.log.slice(-2).map(l=>l.kind)}, ha.every(t=>t.state!=='entering' && !t.hidden) && EN.log.slice(-2).every(l=>l.kind==='pole'));
`];
jobs.area3 = [`${base}?area=3&test&noextras&nohazards`, String.raw`
  P.invuln=1e9; const A=g.area; A.gensDone=()=>true; const rows=[];
  for (const k of ['tenement','balcony','scaffold','hotel','terrace']) {
    const r=g.level.roofs[k]; const e=(r.e0+r.e1)/2, n=(r.n0+r.n1)/2;
    // stand on the roof, away from the drop spots
    const spots=g.level.thugDefs.filter(d=>d.group===k); let best=null;
    for (let i=0;i<40;i++){ const pe=r.e0+0.6+(r.e1-r.e0-1.2)*((i*7)%40)/40, pn=r.n0+0.6+(r.n1-r.n0-1.2)*((i*13)%40)/40; const d=Math.min(...spots.map(s=>Math.hypot(s.x-pe, s.z+pn)), ...spots.map(s=>Math.hypot(s.entrance.spare.e-pe, s.entrance.spare.n-pn))); if(d>3.2 && (!best||d<best.d)) best={pe,pn,d}; }
    place(best?best.pe:e, best?best.pn:n, r.h, Math.PI); until(()=>A.groups[k] && A.groups[k].every(t=>t.state!=='entering'),8);
    const gr=A.groups[k]||[]; rows.push([k, gr.length, gr.map(t=>t.state), gr.every(t=>t.state!=='entering' && !t.hidden && Math.abs(t.b.y-t.def.y)<0.15)]);
    for (const t of gr) { t.takeHit(P,{dmg:99,heavy:true}); } g.manualStep(0.5);
  }
  check('Area 3: on each roof, after the area\'s own warning, its group drops in and lands on the roof', {rows}, rows.every(r=>r[1]>0 && r[3]));
`];

// ---------------------------------------------------------------- where each was placed (all three areas)
const placed = (a) => String.raw`
  const defs=g.level.thugDefs.filter(d=>d.entrance), cols=g.level.colliders, rows=[], bad=[];
  for (const d of defs) {
    const e=d.entrance, spotN=-d.z, spotE=d.x;
    // (the reference is where he ends: a crate pop ends beside its crate, a van's thugs are measured against the nearest of them)
    let oN=spotN, refN=spotN; if(e.kind==='door') oN=e.n; else if(e.kind==='run') oN=e.from[1]; else if(e.kind==='crate') { oN=e.cn; refN=e.cn-Math.cos(e.yaw||0); } else if(e.kind==='pole') oN=e.pn; else if(e.kind==='table') oN=refN=e.stand?e.stand[1]:spotN;
    else if(e.kind==='van') { oN=Math.min(e.from[1], e.to[1]); refN=Math.min(...defs.filter(x=>x.entrance.vanId===e.vanId).map(x=>-x.z)); }
    if (oN < refN-1.0) bad.push(['south', d.style, e.kind, spotE, spotN, oN]);
    // drops (and drop spares): 4 m of clear air, on a floor that isn't a plank or a platform
    const drops=[]; if(e.kind==='drop') drops.push([spotE,spotN]); if(e.spare && e.spare.kind==='drop') drops.push([e.spare.e,e.spare.n]);
    for (const [x,n] of drops) {
      const z=-n, h=d.y;
      const air=cols.filter(c=>c.active && c.maxX>x-0.4 && c.minX<x+0.4 && c.maxZ>z-0.4 && c.minZ<z+0.4 && c.maxY>h+0.2 && c.minY<h+4.2);
      const floor=cols.filter(c=>c.active && x>c.minX && x<c.maxX && z>c.minZ && z<c.maxZ && Math.abs(c.maxY-h)<0.3);
      if (air.length) bad.push(['air', d.style, x, n, air.map(c=>c.tag)]);
      if (!floor.length || floor.some(c=>c.tag==='plank'||c.tag==='platform')) bad.push(['floor', d.style, x, n, floor.map(c=>c.tag)]);
    }
    if (e.kind==='van') { const L=4.4, W=2.0; const r={x0:Math.min(e.from[0],e.to[0])-L/2, x1:Math.max(e.from[0],e.to[0])+L/2, z0:-Math.max(e.from[1],e.to[1])-W/2, z1:-Math.min(e.from[1],e.to[1])+W/2};
      for (const [k,gt] of Object.entries(g.level.gates||{})) { const c=gt.collider||(gt.entry&&gt.entry.collider); if(c && c.maxX>r.x0 && c.minX<r.x1 && c.maxZ>r.z0 && c.minZ<r.z1) bad.push(['gate', k]); } }
    rows.push([d.style, e.kind]);
  }
  check('Area ${a}: every entrance is placed in view (never south of its spot), every drop has 4 m of clear air over a fixed floor, and no van line crosses a gate (${'$'}{rows.length} entrances)', {n:rows.length, bad}, rows.length>0 && bad.length===0);
`;
for (const a of ['1', '2', '3']) jobs[`placed${a}`] = [`${base}?area=${a}&test&noextras&nohazards`, placed(a)];

for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/f10/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f10/r-${name}.json` }]));
