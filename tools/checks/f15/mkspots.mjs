// Plan 15 checks: every daredevil spot (good press, late/early press, no press, its camera and skip check),
// the rules (enemy near, blocked, done once and broken), the coins and the save, and the lab's test moment.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, SS=g.spotSys;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const key=(d)=>d.x>0?'KeyD':d.x<0?'KeyA':d.z<0?'KeyW':'KeyS';
// run the lane at speed and press Jump at 'where' along the strip ('good' in it, 'early' 0.4 m before it, 'none')
const clearThugs=()=>{ for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; if(g.area && g.area.crane) g.area.crane.done=true; };   // (as after each area's fights: no one within 4 m, no boss)
const tryIt=(sp, where='good', keep=false)=>{ if(!keep) clearThugs(); const L=sp.lane, S=sp.strip, d=sp.dir, ax=Math.abs(d.x)>0;
  const cx=(L.x0+L.x1)/2, cz=(L.z0+L.z1)/2; const start=ax?{x:d.x>0?L.x0+0.2:L.x1-0.2, z:cz}:{x:cx, z:d.z>0?L.z0+0.2:L.z1-0.2};
  Object.assign(b,{x:start.x,y:sp.y,z:start.z,vx:d.x*5,vy:0,vz:d.z*5,grounded:true}); P.setState('ground'); P.yaw=Math.atan2(d.x,d.z); P.invuln=0; P.hp=100;
  const sNear=ax?(d.x>0?S.x0:S.x1):(d.z>0?S.z0:S.z1), at=where==='good'?0.5:where==='early'?-0.35:99;
  g.hold(key(d),true); let pressed=false, started=false; const t0=g.moments.played;
  until(()=>{ const along=ax?(b.x-sNear)*d.x:(b.z-sNear)*d.z; if(!pressed && where!=='none' && along>=at){ g.press('Space'); pressed=true; } if(g.moments.active) started=true; return started || (along>3) || P.state==='air'; },4);
  g.hold(key(d),false);
  const playing=g.moments.active, id=playing?g.moments.cur.s.id:null; let shots=playing?g.moments.cur.shots.length:0, fellBack=playing?g.moments.cur.fellBack:null;
  until(()=>!g.moments.active,6); until(()=>b.grounded && P.state!=='air',4); g.manualStep(0.4);
  return {playing, id, shots, fellBack, x:+b.x.toFixed(2), y:+b.y.toFixed(2), n:+(-b.z).toFixed(2), hp:P.hp, st:P.state, last:sp.trigger.last, why:sp.lastWhy};
};
`;
// start a spot (a good press) and SKIP it at once from the pause menu's path (SpotSystem.skip)
const skipJob = (id, checkFn, label) => String.raw`
  { const sp=SS.list.find(s=>s.id==='${id}'); sp.done=true; for(const k of (sp.breaks?sp.breaks():[])) k.broken=false; clearThugs();
    const L=sp.lane, d=sp.dir, ax=Math.abs(d.x)>0, S=sp.strip; Object.assign(b,{x:ax?(d.x>0?L.x0+0.2:L.x1-0.2):(L.x0+L.x1)/2, y:sp.y, z:ax?(L.z0+L.z1)/2:(d.z>0?L.z0+0.2:L.z1-0.2), vx:d.x*5,vy:0,vz:d.z*5,grounded:true}); P.setState('ground'); P.yaw=Math.atan2(d.x,d.z);
    const sn=ax?(d.x>0?S.x0:S.x1):(d.z>0?S.z0:S.z1); g.hold(key(d),true); let pr=false; until(()=>{ const al=ax?(b.x-sn)*d.x:(b.z-sn)*d.z; if(!pr && al>=0.5){ g.press('Space'); pr=true; } return g.moments.active || al>3; },4); g.hold(key(d),false);
    const started=g.moments.active, can=SS.canSkip(); g.manualStep(0.2); SS.skip(); const gone=!g.moments.active; g.manualStep(1.0);
    const r=(${checkFn})(sp); check('${label}', {started, can, gone, ...r}, started && can && gone && r.ok); }
`;
const areaJob = (a, ends) => String.raw`
  const ends=${JSON.stringify(ends)};
  for (const sp of SS.list) {
    const id=sp.id.split(':')[1], E=ends[id]; if(!E || !sp.lane) continue;
    const c0=SS.log.coins;
    const crane=sp.refs&&sp.refs.crane; const timeCrane=()=>{ if(crane){ crane.clock=crane.legs[0]-1.45; } };   // (the hook ride waits for the crane to be about to leave)
    timeCrane(); const r=tryIt(sp,'good');
    check(sp.id+' ('+sp.title+'): a good press plays its moment and ends where the skip check says (already reachable)', r, r.playing && r.last==='good' && Math.abs(r.y-E.h)<0.08 && Math.abs(r.x-E.e)<E.r && Math.abs(r.n-E.n)<E.r);
    check(sp.id+': its camera shot has a clear line (or it falls back to the normal camera)', {shots:r.shots, fellBack:r.fellBack}, r.shots>=1 && !r.fellBack);
    check(sp.id+': DAREDEVIL! +20 coins the first time, saved as done', {coins:SS.log.coins-c0, done:sp.done}, SS.log.coins-c0===20 && sp.done);
    if (sp.breaks && sp.breaks().length) { for(const k of sp.breaks()) k.broken=false; }
    // reset any chain the spot used, and let the world settle
    for (const c of Object.values(g.dyn.chains||{})) g.dyn.resetChain(c); g.manualStep(0.5);
    timeCrane(); const e=tryIt(sp,'early');
    check(sp.id+': a press 0.4 m early still plays it, but he lands badly (-10, no bonus)', e, e.playing && e.last==='bad' && e.hp===90);
    for (const c of Object.values(g.dyn.chains||{})) g.dyn.resetChain(c); g.manualStep(0.5);
    timeCrane(); const n=tryIt(sp,'none');
    check(sp.id+': no press, nothing happens', n, !n.playing);
  }
`;
const signJob = String.raw`
  // 4. Lantern line: a let-go from the shop sign in the middle 0.2 s of its window plays the slow-motion flight
  const sp4=SS.list.find(s=>s.signId), Sg=g.signs.list.find(s=>s.id===sp4.signId);
  const grabSign=()=>{ Object.assign(b,{x:18.5,y:2.45,z:Sg.pz,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=Math.PI/2; P.invuln=1e9;
    g.hold('KeyD',true); let j=0; until(()=>{ if(!j&&b.x>20.5){ g.press('Space'); g.hold('Space',true); j=1; } else if(j) j++; return P.state==='swing'||(j>40&&b.grounded); },3); g.hold('KeyD',false); g.hold('Space',false); return P.state==='swing'; };
  const c0=SS.log.coins; let c=grabSign(); until(()=>Sg.state==='swing' && Sg.t>=1.2,4); g.press('Space'); g.manualStep(1/60);
  const mo=g.moments.active && g.moments.cur.s.id; g.manualStep(1/60); const slow=+g.timeScale.toFixed(2); until(()=>!g.moments.active,4); until(()=>b.grounded && P.state!=='air',3);
  check('1:sign (LANTERN LINE): a let-go from the shop sign in the middle of its window plays the slow-motion flight onto M6 (+20)', {c, mo, slow, x:+b.x.toFixed(2), y:+b.y.toFixed(2), coins:SS.log.coins-c0, done:sp4.done}, c && mo==='a1sign' && slow===0.5 && Math.abs(b.y-2.65)<0.06 && b.x>27 && SS.log.coins-c0===20 && sp4.done);
  // a let-go outside the middle 0.2 s is the plain one (no moment, no bonus)
  g.signs.list.forEach(S=>{ S.state='hung'; S.t=0; S.py=S.py0; S.th=S.th0*Math.PI/180; S.grabT=-1; }); g.manualStep(0.3);
  c=grabSign(); until(()=>Sg.state==='swing' && Sg.t>=1.36,4); g.press('Space'); g.manualStep(1/60); const mo2=g.moments.active;
  check('1:sign: a let-go late in the window lands the plain way (no slow motion, no bonus)', {c, mo2}, c && !mo2);
  until(()=>b.grounded,3);
`;
const rulesJob = String.raw`
  const sp=SS.list.find(s=>s.id==='1:window'); sp.done=false; for(const k of sp.breaks()) k.broken=false;
  // an enemy within 4 m of Kai: it won't start (its marker is red)
  clearThugs(); const near=g.spawnThug({style:'thugRed', x:sp.lane.x0+1.5, y:sp.y, z:(sp.lane.z0+sp.lane.z1)/2+2.2, patrol:[0,0.1], axis:'x', group:'zz'}); near.cool=99; near.update=()=>{};
  const r1=tryIt(sp, 'good', true); near.alive=false; near.state='gone'; near.c.root.visible=false;
  check('A spot will not start with an enemy within 4 m (and its marker turns red)', {played:r1.playing, why:sp.lastWhy}, !r1.playing);
  const fresh=()=>{ sp.done=false; for(const k of sp.breaks()) k.broken=false; };
  // during a boss fight
  fresh(); const keep=g.bossBar; g.bossBar=()=>({name:'X',hp:1,max:1}); const r2=tryIt(sp,'good'); g.bossBar=keep;
  check('A spot will not start during a boss fight', {played:r2.playing, why:sp.lastWhy}, !r2.playing && sp.lastWhy==='boss');
  // a prop dropped in its path: blocked
  fresh(); const it=g.props.spawn('stool', 19.6, 3.6, -40.7); const r3=tryIt(sp,'good');
  check('Something left in its path (a prop) blocks it', {played:r3.playing, why:sp.lastWhy}, !r3.playing && sp.lastWhy==='blocked');
  g.props.items.splice(g.props.items.indexOf(it),1); if(it.mesh) it.mesh.parent && it.mesh.parent.remove(it.mesh);
  // done once and its breakables broken: a normal jump, no moment
  fresh(); sp.done=true; for(const k of sp.breaks()) k.broken=true; const r4=tryIt(sp,'good'); for(const k of sp.breaks()) k.broken=false;
  check('Done once, with its breakables broken, it does not play again (a normal jump)', {played:r4.playing, why:sp.lastWhy}, !r4.playing && sp.lastWhy==='broken');
  sp.done=false;
  // the pause menu: a row with the area's spots (ticks for those done); SKIP while a done spot's moment plays
  const M=g.menus||window.__kai.menus; let rows=[], skipRow=false;
  if (M) { M.open('pause'); rows=M.items().map(i=>i.value?i.label+"  "+i.value:i.label); M.open('spots', true); const list=M.items().map(i=>i.label); M.close(); rows=rows.concat(['--']).concat(list); }
  const sp2=SS.list.find(s=>s.id==='1:truck'); sp2.done=true; clearThugs(); { const L=sp2.lane, d=sp2.dir; Object.assign(b,{x:L.x0+0.2,y:sp2.y,z:(L.z0+L.z1)/2,vx:5,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=Math.PI/2; g.hold('KeyD',true); let pr=false; until(()=>{ if(!pr && b.x>=sp2.strip.x0+0.5){ g.press('Space'); pr=true; } return g.moments.active; },3); g.hold('KeyD',false); }
  if (M && g.moments.active) { M.open('pause'); skipRow=M.items().some(i=>i.label==='SKIP'); const sk=M.items().find(i=>i.label==='SKIP'); if(sk) sk.act(); M.close(); }
  const skipped=!g.moments.active;
  check('The pause menu lists the area\'s daredevil spots (STUNTS in film mode) with a tick for each done, and offers SKIP during a spot already done', {rows, skipRow, skipped, why:sp2.lastWhy, last:sp2.trigger.last, st:P.state, x:+b.x.toFixed(2)}, rows.some(r=>/(CHALLENGES|STUNTS) +\d\/5/.test(r)) && rows.some(r=>r.startsWith('[X]')) && skipRow && skipped);
  // the save keeps the spots done
  check('The save lists the spots done', {spots:JSON.parse(localStorage.getItem('kai.stunts.save.v1')||'{}').spots}, (JSON.parse(localStorage.getItem('kai.stunts.save.v1')||'{}').spots||[]).length>=1);
`;
const jobs = {
  area3: ['3', areaJob('3', { bamboo: { e: -14.6, n: 23.2, h: 7, r: 1.5 }, sign: { e: -25.6, n: 22.4, h: 7, r: 1.5 }, board: { e: 26.2, n: 11.8, h: 3, r: 1.6 }, tank: { e: -11.6, n: 28.45, h: 6.8, r: 1.6 }, girder: { e: 25.0, n: 35.4, h: 12, r: 1.3 } })],
  area2skip: ['2', skipJob('2:fish', "(sp)=>{ const r=sp.refs; const M=window.__kai.level.W.groupMeshes.fishRamp; Object.assign(b,{x:17.8,y:0.15,z:-39.6}); g.manualStep(0.1); const hidIn=!M.visible; Object.assign(b,{x:10,y:0.15,z:-36}); g.manualStep(0.1); return {sliding:r.sliding, hidIn, back:M.visible, ok:r.sliding===false && hidIn && M.visible}; }", 'A skipped fish slide ends properly: the ramp is a normal cutaway again (hidden with Kai inside it, back after)')],
  area3skip: ['3', skipJob('3:girder', "(sp)=>{ const y1=sp.beam.position.y; g.manualStep(3.2); const y2=sp.beam.position.y; return {y1:+y1.toFixed(2), y2:+y2.toFixed(2), gt:sp.gt, ok:y1>9.5 && y1<12 && y2<7.1 && sp.gt<0}; }", 'A skipped girder walk ends properly: a second after the skip the crane is lowering the girder, and it ends back on the roof')],
  area2: ['2', areaJob('2', { table: { e: 12.0, n: -1.4, h: 0.15, r: 1.5 }, forklift: { e: 9.4, n: 24, h: 2.8, r: 1.3 }, hook: { e: -20.5, n: 28, h: 5.6, r: 1.5 }, fish: { e: 26, n: 45.4, h: 0.15, r: 1.6 }, rafter: { e: -2.6, n: 23, h: 0.15, r: 1.6 } })],
  area1: ['1', areaJob('1', { window: { e: 23.4, n: 37.4, h: 0, r: 1.2 }, truck: { e: 18.6, n: 47.5, h: 0, r: 1.5 }, stalls: { e: 38.8, n: 33.8, h: 0, r: 1.5 }, container: { e: 31.5, n: 51, h: 0, r: 1.5 } }) + signJob + rulesJob],
};
for (const [name, [a, body]] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f15/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f15/r-${name}.json` }]));
