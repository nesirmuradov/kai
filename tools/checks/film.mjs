// 18 Dec: films a move close up from the side, frame by frame, into one sheet's worth of pictures, and measures it
// (the user: "Check them frame by frame"). node tools/checks/film.mjs <flip|bar|barfront|rope> <outdir> <tag>  -> writes <outdir>/<tag>-<move>.json
// (the job for tools/shot.mjs); then: python3 tools/checks/filmsheet.py <outdir> <tag>-<move>
import fs from 'fs';
const H = fs.readFileSync(new URL('./a1/helpers.js', import.meta.url), 'utf8');
const [, , move, out, tag] = process.argv;
const lib = String.raw`const THREE=await import('three'); const {g,tp}=T; g.manual=true; T.quiet(); g.pipe.look.hud=false; g.pipe.look.vcr=false; g.pipe.applyLook&&g.pipe.applyLook();
g.pipe.setGrade({lift:[0.06,0.06,0.07],gain:[2.1,2.1,2.0],sat:1.0}); const P=g.player,b=P.b;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const off=()=>['KeyW','KeyA','KeyS','KeyD','Space'].forEach(k=>g.hold(k,false));
window.F={THREE,until,off,cam:null,last:null};
window.F.measure=()=>{ const c=P.c,V=(n)=>c.boneWorld(n,new THREE.Vector3()); const L=V('LeftHand'),R=V('RightHand'),h=V('Hips'),n=V('Neck'),lf=V('LeftFoot'),rf=V('RightFoot'); const m=[(L.x+R.x)/2,(L.y+R.y)/2,(L.z+R.z)/2];
  const jump=F.last?Math.hypot(h.x-F.last[0],h.y-F.last[1],h.z-F.last[2]):0; F.last=[h.x,h.y,h.z];
  const sw=P.sw; let grip=null; if(sw){ const G=sw.kind==='pole'?[sw.hx,sw.hy,sw.hz]:sw.kind==='rope'?(()=>{const p=g.swing.pointAt(sw.R,sw.s);return [p.x,p.y,p.z];})():null; if(G) grip=+Math.hypot(m[0]-G[0],m[1]-G[1],(sw.kind==='pole'?0:m[2]-G[2])).toFixed(3); }
  const up=new THREE.Vector3(n.x-h.x,n.y-h.y,n.z-h.z).normalize();
  return {st:P.state,clip:c.current,ct:+c.time.toFixed(2),y:+b.y.toFixed(2),th:sw?Math.round(sw.th*57.3):null,grip,hips:[+h.x.toFixed(2),+h.y.toFixed(2),+h.z.toFixed(2)],hipStep:+jump.toFixed(3),upY:+up.y.toFixed(2),feetY:+Math.min(lf.y,rf.y).toFixed(2),yaw:+P.yaw.toFixed(2)}; };
window.F.aim=()=>{ if(F.cam) g.cam.override=F.cam(); g.cam.apply(0); };`;
const setup = {
  flip: `F.off(); tp(-28,-1.45,1.2,0); g.manualStep(0.3); F.cam=()=>({pos:[-22.2,b.y*0.6+2.0,3.0],look:[-28,b.y*0.6+1.6,3.0],fov:46}); g.hold('KeyW',true); g.hold('Space',true); g.press('Space'); F.until(()=>P.state==='wallRun'&&P.wr&&P.wr.up,1.5); g.hold('Space',false); g.manualStep(0.22); g.hold('KeyW',false); g.press('Space');`,
  bar: `const SW=g.level.swingRigs; const z=-(SW.pole.n[0]+SW.pole.n[1])/2; F.off(); for(const R of g.swing.ropes){R.th=0;R.w=0;} Object.assign(b,{x:-24,y:0,z,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=Math.PI/2; F.cam=()=>({pos:[SW.pole.barE+0.4,SW.pole.barH-0.7,z+5.2],look:[SW.pole.barE+0.4,SW.pole.barH-0.7,z],fov:46}); g.hold('KeyD',true); let j=false; F.until(()=>{ if(!j&&b.x>SW.pole.take[1]-0.5){ g.press('Space'); j=true; } const p=SW.pole; return j&&b.x>p.barE-1.0; },3); g.hold('KeyD',false);`,
  rope: `const SW=g.level.swingRigs; const z=-(SW.rope.n[0]+SW.rope.n[1])/2; F.off(); for(const R of g.swing.ropes){R.th=0;R.w=0;R.lockT=0;R.held=false;g.swing.place(R);} Object.assign(b,{x:-1,y:0,z,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=Math.PI/2; F.cam=()=>({pos:[SW.rope.e+0.3,2.2,z+8.5],look:[SW.rope.e+0.3,2.2,z],fov:46}); g.hold('KeyD',true); let j=false; F.until(()=>{ if(!j&&b.x>SW.rope.take[1]-0.4){ g.press('Space'); j=true; } return P.state==='swing'||(j&&b.x>SW.rope.e-1.0); },3); g.hold('KeyD',false);`,
};
setup.barfront = setup.bar;
const n = move === 'flip' ? 30 : move === 'bar' ? 42 : 36, step = move === 'flip' ? 2 : move === 'bar' ? 5 : 3;
const jobs = [{ url: 'http://localhost:5310/kai-stunts/index.html?area=lab&test', wait: 9000 }, { js: H, after: 50 },
  { js: `${lib} ${setup[move]} F.rows=[]; F.aim(); return 'ready '+P.state;`, after: 80 }];
for (let i = 0; i < n; i++) {
  const let_go = move === 'barfront' ? `if(!F.gone&&P.sw&&P.sw.t>0.2&&P.sw.th*57.3>50){ F.gone=true; g.press('Space'); }` : move === 'rope' ? `if(!F.gone&&P.sw&&P.sw.t>0.2&&P.sw.th*57.3>30){ F.gone=true; g.press('Space'); }` : '';
  jobs.push({ js: `const g=__kai,P=g.player,b=P.b; for(let k=0;k<${step};k++){ ${let_go} g.manualStep(1/60); const m=F.measure(); m.f=F.rows.length; F.rows.push(m); } F.aim(); return 1;`, after: 45 }, { out: `${out}/${tag}-${move}-${String(i).padStart(2, '0')}.png` });
}
jobs.push({ js: 'return JSON.stringify(F.rows);', save: `${out}/${tag}-${move}-rows.json` });
fs.writeFileSync(`${out}/${tag}-${move}.json`, JSON.stringify(jobs));
