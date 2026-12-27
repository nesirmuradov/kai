// Plan 02 in the three areas: each tagged wall can be run, the teaching spot works, and the skip probe
// (every ledge a wall run brings into reach that a normal jump can't). Writes areas.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b;
const keys=(ks,on)=>ks.forEach(k=>g.hold(k,on));
// run along a wall: start at (e,n,h) facing dir ('KeyD' east / 'KeyA' west), jump after 'after' s, steer toward the wall
const wallRun=(e,n,h,dir,steer,after=0.45)=>{ tp(e,n,h,dir==='KeyD'?Math.PI/2:-Math.PI/2); g.manualStep(0.1); g.coins.got=0; keys([dir],true); let t=0, jumped=false, wr=0, last=null, x0=null, x1=null;
  while(t<4){ if(!jumped && t>=after){ g.hold('Space',true); g.press('Space'); jumped=true; g.hold(steer,true); }
    g.manualStep(1/60); t+=1/60; if(P.state!==last){ if(P.state==='wallRun') wr++; last=P.state; } if(P.state==='wallRun'){ if(x0===null) x0=b.x; x1=b.x; }
    if(jumped && t>0.4 && b.grounded && (P.state==='ground'||P.state==='land')) break; }
  keys([dir,steer,'Space'],false); g.manualStep(0.4);
  return {wr, run: x0===null?0:+Math.abs(x1-x0).toFixed(2), E:+b.x.toFixed(2), N:+(-b.z).toFixed(2), H:+b.y.toFixed(2), coins:g.coins.got}; };
// the skip probe: for each tagged face, ledges within 9 m that a wall run brings into reach
const skipProbe=()=>{ const cols=g.level.colliders, out=[];
  for(const c of cols){ if(!c.active||!c.wallrun) continue; for(const f of c.wallrun){
    const nz=f==='pz'?1:f==='nz'?-1:0, nx=f==='px'?1:f==='nx'?-1:0;
    const fx=nx>0?c.maxX:nx<0?c.minX:(c.minX+c.maxX)/2, fz=nz>0?c.maxZ:nz<0?c.minZ:(c.minZ+c.maxZ)/2;
    // the floor in front of the middle of the face
    let floor=-99; for(const k of cols){ if(!k.active||k===c) continue; const px=fx+nx*0.6, pz=fz+nz*0.6; if(px>k.minX&&px<k.maxX&&pz>k.minZ&&pz<k.maxZ&&k.maxY<c.maxY&&k.maxY>floor) floor=k.maxY; }
    const normalReach=floor+1.27+2.45, runReach=floor+1.27+0.75+2.45;
    for(const k of cols){ if(!k.active||k===c||!k.ledge) continue;
      const dx=Math.max(k.minX-Math.max(c.minX,Math.min(fx,c.maxX)),0,Math.min(c.minX,fx)-k.maxX), d=Math.hypot(Math.max(k.minX-c.maxX,0,c.minX-k.maxX), Math.max(k.minZ-c.maxZ,0,c.minZ-k.maxZ));
      if(d>9) continue; if(k.maxY>normalReach && k.maxY<=runReach) out.push({face:[+c.minX.toFixed(1),+c.maxX.toFixed(1),+(-c.maxZ).toFixed(1),+(-c.minZ).toFixed(1),f], floor:+floor.toFixed(2), ledge:[+k.minX.toFixed(1),+k.maxX.toFixed(1),+(-k.maxZ).toFixed(1),+(-k.minZ).toFixed(1),+k.maxY.toFixed(2)]}); } } }
  return out; };
`;
const jobs = [];
const add = (area, name, body) => jobs.push({ url: `${base}?area=${area}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f02/r-area-${name}.json` });
add('1', 'a1', String.raw`
  let r=wallRun(-33,0.2,0.15,'KeyD','KeyW',0.62);
  check('Area 1 teaching spot: the cinema front can be wall-run from the start street, over the low crates', r, r.wr===1 && r.run>5 && r.E>-25.5 && Math.abs(r.H-0.15)<0.05);
  check('Area 1 teaching spot: the coins along the run are collected', r, r.coins>=4);
  const cr=g.level.smashables.filter(s=>!s.bkind && s.collider.minX>-29.2 && s.collider.maxX<-25.2 && -s.collider.maxZ<0.6);
  check('Area 1 teaching spot: the run passes over the crates (all 4 still whole)', {n:cr.length, broken:cr.filter(s=>s.broken).length}, cr.length===4 && cr.every(s=>!s.broken));
  // missing it: no wall run, he just runs into the crates and nothing bad happens
  // (merge, 14 Dec: both the combat and enemies pillars made thugs' punches land; the start street's thugs are cleared
  // and health reset first: this check is about the wall-run spot)
  T.quiet(); P.hp=100; tp(-33,0.2,0.15,Math.PI/2); g.manualStep(0.1); keys(['KeyD'],true); g.manualStep(1.6); keys(['KeyD'],false); g.manualStep(0.5);
  check('Area 1 teaching spot: missing it costs nothing (stopped by the crates, no fall, no harm)', {E:+b.x.toFixed(2), H:+b.y.toFixed(2), hp:P.hp}, b.x<-28.4 && P.hp===100);
  r=wallRun(29.6,0.2,0.15,'KeyD','KeyW',0.4);
  check('Area 1: the east arcade can be wall-run', r, r.wr===1 && r.run>4);
  r=wallRun(22,53.15,0,'KeyD','KeyW',0.45);
  check('Area 1: the wharf store at the north of the yard can be wall-run', r, r.wr===1 && r.run>4);
  // the old untagged walls: the tenement front (with the fire escape) gives no wall run
  // (15 Dec: every building wall opened, but this one stays closed: a run there reaches a ledge out of order, W.noWallRun)
  r=wallRun(-14.8,-0.85,0.15,'KeyD','KeyW',0.3);
  check('Area 1: an untagged wall (the tenement front) gives no wall run', r, r.wr===0);
  const sp=skipProbe(); check('Area 1 skip probe: ledges a wall run newly brings into reach (each one reviewed in CONTEXT.md)', sp, true);
`);
add('2', 'a2', String.raw`
  let r=wallRun(-29.2,32.9,0.15,'KeyD','KeyW',0.4);
  check('Area 2: the warehouse north wall can be wall-run over the low cargo', r, r.wr===1 && r.run>5);
  const cr=g.level.smashables.filter(s=>!s.bkind && -s.collider.minZ>32.5 && -s.collider.maxZ<33.6 && s.collider.maxX<-16.5 && s.collider.minX>-25);
  check('Area 2: the run passes over the cargo (all still whole)', {n:cr.length, broken:cr.filter(s=>s.broken).length}, cr.length===7 && cr.every(s=>!s.broken));
  const sp=skipProbe(); check('Area 2 skip probe: ledges a wall run newly brings into reach (reviewed in CONTEXT.md)', sp, true);
`);
add('3', 'a3', String.raw`
  let r=wallRun(18.4,32.45,6.8,'KeyD','KeyW',0.62);
  check('Area 3: the E9 brick wall at the back of the scaffold roof can be wall-run (3.4 m wall)', r, r.wr===1 && r.run>2.0 && r.H>6.7);
  r=wallRun(12.6,32.45,6.8,'KeyD','KeyW',0.3);
  check('Area 3: the E8 brick wall can be wall-run (it ends at the shaft, over the roof)', r, r.wr===1 && r.H>6.7);
  const sp=skipProbe(); check('Area 3 skip probe: ledges a wall run newly brings into reach (reviewed in CONTEXT.md)', sp, true);
`);
fs.writeFileSync('tools/checks/f02/areas.json', JSON.stringify(jobs));
