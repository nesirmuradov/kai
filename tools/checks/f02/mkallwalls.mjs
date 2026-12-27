// 15 Dec 2026 (the user: "yes, building walls"): every building wall can be wall-run (src/world/wallruns.js).
// Per area: how many faces are open, the shortcut probe over every runnable face (no ledge a run reaches that a plain
// jump can't), and a real run on opened walls. Writes allwalls.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,tp,check,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, cols=g.level.colliders.filter(c=>c.active!==false);
const keys=(ks,on)=>ks.forEach(k=>g.hold(k,on));
const inXZ=(c,x,z)=>x>c.minX&&x<c.maxX&&z>c.minZ&&z<c.maxZ;
const solidAt=(x,y,z)=>cols.some(c=>c.tag==='solid'&&inXZ(c,x,z)&&y>c.minY+0.02&&y<c.maxY-0.02);
// the shortcut probe: from every floor in front of every runnable face (sampled each metre), ledges within 7 m whose top
// a run and its jump-off reach (feet 1.27 + 0.75 up, grab 2.45 above the feet) and a plain jump doesn't
const probe=()=>{ const out=[]; let faces=0, auto=0;
  for(const c of cols){ if(!c.wallrun) continue; for(const f of c.wallrun){ faces++; if(c.autoRun&&c.autoRun.includes(f)) auto++;
    const nz=f==='pz'?1:0, nx=f==='px'?1:f==='nx'?-1:0, a0=nz?c.minX:c.minZ, a1=nz?c.maxX:c.maxZ;
    for(let u=a0+0.5;u<=a1-0.5;u+=1){ const x=nz?u:(nx>0?c.maxX+0.6:c.minX-0.6), z=nz?c.maxZ+0.6:u; const floors=new Set();
      for(const k of cols){ if(k===c||!inXZ(k,x,z)) continue; const top=k.maxY; if(top+0.9<c.minY||top+0.9>c.maxY) continue; if(solidAt(x,top+0.9,z)||solidAt(x,top+1.7,z)) continue; floors.add(top); }
      if(c.minY<=0.2 && !solidAt(x,0.9,z)) floors.add(0);
      for(const fl of floors) for(const k of cols){ if(k===c||!k.ledge||k.tag!=='solid') continue; if(!(k.maxY>fl+3.72&&k.maxY<=fl+4.47)) continue;
        const dx=Math.max(k.minX-x,0,x-k.maxX), dz=Math.max(k.minZ-z,0,z-k.maxZ); if(Math.hypot(dx,dz)<=7) out.push({face:[+c.minX.toFixed(1),+c.maxX.toFixed(1),+(-c.maxZ).toFixed(1),+(-c.minZ).toFixed(1),f], floor:+fl.toFixed(2), ledge:[+k.minX.toFixed(1),+k.maxX.toFixed(1),+(-k.maxZ).toFixed(1),+(-k.minZ).toFixed(1),+k.maxY.toFixed(2)]}); } } } }
  return {faces, auto, hits:out}; };
// a real run: Kai stands 0.6 m south of an opened south face (its middle, or a third along, away from ladders, which win) (on open ground), holds into it and east, jumps
const nearLadder=(x,z)=>g.level.ladders.some(L=>L.active!==false&&L.x!=null&&Math.hypot(L.x-x,L.z-z)<2.5);
const tryRun=(c)=>{ const fr=[0.5,0.3,0.7].find(f=>!nearLadder(c.minX+(c.maxX-c.minX)*f,c.maxZ+0.6)); if(fr===undefined) return null;
  const x=c.minX+(c.maxX-c.minX)*fr, z=c.maxZ+0.6; let fl=null;
  for(const k of cols){ if(k!==c&&inXZ(k,x,z)&&k.maxY+0.9>c.minY&&k.maxY+2.6<c.maxY&&!solidAt(x,k.maxY+0.9,z)&&!solidAt(x,k.maxY+1.7,z)&&(fl===null||k.maxY>fl)) fl=k.maxY; }
  if(fl===null && c.minY>-0.5 && c.minY<=0.2 && !solidAt(x,0.9,z) && !solidAt(x,1.7,z)) fl=0.1;
  if(fl===null) return null;
  keys(['KeyW','KeyA','KeyS','KeyD','Space'],false); P.hp=100; tp(x,-z,fl+0.05,0); g.manualStep(0.2); if(P.state!=='ground') return null;
  keys(['KeyW','KeyD'],true); g.hold('Space',true); g.press('Space'); let t=0, wr=false, x0=b.x;
  while(t<2.5){ if(t>0.35) g.hold('Space',false); g.manualStep(1/60); t+=1/60; if(P.state==='wallRun'&&P.wr&&P.wr.dir) wr=true; if(t>0.4&&b.grounded&&P.state!=='wallRun') break; }
  keys(['KeyW','KeyD','Space'],false); g.manualStep(0.3);
  return {face:[+c.minX.toFixed(1),+c.maxX.toFixed(1),+(-c.maxZ).toFixed(1)], wr, moved:+(b.x-x0).toFixed(2)}; };
const realRuns=()=>{ const res=[]; for(const c of cols){ if(!(c.autoRun&&c.autoRun.includes('pz'))||c.maxX-c.minX<4) continue; const r=tryRun(c); if(r) res.push(r); if(res.filter(r=>r.wr).length>=3||res.length>=8) break; } return res; };
`;
const jobs = [];
for (const a of ['1', '2', '3']) {
  jobs.push({ url: `${base}?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib};
    T.quiet(); const p=probe();
    check('Area ${a}: walls opened to wall runs and climbs (30 or more faces)', {faces:p.faces, auto:p.auto}, p.auto>=30);
    // (plan 31, 15 Dec: the user: "unreachable places becoming reachable ... its okay", "open everything": the probe now
    // only reports the ledges a sideways run newly reaches; the climb reaches far more, by design)
    check('Area ${a}: the shortcut probe (a report: new reach is allowed now)', {n:p.hits.length, first:p.hits.slice(0,5)}, true);
    const rr=realRuns();
    // (Area 3's building walls mostly rise out of the gaps between roofs, so only one has a floor in front to stand on)
    const need=${a==='3'?1:2};
    check('Area ${a}: Kai really runs along opened building walls (from a standing start, '+need+' or more)', rr, rr.filter(r=>r.wr).length>=need);
    return T.results;`, save: `tools/checks/f02/r-allwalls-${a}.json` });
}
// ?handpicked: only the old walls
jobs.push({ url: `${base}?area=1&test&noextras&handpicked`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; const p=probe(); check('?handpicked: only the hand-picked walls (Area 1: 3 faces)', p, p.faces===3 && p.auto===0); return T.results;`, save: 'tools/checks/f02/r-allwalls-h.json' });
fs.writeFileSync('tools/checks/f02/allwalls.json', JSON.stringify(jobs));
