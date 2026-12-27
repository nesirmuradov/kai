import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/s2/helpers.js', 'utf8');
const X = readFileSync('tools/checks/s2/mklab.mjs', 'utf8').match(/const X = String.raw`([\s\S]*?)`;/)[1];
const base = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked';
const J = [
  { url: base, wait: 6500 },
  { js: H, after: 50 },
  { js: X, after: 50 },
  {
    js: String.raw`
const {g,tp,st,off}=T; off();
const D=g.dyn, lf=g.level.lift, pb=g.player.b, K=g.level.planksList;

// 1. Hang on lift descending to H=1.0, then tap KeyS (1 frame) -> falls straight through concrete floor into -8 void!
D.resetPlatform(lf); lf.running=false; lf.clock=2+1.0/1.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock));
tp(16, 19.9, 0, Math.PI);
T.run(['KeyW'],{jumpWhen:(q,t)=>t>0.05, maxT:1.2, stopWhen:(q)=>q.st==='hang', settle:0.05});
lf.clock = 7.0; lf.running = true;
T.until(()=>lf.collider.maxY <= 1.02 || g.player.state !== 'hang', 5);
const takes0 = g.takes;
g.hold('KeyS', true); st(1/60); g.hold('KeyS', false);
const rightAfterTap = { st:g.player.state, y:+pb.y.toFixed(2), z:+pb.z.toFixed(2) };
let minY = pb.y;
for(let i=0;i<90;i++){ st(1/60); minY = Math.min(minY, pb.y); }
const hangDropThroughFloor = { rightAfterTap, minY:+minY.toFixed(2), takesDiff: g.takes - takes0, finalY:+pb.y.toFixed(2) };

// 2. Measure plank world Y right at t=0.05, 0.15, 0.25, 0.35 after collapse
D.resetPlanks();
tp(-12, 14, 1.0, Math.PI); st(1/60); // trigger shaking
Object.assign(pb, { x:-12, y:1.0, z:-11.5, vx:0, vy:0, vz:0 }); // move off without advancing time
T.until(()=>K[0].state==='fallen', 2);
const worldY = (grp) => {
  grp.updateMatrixWorld(true);
  let minY=Infinity, maxY=-Infinity, minX=Infinity, maxX=-Infinity;
  grp.traverse(o=>{
    if(!o.geometry) return;
    const pos=o.geometry.attributes.position, e=o.matrixWorld.elements;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      const wx=e[0]*x+e[4]*y+e[8]*z+e[12], wy=e[1]*x+e[5]*y+e[9]*z+e[13];
      if(wy<minY) minY=wy; if(wy>maxY) maxY=wy; if(wx<minX) minX=wx; if(wx>maxX) maxX=wx;
    }
  });
  return {minY:+minY.toFixed(2), maxY:+maxY.toFixed(2), minX:+minX.toFixed(2), maxX:+maxX.toFixed(2)};
};
const plankFall = [];
for (const dt of [0.05, 0.1, 0.1, 0.1]) {
  st(dt);
  plankFall.push({ t:+K[0].timer.toFixed(2), posY:+K[0].mesh.position.y.toFixed(2), rotZ:+K[0].mesh.rotation.z.toFixed(3), vis:K[0].mesh.visible, world:worldY(K[0].mesh) });
}
return { hangDropThroughFloor, plankFall };
`,
    save: 'tools/checks/rv2/p4.json',
  },
];
writeFileSync('tools/checks/rv2/probe4.json', JSON.stringify(J));
