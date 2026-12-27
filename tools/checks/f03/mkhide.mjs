// Plan 03: a breakable must never hide Kai from the camera. For every walkable spot (1 m grid, every
// floor level) Kai stands there, the camera settles, and rays go from the camera to his head, chest and
// feet. FAIL = all three blocked and a breakable is among the blockers. Writes job-hide<area>.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
for (const a of ['1', '2', '3']) {
  const js = String.raw`
const THREE = await import('three');
const {g,check,quiet}=T; g.manual=true; quiet();
const A=g.area, L=g.level, cols=L.colliders, p=g.player, b=p.b;
if (A.openGate) for (const k of Object.keys(L.gates||{})) { try { A.openGate(k,null); } catch(e){} }
const brk=new Set(); for (const s of g.breakables.list) s.mesh.traverse(o=>{ if(o.isMesh) brk.add(o); });
const root=L.W.group; const meshes=[]; root.traverse(o=>{ if(o.isMesh) meshes.push(o); });
const visible=(o)=>{ for(let x=o; x; x=x.parent){ if(!x.visible) return false; } return true; };
const rc=new THREE.Raycaster();
const hits=(from,to)=>{ const d=to.clone().sub(from); const len=d.length(); rc.set(from,d.normalize()); rc.far=len-0.35; rc.near=0.05; return rc.intersectObjects(meshes,false).filter(h=>visible(h.object)); };
// floors: every collider top that's walkable (with 1.8 m of space above)
let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(const c of g.breakables.list){ x0=Math.min(x0,c.center.x); x1=Math.max(x1,c.center.x); z0=Math.min(z0,c.center.z); z1=Math.max(z1,c.center.z); }
x0-=4; x1+=4; z0-=10; z1+=4;
const spots=[];
for (let x=x0; x<=x1; x+=1) for (let z=z0; z<=z1; z+=1) {
  // only spots that have a breakable within 9 m to the south (toward the camera) and 2 m up or more
  const near=g.breakables.list.filter(s=>!s.broken && s.center.z>z && s.center.z-z<9 && Math.abs(s.center.x-x)<4);
  if (!near.length) continue;
  const tops=[]; for (const c of cols) { if(!c.active||c.noStand||c.tag==='breakable') continue; if(x>c.minX+0.2&&x<c.maxX-0.2&&z>c.minZ+0.2&&z<c.maxZ-0.2) tops.push(c.maxY); }
  for (const y of tops) {
    if (!near.some(s=>s.collider.maxY>y+0.8)) continue;
    let free=true; for (const c of cols){ if(!c.active||c.tag==='breakable') continue; if(c.maxY<=y+0.06||c.minY>=y+1.7) continue; const cx=Math.max(c.minX,Math.min(x,c.maxX)), cz=Math.max(c.minZ,Math.min(z,c.maxZ)); if((x-cx)**2+(z-cz)**2<0.09){ free=false; break; } }
    if (free) spots.push([x,y,z]);
  }
}
const fails=[];
for (const [x,y,z] of spots) {
  Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:true,h:1.72}); p.setState('ground'); g.manualStep(1/60);
  const zn=g.cam.zone; if(zn){ if(zn.cam.dist) g.cam.dist=zn.cam.dist; if(zn.cam.pitch) g.cam.pitch=zn.cam.pitch; } else { g.cam.dist=8.4; g.cam.pitch=39; }
  Object.assign(b,{x,y,z}); g.cam.snap(x,y,z); g.manualStep(1/60); g.cam.snap(x,y,z); g.cam.cam.updateMatrixWorld(); root.updateMatrixWorld(true);
  const cp=g.cam.cam.position.clone();
  const r=[1.6,1.0,0.3].map(dy=>hits(cp,new THREE.Vector3(x,y+dy,z)));
  if (r.every(h=>h.length) && r.some(h=>h.some(q=>brk.has(q.object)))) fails.push({E:+x.toFixed(1),N:+(-z).toFixed(1),H:+y.toFixed(2)});
}
check('Area ${a}: no breakable hides Kai from the camera ('+spots.length+' spots checked near them)', {fails:fails.slice(0,12), count:fails.length}, fails.length===0 && spots.length>20);
return T.results;`;
  const jobs = [{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js, save: `tools/checks/f03/r-hide${a}.json` }];
  fs.writeFileSync(`tools/checks/f03/job-hide${a}.json`, JSON.stringify(jobs));
}
