import { readFileSync, writeFileSync } from 'node:fs';

const BASE = 'http://localhost:5310/kai-stunts/index.html?area=2&test&noextras&nohazards&noentrances&baked';
const H = readFileSync('tools/checks/a2/helpers.js', 'utf8').replace("'installed';", "return 'installed';");

const pre = String.raw`
const THREE = await import('three');
const { g, tp, pos, check, quiet } = T;
const A = g.area, L = A.L;
g.manual = true;
const W = -Math.PI / 2, E = Math.PI / 2, Nn = Math.PI, S = 0;
const root = L.W.group, fenceMat = L.W.mats.fence.material;
const visible = (o) => { for (let x = o; x; x = x.parent) if (!x.visible) return false; return true; };
const nameOf = (o) => { for (let x = o; x; x = x.parent) if (x.name) return x.name; return 'static'; };
for (const [n, m] of Object.entries(L.groups)) m.name = n;
L.crane.mesh.name = 'crane';
const rc = new THREE.Raycaster();
const blocked = (withFence) => {
  const b = g.player.b;
  g.cam.cam.updateMatrixWorld(); root.updateMatrixWorld(true);
  const cp = g.cam.cam.position.clone();
  const all = [];
  root.traverse((o) => { if (o.isMesh && (withFence || o.material !== fenceMat)) all.push(o); });
  return [1.6, 1.0, 0.3].map((dy) => {
    const to = new THREE.Vector3(b.x, b.y + dy, b.z), d = to.clone().sub(cp), len = d.length();
    rc.set(cp, d.normalize()); rc.near = 0.05; rc.far = len - 0.35;
    const h = rc.intersectObjects(all, false).find((x) => visible(x.object));
    return h ? nameOf(h.object) : null;
  });
};
const stand = (e, n, h, yaw = Nn) => {
  tp(e, n, h, yaw);
  const z = g.cam.zone;
  if (z) { g.cam.dist = z.cam.dist; g.cam.pitch = z.cam.pitch; }
  g.cam.snap(g.player.b.x, g.player.b.y, g.player.b.z);
  g.manualStep(1 / 60);
  g.cam.snap(g.player.b.x, g.player.b.y, g.player.b.z);
  g.manualStep(1 / 60);
};
const seen = (r) => r.filter(Boolean).length < 3;
`;

// Job 1: B1 (fuse & cage lock with punch, kick, stool, pot)
const job1 = pre + String.raw`
quiet();
for (const [id, n] of [['dining', 2], ['kitchen', 2], ['bay', 3], ['fuse', 1], ['hall', 2]]) A.tracker.advanceObjective(id, n);
const F = L.fuse, Q = L.lock;
F.onSmash = () => {}; Q.onSmash = () => {}; F.canSmash = () => true; Q.canSmash = () => true;
const reset = (o) => { o.broken = false; o.mesh.visible = true; };
const tryHit = (o, e, n, h, yaw, key) => {
  reset(o); tp(e, n, h, yaw);
  const b = g.player.b; b.x = e; b.z = -n;
  g.press(key);
  let maxEffY = -99, effAtStrike = null;
  for (let i = 0; i < 55; i++) {
    g.manualStep(1 / 60);
    if (g.player.state === 'attack') {
      const m = g.player.c.moves[g.player.move];
      const s = m?.strikes?.[0];
      if (s && Math.abs(g.player.c.time - s.t) < 0.04) {
        const v = g.player.c.boneWorld(s.effector, new THREE.Vector3());
        if (v.y > maxEffY) { maxEffY = v.y; effAtStrike = { x: +v.x.toFixed(2), y: +v.y.toFixed(2), z: +v.z.toFixed(2) }; }
      }
    }
  }
  return { hit: o.broken, eff: effAtStrike };
};

// Fuse box F: punch & kick bare-handed
for (const n of [32.6, 32.9, 33.1, 33.26, 33.28]) {
  for (const k of ['KeyJ', 'KeyK']) {
    const r = tryHit(F, 17, n, 0.15, Nn, k);
    check('B1-F bare ' + k + ' N=' + n, r, r.hit);
  }
}
// Cage lock Q: punch & kick bare-handed!
for (const e of [-20.2, -20.45, -20.66, -20.68]) {
  for (const k of ['KeyJ', 'KeyK']) {
    const r = tryHit(Q, e, 29, 5.6, W, k);
    check('B1-Q bare ' + k + ' E=' + e, r, r.hit);
  }
}
// Pick up stool U1 (at 5, -4)
tp(5, -3.2, 0.15, Nn); g.press('KeyE'); g.manualStep(0.6);
check('B1 picked stool U1', { prop: g.player.prop?.type }, g.player.prop?.type === 'stool');
for (const n of [32.6, 33.0, 33.28]) {
  const r = tryHit(F, 17, n, 0.15, Nn, 'KeyJ');
  check('B1-F stool KeyJ N=' + n, r, r.hit);
}
for (const e of [-20.2, -20.45, -20.68]) {
  const r = tryHit(Q, e, 29, 5.6, W, 'KeyJ');
  check('B1-Q stool KeyJ E=' + e, r, r.hit);
}
// Drop stool, pick up pot U2 (at 8, 2)
g.player.prop = null;
tp(8, 1.3, 0.15, Nn); g.press('KeyE'); g.manualStep(0.6);
check('B1 picked pot U2', { prop: g.player.prop?.type }, g.player.prop?.type === 'pot');
for (const n of [32.6, 33.0, 33.28]) {
  const r = tryHit(F, 17, n, 0.15, Nn, 'KeyJ');
  check('B1-F pot KeyJ N=' + n, r, r.hit);
}
for (const e of [-20.2, -20.45, -20.68]) {
  const r = tryHit(Q, e, 29, 5.6, W, 'KeyJ');
  check('B1-Q pot KeyJ E=' + e, r, r.hit);
}
return T.results;
`;

// Job 2: B2-B8 cutaways, pre-hiding, lamps, crane hang, pipes, B10 rail
const job2 = pre + String.raw`
quiet();
// --- B5: Pre-hiding waiting for gates ---
stand(-8, 5.5, 0.15);
check('B5: W3 shut -> hall & serviceGate visible', { hall: L.groups.hall.visible, gate: L.gates.service.entry.mesh.visible }, L.groups.hall.visible && L.gates.service.entry.mesh.visible);
stand(23, 5.5, 0.15);
check('B5: K11 shut -> coldFront, coldLid & coldGate visible', { front: L.groups.coldFront.visible, lid: L.groups.coldLid.visible, gate: L.gates.cold.entry.mesh.visible }, L.groups.coldFront.visible && L.groups.coldLid.visible && L.gates.cold.entry.mesh.visible);
stand(7, 25, 0.15);
check('B5: W7 shut (bay side) -> hall & freightGate visible', { hall: L.groups.hall.visible, gate: L.gates.freight.entry.mesh.visible }, L.groups.hall.visible && L.gates.freight.entry.mesh.visible);
stand(4, 25, 0.15);
check('B5: W7 shut (hall side) -> bay & freightGate visible', { bay: L.groups.bay.visible, gate: L.gates.freight.entry.mesh.visible }, L.groups.bay.visible && L.gates.freight.entry.mesh.visible);

// Unlock K11 and check pre-hiding works + pipes
A.openGate('cold', null); g.manualStep(2.5);
stand(23, 5.5, 0.15);
check('B5: K11 open -> coldFront & coldLid pre-hide', { front: L.groups.coldFront.visible, lid: L.groups.coldLid.visible }, !L.groups.coldFront.visible && !L.groups.coldLid.visible);

// --- B7: Cold-store pipes C4 and C5 ---
stand(23, 9.5, 0.15);
// Walk north into pipe A
g.hold('KeyW', true); g.manualStep(0.6); g.hold('KeyW', false);
check('B7: standing right against pipe A -> pipeA still visible', { N: pos().N, vis: L.groups.pipeA.visible }, L.groups.pipeA.visible);
// Slide under pipe A
stand(23, 8.3, 0.15);
g.hold('KeyW', true); g.manualStep(0.4); g.press('KeyL');
let hidUnderA = false;
for (let i = 0; i < 60; i++) { g.manualStep(1 / 60); if (pos().N >= 10 && !L.groups.pipeA.visible) hidUnderA = true; }
g.hold('KeyW', false);
check('B7: sliding under pipe A hides pipeA and clears to north', { hidUnderA, N: pos().N }, hidUnderA && pos().N > 10.8);
stand(23, 15.0, 0.15);
g.hold('KeyW', true); g.manualStep(0.6); g.hold('KeyW', false);
check('B7: standing right against pipe B -> pipeB still visible', { N: pos().N, vis: L.groups.pipeB.visible }, L.groups.pipeB.visible);

// --- B6: All lamps cutaways ---
const lampSpots = [
  [-12.5, -1.5, 0.15], [-12.5, 5.5, 0.15], [-4, 1.95, 0.15], [2, 1.95, 0.15], [7.5, 6.5, 0.15],
  [14, -0.15, 0.15], [24, 0.55, 0.15], [22, 6.5, 0.15],
  [-23, 30.5, 5.6],
  [-17, 43.5, 0.15], [-4, 39.5, 0.15], [10, 43.5, 0.15],
];
for (const [e, n, h] of lampSpots) {
  stand(e, n, h);
  const r = blocked(false);
  const byLamp = r.some((x) => x && x.startsWith('lamp'));
  check('B6: lamp clear at (' + e + ',' + n + ',' + h + ')', { r }, seen(r) && !byLamp);
}

// Unlock remaining gates
for (const k of ['service', 'freight', 'pier']) A.openGate(k, null);
g.manualStep(3.0);
stand(-8, 5.5, 0.15);
check('B5: W3 open -> hall pre-hides', { hall: L.groups.hall.visible }, !L.groups.hall.visible);
stand(7, 25, 0.15);
check('B5: W7 open (bay side) -> hall pre-hides', { hall: L.groups.hall.visible }, !L.groups.hall.visible);
stand(4, 25, 0.15);
check('B5: W7 open (hall side) -> bay pre-hides', { bay: L.groups.bay.visible }, !L.groups.bay.visible);

// --- B2: Cage back walls R5 & R6 ---
stand(-20, 29, 5.6);
check('B2: standing in front of cage -> cageBack stays visible', { back: L.groups.cageBack.visible }, L.groups.cageBack.visible);
stand(-24, 36.5, 0.15);
let r = blocked(true);
check('B2: boat P8 (-24, 36.5) -> cageBack cut & Kai seen (with fence)', { r, back: L.groups.cageBack.visible }, seen(r) && !L.groups.cageBack.visible);
stand(-23, 31.5, 5.6);
r = blocked(true);
check('B2: R4 north strip (-23, 31.5) -> cageBack cut & Kai seen (with fence)', { r, back: L.groups.cageBack.visible }, seen(r) && !L.groups.cageBack.visible);
// Also check R4 north-east corner (-21.5, 31.5) while cageDoor R8 is STILL LOCKED!
stand(-21.5, 31.5, 5.6);
r = blocked(true);
check('B2: R4 north strip (-21.5, 31.5) -> Kai seen with fence', { r }, seen(r));

// --- B3: W8 and D14/D15 ---
for (const [e, n] of [[5.8, 34.5], [5.8, 36], [5.8, 39], [5.8, 41.2]]) {
  stand(e, n, 0.15);
  r = blocked(false);
  check('B3: pier behind W8 (' + e + ',' + n + ') -> Kai seen', { r, hallEast: L.groups.hallEast.visible }, seen(r));
}
for (const [e, n] of [[-14.75, 8.5], [-14.75, 9.5], [-14.75, 12.5], [-14.75, 13.2], [-18, 9]]) {
  stand(e, n, 0.15);
  r = blocked(false);
  check('B3: warehouse behind D14/D15 (' + e + ',' + n + ') -> Kai seen', { r, alcove: L.groups.alcove.visible }, seen(r));
}

// --- B4: Crane R3 hang (both east and west lips!) ---
const C = L.crane, dyn = g.dyn;
const testCraneLip = (side) => {
  C.clock = side === 'east' ? 0 : C.legs[0] + C.legs[1];
  dyn.placePlatform(C, dyn.offsetAt(C, C.clock));
  const b = g.player.b;
  const xStart = side === 'east' ? C.collider.maxX + 0.45 : C.collider.minX - 0.45;
  const vx = side === 'east' ? -2 : 2;
  const key = side === 'east' ? 'KeyA' : 'KeyD';
  Object.assign(b, { x: xStart, y: 4.1, z: -28, vx, vy: -0.3, vz: 0, grounded: false });
  g.player.setState('air');
  g.hold(key, true);
  let hung = false, hidden = 0, frames = 0;
  for (let i = 0; i < 150; i++) {
    g.manualStep(1 / 60);
    const st = g.player.state;
    if (st === 'hang' || st === 'climbUp') { hung = true; frames++; if (!C.mesh.visible) hidden++; }
    if (hung && st === 'ground') break;
  }
  g.hold(key, false);
  return { hung, frames, hidden, end: pos() };
};
const eastRes = testCraneLip('east');
check('B4: crane east lip hang & climb keeps crane visible', eastRes, eastRes.hung && eastRes.hidden === 0 && eastRes.end.H >= 5.5);
const westRes = testCraneLip('west');
check('B4: crane west lip hang & climb keeps crane visible', westRes, westRes.hung && westRes.hidden === 0 && westRes.end.H >= 5.5);
// Crane hidden when Kai is on floor beneath it
C.clock = 0; dyn.placePlatform(C, 0);
stand(-4, 28, 0.15);
C.clock = 0; dyn.placePlatform(C, 0); g.manualStep(1 / 60);
check('B4: crane hidden while Kai on floor under it', { vis: C.mesh.visible }, !C.mesh.visible);

// --- B8: B10 rail removed ---
const catBox = new THREE.Box3().setFromObject(L.groups.catwalk);
check('B8: catwalk group maxY <= 5.65 (1m rail slab gone)', { maxY: +catBox.max.y.toFixed(2) }, catBox.max.y <= 5.65);

return T.results;
`;

// Job 3: screenshots for visual inspection
const makeShot = (e, n, h, yaw, gatesOpen) => pre + `
quiet();
if (${gatesOpen ? 'true' : 'false'}) { for (const k of ['cold','service','freight','pier']) A.openGate(k, null); g.manualStep(3); }
stand(${e}, ${n}, ${h}, ${yaw});
return pos();
`;

writeFileSync('tools/checks/r2/check-s3.json', JSON.stringify([
  { url: BASE, wait: 6000 }, { js: H, after: 50 }, { js: job1, save: 'tools/checks/r2/out-s3-hits.json' },
  { url: BASE, wait: 6000 }, { js: H, after: 50 }, { js: job2, save: 'tools/checks/r2/out-s3-cam.json' },
  { js: makeShot(-24, 36.5, 0.15, Math.PI, true), after: 100 }, { out: 'tools/checks/r2/shot-boat.png' },
  { js: makeShot(5.8, 36, 0.15, Math.PI, true), after: 100 }, { out: 'tools/checks/r2/shot-w8.png' },
  { js: makeShot(-14.75, 8.5, 0.15, Math.PI, true), after: 100 }, { out: 'tools/checks/r2/shot-d15.png' },
  { js: makeShot(9, 24.5, 2.8, Math.PI, true), after: 100 }, { out: 'tools/checks/r2/shot-b10.png' },
  { js: makeShot(23, 9.5, 0.15, Math.PI, true), after: 100 }, { out: 'tools/checks/r2/shot-pipes.png' },
], null, 2));
console.log('wrote tools/checks/r2/check-s3.json');
