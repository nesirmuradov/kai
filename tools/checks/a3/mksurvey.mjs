// Camera survey: every walkable surface at about 1 m spacing, plus the lift at both stops and mid-way.
// FAIL = rays to Kai's head, chest and feet all blocked; also the surface under Kai must be visible.
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a3/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=3&test&noextras&nohazards&noentrances';
const steps = String.raw`
const THREE = await import('three');
const {g,check}=T; const A=g.area, L=A.L; g.manual=true; A.updateEncounters=()=>{}; A.spawnLeung=()=>{};
A.dropLadder(L.ladders2.K1); A.dropLadder(L.ladders2.K3); g.manualStep(2);
for (const [n,m] of Object.entries(L.groups)) m.name=n;
L.lift.mesh.name='lift'; L.cases.forEach((c,i)=>c.mesh.name='case'+i);
const root=L.W.group;
const visible=(o)=>{ for(let x=o; x; x=x.parent){ if(!x.visible) return false; } return true; };
const meshes=[]; root.traverse(o=>{ if(o.isMesh) meshes.push(o); });
const nameOf=(o)=>{ for(let x=o; x; x=x.parent) if(x.name) return x.name; return 'static'; };
const rc=new THREE.Raycaster();
const blockedBy=(from,to)=>{ const d=to.clone().sub(from); const len=d.length(); rc.set(from,d.normalize()); rc.far=len-0.35; rc.near=0.05;
  const hits=rc.intersectObjects(meshes,false).filter(h=>visible(h.object)); if(!hits.length) return null; const nm=nameOf(hits[0].object); return nm==='static' ? 'static@'+[hits[0].point.x.toFixed(1),(-hits[0].point.z).toFixed(1),hits[0].point.y.toFixed(1)].join(',') : nm; };
const cols=L.colliders;
const free=(x,y,z)=>{ for(const c of cols){ if(!c.active) continue; if(c.maxY<=y+0.06||c.minY>=y+1.7) continue;
  const cx=Math.max(c.minX,Math.min(x,c.maxX)), cz=Math.max(c.minZ,Math.min(z,c.maxZ)); if((x-cx)**2+(z-cz)**2<0.3*0.3) return false; } return true; };
const S=[['A1',-5,12,-8,0,0],['A3',-6,12,2.6,16,3],['A5',12,20,8,13,3],['A6',-18,-6,8,13,3],['A7',20,24,9,10.4,3],['A8',24,34,3,14,3],
 ['E1',12,20,13,16,4.2],['E2-4',15,18,16,22,4.2],['E5',12,20,22,24,4.2],['E6',12,30,24,33,6.8],['E7',20,23,14,24,6.8],['E8',14,18,33,37,12],['E9',20.6,24,33,37,12],
 ['E10',18,20.6,33,37,6.8],['E11',12,26,37,41,12],['E13',26,34,37,38.4,12],['E14',9,12,38,39.6,12],['E15',24,26,33,37,12],
 ['W1',-18,-10,13,16,4.2],['W2',-27,-12,16,26,7],['W3',-21,-15,26,32,12],['W4',-21,-17,32,40,12],['W5',-17,-9,38,39.6,12],
 ['W7',-29,-27,20,24,8],['W8',-33,-30,20,24,10],['W9',-33,-30,16,19,7],['W10',-30,-27,17,18.5,7],
 ['T1',-9,9,29,40,12],['T2',5,8,30,33,13.1],['D1',-13.7,13.7,47.3,64.7,16.5],['D17',14,19,53,57,18.9]];
const pts=[];
for (const [lab,e0,e1,n0,n1,h] of S) for(let e=e0+0.45; e<=e1-0.44; e+=1) for(let n=n0+0.45; n<=n1-0.44; n+=1) if(free(e,h,-n)) pts.push([lab,+e.toFixed(2),+n.toFixed(2),h]);
const p=g.player, b=p.b, fails=[], warns=[], surf=[];
const look=(lab,e,n,h)=>{
  Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true,h:1.72}); p.setState('ground'); p.c.setProcedural(null,0,0.01);
  g.manualStep(1/60);
  const z=g.cam.zone; if(z){ if(z.cam.dist) g.cam.dist=z.cam.dist; if(z.cam.pitch) g.cam.pitch=z.cam.pitch; } else { g.cam.dist=8.4; g.cam.pitch=39; }
  Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0}); g.cam.snap(b.x,b.y,b.z); g.manualStep(1/60); g.cam.snap(b.x,b.y,b.z);
  if (g.takes>1) { g.takes=1; }
  g.cam.cam.updateMatrixWorld(); root.updateMatrixWorld(true);
  const cp=g.cam.cam.position.clone();
  const r=[1.6,1.0,0.3].map(dy=>blockedBy(cp,new THREE.Vector3(e,h+dy,-n)));
  const nb=r.filter(Boolean).length;
  const rec={lab,E:e,N:n,H:h,by:r};
  if(nb===3) fails.push(rec); else if(nb===2) warns.push(rec);
  rc.set(new THREE.Vector3(e,h+0.4,-n),new THREE.Vector3(0,-1,0)); rc.far=0.8; rc.near=0;
  const hit=rc.intersectObjects(meshes,false)[0];
  if(hit && !visible(hit.object)) surf.push({lab,E:e,N:n,H:h,by:nameOf(hit.object)});
};
for(const q of pts) look(...q);
const C=L.lift, dyn=g.dyn; dyn.unlock(C);
for (const off of [0,2.25,4.5]) { dyn.placePlatform(C,off); C.running=false; for(const de of [-1,0,1]) for(const dn of [42.5,43.5,44.5]) look('T3',de,dn,12+off); }
check('Camera survey: Kai never fully hidden ('+pts.length+' spots + T3)', {fails:fails.slice(0,60), count:fails.length}, fails.length===0);
check('Camera survey: the surface under Kai is never hidden', {surf:surf.slice(0,30), count:surf.length}, surf.length===0);
return {results:T.results, warns:warns.slice(0,80), nWarn:warns.length, nPts:pts.length};
`;
writeFileSync('tools/checks/a3/survey.json', JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a3/survey-1.json' }]));
