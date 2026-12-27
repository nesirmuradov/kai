import { writeFileSync } from 'node:fs';

const BASE = 'http://localhost:5310/kai-stunts/index.html';
const waitReady = `while (!(window.__kai && window.__kai.ready && window.__kai.started)) await new Promise((r) => setTimeout(r, 50)); await new Promise((r) => setTimeout(r, 150));`;

const s2Fix = waitReady + String.raw`
const g = window.__kai, p = g.player, b = p.b, L = g.level, dyn = g.dyn;
g.manual = true;
const res = [];
const chk = (name, ok, info) => res.push({ name, ok: !!ok, info });
const tp = (x, y, z, yaw = Math.PI) => {
  Object.assign(b, { x, y, z, vx: 0, vy: 0, vz: 0, grounded: true, h: 1.72 });
  p.setState('ground'); p.yaw = yaw; p.c.setProcedural(null, 0, 0.01); p.c.play('loco', { fade: 0 });
  g.manualStep(0.1);
};

// --- A8: Real pier edge at E -23, N 34 (z = -34) ---
{
  const red = g.thugs.find((t) => t.def.lab === 'red');
  // Put red at (-23, 0, -33.6), Kai south of him at (-23, 0, -32.6) walking north
  red.alive = true; red.setState('circle'); red.c.root.visible = true; red.hp = 4; red.ringOut = null;
  Object.assign(red.b, { x: -23, y: 0, z: -33.6, vx: 0, vy: 0, vz: 0, grounded: true });
  tp(-23, 0, -32.6, Math.PI);
  g.hold('KeyW', true);
  let minZ = red.b.z, fell = false;
  for (let i = 0; i < 120; i++) {
    g.manualStep(1 / 60);
    minZ = Math.min(minZ, red.b.z);
    if (red.ringOut || red.b.y < -0.5) fell = true;
  }
  g.hold('KeyW', false);
  chk('A8: walking into Red Fist at pier edge N=33.6 does not shove him into water', !fell && !red.ringOut && red.alive && red.b.z > -34.0, { redZ: +red.b.z.toFixed(2), minZ: +minZ.toFixed(2), kaiZ: +b.z.toFixed(2), ringOut: red.ringOut });

  // Also jump into him at pier edge
  Object.assign(red.b, { x: -23, y: 0, z: -33.6, vx: 0, vy: 0, vz: 0, grounded: true });
  tp(-23, 0, -32.6, Math.PI);
  g.hold('KeyW', true); g.press('Space'); g.hold('Space', true);
  let airFell = false;
  for (let i = 0; i < 60; i++) {
    if (i === 12) g.hold('Space', false);
    g.manualStep(1 / 60);
    if (red.ringOut || red.b.y < -0.5) airFell = true;
  }
  g.hold('KeyW', false);
  chk('A8: jumping into Red Fist at pier edge does not shove him off', !airFell && !red.ringOut && red.alive, { redZ: +red.b.z.toFixed(2), ringOut: red.ringOut });

  // Now kick him -> SHOULD ring out into water!
  Object.assign(red.b, { x: -23, y: 0, z: -33.6, vx: 0, vy: 0, vz: 0, grounded: true });
  tp(-23, 0, -32.6, Math.PI);
  g.press('KeyK');
  for (let i = 0; i < 100; i++) g.manualStep(1 / 60);
  chk('A8: kicking Red Fist at pier edge rings him out into water', red.ringOut === 'water', { ringOut: red.ringOut, redZ: +red.b.z.toFixed(2), redY: +red.b.y.toFixed(2) });

  // Roof edge test too (E -4 is east edge, pit E -4..-1, Enforcer at (-4.4, 3, -43))
  const suit = g.thugs.find((t) => t.def.lab === 'suit');
  suit.alive = true; suit.setState('circle'); suit.c.root.visible = true; suit.hp = 5; suit.ringOut = null;
  Object.assign(suit.b, { x: -4.4, y: 3, z: -43, vx: 0, vy: 0, vz: 0, grounded: true });
  tp(-5.4, 3, -43, Math.PI / 2);
  g.hold('KeyD', true);
  let roofFell = false;
  for (let i = 0; i < 120; i++) {
    g.manualStep(1 / 60);
    if (suit.ringOut || suit.b.y < 2.5) roofFell = true;
  }
  g.hold('KeyD', false);
  chk('A8: walking into Suit at roof edge E=-4.4 does not shove him off', !roofFell && !suit.ringOut && suit.alive && suit.b.x < -4.0, { suitX: +suit.b.x.toFixed(2), kaiX: +b.x.toFixed(2), ringOut: suit.ringOut });
}

for (const t of g.thugs) { t.alive = false; t.state = 'gone'; t.c.root.visible = false; }

// --- A3: Hanging on descending lift & letGo(floor) & climbUp on rising lift ---
// Use south face of lift (x = 16, z = -20.5, away from guide posts at E 13.5..13.9 & 18.1..18.5!)
{
  const lift = dyn.platforms.find((pl) => pl.motion.axis === 'y');
  const h0 = lift.legs[0], mv = lift.legs[1], h1 = lift.legs[2];
  const takes0 = g.takes;
  // Lift descending from H = 2.8 down to H = 1.0 (bottom)
  // offset = 1.8 -> 1 - u/mv = 1.8/4.5 = 0.4 -> u = 0.6 * mv = 1.8 s
  lift.motion.locked = false; lift.running = true;
  lift.clock = h0 + mv + h1 + 1.8; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  // Grab lift's south face (moving north, -z, into maxZ = -20.5)
  Object.assign(b, { x: 16, y: lift.collider.maxY - 1.6, z: lift.collider.maxZ + b.r + 0.04, vx: 0, vy: -0.2, vz: -2.0, grounded: false });
  p.setState('air');
  g.hold('KeyW', true);
  let hung = false, hangStartTop = null;
  for (let i = 0; i < 25; i++) { g.manualStep(1 / 60); if (p.state === 'hang') { hung = true; hangStartTop = p.ledge.top; break; } }
  g.hold('KeyW', false);
  let minRootY = Infinity, minBodyY = Infinity, released = false, releaseTop = null;
  for (let i = 0; i < 180; i++) {
    g.manualStep(1 / 60);
    if (p.state === 'hang') minRootY = Math.min(minRootY, p.ledge.rootY);
    else {
      if (!released) { released = true; releaseTop = p.ledge?.top; }
      minBodyY = Math.min(minBodyY, b.y);
    }
  }
  chk('A3: hang on descending lift auto-releases at floor (no sinking, no fall-through, 0 takes)', hung && released && minBodyY >= -0.02 && b.grounded && Math.abs(b.y) < 0.05 && g.takes === takes0, { hung, hangStartTop: hangStartTop && +hangStartTop.toFixed(2), released, releaseTop: releaseTop && +releaseTop.toFixed(2), minRootY: +minRootY.toFixed(3), minBodyY: +minBodyY.toFixed(3), endY: +b.y.toFixed(3), st: p.state, takesDelta: g.takes - takes0 });

  // Manual S (letGo) from low ledge (lift parked at H = 1.8, so L.top - 2.0 = -0.2 < floor 0!)
  lift.running = false;
  lift.clock = h0 + 0.8 / 1.5; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock)); // top = 1.8
  Object.assign(b, { x: 16, y: 0.15, z: lift.collider.maxZ + b.r + 0.04, vx: 0, vy: 0, vz: -2.0, grounded: false });
  p.setState('air');
  g.hold('KeyW', true);
  let hungLow = false;
  for (let i = 0; i < 25; i++) { g.manualStep(1 / 60); if (p.state === 'hang') { hungLow = true; break; } }
  g.hold('KeyW', false);
  g.manualStep(0.25); // pass 0.18s hang lock
  g.hold('KeyS', true);
  let minY2 = Infinity, leftHang = false;
  for (let i = 0; i < 45; i++) {
    g.manualStep(1 / 60);
    if (p.state !== 'hang') { leftHang = true; minY2 = Math.min(minY2, b.y); }
  }
  g.hold('KeyS', false);
  chk('A3: manual S letGo on low ledge (H=1.8) clamps to floor (y>=0, 0 takes)', hungLow && leftHang && minY2 >= -0.02 && b.grounded && Math.abs(b.y) < 0.05 && g.takes === takes0, { hungLow, leftHang, minY2: +minY2.toFixed(3), endY: +b.y.toFixed(3), st: p.state, takesDelta: g.takes - takes0 });

  // ClimbUp on rising lift (grab south face while rising, press Space to climb up)
  lift.running = true;
  lift.clock = h0 + 0.8; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  Object.assign(b, { x: 16, y: lift.collider.maxY - 1.6, z: lift.collider.maxZ + b.r + 0.04, vx: 0, vy: -0.2, vz: -2.0, grounded: false });
  p.setState('air');
  g.hold('KeyW', true);
  let hungRise = false;
  for (let i = 0; i < 25; i++) { g.manualStep(1 / 60); if (p.state === 'hang') { hungRise = true; break; } }
  g.hold('KeyW', false);
  g.manualStep(0.25);
  g.press('Space');
  for (let i = 0; i < 120; i++) { g.manualStep(1 / 60); if (p.state === 'ground') break; }
  // Run 15 more frames to verify Kai rides lift cleanly after climbUp!
  for (let i = 0; i < 15; i++) g.manualStep(1 / 60);
  chk('A3: climbUp on rising lift finishes grounded and riding lift', hungRise && p.state === 'ground' && b.grounded && b.ground === lift.collider && Math.abs(b.y - lift.collider.maxY) < 0.05, { hungRise, st: p.state, y: +b.y.toFixed(2), liftTop: +lift.collider.maxY.toFixed(2), onLift: b.ground === lift.collider });

  // ClimbUp on descending lift too!
  lift.clock = h0 + mv + h1 + 0.3; dyn.placePlatform(lift, dyn.offsetAt(lift, lift.clock));
  Object.assign(b, { x: 16, y: lift.collider.maxY - 1.6, z: lift.collider.maxZ + b.r + 0.04, vx: 0, vy: -0.2, vz: -2.0, grounded: false });
  p.setState('air');
  g.hold('KeyW', true);
  let hungDesc = false;
  for (let i = 0; i < 25; i++) { g.manualStep(1 / 60); if (p.state === 'hang') { hungDesc = true; break; } }
  g.hold('KeyW', false);
  g.manualStep(0.25);
  g.press('Space');
  for (let i = 0; i < 120; i++) { g.manualStep(1 / 60); if (p.state === 'ground') break; }
  for (let i = 0; i < 15; i++) g.manualStep(1 / 60);
  chk('A3: climbUp on descending lift finishes grounded and riding lift', hungDesc && p.state === 'ground' && b.grounded && b.ground === lift.collider && Math.abs(b.y - lift.collider.maxY) < 0.05, { hungDesc, st: p.state, y: +b.y.toFixed(2), liftTop: +lift.collider.maxY.toFixed(2), onLift: b.ground === lift.collider });
}

return res;
`;

writeFileSync('tools/checks/r2/check-s2-fix.json', JSON.stringify([
  { url: `${BASE}?area=lab&test&baked`, wait: 5000 },
  { js: s2Fix, save: 'tools/checks/r2/out-s2-fix.json' },
], null, 2));
console.log('wrote tools/checks/r2/check-s2-fix.json');
