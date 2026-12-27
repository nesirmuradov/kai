import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/s2/helpers.js', 'utf8');
const X = readFileSync('tools/checks/s2/mklab.mjs', 'utf8').match(/const X = String.raw`([\s\S]*?)`;/)[1];
const base = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked';
const J = [];
const add = (name, url, js, wait = 6500, shot = null) => {
  J.push({ url, wait }, { js: H, after: 50 }, { js: X, after: 50 }, { js, save: `tools/checks/rv2/p3-${name}.json` });
  if (shot) J.push({ out: `tools/checks/rv2/${shot}` });
};

add('lift-eject', base, String.raw`
const {g,tp,pos,st,off}=T; off();
const D=g.dyn, lf=g.level.lift, pb=g.player.b;

// 1. Exact frame-by-frame capture of jumping on the rising lift (watch X/Z teleport!)
D.resetPlatform(lf); lf.clock = 2.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); lf.running = true;
tp(16, 22.5, lf.collider.maxY, Math.PI); st(0.2);
g.hold('Space', true); g.press('Space'); st(0.15); g.hold('Space', false);
const frames = [];
let ejected = null;
for (let i = 0; i < 45; i++) {
  const px0 = pb.x, pz0 = pb.z, py0 = pb.y;
  st(1/60);
  const dx = Math.hypot(pb.x - px0, pb.z - pz0);
  if (dx > 0.5 && !ejected) {
    ejected = { f: i, fromX: +px0.toFixed(2), fromZ: +pz0.toFixed(2), toX: +pb.x.toFixed(2), toZ: +pb.z.toFixed(2), jumpDist: +dx.toFixed(2), yBefore: +py0.toFixed(3), yAfter: +pb.y.toFixed(3), liftTop: +lf.collider.maxY.toFixed(3) };
  }
  if (i >= 12 && i <= 24) frames.push({ f:i, x:+pb.x.toFixed(2), z:+pb.z.toFixed(2), y:+pb.y.toFixed(3), liftTop:+lf.collider.maxY.toFixed(3), st:g.player.state, gr:pb.grounded });
}

// 2. Also test jumping onto the rising lift from the low deck while lift is mid-rise (H=1.5)
D.resetPlatform(lf); lf.clock = 2.33; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); lf.running = true;
tp(16, 17.8, 1.0, Math.PI);
let pMid = T.run(['KeyW'], { jumpWhen:(q)=>q.N>18.55, maxT:2, settle:0.3 });
const midRiseLand = { pMid, onLift: pb.ground === lf.collider, liftTop: +lf.collider.maxY.toFixed(2) };

// 3. Also test dropping from high deck (H=5.5) onto rising lift (H=3.5)
D.resetPlatform(lf); lf.clock = 3.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); lf.running = true;
tp(16, 22.5, 5.5, Math.PI); pb.grounded = false; g.player.setState('air'); pb.vy = 0;
let dropEject = null;
for (let i = 0; i < 60; i++) {
  const px0 = pb.x, pz0 = pb.z;
  st(1/60);
  const dx = Math.hypot(pb.x - px0, pb.z - pz0);
  if (dx > 0.5 && !dropEject) dropEject = { f:i, dx:+dx.toFixed(2), x:+pb.x.toFixed(2), z:+pb.z.toFixed(2), y:+pb.y.toFixed(2), liftTop:+lf.collider.maxY.toFixed(2) };
}
const dropFinal = { p: pos(), onLift: pb.ground === lf.collider };

// 4. Hang on lift descending to H=1.0, then drop with KeyS — check why KeyS didn't drop earlier!
D.resetPlatform(lf); lf.running=false; lf.clock=2+1.0/1.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock));
tp(16, 19.9, 0, Math.PI);
T.run(['KeyW'],{jumpWhen:(q,t)=>t>0.05, maxT:1.2, stopWhen:(q)=>q.st==='hang', settle:0.05});
lf.clock = 7.0; lf.running = true;
T.until(()=>lf.collider.maxY <= 1.02 || g.player.state !== 'hang', 5);
const hangBeforeS = { st:g.player.state, t:+g.player.t.toFixed(2), y:+pb.y.toFixed(2), L: g.player.ledge ? { fx:g.player.ledge.fx, fz:g.player.ledge.fz, top:+g.player.ledge.top.toFixed(2) } : null };
const takes0 = g.takes;
g.hold('KeyS', true);
st(0.05);
const wishDuringS = g.player.wish();
st(0.2);
const duringS = { st:g.player.state, y:+pb.y.toFixed(2), vy:+pb.vy.toFixed(2) };
g.hold('KeyS', false);
st(2.0);
const afterHangDrop = { st:g.player.state, y:+pb.y.toFixed(2), takesDiff: g.takes - takes0 };

return { ejected, frames, midRiseLand, dropEject, dropFinal, hangBeforeS, wishDuringS, duringS, afterHangDrop };
`);

add('cross-parry', base.replace('area=lab', 'area=lab&boss'), String.raw`
const {g,tp,st}=T;
const B=g.thugs.find(t=>t.isLeung), P=g.player;
for(const t of g.thugs) if(!t.isLeung){t.alive=false;t.state='gone';t.c.root.visible=false;}
g.rng = () => 0.1; P.invuln=0; P.hp=100; P.setState('ground'); tp(0,52,0,Math.PI);
B.phase=1; B.hp=24; B.vulnerable=false; B.setState('circle'); B.cool=0; T.place(B,0,53.4,0,0);
T.until(()=>B.state==='punch', 2);
Object.assign(P.b, { x:0, z:-49.5 }); // step out of punch 1 range without advancing time
T.until(()=>B.state==='cross', 2);
Object.assign(P.b, { x:0, z:B.b.z + 1.2 }); // step into cross range
const sc = g.moves.punch2.strikes[0];
T.until(()=>B.state==='cross' && B.c.time>=sc.t-0.12, 2);
g.press('KeyQ'); g.hold('KeyQ', false); st(0.25);
return { st:B.state, hp:P.hp, pops:T.pops.slice(-3) };
`);

// Test plank falling visual on lab plank AND verify east-side plank shooting upward
add('plank-shot', base, String.raw`
const {g,tp,st,off}=T; off();
const K=g.level.planksList;
tp(-12,14,1.0,Math.PI); st(0.15);
tp(-12,11.5,1.0,Math.PI);
st(0.95); // right at collapse + 0.1s
st(0.25); // 0.2s into fall
return { t:+K[0].timer.toFixed(2), posY:+K[0].mesh.position.y.toFixed(2), rotZ:+K[0].mesh.rotation.z.toFixed(2) };
`, 6500, 'plank-fall.png');

writeFileSync('tools/checks/rv2/probes3.json', JSON.stringify(J));
console.log('wrote probes3.json');
