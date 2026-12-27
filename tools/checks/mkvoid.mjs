// 17 Dec: where the play camera sees empty space below the horizon (no ground drawn: the fog colour shows).
// node tools/checks/mkvoid.mjs <out.json> [areas...]  -> a job file; each area returns its worst spots.
import fs from 'fs';
const H = fs.readFileSync(new URL('./a1/helpers.js', import.meta.url), 'utf8');
const out = process.argv[2], areas = process.argv.slice(3).length ? process.argv.slice(3) : ['1', '2', '3', 'chase', 'train', 'dojo'];
const js = String.raw`
const THREE=await import('three'); const {g,tp}=T; g.manual=true; T.quiet();
const P=g.player,b=P.b; let sc=null; P.c.root.traverseAncestors(o=>{ if(o.isScene) sc=o; });
const meshes=[]; sc.traverse(o=>{ if(o.isMesh && !o.isSkinnedMesh && o.visible && !(o.material&&o.material.uniforms&&o.material.uniforms.uFogOn&&o.material.uniforms.uFogOn.value===0) && !(o.material&&o.material.isMeshBasicMaterial&&o.material.transparent)) meshes.push(o); });
const vis=(o)=>{ for(let x=o;x;x=x.parent) if(!x.visible) return false; return true; };
const rc=new THREE.Raycaster(); rc.far=95;
const trails=(await import('./src/game/trails.js')).TRAILS[AREA]||[];
const pts=[]; for(const line of trails) for(let i=0;i<line.length-1;i++){ const [e0,n0,h0]=line[i],[e1,n1,h1]=line[i+1]; const L=Math.hypot(e1-e0,n1-n0), k=Math.max(1,Math.round(L/6)); for(let s=0;s<k;s++){ const u=s/k; pts.push([e0+(e1-e0)*u, n0+(n1-n0)*u, h0+(h1-h0)*u]); } }
if(!pts.length) pts.push([b.x,-b.z,b.y]);
const res=[];
for(const [e,n,h] of pts){
  tp(e,n,h,Math.PI); for(let i=0;i<20;i++) g.manualStep(1/60);
  const cam=g.cam.cam; cam.updateMatrixWorld(); let voidN=0, tot=0;
  for(let sy=-0.9; sy<=0.9; sy+=0.2) for(let sx=-0.95; sx<=0.95; sx+=0.19){
    rc.setFromCamera(new THREE.Vector2(sx,sy), cam); if(rc.ray.direction.y>-0.04) continue; tot++;
    const hit=rc.intersectObjects(meshes,false).find(q=>vis(q.object));
    if(!hit) voidN++;
  }
  res.push({E:+e.toFixed(1),N:+n.toFixed(1),H:+h.toFixed(1),voidPct:tot?Math.round(100*voidN/tot):0});
}
res.sort((a,b)=>b.voidPct-a.voidPct);
return JSON.stringify({area:AREA, spots:res.length, withVoid:res.filter(r=>r.voidPct>0).length, worst:res.slice(0,8)});`;
const jobs = [];
for (const a of areas) jobs.push({ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras&noentrances`, wait: 9000 }, { js: H, after: 50 }, { js: `const AREA='${a}'; ${js}` });
fs.writeFileSync(out, JSON.stringify(jobs));
