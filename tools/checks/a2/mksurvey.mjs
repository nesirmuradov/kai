// Camera survey: every walkable surface at about 1 m spacing. Kai stands there, the camera and
// cutaways settle, then rays from the camera to Kai's head, chest and feet are tested against the
// visible level meshes. FAIL = all three blocked (Kai hidden); also checks the surface under Kai is visible.
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a2/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=2&test&noextras&nohazards&noentrances';
const steps = String.raw`
const THREE = await import('three');
const {g,check,quiet}=T; const A=g.area, L=A.L; g.manual=true; quiet();
for (const k of ['cold','service','freight','pier']) A.openGate(k,null);
L.lock.broken=true; L.gates.cage.collider.active=false; L.gates.cage.entry.mesh.visible=false; L.gates.cage.gone=true;
g.manualStep(3);
for (const [n,m] of Object.entries(L.groups)) m.name=n;
for (const [k,sc] of Object.entries(L.gates)) sc.entry.mesh.name='gate:'+k;
L.crane.mesh.name='crane';
const root=L.W.group;
const visible=(o)=>{ for(let x=o; x; x=x.parent){ if(!x.visible) return false; } return true; };
const fenceMat=L.W.mats.fence.material; const meshes=[]; root.traverse(o=>{ if(o.isMesh && o.material!==fenceMat) meshes.push(o); });
const nameOf=(o)=>{ for(let x=o; x; x=x.parent) if(x.name) return x.name; return 'static'; };
const rc=new THREE.Raycaster();
const blockedBy=(from,to)=>{ const d=to.clone().sub(from); const len=d.length(); rc.set(from,d.normalize()); rc.far=len-0.35; rc.near=0.05;
  const hits=rc.intersectObjects(meshes,false).filter(h=>visible(h.object)); if(!hits.length) return null; const nm=nameOf(hits[0].object); return nm==='static' ? 'static@'+[hits[0].point.x.toFixed(1),(-hits[0].point.z).toFixed(1),hits[0].point.y.toFixed(1)].join(',')+':'+(hits[0].object.material.uniforms?.uColor?.value?.getHexString?.()||'') : nm; };
const cols=L.colliders;
const free=(x,y,z)=>{ for(const c of cols){ if(!c.active) continue; if(c.maxY<=y+0.06||c.minY>=y+1.7) continue;
  const cx=Math.max(c.minX,Math.min(x,c.maxX)), cz=Math.max(c.minZ,Math.min(z,c.maxZ)); if((x-cx)**2+(z-cz)**2<0.3*0.3) return false; } return true; };
// walkable surfaces (map numbers): [label, e0, e1, n0, n1, h]
const S=[['D1',-19.6,9.6,-9.6,7.6,0.15],['tables',-14,-11,-6,-3,1.05],['tables',-14,-11,1,4,1.05],['tables',6,9,4,6,1.05],
 ['K1',10,29.6,-9.6,7.6,0.15],['K5K6',12,19,3.5,7.6,1],['K7',12,19,5.5,7.6,3.35],['K8',25,29,3.5,5.5,1],['K9',12,18,-9,-7,1],
 ['C1',20.4,25.6,8,19,0.15],['B1',6,29.6,19.4,33.6,0.15],['B8',25,28,30,32,0.75],['B9',7,11,22,26,2.8],['B10',6,11,26,30,5.6],
 ['W1',-29.6,5.6,8,33.6,0.15],['W16',0,4,14,18,2.75],['W17',0,4,18,21,5.6],['R1',0,4,21,26,5.6],['R2',-1,5.6,26,30,5.6],['R4',-26,-19,26,32,5.6],
 ['W18',-29,-26,11,19,7],['W19',-23.4,-21,11,19,8],['W20',-29,-21,19,21,7],
 ['P2',-20,20,34,43,0.15],['P21',-20,2,43,47,0.15],['P22',7,20,43,47,0.15],['P16',2,7,43,47,0.15],['boat',-27,-21,36,45,0.15],
 ['P10',-26,-22,41.5,44.5,3.15],['P11',13,17,37,41,2.65],['P12',13,17,41,45,7.65],['P13',17,24,42,44,7.65],['P14',-12,-9,47,50,-0.8],['P15',-12,-9,50,53,-1.75]];
const pts=[]; const STEP=0.5;
for (const [lab,e0,e1,n0,n1,h] of S) for(let e=e0+0.45; e<=e1-0.44; e+=STEP) for(let n=n0+0.45; n<=n1-0.44; n+=STEP) if(free(e,h,-n)) pts.push([lab,+e.toFixed(2),+n.toFixed(2),h]);
// the crane at both stops (Kai riding)
const C=L.crane, dyn=g.dyn;
// build/features: the floor scan pins the crane at its home stop. It moves during the ~9,700 spots, so
// where it crossed the camera's line depended on load time (a timing-only failure at P2 near E -7).
// The crane itself is checked at both stops and mid-way below.
dyn.placePlatform(C,0); C.clock=1e9;
const p=g.player, b=p.b, fails=[], warns=[], surf=[];
const look=(lab,e,n,h)=>{
  Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true,h:1.72}); p.setState('ground'); p.c.setProcedural(null,0,0.01);
  g.manualStep(1/60);
  // settle the zone's distance and pitch at once, then one more step for cutaways and camera
  const z=g.cam.zone; if(z){ if(z.cam.dist) g.cam.dist=z.cam.dist; if(z.cam.pitch) g.cam.pitch=z.cam.pitch; } else { g.cam.dist=8.4; g.cam.pitch=39; }
  Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0}); g.cam.snap(b.x,b.y,b.z); g.manualStep(1/60); g.cam.snap(b.x,b.y,b.z);
  g.cam.cam.updateMatrixWorld(); root.updateMatrixWorld(true);
  const cp=g.cam.cam.position.clone();
  const r=[1.6,1.0,0.3].map(dy=>blockedBy(cp,new THREE.Vector3(b.x,b.y+dy,b.z)));
  const nb=r.filter(Boolean).length;
  const rec={lab,E:e,N:n,H:+b.y.toFixed(2),by:r};
  if(nb===3) fails.push(rec); else if(nb===2) warns.push(rec);
  // the surface under Kai must be visible
  rc.set(new THREE.Vector3(b.x,b.y+0.4,b.z),new THREE.Vector3(0,-1,0)); rc.far=0.8; rc.near=0;
  const hit=rc.intersectObjects(meshes,false)[0];
  if(hit && !visible(hit.object)) surf.push({lab,E:e,N:n,H:+b.y.toFixed(2),by:nameOf(hit.object)});
};
for(const q of pts) look(...q);
// riding the crane at both stops and mid-way
for (const off of [0,-6,-12]) { dyn.placePlatform(C,off); C.clock=1e9; const cx=(C.collider.minX+C.collider.maxX)/2; for(const de of [-1,0,1]) for(const dn of [-1,0,1]) look('R3',cx+de,28+dn,5.6); }
check('Camera survey: Kai never fully hidden ('+pts.length+' spots + R3)', {fails:fails.slice(0,40), count:fails.length}, fails.length===0);
check('Camera survey: the surface under Kai is never hidden', {surf:surf.slice(0,30), count:surf.length}, surf.length===0);
return {results:T.results, warns, nPts:pts.length};
`;
writeFileSync('tools/checks/a2/survey.json', JSON.stringify([{ url, wait: 10000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a2/survey-1.json' }]));
