import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/s2/helpers.js', 'utf8');
const X = readFileSync('tools/checks/s2/mklab.mjs', 'utf8').match(/const X = String.raw`([\s\S]*?)`;/)[1];
const base = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked';
const J = [];
const add = (name, url, js, wait = 6500, shot = null) => {
  J.push({ url, wait }, { js: H, after: 50 }, { js: X, after: 50 }, { js, save: `tools/checks/rv2/p2-${name}.json` });
  if (shot) J.push({ out: `tools/checks/rv2/${shot}` });
};

// 1. Platform deep dive: jumpOnLift trace + hangDrop at bottom + climbUp on descending lift + startOnBoard/locked/sine
add('platforms2', base, String.raw`
const {g,tp,pos,st,off}=T; off();
const D=g.dyn, cr=g.level.crane, lf=g.level.lift, pb=g.player.b;

// 1a: Jump UP while riding lift moving UP — trace!
D.resetPlatform(lf); lf.clock = 2.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); lf.running = true;
tp(16, 22.5, lf.collider.maxY, Math.PI); st(0.2);
const beforeJump = { y:+pb.y.toFixed(3), liftY:+lf.collider.maxY.toFixed(3), onLift: pb.ground===lf.collider };
g.hold('Space', true); g.press('Space'); st(0.15); g.hold('Space', false);
const trace = [];
for (let i = 0; i < 90; i++) {
  st(1/60);
  if (i % 5 === 0 || (pb.grounded && trace.length < 40)) {
    trace.push({ f:i, y:+pb.y.toFixed(2), vy:+pb.vy.toFixed(2), liftY:+lf.collider.maxY.toFixed(2), st:g.player.state, gr:pb.grounded, onLift:pb.ground===lf.collider });
  }
}
const afterJump = { y:+pb.y.toFixed(3), liftY:+lf.collider.maxY.toFixed(3), st:g.player.state, onLift: pb.ground===lf.collider };

// 1b: Hang on lift at H=2.0, let lift go down to H=1.0, then press S to drop off hang!
D.resetPlatform(lf); lf.running=false; lf.clock=2+1.0/1.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock));
tp(16, 19.9, 0, Math.PI);
T.run(['KeyW'],{jumpWhen:(q,t)=>t>0.05, maxT:1.2, stopWhen:(q)=>q.st==='hang', settle:0.05});
const L0 = g.player.ledge ? { fx:g.player.ledge.fx, fz:g.player.ledge.fz, top:+g.player.ledge.top.toFixed(2) } : null;
lf.clock = 7.0; lf.running = true;
T.until(()=>lf.collider.maxY <= 1.02 || g.player.state !== 'hang', 5);
const atBottom = { st:g.player.state, y:+pb.y.toFixed(2), liftY:+lf.collider.maxY.toFixed(2), camYaw:+g.cam.yaw.toFixed(2) };
const takes0 = g.takes;
g.hold('KeyS', true); st(0.2); g.hold('KeyS', false);
const rightAfterS = { st:g.player.state, y:+pb.y.toFixed(2), vy:+pb.vy.toFixed(2) };
st(1.5);
const afterFall = { st:g.player.state, y:+pb.y.toFixed(2), takesDiff: g.takes - takes0 };

// 1c: ClimbUp onto crane while crane is moving sideways (west at -2 m/s) — check slip/ground
D.resetPlatform(cr); cr.clock = 2.0; D.placePlatform(cr, D.offsetAt(cr, cr.clock)); cr.running = true;
// crane top is 1.0 (not ledge grabbable from H=0 since 1.0 < 1.45), test climbUp on DESCENDING lift instead!
D.resetPlatform(lf); lf.running=false; lf.clock=7 + 1.5/1.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); // H=4.0, moving down
// actually at H=2.2 moving down: 7 + 3.3/1.5 = 9.2
lf.clock = 9.2; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); // H=2.2
tp(16, 19.9, 0, Math.PI);
T.run(['KeyW'],{jumpWhen:(q,t)=>t>0.05, maxT:1.2, stopWhen:(q)=>q.st==='hang', settle:0.05});
lf.running = true; st(0.2); g.press('Space');
T.until(()=>g.player.state==='ground', 3);
const afterClimbDesc = { st:g.player.state, grounded:pb.grounded, onLift:pb.ground===lf.collider, y:+pb.y.toFixed(2), liftY:+lf.collider.maxY.toFixed(2) };
st(0.05);
const nextFrameDesc = { st:g.player.state, grounded:pb.grounded, onLift:pb.ground===lf.collider, y:+pb.y.toFixed(2), liftY:+lf.collider.maxY.toFixed(2) };

// 1d: startOnBoard and locked/unlock test
const mSave = { ...lf.motion };
lf.motion.startOnBoard = true; lf.motion.locked = true;
D.resetPlatform(lf); st(1.0);
const stayedStoppedWhileLocked = lf.clock === 0 && !lf.running;
D.unlock(lf); st(0.5);
const stayedStoppedUntilBoarded = lf.clock === 0 && !lf.running;
tp(16, 22.5, lf.collider.maxY, Math.PI); st(0.3);
const startedWhenBoarded = lf.running && lf.clock > 0;
Object.assign(lf.motion, mSave);

return { beforeJump, afterJump, trace: trace.slice(0, 12), L0, atBottom, rightAfterS, afterFall, afterClimbDesc, nextFrameDesc, stayedStoppedWhileLocked, stayedStoppedUntilBoarded, startedWhenBoarded };
`);

// 2. Boss: leapWind mark stuck ON + cross parry debug + downAt:5 + skip phase 2 + Kai death mid-fight
add('boss2', base.replace('area=lab', 'area=lab&boss'), String.raw`
const {g,tp,pos,st}=T;
const B=g.thugs.find(t=>t.isLeung), P=g.player;
for(const t of g.thugs) if(!t.isLeung){t.alive=false;t.state='gone';t.c.root.visible=false;}

// 2a: Interrupt Leung during leapWind on an EVEN flash (t = 0.04, mark.visible === true)
P.invuln=99; tp(0, 56, 0, Math.PI); T.place(B, 0, 58, 0, 0);
B.phase = 2; B.setState('circle'); B.startLeap(P, false);
st(0.04); // floor(0.04*12)=0 (even) -> mark.visible === true!
const markBeforeHit = B.mark.visible;
B.takeHit(P, { dmg: 2, heavy: true });
st(3.0);
const markStillVisibleAfter3s = B.mark.visible;
const stateAfter3s = B.state;

// 2b: Cross parry debug
B.mark.visible = false;
g.rng = () => 0.1; P.invuln=0; P.hp=100; P.setState('ground'); tp(0,52,0,Math.PI);
B.phase=1; B.hp=24; B.vulnerable=false; B.setState('circle'); B.cool=0; T.place(B,0,53.4,0,0);
T.until(()=>B.state==='punch', 2);
// step back so punch 1 misses
tp(0, 49.5, 0, Math.PI);
T.until(()=>B.state==='cross', 2);
// step in range for cross
tp(0, 52.3, 0, Math.PI);
const sc = g.moves.punch2.strikes[0];
T.until(()=>B.state==='cross' && B.c.time>=sc.t-0.12, 2);
const beforeCrossParry = { st:B.state, cTime:+B.c.time.toFixed(3), stT:+sc.t.toFixed(3), dist:+Math.hypot(B.b.x-P.b.x, B.b.z-P.b.z).toFixed(2), pState:P.state };
g.press('KeyQ'); g.hold('KeyQ',false); st(0.3);
const afterCrossParry = { st:B.state, hp:P.hp, pState:P.state, struck:B.struck, pops:T.pops.slice(-3) };

// 2c: 5 hits in a row (downAt: 5) with vulnerable=false
P.invuln=99; B.phase=3; B.hp=20; B.vulnerable=false; B.setState('circle'); B.cool=99; B.recent=0; B.recentT=0;
let flooredAt = 0;
for(let i=1;i<=6;i++){ B.takeHit(P, { dmg: 1 }); if(B.state==='down'){ flooredAt = i; break; } }

// 2d: Skip phase 2 (20 HP -> 7 HP in one hit)
B.phase=1; B.hp=20; B.maxHp=24; B.vulnerable=false; B.calledHelpers=false; B.setState('circle'); B.cool=99;
B.takeHit(P, { dmg: 13 });
st(2.5);
const afterSkip = { phase:B.phase, st:B.state, helpers:B.helpers.length };

// 2e: Full 24 HP phase progression check
B.phase=1; B.hp=24; B.maxHp=24; B.vulnerable=false; B.calledHelpers=false; B.helpers=[]; B.setState('circle'); B.cool=99;
B.takeHit(P, { dmg: 8 }); st(2.0);
const at16 = { phase:B.phase, helpers:B.helpers.filter(h=>h.alive).length };
B.takeHit(P, { dmg: 8 }); st(2.0);
const at8 = { phase:B.phase, helpers:B.helpers.filter(h=>h.alive).length };
// Kill Leung while shockwave is active -> shockwave clears?
B.shock = { x:0, y:0, z:-56, t:0.1, hit:false }; B.ring.visible = true;
B.takeHit(P, { dmg: 8, heavy: true }); st(0.5);
const afterKO = { st:B.state, shockCleared:!B.shock && !B.ring.visible, reel:!!g.area.reel };

return {
  leapWindMarkBug: { markBeforeHit, markStillVisibleAfter3s, stateAfter3s },
  beforeCrossParry, afterCrossParry,
  flooredAt, afterSkip, at16, at8, afterKO
};
`, 6500);

// 3. Screenshot of stuck leapWind mark!
add('mark-shot', base.replace('area=lab', 'area=lab&boss'), String.raw`
const {g,tp,st}=T;
const B=g.thugs.find(t=>t.isLeung), P=g.player;
P.invuln=99; tp(0, 55, 0, Math.PI); T.place(B, 0, 57, 0, 0);
B.phase = 2; B.setState('circle'); B.startLeap(P, false);
st(0.04); // mark visible
B.takeHit(P, { dmg: 2, heavy: true });
st(2.5); // Leung is back to circle, standing far away, yellow square STILL stuck on floor!
return { markVis: B.mark.visible, st: B.state };
`, 6500, 'stuck-mark.png');

writeFileSync('tools/checks/rv2/probes2.json', JSON.stringify(J));
console.log('wrote probes2.json');
