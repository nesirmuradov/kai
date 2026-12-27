import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/s2/helpers.js', 'utf8');
const X = readFileSync('tools/checks/s2/mklab.mjs', 'utf8').match(/const X = String.raw`([\s\S]*?)`;/)[1];
const base = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked';
const J = [];
const add = (name, url, js, wait = 6500, shot = null) => {
  J.push({ url, wait }, { js: H, after: 50 }, { js: X, after: 50 }, { js, save: `tools/checks/rv2/p-${name}.json` });
  if (shot) J.push({ out: `tools/checks/rv2/${shot}` });
};

// 1. Planks: world-space rotation bug, respawn inside Kai, reset on respawn
add('planks', base, String.raw`
const {g,tp,check,pos,st,off}=T; off();
const K=g.level.planksList;
tp(-12,14,1.0,Math.PI); st(0.15);
const k0=K[0];
// measure bounding box before collapse
const worldY = (grp) => {
  grp.updateMatrixWorld(true);
  let minY=Infinity, maxY=-Infinity, minX=Infinity, maxX=-Infinity;
  grp.traverse(o=>{
    if(!o.geometry) return;
    const pos=o.geometry.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=pos.getX(i), y=pos.getY(i), z=pos.getZ(i);
      const e=o.matrixWorld.elements;
      const wx=e[0]*x+e[4]*y+e[8]*z+e[12];
      const wy=e[1]*x+e[5]*y+e[9]*z+e[13];
      if(wy<minY) minY=wy; if(wy>maxY) maxY=wy;
      if(wx<minX) minX=wx; if(wx>maxX) maxX=wx;
    }
  });
  return {minY:+minY.toFixed(2), maxY:+maxY.toFixed(2), minX:+minX.toFixed(2), maxX:+maxX.toFixed(2)};
};
const before = worldY(k0.mesh);
tp(-12,11.5,1.0,Math.PI); // step off onto launch block so Kai doesn't fall
st(1.0); // trigger collapse
const samples = [];
for (const dt of [0.1, 0.2, 0.3, 0.5]) {
  st(dt);
  samples.push({ t:+k0.timer.toFixed(2), rotZ:+k0.mesh.rotation.z.toFixed(3), posY:+k0.mesh.position.y.toFixed(2), vis:k0.mesh.visible, world:worldY(k0.mesh) });
}
// Mathematical check for a plank at x = +25 (east side of a district):
// After t = 0.4s: rotZ = 0.24 rad, posY = -0.5*22*0.16 = -1.76. World Y of (25, 1.0, 0) = 25*sin(0.24) + 1.0*cos(0.24) - 1.76 = +5.15 m!
const eastTestY = +(25*Math.sin(0.24) + 1.0*Math.cos(0.24) - 0.5*22*0.16).toFixed(2);
// Test respawn blocked while Kai stands inside plank space, then resumes when Kai leaves
tp(-12,14,0,Math.PI); // Kai standing on floor (y=0..1.75) right inside plank space (y=0.8..1.0)
st(4.5);
const blockedWhileInside = k0.state === 'fallen' && !k0.collider.active;
tp(-12,11.5,1.0,Math.PI); st(0.1);
const cameBackAfterLeaving = k0.state === 'idle' && k0.collider.active;
// Test resetPlanks on respawn
tp(-12,14,1.0,Math.PI); st(0.2);
const wasShaking = k0.state === 'shaking';
g.player.respawn('TEST');
const resetAfterRespawn = k0.state === 'idle' && k0.collider.active;
return { before, samples, eastTestY, blockedWhileInside, cameBackAfterLeaving, wasShaking, resetAfterRespawn };
`);

// 2. Platforms: moving jump-on, jump while riding, climbUp on moving platform, hang drop-through floor, crane sweep
add('platforms', base, String.raw`
const {g,tp,check,pos,st,off}=T; off();
const D=g.dyn, cr=g.level.crane, lf=g.level.lift, pb=g.player.b;

// 2a: Hang on lift at H=2.0, let lift go down to H=1.0, then press S to drop off hang!
D.resetPlatform(lf); lf.running=false; lf.clock=2+1.0/1.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock));
tp(16,19.9,0,Math.PI);
T.run(['KeyW'],{jumpWhen:(q,t)=>t>0.05, maxT:1.2, stopWhen:(q)=>q.st==='hang', settle:0.05});
const hungAt2 = g.player.state==='hang';
// fast-forward lift to going down back to bottom (holdEnd ends at 2+3+2=7, down 7..10)
lf.clock = 7.0; lf.running = true;
// wait until lift reaches bottom (H=1.0) while Kai stays hanging
T.until(()=>lf.collider.maxY <= 1.02, 5);
const yWhileHangingAtBottom = +pb.y.toFixed(2);
const takes0 = g.takes;
// press Back (KeyS) to drop off hang
g.hold('KeyS', true); st(0.25); g.hold('KeyS', false);
const yAfterDrop = +pb.y.toFixed(2);
const stAfterDrop = g.player.state;
st(1.5);
const fellThroughFloor = g.takes > takes0 || pb.y < -1;
const finalYAfterDrop = +pb.y.toFixed(2);

// 2b: ClimbUp onto a moving lift (rising) — check b.ground on first frame after climbUp and grounded over 1s
D.resetPlatform(lf); lf.running=false; lf.clock=2+1.0/1.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock));
tp(16,19.9,0,Math.PI);
T.run(['KeyW'],{jumpWhen:(q,t)=>t>0.05, maxT:1.2, stopWhen:(q)=>q.st==='hang', settle:0.05});
lf.running=true;
st(0.25); g.press('Space'); // start climbUp
T.until(()=>g.player.state==='ground', 3);
const groundRightAfterClimb = pb.ground === lf.collider;
const groundedRightAfterClimb = pb.grounded;
let climbLostFrames = 0;
for(let i=0;i<60;i++){ st(1/60); if(!pb.grounded || pb.ground!==lf.collider) climbLostFrames++; }

// 2c: Jump UP while riding lift moving UP and moving DOWN
D.resetPlatform(lf); lf.clock = 2.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); lf.running = true;
tp(16, 22.5, lf.collider.maxY, Math.PI); st(0.2);
g.hold('Space', true); g.press('Space'); st(0.15); g.hold('Space', false);
let maxVyUp = 0; T.until(()=>{ maxVyUp=Math.max(maxVyUp,pb.vy); return g.player.state==='ground' && pb.grounded; }, 2);
const landedAfterJumpUp = pb.ground === lf.collider;

D.resetPlatform(lf); lf.clock = 7.5; D.placePlatform(lf, D.offsetAt(lf, lf.clock)); lf.running = true;
tp(16, 22.5, lf.collider.maxY, Math.PI); st(0.2);
g.hold('Space', true); g.press('Space'); st(0.15); g.hold('Space', false);
T.until(()=>g.player.state==='ground' && pb.grounded, 2);
const landedAfterJumpDown = pb.ground === lf.collider;

// 2d: Stand on floor under crane as it sweeps through Kai
D.resetPlatform(cr); cr.clock = 2.0; D.placePlatform(cr, D.offsetAt(cr, cr.clock)); cr.running = true;
tp(16, 11.5, 0, Math.PI);
let maxSpSweep = 0;
for(let i=0;i<240;i++){ st(1/60); maxSpSweep=Math.max(maxSpSweep, Math.hypot(pb.vx, pb.vz, pb.vy)); }
const posAfterSweep = pos();

// 2e: Jump onto crane while it is MOVING
D.resetPlatform(cr); cr.clock = 2.2; D.placePlatform(cr, D.offsetAt(cr, cr.clock)); cr.running = true;
tp(26.0, 11.5, 1.0, -Math.PI/2);
let pMoving = T.run(['KeyA'], { jumpWhen:(q)=>q.E<25.4, maxT:2, settle:0.3 });
const onMovingCrane = pb.ground === cr.collider;

return {
  hangDrop: { hungAt2, yWhileHangingAtBottom, yAfterDrop, stAfterDrop, fellThroughFloor, finalYAfterDrop, takesDiff: g.takes - takes0 },
  climbUpMoving: { groundRightAfterClimb, groundedRightAfterClimb, climbLostFrames },
  jumpOnLift: { maxVyUp:+maxVyUp.toFixed(2), landedAfterJumpUp, landedAfterJumpDown },
  craneSweep: { maxSpSweep:+maxSpSweep.toFixed(2), posAfterSweep },
  jumpMovingCrane: { onMovingCrane, pMoving },
};
`);

// 3. Ring-outs & thugs: self-walk check, body-separation shove, mission double-count check
add('ringout', base, String.raw`
const {g,tp,check,pos,st,off}=T;
const red=T.th('red'), suit=T.th('suit'); off([red, suit]);
const mCalls = [];
g.missions = { advanceObjective(id, n){ mCalls.push([id, n]); } };
red.def.missionId = 'm_red';
suit.def.missionId = 'm_suit';

// 3a: Do thugs walk off pier / roof by themselves while patrolling or circling?
T.place(red, -23, 33.4, 0, Math.PI); red.setState('patrol'); red.cool=99;
T.place(suit, -4.6, 43, 3.0, Math.PI/2); suit.setState('patrol'); suit.cool=99;
tp(0, 0, 0, Math.PI);
st(4.0);
const patrolSafe = red.alive && !red.ringOut && red.b.y >= -0.05 && suit.alive && !suit.ringOut && suit.b.y >= 2.95;

// Circle near edge: put Kai near the edge so thug circles/approaches near water/roof edge
tp(-23, 33.5, 0, 0); T.place(red, -23, 32.5, 0, Math.PI); red.setState('circle'); red.cool=99;
st(3.0);
const circlePierSafe = red.alive && !red.ringOut && red.b.y >= -0.05;

// 3b: Can Kai walk into a thug and shove him into water via body-separation without attacking?
T.place(red, -23, 33.6, 0, Math.PI); red.setState('circle'); red.cool=99;
tp(-23, 32.8, 0, Math.PI);
g.hold('KeyW', true); st(1.2); g.hold('KeyW', false); st(1.5);
const shovedIntoWater = red.ringOut === 'water';

// 3c: Mission count for lethal hit off roof (1 HP) -> must be exactly 1
mCalls.length = 0; T.kos.length = 0;
suit.hp = 1; T.place(suit, -5.0, 43, 3.0, -Math.PI/2); tp(-6.5, 43, 3.0, Math.PI/2);
suit.setState('circle'); suit.cool=99;
g.press('KeyK'); st(2.0);
const lethalRoofMissionCalls = mCalls.filter(c=>c[0]==='m_suit').length;
const lethalRoofKO = T.kos.filter(k=>k[0]===suit.name).length;

// 3d: Mission count for non-lethal ring-out in water (4 HP) -> must be exactly 1
const red2 = g.spawnThug({ style:'thugRed', x:-23, y:0, z:-33.2, patrol:[-24,-22], axis:'x', missionId:'m_red2', name:'RED2' });
red2.setState('circle'); red2.cool=99;
tp(-23, 32.0, 0, Math.PI); g.press('KeyK'); st(2.0);
const nonLethalWaterMissionCalls = mCalls.filter(c=>c[0]==='m_red2').length;

return { patrolSafe, circlePierSafe, shovedIntoWater, lethalRoofMissionCalls, lethalRoofKO, nonLethalWaterMissionCalls, suitRingOut: suit.ringOut, red2RingOut: red2.ringOut };
`);

// 4. Boss deep probes: clip timings, flaky test root-cause stats, leapWind mark bug, intro Y bug, 24 HP fight, skip phase 2
add('boss', base.replace('area=lab', 'area=lab&boss'), String.raw`
const {g,tp,check,pos,st}=T;
const B=g.thugs.find(t=>t.isLeung), P=g.player;
for(const t of g.thugs) if(!t.isLeung){t.alive=false;t.state='gone';t.c.root.visible=false;}

// 4a: Inspect clip durations vs strike times
const clipInfo = {};
for(const k of ['thugPunch','punch','punch2','kick','airKick','roll','vault','blockRaise']) {
  const m = g.moves[k];
  clipInfo[k] = m ? { dur:+m.clip.duration.toFixed(3), rate:m.rate, strike:m.strikes?.[0]?.t ? +m.strikes[0].t.toFixed(3) : null, from:m.from??0 } : null;
}

// 4b: Test interrupting Leung during leapWind -> does B.mark stay stuck visible?
P.invuln=99; tp(0, 56, 0, Math.PI); T.place(B, 0, 58, 0, 0);
B.phase = 2; B.setState('circle'); B.startLeap(P, false);
st(0.15);
const markDuringWind = B.mark.visible;
B.takeHit(P, { dmg: 2, heavy: true }); // interrupt leapWind!
st(2.5);
const markStuckAfterInterrupt = B.mark.visible;
const stateAfterInterrupt = B.state;
B.mark.visible = false; // clean up for next tests

// 4c: Test intro Y bug: if Leung is at y=16.5 and Kai is at y=0 directly underneath in court XZ
const B2 = g.spawnThug({ style:'bossLeung', name:'TEST_Y', hp:24, boss:true, x:0, y:16.5, z:-58, court:g.level.court, helpers:[] }, B.constructor);
B2.b.y = 16.5; B2.b.grounded = true;
tp(0, 56, 0, Math.PI); // Kai at y=0
st(0.1);
const introTriggeredFrom16mBelow = B2.state !== 'intro';
B2.alive=false; B2.setState('gone'); B2.c.root.visible=false;

// 4d: Reproduce the two orchestrator failures across 20 trials unseeded vs 10 trials seeded
B.phase = 1; B.hp = 24; B.maxHp = 24;
const s = g.moves.thugPunch.strikes[0];
let parryPassUnseeded = 0, parryFailReasons = [];
for (let i = 0; i < 20; i++) {
  g.rng = null; // real Math.random
  P.invuln=0; P.hp=100; P.setState('ground'); tp(0,52,0,Math.PI); T.place(B,0,53.4,0,0);
  B.setState('circle'); B.cool=0; B.raw=0; B.rawT=0;
  let firstAttack = null;
  T.until(()=>{ if(!firstAttack && (B.state==='punch'||B.state==='kick')) firstAttack=B.state; return B.state==='punch' && B.c.time>=s.t-0.15; }, 4);
  g.press('KeyQ'); g.hold('KeyQ',false); st(0.3);
  if (B.state==='stagger' && P.hp===100) parryPassUnseeded++;
  else parryFailReasons.push({ firstAttack, st:B.state, hp:P.hp });
}
let parryPassSeeded = 0;
for (let i = 0; i < 10; i++) {
  g.rng = () => 0.1; // always pick punch (< 0.58)
  P.invuln=0; P.hp=100; P.setState('ground'); tp(0,52,0,Math.PI); T.place(B,0,53.4,0,0);
  B.setState('circle'); B.cool=0; B.raw=0; B.rawT=0;
  T.until(()=>B.state==='punch' && B.c.time>=s.t-0.15, 4);
  g.press('KeyQ'); g.hold('KeyQ',false); st(0.3);
  if (B.state==='stagger' && P.hp===100) parryPassSeeded++;
}

// Phase 3 chain: 20 unseeded vs 10 seeded
let chainPassUnseeded = 0, chainFailStates = [];
for (let i = 0; i < 20; i++) {
  g.rng = null; P.invuln=99; tp(0,52,0,Math.PI);
  B.phase=3; B.setState('circle'); B.cool=0; T.place(B,0,53.4,0,0);
  const seq=[]; for(let f=0;f<200;f++){ g.manualStep(1/60); if(seq[seq.length-1]!==B.state) seq.push(B.state); }
  if (seq.join(',').includes('punch,cross,kick')) chainPassUnseeded++;
  else chainFailStates.push(seq.slice(0, 5));
}
let chainPassSeeded = 0;
for (let i = 0; i < 10; i++) {
  g.rng = () => 0.5; P.invuln=99; tp(0,52,0,Math.PI);
  B.phase=3; B.setState('circle'); B.cool=0; T.place(B,0,53.4,0,0);
  const seq=[]; for(let f=0;f<200;f++){ g.manualStep(1/60); if(seq[seq.length-1]!==B.state) seq.push(B.state); }
  if (seq.join(',').includes('punch,cross,kick')) chainPassSeeded++;
}

// 4e: Can Leung's cross (2nd hit) also be parried?
g.rng = () => 0.1; P.invuln=0; P.hp=100; P.setState('ground'); tp(0,52,0,Math.PI);
B.phase=1; B.setState('circle'); B.cool=0; T.place(B,0,53.4,0,0);
// dodge/wait out punch 1 (keep Kai slightly out of range during punch 1, then step in for cross)
T.until(()=>B.state==='punch', 2);
tp(0, 50.5, 0, Math.PI);
T.until(()=>B.state==='cross', 2);
tp(0, 52.3, 0, Math.PI);
const sc = g.moves.punch2.strikes[0];
T.until(()=>B.state==='cross' && B.c.time>=sc.t-0.12, 2);
g.press('KeyQ'); g.hold('KeyQ',false); st(0.25);
const crossParried = B.state==='stagger' && P.hp===100;

// 4f: 5 hits in a row floors Leung (downAt: 5)
P.invuln=99; B.phase=3; B.hp=20; B.setState('circle'); B.cool=99; B.recent=0; B.recentT=0;
let flooredAt = 0;
for(let i=1;i<=6;i++){
  B.takeHit(P, { dmg: 1 });
  if(B.state==='down'){ flooredAt = i; break; }
}

// 4g: Knock Leung into all 4 court walls — stays inside court
const C = g.level.court;
let outOfCourt = false;
for (const [bx, bz, px, pz] of [
  [C.x1-0.2, -57, C.x1-1.5, -57],
  [C.x0+0.2, -57, C.x0+1.5, -57],
  [0, C.z0+0.2, 0, C.z0+1.5],
  [0, C.z1-0.2, 0, C.z1-1.5],
]) {
  B.b.x=bx; B.b.z=bz; P.b.x=px; P.b.z=pz; B.setState('circle'); B.cool=99;
  B.takeHit(P, { dmg: 1, heavy: true });
  for(let f=0;f<30;f++){
    st(1/60);
    if(B.b.x < C.x0-0.01 || B.b.x > C.x1+0.01 || B.b.z < C.z0-0.01 || B.b.z > C.z1+0.01) outOfCourt = true;
  }
}

return {
  clipInfo,
  leapWindMarkBug: { markDuringWind, markStuckAfterInterrupt, stateAfterInterrupt },
  introTriggeredFrom16mBelow,
  parryUnseeded: { pass: parryPassUnseeded + '/20', sampleFails: parryFailReasons.slice(0, 4) },
  parrySeeded: parryPassSeeded + '/10',
  chainUnseeded: { pass: chainPassUnseeded + '/20', sampleFails: chainFailStates.slice(0, 4) },
  chainSeeded: chainPassSeeded + '/10',
  crossParried,
  flooredAt,
  outOfCourt,
};
`);

// 5. All 11 new clips dropped during full Leung 3-phase fight!
add('drop11-boss', base.replace('area=lab', 'area=lab&boss&bosshp=9') + '&drop=walk,ladder,knockdown,getUp,land,fall,roll,guard,punch2,block,vault', String.raw`
const {g,tp,check,pos,st}=T;
const B=g.thugs.find(t=>t.isLeung), P=g.player;
for(const t of g.thugs) if(!t.isLeung){t.alive=false;t.state='gone';t.c.root.visible=false;}
const punch2Fallback = g.moves.punch2 ? { dur:+g.moves.punch2.clip.duration.toFixed(3), strike:+g.moves.punch2.strikes[0].t.toFixed(3) } : null;
// Run phase 3 chain with punch2 dropped!
P.invuln=99; g.rng = () => 0.5; tp(0,52,0,Math.PI);
B.phase=3; B.setState('circle'); B.cool=0; T.place(B,0,53.4,0,0);
const seq=[]; for(let f=0;f<240;f++){ g.manualStep(1/60); if(seq[seq.length-1]!==B.state) seq.push(B.state); }
// Leap + KO
B.startLeap(P, false); st(2.0);
B.takeHit(P, { dmg: 99, heavy: true }); st(1.0);
return { punch2Fallback, phase3Seq: seq, koState: B.state, reel: !!g.area.reel };
`);

// 6. Drop core clips (kick, airKick, punch) to see if anything crashes
add('drop-kick', base.replace('area=lab', 'area=lab&boss&bosshp=9') + '&drop=kick', String.raw`
const {g,tp,st}=T;
const B=g.thugs.find(t=>t.isLeung), P=g.player;
let err = null;
try {
  g.rng = () => 0.9; // forces startKick in phase 1
  P.invuln=99; tp(0,52,0,Math.PI); T.place(B,0,53.4,0,0); B.setState('circle'); B.cool=0;
  st(0.5);
} catch (e) { err = String(e); }
return { err };
`);

add('drop-punch', base + '&drop=punch', String.raw`
const {g,tp,st}=T;
const red=T.th('red'); T.off([red]);
let err = null;
try {
  tp(0,0,0,Math.PI); T.place(red,0,1.2,0,0); red.setState('circle'); red.cool=0; red.inRange=1;
  st(0.2);
} catch (e) { err = String(e); }
return { err };
`);

// 7. Area 1 & Default street checks: movement feel + Area 1 roll on hard landing + Suit/Bruiser archetypes
add('area1-check', 'http://localhost:5310/kai-stunts/index.html?area=1&test&baked', String.raw`
const {g,tp,pos,st}=T;
const P = g.player;
// Check default movement numbers
tp(0, 0, 0.15, Math.PI);
g.hold('KeyW', true); st(1.0); const runSp = +Math.hypot(P.b.vx, P.b.vz).toFixed(3); g.hold('KeyW', false);
st(0.5);
// Jump peak
tp(0, 0, 0.15, Math.PI);
g.hold('Space', true); g.press('Space'); let maxY = 0;
for(let i=0;i<60;i++){ st(1/60); maxY=Math.max(maxY, P.b.y); }
g.hold('Space', false);
// Hard landing moving in Area 1 (e.g. dropping off a 5 m roof while holding W) -> enters roll!
tp(0, 0, 5.15, Math.PI); P.b.grounded=false; P.setState('air'); P.b.vz=-4;
g.hold('KeyW', true); const seen=[];
for(let i=0;i<120;i++){ st(1/60); if(seen[seen.length-1]!==P.state) seen.push(P.state); }
g.hold('KeyW', false);
// Check Area 1 thugs
const plaza = g.thugs.map(t=>({ name:t.name, style:t.def.style, hp:t.maxHp, walk:t.walkSpeed, block:t.blockChance, armor:t.armor }));
return { runSp, jumpPeak: +(maxY - 0.15).toFixed(3), hardDropMovingStates: seen, plaza };
`, 8500);

writeFileSync('tools/checks/rv2/probes.json', JSON.stringify(J));
console.log('wrote probes.json with', J.length, 'jobs');
