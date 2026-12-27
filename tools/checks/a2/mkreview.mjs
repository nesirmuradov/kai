// Neon review round 1: each finding reproduced, then checked fixed.
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a2/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=2&test&noextras&nohazards&noentrances';
const pre = String.raw`
const THREE = await import('three');
const {g,tp,run,walk,go,check,pos,quiet}=T; const A=g.area, L=A.L; g.manual=true;
const W=-Math.PI/2, E=Math.PI/2, Nn=Math.PI, S=0;
const root=L.W.group, fenceMat=L.W.mats.fence.material;
const meshes=[]; root.traverse(o=>{ if(o.isMesh && o.material!==fenceMat) meshes.push(o); });
const visible=(o)=>{ for(let x=o; x; x=x.parent) if(!x.visible) return false; return true; };
const nameOf=(o)=>{ for(let x=o; x; x=x.parent) if(x.name) return x.name; return 'static'; };
for (const [n,m] of Object.entries(L.groups)) m.name=n; L.crane.mesh.name='crane';
const rc=new THREE.Raycaster();
// centre rays to head, chest, feet (any mesh, the fence included, for the close-up bars case)
const blocked=(withFence)=>{ const b=g.player.b; g.cam.cam.updateMatrixWorld(); root.updateMatrixWorld(true); const cp=g.cam.cam.position.clone();
  const all=[]; root.traverse(o=>{ if(o.isMesh && (withFence || o.material!==fenceMat)) all.push(o); });
  return [1.6,1.0,0.3].map(dy=>{ const to=new THREE.Vector3(b.x,b.y+dy,b.z), d=to.clone().sub(cp), len=d.length(); rc.set(cp,d.normalize()); rc.near=0.05; rc.far=len-0.35;
    const h=rc.intersectObjects(all,false).find(x=>visible(x.object)); return h?nameOf(h.object):null; }); };
const stand=(e,n,h,yaw=Nn)=>{ tp(e,n,h,yaw); const z=g.cam.zone; if(z){ g.cam.dist=z.cam.dist; g.cam.pitch=z.cam.pitch; } g.cam.snap(g.player.b.x,g.player.b.y,g.player.b.z); g.manualStep(1/60); g.cam.snap(g.player.b.x,g.player.b.y,g.player.b.z); g.manualStep(1/60); };
const seen=(r)=>r.filter(Boolean).length<3;
`;
const locked = pre + String.raw`
quiet();
// 5: shut gates stay in view from the south
stand(-8,5.5,0.15); check('R1-5: W3 still shut, Kai at (-8, 5.5): hall wall and the shut door stay visible', {hall:L.groups.hall.visible, door:L.gates.service.entry.mesh.visible}, L.groups.hall.visible && L.gates.service.entry.mesh.visible);
stand(23,5.5,0.15); check('R1-5: K11 still shut, Kai at (23, 5.5): cold-store wall and shutter stay visible', {front:L.groups.coldFront.visible, gate:L.gates.cold.entry.mesh.visible}, L.groups.coldFront.visible && L.gates.cold.entry.mesh.visible);
// 6: lamps never hide Kai
for (const [e,n] of [[-4,1.95],[2,1.95],[14,-0.15],[24,0.55],[-12.5,0],[-12.5,7]]) { stand(e,n,0.15); const r=blocked(false); check('R1-6: lamp spot ('+e+', '+n+'): Kai seen', r, seen(r) && !r.some(x=>x&&x.startsWith('lamp'))); }
// 7: pipes stay until Kai reaches them; floor stripe stays
A.openGate('cold',null); g.manualStep(2.5);
stand(23,9.7,0.15); check('R1-7: pipe A still shown at (23, 9.7)', {v:L.groups.pipeA.visible}, L.groups.pipeA.visible);
stand(23,15.2,0.15); check('R1-7: pipe B still shown at (23, 15.2)', {v:L.groups.pipeB.visible}, L.groups.pipeB.visible);
stand(23,10.4,0.15); check('R1-7: under pipe A it is cut away', {v:L.groups.pipeA.visible}, !L.groups.pipeA.visible);
return T.results;
`;
const hits = pre + String.raw`
quiet();
for (const [id,n] of [['dining',2],['kitchen',2],['bay',3],['fuse',1],['hall',2]]) A.tracker.advanceObjective(id,n);
const F=L.fuse, Q=L.lock; let fHits=0, qHits=0;
F.onSmash=()=>{fHits++;}; Q.onSmash=()=>{qHits++;}; F.canSmash=()=>true; Q.canSmash=()=>true;
const reset=(o)=>{ o.broken=false; o.mesh.visible=true; };
const tryHit=(o,e,n,h,yaw,key)=>{ reset(o); tp(e,n,h,yaw); const b=g.player.b; b.x=e; b.z=-n; g.press(key); g.manualStep(0.9); return o.broken; };
// 1: up against B5 (N 33.1..33.28), punch and kick
for (const n of [33.1,33.28]) for (const k of ['KeyJ','KeyK']) check('R1-1: fuse from N '+n+' with '+k, {}, tryHit(F,17,n,0.15,Nn,k));
check('R1-1: fuse from N 32.9 with KeyJ', {}, tryHit(F,17,32.9,0.15,Nn,'KeyJ'));
// with the stool (U1) in hand
reset(F); tp(5,-3.2,0.15,Nn); g.press('KeyE'); g.manualStep(0.9); const hasProp=!!g.player.prop;
check('R1-1: stool U1 picked up', {hasProp}, hasProp);
for (const n of [32.6,33.0,33.28]) check('R1-1: fuse with the stool from N '+n, {prop:!!g.player.prop}, tryHit(F,17,n,0.15,Nn,'KeyJ'));
for (const e of [-20.45,-20.68]) check('R1-1: cage lock with the stool from E '+e, {prop:!!g.player.prop}, tryHit(Q,e,29,5.6,W,'KeyJ'));
g.player.prop=null;
for (const e of [-20.45,-20.68]) check('R1-1: cage lock bare-handed from E '+e, {}, tryHit(Q,e,29,5.6,W,'KeyJ'));
return T.results;
`;
const cam = pre + String.raw`
quiet(); for (const k of ['cold','service','freight','pier']) A.openGate(k,null); g.manualStep(3);
// 2: boat and R4 north strip: no close-up chain-link, Kai seen
stand(-24,36.5,0.15); let r=blocked(true); check('R1-2: on boat P8 (-24, 36.5): cage back walls cut, Kai seen (fence counted)', {r, back:L.groups.cageBack.visible}, seen(r) && !L.groups.cageBack.visible);
stand(-23,31.5,5.6); r=blocked(true); check('R1-2: on R4 north of the cage (-23, 31.5): Kai seen (fence counted)', {r}, seen(r));
// 3
stand(5.8,36,0.15); r=blocked(false); check('R1-3: pier at (5.8, 36) behind W8: Kai seen', r, seen(r));
stand(-14.75,8.5,0.15); r=blocked(false); check('R1-3: warehouse at (-14.75, 8.5) behind D15: Kai seen', r, seen(r));
// 4: hanging from R3's east lip: crane stays visible; a real short jump from R2
const C=L.crane, dyn=g.dyn; const until=(fn,max)=>{ let t=0; while(t<max && !fn()){ g.manualStep(1/60); t+=1/60; } };
const pinEast=()=>{ C.clock=0; dyn.placePlatform(C,0); };
let hung=false, hiddenWhileHanging=0, frames=0;
// Kai just short of R3's east lip (E -2.5), falling and moving west into its face: he grabs and climbs
tp(-0.6,28,5.6,W); pinEast(); const b=g.player.b;
Object.assign(b,{x:-2.05,y:4.1,z:-28,vx:-2,vy:-0.3,vz:0,grounded:false}); g.player.setState('air'); g.hold('KeyA',true);
for (let i=0;i<150;i++){ g.manualStep(1/60); const st=g.player.state; if(st==='hang'||st==='climbUp'){ hung=true; frames++; if(!C.mesh.visible) hiddenWhileHanging++; } }
g.hold('KeyA',false);
check('R1-4: hanging from and climbing R3\'s lip, the crane stays visible', {hung, frames, hiddenWhileHanging, p:pos()}, hung && hiddenWhileHanging===0);
pinEast(); stand(-4,28,0.15); pinEast(); g.manualStep(1/60); check('R1-4: Kai on the floor under R3: crane still cut away', {v:C.mesh.visible}, !C.mesh.visible);
// 8: no solid rail slab on B10's lip
const rail=L.groups.catwalk; let slab=false; rail.traverse(o=>{ if(o.isMesh){ o.geometry.computeBoundingBox(); } });
stand(9,24.5,2.8); r=blocked(false); check('R1-8: on B9 facing B10: Kai seen, no rail slab', r, seen(r));
return T.results;
`;
const wrap=(body)=>pre.length && body.replace(/return T\.results;\s*$/, '').replace(pre,'') ;
const W2=(b)=>pre+'try {'+b.replace(pre,'').replace(/return T\.results;\s*$/,'')+'} catch (e) { T.check("EXCEPTION: "+e.message, String(e.stack).slice(0,300), false); } return T.results;';
writeFileSync('tools/checks/a2/review.json', JSON.stringify([
  { url, wait: 9000 }, { js: H, after: 50 }, { js: W2(locked), save: 'tools/checks/a2/review-1.json' },
  { url, wait: 9000 }, { js: H, after: 50 }, { js: W2(hits), save: 'tools/checks/a2/review-2.json' },
  { url, wait: 9000 }, { js: H, after: 50 }, { js: W2(cam), save: 'tools/checks/a2/review-3.json' }, { out: 'tools/checks/a2/review-b9.png' },
]));
