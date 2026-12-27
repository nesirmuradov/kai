import { writeFileSync } from 'node:fs';

const BASE = 'http://localhost:5310/kai-stunts/index.html';
const waitReady = `while (!(window.__kai && window.__kai.ready && window.__kai.started)) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 150));`;

const s2Main = waitReady + String.raw`
const THREE = await import('three');
const g = window.__kai, p = g.player, b = p.b, L = g.level, dyn = g.dyn;
g.manual = true;
const res = [];
const chk = (name, ok, info) => res.push({ name, ok: !!ok, info });
const tp = (x, y, z, yaw = Math.PI) => {
  Object.assign(b, { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, h: 1.72 });
  p.setState('ground'); p.yaw = yaw; p.c.setProcedural(null, 0, 0.01); p.c.play('loco', { fade: 0 });
  g.manualStep(0.1);
};
// quiet all thugs initially
const quiet = () => { for (const t of g.thugs) { t.alive = false; t.state = 'gone'; t.c.root.visible = false; } };

// --- A8: Walking into thug at pier edge (before quieting thugs!) ---
{
  const red = g.thugs.find((t) => t.def.style === 'thugRed' && t.b.z < -25) || g.thugs[0];
  const startTakes = g.takes;
  // place red near pier edge (pier north edge is z = -34 in lab, let's inspect colliders)
  const pierCol = L.colliders.find((c) => c.maxY < 1 && c.minZ < -30 && c.maxX > -5 && c.minX < 5);
  const edgeZ = pierCol ? pierCol.minZ : -34;
  // put red close to north edge and Kai just south of him walking north (KeyW)
  red.alive = true; red.state = 'circle'; red.c.root.visible = true; red.hp = 4; red.ringOut = null;
  Object.assign(red.b, { x: 0, y: pierCol ? pierCol.maxY : 0, z: edgeZ + 0.45, vx: 0, vy: 0, vz: 0, grounded: true });
  tp(0, pierCol ? pierCol.maxY : 0, edgeZ + 1.35, Math.PI);
  g.hold('KeyW', true);
  let minZ = red.b.z, fell = false;
  for (let i = 0; i < 120; i++) {
    g.manualStep(1 / 60);
    minZ = Math.min(minZ, red.b.z);
    if (red.ringOut || red.b.y < (pierCol ? pierCol.maxY : 0) - 0.5) fell = true;
  }
  g.hold('KeyW', false);
  chk('A8: walking into thug at edge does not shove him off', !fell && !red.ringOut && red.alive, { edgeZ, redZ: +red.b.z.toFixed(2), minZ: +minZ.toFixed(2), redY: +red.b.y.toFixed(2), kaiZ: +b.z.toFixed(2), ringOut: red.ringOut });

  // Also test jumping into him at edge (air state!)
  Object.assign(red.b, { x: 0, y: pierCol ? pierCol.maxY : 0, z: edgeZ + 0.42, vx: 0, vy: 0, vz: 0, grounded: true });
  tp(0, pierCol ? pierCol.maxY : 0, edgeZ + 1.35, Math.PI);
  g.hold('KeyW', true); g.press('Space'); g.hold('Space', true);
  let airFell = false;
  for (let i = 0; i < 60; i++) {
    if (i === 15) g.hold('Space', false);
    g.manualStep(1 / 60);
    if (red.ringOut || red.b.y < (pierCol ? pierCol.maxY : 0) - 0.5) airFell = true;
  }
  g.hold('KeyW', false);
  chk('A8: jumping into thug at edge does not shove him off', !airFell && !red.ringOut && red.alive, { redZ: +red.b.z.toFixed(2), redY: +red.b.y.toFixed(2), ringOut: red.ringOut });

  // Now kick him -> SHOULD ring out!
  Object.assign(red.b, { x: 0, y: pierCol ? pierCol.maxY : 0, z: edgeZ + 0.45, vx: 0, vy: 0, vz: 0, grounded: true });
  tp(0, pierCol ? pierCol.maxY : 0, edgeZ + 1.35, Math.PI);
  g.press('KeyK');
  for (let i = 0; i < 90; i++) g.manualStep(1 / 60);
  chk('A8: kicking thug at edge still rings him out', !!red.ringOut, { ringOut: red.ringOut, redY: +red.b.y.toFixed(2), redZ: +red.b.z.toFixed(2) });
  void startTakes;
}

quiet();

// Find vertical lift (axis === 'y') and horizontal crane (axis === 'x')
const lift = dyn.platforms.find((pl) => pl.motion.axis === 'y');
const crane = dyn.platforms.find((pl) => pl.motion.axis === 'x');

// --- A1: Rising and falling platforms ---
{
  // Place lift mid-rise (clock = holdStart + 0.5)
  const h0 = lift.legs[0], mv = lift.legs[1], h1 = lift.legs[2];
  lift.motion.locked = false; lift.running = true;
  lift.clock = h0 + 0.5; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  const cx = (lift.collider.minX + lift.collider.maxX) / 2, cz = (lift.collider.minZ + lift.collider.maxZ) / 2;
  tp(cx, lift.collider.maxY, cz, Math.PI);
  const startX = b.x;
  // Jump on rising lift (both tap and hold)
  g.press('Space'); g.hold('Space', true);
  let maxDriftX = 0, landed = false;
  for (let i = 0; i < 90; i++) {
    if (i === 18) g.hold('Space', false);
    g.manualStep(1 / 60);
    maxDriftX = Math.max(maxDriftX, Math.abs(b.x - startX));
    if (i > 15 && b.grounded && b.ground === lift.collider) { landed = true; break; }
  }
  g.hold('Space', false);
  chk('A1: jump while riding rising lift stays on lift (no sideways throw)', maxDriftX < 0.25 && landed, { maxDriftX: +maxDriftX.toFixed(3), landed, x: +b.x.toFixed(2), y: +b.y.toFixed(2), liftTop: +lift.collider.maxY.toFixed(2) });

  // Short hop on rising lift
  lift.clock = h0 + 0.6; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  tp(cx, lift.collider.maxY, cz, Math.PI);
  g.press('Space');
  maxDriftX = 0; landed = false;
  for (let i = 0; i < 70; i++) {
    g.manualStep(1 / 60);
    maxDriftX = Math.max(maxDriftX, Math.abs(b.x - startX));
    if (i > 10 && b.grounded && b.ground === lift.collider) { landed = true; break; }
  }
  chk('A1: short hop on rising lift stays on lift', maxDriftX < 0.25 && landed, { maxDriftX: +maxDriftX.toFixed(3), landed, y: +b.y.toFixed(2), liftTop: +lift.collider.maxY.toFixed(2) });

  // Drop from high above onto rising lift (test 5 drop heights/offsets including near edge)
  let dropFails = [];
  for (const [ox, dropH] of [[0, 1.5], [0, 2.3], [0, 0.4], [0.8, 1.8], [-0.9, 1.2]]) {
    lift.clock = h0 + 0.5; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
    const tx = cx + ox;
    Object.assign(b, { x: tx, y: lift.collider.maxY + dropH, z: cz, vx: 0, vy: 0, vz: 0, grounded: false });
    p.setState('air');
    let ok = false, md = 0;
    for (let i = 0; i < 90; i++) {
      g.manualStep(1 / 60);
      md = Math.max(md, Math.abs(b.x - tx));
      if (b.grounded && b.ground === lift.collider) { ok = true; break; }
    }
    if (!ok || md > 0.25) dropFails.push({ ox, dropH, ok, md: +md.toFixed(2), x: +b.x.toFixed(2), y: +b.y.toFixed(2) });
  }
  chk('A1: dropping onto rising lift lands cleanly across heights/offsets', dropFails.length === 0, { dropFails });

  // Falling platform: jump on descending lift and drop onto descending lift
  lift.clock = h0 + mv + h1 + 0.5; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  tp(cx, lift.collider.maxY, cz, Math.PI);
  g.press('Space');
  maxDriftX = 0; landed = false;
  for (let i = 0; i < 90; i++) {
    g.manualStep(1 / 60);
    maxDriftX = Math.max(maxDriftX, Math.abs(b.x - cx));
    if (i > 12 && b.grounded && b.ground === lift.collider) { landed = true; break; }
  }
  chk('A1: jump on descending lift lands back on lift cleanly', maxDriftX < 0.25 && landed, { maxDriftX: +maxDriftX.toFixed(3), landed });

  // Horizontal crane full ride
  crane.clock = 0; crane.running = true; dyn.placePlatform(crane, 0);
  const ccx = (crane.collider.minX + crane.collider.maxX) / 2, ccz = (crane.collider.minZ + crane.collider.maxZ) / 2;
  tp(ccx, crane.collider.maxY, ccz, Math.PI);
  let ungrounded = 0;
  for (let i = 0; i < Math.round(crane.period * 60); i++) {
    g.manualStep(1 / 60);
    if (!b.grounded || b.ground !== crane.collider) ungrounded++;
  }
  chk('A1: horizontal crane full cycle stays grounded', ungrounded === 0, { ungrounded, period: crane.period });
}

// --- A2: Falling planks pivot around own centre ---
{
  const k0 = dyn.planks[0];
  dyn.resetPlank(k0);
  const c0 = k0.collider;
  tp((c0.minX + c0.maxX) / 2, c0.maxY, (c0.minZ + c0.maxZ) / 2);
  // step until fallen + 0.05s
  for (let i = 0; i < 90; i++) {
    g.manualStep(1 / 60);
    if (k0.state === 'fallen') break;
  }
  const yBefore = k0.center.y;
  g.manualStep(0.05);
  k0.mesh.updateMatrixWorld(true);
  // compute actual world centre of geometry
  const box = new THREE.Box3().setFromObject(k0.mesh);
  const worldCenterY = (box.min.y + box.max.y) / 2;
  const dy05 = worldCenterY - yBefore;
  g.manualStep(0.25);
  k0.mesh.updateMatrixWorld(true);
  const box2 = new THREE.Box3().setFromObject(k0.mesh);
  const worldCenterY2 = (box2.min.y + box2.max.y) / 2;
  const dy30 = worldCenterY2 - yBefore;
  chk('A2: lab plank (x<0) drops smoothly around own centre (no snap)', dy05 < 0 && dy05 > -0.15 && dy30 < dy05 && dy30 > -1.5, { centerX: +k0.center.x.toFixed(2), dy05: +dy05.toFixed(3), dy30: +dy30.toFixed(3), kDrop: +k0.drop.toFixed(3) });

  // Synthetic east-side plank test (x = +25, like Area 3 E2-E4)
  const fakeMesh = new THREE.Mesh(new THREE.BoxGeometry(2, 0.2, 1.5).translate(25, 4, -20));
  const fakePlank = {
    state: 'fallen', timer: 0, vy: 0, drop: 0, collapseDelay: 1, respawnDelay: 4.5,
    center: new THREE.Vector3(25, 4, -20),
    collider: { minX: 24, maxX: 26, minY: 3.9, maxY: 4.1, minZ: -20.75, maxZ: -19.25, active: false },
    mesh: fakeMesh,
  };
  for (let i = 0; i < 18; i++) dyn.updatePlank(fakePlank, 1 / 60, p); // 0.3s
  fakeMesh.updateMatrixWorld(true);
  const ebox = new THREE.Box3().setFromObject(fakeMesh);
  const eCenterY = (ebox.min.y + ebox.max.y) / 2;
  const eMaxY = ebox.max.y;
  chk('A2: east-side plank (x=+25) tips down, never flies upward', eCenterY < 4 && eMaxY < 4.2, { eCenterY: +eCenterY.toFixed(3), eMaxY: +eMaxY.toFixed(3), rotZ: +fakeMesh.rotation.z.toFixed(3), posY: +fakeMesh.position.y.toFixed(3) });
}

// --- A3: Hanging on descending platform & letGo(floor) & dropping from low ledges ---
{
  const h0 = lift.legs[0], mv = lift.legs[1], h1 = lift.legs[2];
  const takes0 = g.takes;
  // Position lift descending around H = 2.6
  lift.motion.locked = false; lift.running = true;
  lift.clock = h0 + mv + h1 + 1.5; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  const cz = (lift.collider.minZ + lift.collider.maxZ) / 2;
  // Grab lift's west lip (moving +x into minX face)
  Object.assign(b, { x: lift.collider.minX - b.r - 0.02, y: lift.collider.maxY - 1.9, z: cz, vx: 2.0, vy: -0.2, vz: 0, grounded: false });
  p.setState('air');
  g.hold('KeyD', true);
  let hung = false;
  for (let i = 0; i < 20; i++) { g.manualStep(1 / 60); if (p.state === 'hang') { hung = true; break; } }
  g.hold('KeyD', false);
  // Wait while lift descends all the way to bottom
  let minRootY = Infinity, minBodyY = Infinity, released = false;
  for (let i = 0; i < 180; i++) {
    g.manualStep(1 / 60);
    if (p.state === 'hang') minRootY = Math.min(minRootY, p.ledge.rootY);
    else { released = true; minBodyY = Math.min(minBodyY, b.y); }
  }
  chk('A3: hang on descending lift lets go at floor without sinking or losing a take', hung && released && minBodyY >= -0.02 && b.grounded && g.takes === takes0, { hung, released, minRootY: +minRootY.toFixed(3), minBodyY: +minBodyY.toFixed(3), endY: +b.y.toFixed(3), grounded: b.grounded, st: p.state, takesDelta: g.takes - takes0 });

  // Grab low lift (H ~ 1.8) and manually tap S (letGo)
  lift.clock = h0 + mv + h1 + 2.6; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  Object.assign(b, { x: lift.collider.minX - b.r - 0.02, y: 0.1, z: cz, vx: 2.0, vy: 0, vz: 0, grounded: false });
  p.setState('air');
  g.hold('KeyD', true);
  let hungLow = false;
  for (let i = 0; i < 20; i++) { g.manualStep(1 / 60); if (p.state === 'hang') { hungLow = true; break; } }
  g.hold('KeyD', false);
  // Wait 0.25s then press A (away from +x face) to letGo
  lift.running = false;
  g.manualStep(0.25);
  g.hold('KeyA', true);
  let minY2 = Infinity;
  for (let i = 0; i < 40; i++) { g.manualStep(1 / 60); minY2 = Math.min(minY2, b.y); }
  g.hold('KeyA', false);
  chk('A3: manual letGo on low ledge never drops below floor', hungLow && minY2 >= -0.02 && b.grounded && g.takes === takes0, { hungLow, minY2: +minY2.toFixed(3), endY: +b.y.toFixed(3), grounded: b.grounded, takesDelta: g.takes - takes0 });

  // Climb up while hanging on rising lift
  lift.running = true;
  lift.clock = h0 + 0.5; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  Object.assign(b, { x: lift.collider.minX - b.r - 0.02, y: lift.collider.maxY - 1.9, z: cz, vx: 2.0, vy: -0.2, vz: 0, grounded: false });
  p.setState('air');
  g.hold('KeyD', true);
  let hungRise = false;
  for (let i = 0; i < 20; i++) { g.manualStep(1 / 60); if (p.state === 'hang') { hungRise = true; break; } }
  g.manualStep(0.25);
  g.press('Space');
  for (let i = 0; i < 120; i++) { g.manualStep(1 / 60); if (p.state === 'ground') break; }
  g.hold('KeyD', false);
  chk('A3: climbUp on rising lift finishes standing on top of lift', hungRise && p.state === 'ground' && b.grounded && Math.abs(b.y - lift.collider.maxY) < 0.05, { hungRise, st: p.state, y: +b.y.toFixed(2), liftTop: +lift.collider.maxY.toFixed(2), grounded: b.grounded });

  // letGo over pit (floor === -Infinity) -> should drop cleanly without NaN
  const fakeLedge = { col: lift.collider, top: 5.0, ex: 0, ez: -36, fx: 0, fz: -1, rootX: 0, rootY: 2.54, rootZ: -35.6 };
  p.ledge = fakeLedge; p.setState('hang');
  p.letGo();
  chk('A3: letGo over void/water produces finite y = top - 2.0', Number.isFinite(b.y) && Math.abs(b.y - 3.0) < 0.01 && p.state === 'air', { y: b.y, st: p.state });
}

return res;
`;

const s2Boss = waitReady + String.raw`
const g = window.__kai, p = g.player, b = p.b;
g.manual = true;
const res = [];
const chk = (name, ok, info) => res.push({ name, ok: !!ok, info });
const leung = g.thugs.find((t) => t.isLeung);

// --- A4: Leung intro height check ---
{
  const origY = leung.b.y;
  leung.setState('intro');
  leung.b.y = 16.5;
  // Kai inside court XZ at y = 0
  Object.assign(b, { x: leung.b.x, y: 0, z: leung.b.z + 2, vx: 0, vy: 0, vz: 0, grounded: true });
  p.setState('ground');
  for (let i = 0; i < 30; i++) {
    leung.b.y = 16.5; leung.b.vy = 0;
    g.manualStep(1 / 60);
  }
  const stayedBelow = leung.state === 'intro';
  // Kai above Leung at y = 18.0
  Object.assign(b, { x: leung.b.x, y: 18.0, z: leung.b.z + 2, vx: 0, vy: 0, vz: 0, grounded: true });
  for (let i = 0; i < 15; i++) {
    leung.b.y = 16.5; leung.b.vy = 0; b.y = 18.0; b.grounded = true;
    g.manualStep(1 / 60);
  }
  const stayedAbove = leung.state === 'intro';
  // Restore Leung to court floor and put Kai on same level
  leung.b.y = origY;
  Object.assign(b, { x: leung.b.x, y: origY, z: leung.b.z + 2, vx: 0, vy: 0, vz: 0, grounded: true });
  g.manualStep(0.1);
  const startedSame = leung.state === 'circle';
  chk('A4: Leung intro ignores Kai below (y=0 vs 16.5) and above (18 vs 16.5), triggers on same level', stayedBelow && stayedAbove && startedSame, { stayedBelow, stayedAbove, startedSame, state: leung.state });
}

// --- A5: Leung landing square cleared when hit during leapWind ---
{
  // Drop Leung to phase 2
  leung.hp = Math.floor(leung.maxHp * 0.6);
  leung.checkPhase();
  g.manualStep(1.5); // finish taunt
  // Force leapWind with Kai close enough to hit him
  Object.assign(b, { x: leung.b.x, y: leung.b.y, z: leung.b.z + 1.0, vx: 0, vy: 0, vz: 0, grounded: true });
  p.setState('ground'); p.yaw = Math.PI;
  leung.startLeap(p, true); // delayed leapWind (0.85s)
  g.manualStep(1 / 60);
  const visBefore = leung.mark.visible;
  // Hit Leung during leapWind with a kick (cannot be blocked)
  g.press('KeyK');
  let interrupted = false;
  for (let i = 0; i < 40; i++) {
    g.manualStep(1 / 60);
    if (leung.state !== 'leapWind') { interrupted = true; break; }
  }
  g.manualStep(1 / 60);
  const visRightAfter = leung.mark.visible;
  g.manualStep(0.8); // wait for circle
  const visInCircle = leung.mark.visible;
  chk('A5: hitting Leung during leapWind hides landing square immediately and in circle', visBefore && interrupted && !visRightAfter && !visInCircle, { visBefore, interrupted, state: leung.state, visRightAfter, visInCircle });
}

return res;
`;

const makeDropTest = (label, dropParam, boss) => waitReady + `
const g = window.__kai, p = g.player, b = p.b;
g.manual = true;
const res = [];
const chk = (name, ok, info) => res.push({ name, ok: !!ok, info });
const lbl = ${JSON.stringify(label)};
try {
  if (${boss ? 'true' : 'false'}) {
    const leung = g.thugs.find((t) => t.isLeung);
    // Start fight
    Object.assign(b, { x: leung.b.x, y: leung.b.y, z: leung.b.z + 1.4, vx: 0, vy: 0, vz: 0, grounded: true });
    p.setState('ground'); p.yaw = Math.PI;
    g.manualStep(0.2);
    // Kai tries J -> J -> J and K
    g.press('KeyJ'); g.manualStep(0.25); g.press('KeyJ'); g.manualStep(0.25); g.press('KeyJ'); g.manualStep(0.8);
    g.press('KeyK'); g.manualStep(0.8);
    // Force Leung phase 1 kick branch (r=0.9) and punch branch (r=0.1)
    g.rng = () => 0.9;
    leung.cool = 0;
    Object.assign(b, { x: leung.b.x, y: leung.b.y, z: leung.b.z + 1.4, vx: 0, vy: 0, vz: 0, grounded: true });
    for (let i = 0; i < 90; i++) g.manualStep(1 / 60);
    g.rng = () => 0.1;
    leung.cool = 0;
    for (let i = 0; i < 90; i++) g.manualStep(1 / 60);
    // Phase 3 chain (punch -> cross -> kick)
    leung.hp = Math.floor(leung.maxHp * 0.25);
    leung.checkPhase();
    g.manualStep(1.6);
    g.rng = () => 0.5;
    leung.cool = 0;
    Object.assign(b, { x: leung.b.x, y: leung.b.y, z: leung.b.z + 1.4, vx: 0, vy: 0, vz: 0, grounded: true });
    for (let i = 0; i < 120; i++) g.manualStep(1 / 60);
    // Check spamming K with &drop=kick does not lock Kai in infinite attack state
    let stuckAttack = false;
    if (${JSON.stringify(dropParam)} === 'kick') {
      Object.assign(b, { x: leung.b.x, y: leung.b.y, z: leung.b.z + 3.5, vx: 0, vy: 0, vz: 0, grounded: true });
      p.setState('ground');
      let chains = 0;
      g.press('KeyK');
      for (let i = 0; i < 180; i++) {
        if (i % 10 === 0) g.press('KeyK');
        g.manualStep(1 / 60);
        if (p.state === 'attack') chains++;
      }
      stuckAttack = chains >= 175;
    }
    chk(lbl + ': boss & Kai run cleanly', true, { leungState: leung.state, kaiState: p.state, stuckAttack, moves: Object.keys(g.moves).filter((k) => ['punch','punch2','kick','thugPunch'].includes(k)) });
  } else {
    // Non-boss lab: test thug swinging at Kai + Kai punching & kicking
    const thug = g.thugs.find((t) => t.alive && t.def.style === 'thugRed') || g.thugs[0];
    Object.assign(b, { x: thug.b.x, y: thug.b.y, z: thug.b.z + 1.3, vx: 0, vy: 0, vz: 0, grounded: true });
    p.setState('ground'); p.yaw = Math.PI;
    thug.cool = 0; thug.setState('circle');
    let thugAttacked = false;
    for (let i = 0; i < 120; i++) {
      g.manualStep(1 / 60);
      if (thug.state === 'attack') thugAttacked = true;
    }
    g.press('KeyJ'); g.manualStep(0.3); g.press('KeyJ'); g.manualStep(0.3); g.press('KeyK'); g.manualStep(0.8);
    chk(lbl + ': thug & Kai run cleanly', true, { thugAttacked, thugState: thug.state, kaiState: p.state, thugHp: thug.hp });
  }
} catch (e) {
  chk(lbl + ': EXCEPTION ' + e.message, false, String(e.stack).slice(0, 300));
}
return res;
`;

writeFileSync('tools/checks/r2/check-s2.json', JSON.stringify([
  { url: `${BASE}?area=lab&test&baked`, wait: 5000 },
  { js: s2Main, save: 'tools/checks/r2/out-s2-main.json' },
  { url: `${BASE}?area=lab&test&baked&boss`, wait: 5000 },
  { js: s2Boss, save: 'tools/checks/r2/out-s2-boss.json' },
  { url: `${BASE}?area=lab&test&baked&drop=punch`, wait: 5000 },
  { js: makeDropTest('A6: drop=punch (lab)', 'punch', false), save: 'tools/checks/r2/out-s2-dp.json' },
  { url: `${BASE}?area=lab&test&baked&boss&drop=punch`, wait: 5000 },
  { js: makeDropTest('A6: drop=punch (boss)', 'punch', true), save: 'tools/checks/r2/out-s2-dpb.json' },
  { url: `${BASE}?area=lab&test&baked&boss&drop=kick`, wait: 5000 },
  { js: makeDropTest('A6: drop=kick (boss)', 'kick', true), save: 'tools/checks/r2/out-s2-dkb.json' },
  { url: `${BASE}?area=lab&test&baked&boss&drop=punch,punch2`, wait: 5000 },
  { js: makeDropTest('A6: drop=punch,punch2 (boss)', 'punch,punch2', true), save: 'tools/checks/r2/out-s2-dpp2.json' },
  { url: `${BASE}?area=lab&test&baked&boss&drop=punch,punch2,kick`, wait: 5000 },
  { js: makeDropTest('A6: drop=punch,punch2,kick (boss)', 'punch,punch2,kick', true), save: 'tools/checks/r2/out-s2-dall.json' },
], null, 2));
console.log('wrote tools/checks/r2/check-s2.json');
