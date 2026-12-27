// The car chase (?area=chase), between Area 1 and Area 2. The map: src/world/districts/chase.js.
// Round two (18 Dec 2026, the user: "car chase needs more danger, right now it moves really slow and if I keep just
// pressing direction button I dont get hit. Need more fun to it"):
//   - He sprints (runBoost), and the black car is always a little faster: left alone it catches him. Every clean move
//     (a jump over the crates, a slide, a dodge, a near miss) wins ground back; the bar at the top right shows how far it is.
//   - Something is in his way every 2 to 3 s (barriers in chase.js, and the moving things here).
//   - It lunges: the engine roars, the lamps flare, the side it will come down flashes on the road; be on the other side.
//   - Caught: a hit (30) that also smashes whatever he was stuck at and throws him on through it, so he never stays
//     stuck ("after the car hits you, you should be able to pass the ramp"). Pushing at a barrier for 1.2 s brings it at once.
//   - What he failed at stays broken after a restart; the rest stands again.
// Where Kai is along the course (s) only moves near where he was and at his height (courseFind), so under the bridge and
// over it never mix up; the checkpoints are places on the course and keep their height (the deck's is 6 m).
// sCar is the car's front bumper along the course; where the car stands and how it turns comes from carPose (chase.js),
// the same numbers the checks test against every wall. With no key held he runs on by himself at 80% along the course.
import { THREE } from '../setup.js';
import { COMBAT, MOVE } from '../config.js';
import { buildChase, CHASE, courseAt, courseFind, carPose, carCorners, HUNTER_LOOK, CROSSER_LOOK, CART_LOOK } from '../world/districts/chase.js';
import { directorGrade } from './missions.js';
import { LOOKS, objectAtlas, lookMeshes } from './looks.js';
import { ps1Material, setNearestLights } from '../ps1/material.js';
import { AreaLook } from './area-look.js';
import { drawText } from './font.js';

export function buildArea(scene, tex) { return buildChase(scene, tex); }

export const BOOST = 1.3;   // the sprint: 6.5 m/s
const RUN = MOVE.runSpeed * BOOST;
export const CAR = {
  start: 7.5, most: 8, creep: [0.4, 0.8],   // it gains this much on a clean run (m/s), at the start and at the finish
  close: 1.2, stuck: 1.2, stuckSpeed: 13,    // he's slow: this times his sprint; he's been stuck this long: this fast
  hit: 30, recoil: 1.2, grace: 1.1, autoRun: 0.8, heal: 20,
  win: { hop: 2.1, slide: 2.1, weave: 1.4, drop: 1.6, near: 1.6, lunge: 2.6 },   // metres won back by a clean move
  lunge: { warn: 0.95, surge: 0.7, gap: 4.2, past: 1.7, back: 5.5 },
};
// the moving things, each with a warning first (s: where Kai sets it off)
export const MOVERS = {
  crossing: { s: 72.5, warn: 1.1, speed: 10, brake: 55.4, dmg: 15 },                     // the car over the painted crossing (E 98)
  cart: { s: 138, warn: 0.75, n: 94.1, from: 123.4, to: 116.55, speed: 4.2, dmg: 12 },     // the fruit cart across Fruit Street's far end
  // two waves of barrels: a gap on the north side, then a full row to hop
  barrels: { s: 297, warn: 0.7, speed: 3.5, r: 0.32, top: 0.9, dmg: 12, waves: [[107, [4.4, 5.7]], [117, [4.2, 5.4, 6.6, 7.8]]] },
  drop: { ahead: 10.5, warn: 0.95, fall: 0.3, from: 6.5, dmg: 15 },
};
export const CALLOUTS = [[8, 'SPACE: OVER THE CRATES!'], [21, 'SHIFT OR L: SLIDE UNDER IT!'], [50, 'JUMP!'], [73.5, 'SLIDE!'], [101, 'HARD LEFT, UP FRUIT STREET!'], [116, 'WEAVE THROUGH THE STALLS!'], [150, 'LEFT! STAY IN, OR TAKE THE COINS OUTSIDE!'], [187, 'SLIDE UNDER THE PIPE, THEN UP!'], [219, 'OVER THE BRIDGE! THAT\'S WHERE YOU STARTED, DOWN THERE.'], [275, 'ONE MORE SLIDE, THEN HARD LEFT!'], [341, 'THE TRUCK! UP THE CRATES AND OVER!']];

export class AreaRuntime {
  constructor(game, level, scene) {
    this.g = game; this.L = level; this.scene = scene;
    this.msg = null; this.elapsed = 0; this.maxCombo = 0; this.done = false;
    this.cps = level.checkpoints; this.cpIndex = 0; this.cpS = CHASE.cps.map((c) => c[0]);
    this.runBoost = BOOST;   // read by player.js
    this.s = 0; this.sCar = -CAR.start; this.grace = CAR.grace; this.crashed = false; this.steer = 0; this.give = 0; this.recoil = 0; this.stuckT = 0; this.kaiV = 0; this.floats = [];
    this.barriers = level.barriers; this.lunges = CHASE.lunges.map((s) => ({ s, state: 'wait', t: 0, side: 1, beaten: false })); this.minGap = Infinity; this.minGapAt = 0; this.called = 0;
    this.log = { bumps: 0, hits: 0, through: 0, lunges: 0, dodges: 0, clean: 0, drops: 0, smashed: 0, clangs: 0, cps: [], crossing: 0, cart: 0, barrels: 0, moverHits: 0, sMax: 0 };
    this.headlight = { pos: new THREE.Vector3(0, 0.8, 0), color: [1, 0.95, 0.75], power: 1.4, range: 7 };
    level.lights.push(this.headlight);
    // the same night as Area 1 (main.js makes the looks of Areas 1 to 3 only)
    const sky = scene.children.find((o) => o.renderOrder === -10);
    if (!game.look && sky) game.look = new AreaLook(game, level, scene, sky, 'chase');
    // the cars (their noses along +z) and the cart
    this.mats = [];
    level.car = { mesh: this.mover(HUNTER_LOOK, 3) }; level.car2 = { mesh: this.mover(CROSSER_LOOK, 3) };
    game.respawnPoint = () => { const c = this.cps[this.cpIndex]; return { x: c.x, y: c.y, z: c.z }; };
    game.noSecondWind = true;   // plan 08: second wind never works in the chase
    game.onPlayerDown = () => {
      const p = game.player;
      for (const b of this.barriers) if (Math.abs(b.s - this.s) < 3.2) b.failed = true;   // he never meets again what stopped him
      p.hp = COMBAT.playerHp; p.hpLag = p.hp;
      p.respawn('GET UP, KAI!');
      game.cam.snap(p.b.x, p.b.y, p.b.z);
    };
    game.onRespawn = ((prev) => () => { if (prev) prev(); this.resetCar(); this.resetMovers(); })(game.onRespawn);
    this.setupLunge(); this.setupMovers(); this.setupHud();
    this.placeCar();
  }
  say(text, t = 4) { this.msg = { text, t }; }
  start() {
    this.g.music?.play('chase');
    this.g.audio.play('horn');
    this.say('DIRECTOR: IT IS FASTER THAN YOU, KAI! JUMP, SLIDE, KEEP MOVING!', 3.6);   // (shown as MEI until the ending, as everywhere)
    this.called = 0;
    if (!this.slick && this.g.hazards) { this.slick = this.g.hazards.place('oil', 120, 82.4, 0, 4.6, 2.0); if (this.slick) this.slick.mesh.visible = false; }   // the spilt fruit (the map draws it)
  }
  // with no key held, he runs on along the course at 80% (the player only steers)
  filterInput(I) {
    if (this.done) return;
    this.hopKey(I);
    if (this.autoOff) return;   // a test switch
    if (I.y === 0 && I.x === 0) { const p = courseAt(this.s + 2.5); I.x = p.tx * CAR.autoRun; I.y = -p.tz * CAR.autoRun; }
  }
  get gap() { return this.s - this.sCar - this.g.player.b.r; }

  // ---------- what's in his way ----------
  // metres right of the course's middle line
  get off() { const b = this.g.player.b, c = courseAt(this.s); return (b.x - c.x) * -c.tz + (b.z - c.z) * c.tx; }
  inLane(b) { const o = this.off, out = o > 2.9 && this.s > 160 && this.s < 192; return !!b.outside === out; }
  // Space near a row of crates: he runs on and vaults it, wherever in the last stretch he pressed (a plain jump would need
  // a window of a few hundredths at this speed)
  hopKey(I) {
    const P = this.g.player;
    if (I.jumpPressed) this.hopAt = this.g.time;
    if (this.g.time - (this.hopAt ?? -9) < 0.3) I.jumpHeld = true;   // a tap is a full jump here: no time to hold the key
    const want = this.g.time - (this.hopAt ?? -9) < 0.75;
    for (const b of this.barriers) if (b.kind === 'hop') {
      const d = b.s - this.s, near = d > -0.6 && d < 5 && this.inLane(b);
      for (const p of b.pieces) p.collider.tag = near && want ? 'vault' : 'hop';
      if (near && d < 3.1 && I.jumpPressed && P.state === 'ground') { I.jumpPressed = false; P.runFast = Math.max(P.runFast, 0.3); }
    }
  }
  breakBarrier(b) { b.failed = true; for (const p of b.pieces) if (!p.broken) this.g.smash(p, { full: true }); }
  win(kind) {
    const n = CAR.win[kind]; this.give += n; this.log.clean++;
    this.floats.push({ text: `${['lunge', 'near'].includes(kind) ? 'CLOSE! ' : ''}+${n.toFixed(0)}M`, t: 0 });
    this.g.audio.play('menuOk');
  }
  updateBarriers(dt) {
    const g = this.g, P = g.player, k = P.b;
    for (const b of this.barriers) {
      if (b.kind === 'drop') this.updateDrop(b, dt);
      if (!b.passed && this.s > b.s + 0.75) { b.passed = true; if (!b.failed && this.inLane(b) && (b.kind !== 'drop' || b.state === 'down') && this.recoil <= 0) this.win(b.kind); }
    }
    // quicker than his everyday moves: a slide keeps its speed, a vault takes 0.42 s
    if (P.state === 'slide' && P.t < 0.75) { const v = Math.hypot(k.vx, k.vz), want = RUN * 1.12; if (v > 2 && v < want) { k.vx *= want / v; k.vz *= want / v; } }
    if (P.state === 'vault' && P.vault && !P.vault.fast) { P.vault.fast = true; const T = 0.42, a = P.c.actions && P.c.actions.vault; if (a) a.timeScale *= P.vault.T / T; P.vault.T = T; }
  }
  // a shop sign that comes down on the side he's running
  updateDrop(b, dt) {
    const D = MOVERS.drop, g = this.g, P = g.player;
    if (b.state === 'wait' && this.s > b.s - D.ahead && this.s < b.s - 2) {
      b.state = 'warn'; b.t = 0; b.piece = b.pieces[this.off < 0 ? 0 : 1]; this.log.drops++;
      g.audio.play('snap'); g.audio.play('creak'); g.hud.say('LOOK UP! THE SIGN!');
      const c = b.piece.collider; this.shadowMark.visible = true; this.shadowMark.position.set((c.minX + c.maxX) / 2, 0.05, (c.minZ + c.maxZ) / 2);
    }
    if (b.state !== 'warn') return;
    b.t += dt;
    const u = Math.min(1, b.t / (D.warn + D.fall)); this.shadowMark.scale.set(0.5 + u * 0.7, 1, (0.5 + u * 0.7) * (Math.floor(b.t * 12) % 2 ? 1 : 0.85));
    const m = b.piece.mesh;
    if (b.t > D.warn * 0.5) { m.visible = true; const f = Math.max(0, (b.t - D.warn) / D.fall); m.position.y = D.from * (1 - f * f); }
    if (b.t >= D.warn + D.fall) {
      b.state = 'down'; m.position.y = 0; this.shadowMark.visible = false; b.piece.broken = false; b.piece.collider.active = true;
      const c = b.piece.collider; g.audio.play('crash'); g.cam.shake = Math.max(g.cam.shake, 0.25); g.fx.dust((c.minX + c.maxX) / 2, 0.2, (c.minZ + c.maxZ) / 2, 12); g.fx.spark((c.minX + c.maxX) / 2, 0.4, (c.minZ + c.maxZ) / 2, 8);
      const k = P.b; if (k.x > c.minX - 0.5 && k.x < c.maxX + 0.5 && k.z > c.minZ - 0.1 && k.z < c.maxZ + 0.1) { this.moverHit(k.x - 1, k.z, D.dmg); this.breakBarrier(b); }
    }
  }
  resetBarriers() {
    const s = this.cpS[this.cpIndex];
    for (const b of this.barriers) {
      if (b.s <= s) continue;
      b.passed = false; const drop = b.kind === 'drop';
      for (const p of b.pieces) { const up = !b.failed && !drop; p.broken = !up; p.collider.active = up; p.mesh.visible = up; p.mesh.position.y = 0; }
      if (drop) b.state = b.failed ? 'down' : 'wait';
    }
    this.shadowMark.visible = false;
    for (const l of this.lunges) if (l.s > s) { l.state = l.beaten ? 'done' : 'wait'; l.t = 0; }
  }

  // ---------- the car's lunge ----------
  setupLunge() {
    const flat = (w, d, c, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.visible = false; m.renderOrder = 3; this.scene.add(m); return m; };
    this.lane = flat(2.0, 13, 0xff4020, 0.4); this.shadowMark = flat(0.7, 2.4, 0x000000, 0.55);
    this.beam = flat(2.6, 9, 0xfff0b0, 0.0); this.beam.visible = true;
    // (the lamps' light on the road: two soft cones, bright at the car and gone 9 m on)
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 48; const x = cv.getContext('2d'), im = x.createImageData(32, 48);
    for (let j = 0; j < 48; j++) for (let i = 0; i < 32; i++) { const u = j / 47, w = 3 + u * 6, d = Math.min(Math.abs(i - 10 + u * 2), Math.abs(i - 21 - u * 2)), a = Math.max(0, 1 - d / w) * (1 - u) ** 1.3; im.data.set([255, 255, 255, Math.round(a * 5) * 51], (j * 32 + i) * 4); }
    x.putImageData(im, 0, 0); const tx = new THREE.CanvasTexture(cv); tx.magFilter = tx.minFilter = THREE.NearestFilter; tx.generateMipmaps = false; tx.flipY = false;
    this.beam.material.map = tx; this.beam.material.blending = THREE.AdditiveBlending; this.beam.material.needsUpdate = true;
    for (const b of this.barriers) if (b.kind === 'drop') { b.state = 'wait'; for (const p of b.pieces) { p.broken = true; p.collider.active = false; p.mesh.visible = false; } }
  }
  get lunging() { return this.lunges.find((l) => ['warn', 'surge', 'back'].includes(l.state)); }
  updateLunge(dt) {   // returns the car's speed while it lunges, or null
    const g = this.g, K = CAR.lunge;
    let l = this.lunging;
    if (!l) {
      l = this.lunges.find((q) => q.state === 'wait' && this.s >= q.s && this.s < q.s + 5);
      if (!l || this.recoil > 0 || this.grace > 0) return null;
      l.state = 'warn'; l.t = 0; const o = this.off; l.side = Math.abs(o) < 0.25 ? (this.lunges.indexOf(l) % 2 ? -1 : 1) : Math.sign(o); this.log.lunges++;
      this.growl();
    }
    l.t += dt;
    const pace = Math.max(0, Math.min(RUN * 1.15, this.kaiV));
    if (l.state === 'warn') {
      this.steer += (l.side * CHASE.lungeOff - this.steer) * Math.min(1, dt * 5);
      if (l.t >= K.warn) { l.state = 'surge'; l.t = 0; l.from = this.gap; g.audio.play('whoosh'); }
      return pace + (this.gap - K.gap) / 0.45;
    }
    if (l.state === 'surge') {
      this.steer = l.side * CHASE.lungeOff;
      if (this.kaiUnder()) { l.beaten = true; l.state = 'done'; this.ram(); return 0; }
      if (l.t >= K.surge) { l.state = 'back'; l.t = 0; this.log.dodges++; this.win('lunge'); }
      return pace + (Math.max(1, l.from) + K.past) / K.surge;
    }
    if (this.gap > 1) this.steer += (0 - this.steer) * Math.min(1, dt * 4);
    if (this.kaiUnder()) { l.beaten = true; l.state = 'done'; this.ram(); return 0; }
    if (this.gap >= K.back || l.t > 2) l.state = 'done';
    return Math.max(0, pace - 7);
  }
  kaiUnder() { const b = this.g.player.b; return this.carTouches({ minX: b.x - 0.24, maxX: b.x + 0.24, minZ: b.z - 0.24, maxZ: b.z + 0.24, minY: b.y, maxY: b.y + 1.5 }, this.pose, 0); }
  growl() {   // the engine: a low saw climbing, under a horn blip
    const a = this.g.audio; a.play('horn');
    if (a.ctx && !a.muted) { const t = a.ctx.currentTime; a.thump(t, 62, 150, 0.95, 0.34, 'sawtooth'); a.thump(t + 0.1, 93, 210, 0.85, 0.16, 'sawtooth'); a.burst(t, 0.95, 300, 900, 1, 0.2, 'lowpass'); }
  }

  // ---------- the car ----------
  resetCar() {
    this.s = this.cpS[this.cpIndex] + 1;
    this.sCar = this.s - CAR.start; this.grace = CAR.grace; this.crashed = false; this.prog = null;
    this.steer = 0; this.give = 0; this.recoil = 0; this.stuckT = 0; this.tossed = false; this.finishing = false;
    this.placeCar(); this.resetBarriers();
  }
  // a mesh of its own for a moving thing, lit by the street as it goes
  mover(look, q = 0) {
    const atlas = objectAtlas(), lit = ps1Material({ map: atlas, baked: true, lit: true }), glow = ps1Material({ map: atlas, baked: true });
    const m = lookMeshes(look, q, (which) => (which === 'glow' ? glow : lit), false);
    this.scene.add(m);
    (this.lit || (this.lit = [])).push({ m, lit });
    return m;
  }
  lightMovers() { const b = this.g.player.b; for (const { m, lit } of this.lit) if (m.visible && Math.hypot(m.position.x - b.x, m.position.z - b.z) < 30) setNearestLights(lit, this.L.lights.filter((l) => l !== this.headlight), m.position.x, m.position.y + 1.6, m.position.z); }
  placeCar() {
    const L = this.L, p = this.pose = carPose(this.sCar, this.steer), m = L.car.mesh;
    m.position.set(p.x, p.y, p.z);
    m.rotation.order = 'YXZ'; m.rotation.set(p.pitch, p.yaw, 0);
    // its solid box follows the turned outline
    const P = carCorners(p), xs = P.map((q) => q[0]), zs = P.map((q) => q[1]), k = L.carCol;
    k.minX = Math.min(...xs); k.maxX = Math.max(...xs); k.minZ = Math.min(...zs); k.maxZ = Math.max(...zs); k.minY = p.y - 0.2; k.maxY = p.y + CHASE.car.h; k.active = !this.crashed && this.gap > 1.3 && !this.lunging;   // (nearer than that the hits below do the work: it must never shove him into a wall)
    // the wall behind it, across the street (no running back past the car)
    const w = courseAt(this.sCar - 5.2), W = L.backWall;
    if (Math.abs(w.tx) > Math.abs(w.tz)) { W.minX = w.x - 0.15; W.maxX = w.x + 0.15; W.minZ = w.z - 8; W.maxZ = w.z + 8; } else { W.minX = w.x - 8; W.maxX = w.x + 8; W.minZ = w.z - 0.15; W.maxZ = w.z + 0.15; }
    W.minY = w.y - 0.5; W.maxY = w.y + 4;
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    this.headlight.pos.set(p.x + s * 3.2, p.y + 0.8, p.z + c * 3.2);
  }
  // is this box under the car's turned outline (and at its height)?
  carTouches(k, p = this.pose, grow = 0.03) {
    if (k.minY > p.y + CHASE.car.h || k.maxY < p.y) return false;
    const hl = CHASE.car.halfL + grow, hw = CHASE.car.halfW + grow, s = Math.sin(p.yaw), c = Math.cos(p.yaw);
    const cx = (k.minX + k.maxX) / 2 - p.x, cz = (k.minZ + k.maxZ) / 2 - p.z, hx = (k.maxX - k.minX) / 2, hz = (k.maxZ - k.minZ) / 2;
    if (Math.abs(cx) > hx + hl * Math.abs(s) + hw * Math.abs(c) || Math.abs(cz) > hz + hl * Math.abs(c) + hw * Math.abs(s)) return false;
    return Math.abs(cx * s + cz * c) <= hl + hx * Math.abs(s) + hz * Math.abs(c) && Math.abs(cx * c - cz * s) <= hw + hx * Math.abs(c) + hz * Math.abs(s);
  }
  // where Kai is along the course
  track() {
    const b = this.g.player.b, f = courseFind(b.x, b.y, b.z, this.s);
    if (f) this.s = f.s;
    this.log.sMax = Math.max(this.log.sMax, this.s);
  }
  updateCar(dt) {
    const g = this.g, p = g.player;
    if (this.crashed) return;
    // how fast he really gets along the course, over the last ~0.25 s
    const prog = this.prog || (this.prog = { s: this.s, v: RUN * 0.8 });
    prog.v += ((this.s - prog.s) / Math.max(dt, 1e-4) - prog.v) * Math.min(1, dt / 0.25); prog.s = this.s;
    this.kaiV = prog.v;
    if (this.grace > 0) { this.grace -= dt; if (this.gap > CAR.start && !this.autoOff) { this.sCar = this.s - p.b.r - CAR.start; this.placeCar(); } return; }   // (a head start, never out of sight)
    const moving = ['vault', 'wallRun', 'moment', 'climbUp'].includes(p.state) && prog.v > 0.5;   // a clean obstacle move costs no ground
    const fwd = moving ? RUN : prog.v, fleeing = fwd >= RUN * 0.5;
    this.stuckT = fwd < 1.5 && p.state !== 'hit' && this.recoil <= 0 ? this.stuckT + dt : 0;
    const steered = this.updateLunge(dt), yaw0 = this.pose.yaw;
    if (this.crashed) return;
    let v;
    if (this.recoil > 0) { this.recoil -= dt; v = this.recoil > 0.4 ? 0 : RUN * (1 - this.recoil / 0.4); }   // it hit him: it brakes, skids, and comes on again
    else if (steered !== null) v = steered;
    else {
      const u = Math.min(1, this.s / CHASE.len), creep = CAR.creep[0] + (CAR.creep[1] - CAR.creep[0]) * u;
      v = fleeing ? Math.min(RUN, fwd) + creep * (this.gap < 2.2 ? 0.5 : 1) : RUN * CAR.close;
      if (this.stuckT > CAR.stuck) v = CAR.stuckSpeed;                              // stuck: it comes and frees him
      if (this.gap > CAR.most) v += (this.gap - CAR.most) * 1.6;                     // it never drops out of sight
      if (this.give > 0) { const n = Math.min(this.give, 4.5 * dt); this.give -= n; if (this.gap < CAR.most) v -= n / dt; }
      this.steer += (0 - this.steer) * Math.min(1, dt * 4);
    }
    this.sCar += Math.max(0, v) * dt;
    const stopS = CHASE.len - (147 - CHASE.truck.e0) - 0.06;   // the truck stops it
    const over = p.b.x > CHASE.truck.e0 - 0.2 && p.b.y > 0.8 || p.b.x > CHASE.truck.e1;
    if (this.sCar >= stopS) { this.sCar = stopS; this.placeCar(); if (!over && !this.tossed) this.ram(); this.crash(); } else this.placeCar();
    this.carFx(dt, this.pose.yaw - yaw0);
    if (this.gap < this.minGap && !this.lunging) { this.minGap = this.gap; this.minGapAt = this.s; }
    // it smashes everything it touches
    for (const sm of this.L.smashables) if (!sm.broken && sm.collider && this.carTouches(sm.collider)) { g.smash(sm, { full: true }); this.log.smashed++; }
    if (!this.lunging && this.recoil <= 0 && !over && this.gap <= 0.3 && !this.crashed) this.ram();
  }
  // it has him: a hit, whatever he was stuck at breaks, and he's thrown on through it
  ram() {
    const g = this.g, P = g.player, b = P.b, c = courseAt(this.s), atTruck = b.x > CHASE.truck.e0 - 3.5 && -b.z < 11;
    for (const q of this.barriers) if (q.s > this.s - 0.9 && q.s < this.s + 3.4 && this.inLane(q)) { this.breakBarrier(q); this.log.through++; }
    for (const sm of this.L.smashables) if (!sm.broken && sm.bkind && Math.hypot(sm.center.x - b.x, sm.center.z - b.z) < 2) g.smash(sm, { full: true });
    this.log.hits++; this.recoil = CAR.recoil; this.give = 0; this.stuckT = 0; P.invuln = 0;
    const r = P.takeHit(b.x - c.tx, b.z - c.tz, atTruck ? Math.min(CAR.hit, Math.max(0, P.hp - 5)) : CAR.hit, true, null);
    if (r === true) g.onPlayerHurt();
    g.cam.shake = Math.max(g.cam.shake, 0.4); g.audio.play('hitHeavy'); g.audio.play('smash'); g.hud.popup('HIT!', '#ff5a3a');
    if (this.grace > 0) return;   // (that was the last of his health: he's back at the checkpoint)
    b.vx = c.tx * 11.5; b.vz = c.tz * 11.5; b.vy = 4.2; b.grounded = false; P.invuln = 0.9;
    if (atTruck) this.toss();
    else if (P.state !== 'hit') P.setState('air');
  }
  // dust off its tail in the corners, a thump and sparks as it comes off the steps
  carFx(dt, dyaw) {
    const g = this.g, p = this.pose;
    const d = Math.atan2(Math.sin(dyaw), Math.cos(dyaw)) / Math.max(dt, 1e-4);
    this.fxT = (this.fxT || 0) - dt;
    if (this.fxT <= 0 && Math.abs(d) > 0.35) { this.fxT = 0.1; g.fx.dust(p.x - Math.sin(p.yaw) * 1.8, p.y + 0.15, p.z - Math.cos(p.yaw) * 1.8, 3); }
    const slope = Math.abs(p.pitch) > 0.2;
    if (this.wasSlope && !slope) { g.fx.spark(p.x, p.y + 0.2, p.z, 10); g.fx.dust(p.x, p.y + 0.2, p.z, 8); if (Math.abs(this.gap) < 12) { g.audio.play('hitHeavy'); g.cam.shake = Math.max(g.cam.shake, 0.15); } }
    this.wasSlope = slope;
  }
  // over the truck with him: he didn't jump, so the car does it for him
  toss() {
    const g = this.g, P = g.player, b = P.b;
    this.tossed = true; this.tossT = 0; this.L.carCol.active = false;
    b.x = Math.min(b.x, CHASE.truck.e0 - 0.35); b.y = Math.max(b.y, 1.0); b.vx = 9; b.vz = 0; b.vy = 12; b.grounded = false;
    P.setState('air'); P.airAnim = 'flip'; P.c.play(P.c.moves.flip ? 'flip' : 'jumpAir', { fade: 0.06 }); P.noSteer = 1.1; P.b.h = MOVE.height;
    g.hud.popup('OVER YOU GO!', '#ffd23f');
  }
  crash() {
    if (this.crashed) return;
    this.crashed = true;
    const g = this.g, c = courseAt(this.sCar);
    g.fx.spark(c.x, 1, c.z, 20); g.fx.chips(c.x, 1, c.z, 16); g.fx.dust(c.x, 0.5, c.z, 10);
    g.audio.play('smash'); g.audio.play('hitHeavy');
    g.cam.shake = Math.max(g.cam.shake, 0.45);
    g.hud.popup('CRASH!', '#ffd23f');
  }

  // ---------- the moving things ----------
  setupMovers() {
    this.cross = {}; this.cart = { mesh: this.mover(CART_LOOK, 2) }; this.barrels = { list: [] };   // (the cart's handles trail behind it)
    this.resetMovers();
  }
  // a restart: what's still ahead of him waits to go again; what he had already set off has been and gone
  resetMovers() {
    const X = CHASE.crossing, C = MOVERS.cart, s = this.cpS[this.cpIndex];
    const cr = this.cross; cr.hit = false; cr.near = false; cr.t = 0; cr.state = s > MOVERS.crossing.s ? 'gone' : 'wait'; cr.n = cr.state === 'gone' ? X.to : X.from; cr.door = cr.state === 'gone' ? 0 : 1; cr.v = 0;
    this.placeCrosser();
    const ct = this.cart; ct.hit = false; ct.near = false; ct.t = 0; ct.state = s > C.s || this.cartHit ? 'gone' : 'wait';   // (what knocked him down once doesn't come again)
    ct.e = ct.state === 'gone' ? C.to : C.from;
    ct.mesh.position.set(ct.e, ct.state === 'wait' || ct.state === 'gone' ? 0.1 : 0, -C.n);
    const br = this.barrels; for (const k of br.list) { this.scene.remove(k.mesh); this.lit = this.lit.filter((q) => q.m !== k.mesh); } br.list = []; br.state = this.barrelHit ? 'done' : 'wait'; br.t = 0;
  }
  placeCrosser() {
    const X = CHASE.crossing, cr = this.cross, L = this.L, k = L.car2Col, K = CHASE.car;
    L.car2.mesh.position.set(X.e, 0, -cr.n); L.car2.mesh.rotation.y = Math.PI;
    k.minX = X.e - K.halfW; k.maxX = X.e + K.halfW; k.minZ = -cr.n - K.halfL; k.maxZ = -cr.n + K.halfL; k.active = true;
    if (L.shutter && L.shutter.mesh) L.shutter.mesh.position.y = cr.door * 3.0;   // up behind the lintel while it's open
  }
  moverHit(x, z, dmg) {
    const g = this.g, p = g.player, b = p.b;
    if (p.invuln > 0 || this.finishing) return false;
    const r = p.takeHit(x, z, dmg, true, null);
    if (r === true) g.onPlayerHurt();
    b.vy = 3; b.grounded = false;
    if (p.state !== 'hit') p.setState('air');
    this.log.moverHits++; (this.log.at || (this.log.at = [])).push(+this.s.toFixed(0));
    g.audio.play('hitHeavy'); g.hud.popup('OOF!', '#ff8a3a');
    return true;
  }
  updateMovers(dt) {
    const g = this.g, b = g.player.b;
    // the crossing car: the horn first, then out of its side street, over the crossing and into the garage; the shutter comes down
    const C = MOVERS.crossing, cr = this.cross, X = CHASE.crossing;
    if (cr.state === 'wait' && this.s > C.s && this.s < C.s + 14) { cr.state = 'warn'; cr.t = 0; g.audio.play('horn'); g.hud.say('A CAR ON THE CROSSING! LOOK OUT!'); this.log.crossing++; }
    if (cr.state === 'warn') { cr.t += dt; if (cr.t >= C.warn) cr.state = 'go'; }
    if (cr.state === 'go' && !cr.near && cr.n > 57 && this.s > 82 && this.s < 91.5 && !cr.hit) { cr.near = true; this.win('near'); }
    if (cr.state === 'go') {
      const left = X.to - cr.n;
      cr.v = cr.n < C.brake ? Math.min(C.speed, cr.v + 40 * dt) : Math.min(C.speed, Math.sqrt(Math.max(0, 2 * (C.speed * C.speed) / (2 * (X.to - C.brake)) * left)) + 0.15);
      cr.n = Math.min(X.to, cr.n + cr.v * dt);
      this.placeCrosser();
      const k = this.L.car2Col;
      if (!cr.hit && b.x > k.minX - b.r - 0.04 && b.x < k.maxX + b.r + 0.04 && b.z > k.minZ - b.r - 0.04 && b.z < k.maxZ + b.r && b.y < 1.3) { cr.hit = true; this.moverHit(b.x - 1, b.z + 1, C.dmg); b.x = b.x < X.e ? Math.min(b.x, k.minX - b.r - 0.05) : Math.max(b.x, k.maxX + b.r + 0.05); }
      if (left < 0.05) { cr.state = 'gone'; cr.n = X.to; }
    }
    if (cr.state === 'gone' && cr.door > 0) { cr.door = Math.max(0, cr.door - dt / 0.7); this.placeCrosser(); if (cr.door === 0) { g.audio.play('brk_metal'); g.fx.dust(X.e, 0.1, -60.3, 5); } }
    // the fruit cart, shoved out of a doorway across the far end of Fruit Street; it ends up against the far wall
    const S = MOVERS.cart, ct = this.cart;
    if (ct.state === 'wait' && this.s > S.s && this.s < S.s + 12) { ct.state = 'warn'; ct.t = 0; g.audio.play('crash'); g.hud.say('A FRUIT CART! JUMP IT OR WAIT!'); this.log.cart++; }
    if (ct.state !== 'wait' && ct.state !== 'gone' && !ct.near && this.s > 148.6 && !ct.hit) { ct.near = true; this.win('near'); }
    if (ct.state === 'warn') { ct.t += dt; if (ct.t >= S.warn) ct.state = 'go'; }
    if (ct.state === 'go') {
      ct.e = Math.max(S.to, ct.e - S.speed * dt); ct.mesh.position.set(ct.e, ct.e > 122.4 || ct.e < 117.6 ? 0.1 : 0, -S.n);
      if (!ct.hit && Math.abs(b.x - ct.e) < 0.7 + b.r && Math.abs(-b.z - S.n) < 0.34 + b.r && b.y < 0.7) { ct.hit = this.cartHit = true; this.moverHit(b.x + 1, b.z, S.dmg); }
      if (ct.e <= S.to) ct.state = 'gone';
    }
    // the barrels on Harbour Road: a crash and a shout, then two waves off the truck, rolling west, each with a lane free
    const Bc = MOVERS.barrels, br = this.barrels;
    if (br.state === 'wait' && this.s > Bc.s) { br.state = 'warn'; br.t = 0; g.audio.play('crash'); g.hud.say('BARRELS! FIND THE GAP, THEN JUMP!'); g.cam.shake = Math.max(g.cam.shake, 0.15); }
    if (br.state === 'warn' && (br.t += dt) >= Bc.warn) {
      br.state = 'rolling'; this.log.barrels += Bc.waves.length;
      for (const [e, ns] of Bc.waves) for (const n of ns) { const mesh = new THREE.Group(), inner = this.mover(LOOKS.barrel); inner.position.y = -0.45; mesh.add(inner); this.scene.add(mesh); this.lit[this.lit.length - 1].m = mesh; br.list.push({ e, n, rot: 0, mesh }); }
    }
    const nose = this.sCar > 290 ? courseAt(this.sCar).x : -Infinity;
    for (const k of br.list) {
      if (k.gone) continue;
      k.e -= Bc.speed * dt; k.rot += (Bc.speed / Bc.r) * dt;
      k.mesh.position.set(k.e, Bc.r, -k.n); k.mesh.rotation.set(0, 0, 0); k.mesh.rotateX(Math.PI / 2); k.mesh.rotateY(-k.rot);   // lying across the road, rolling west
      if (!k.hit && Math.abs(b.x - k.e) < Bc.r + b.r && Math.abs(-b.z - k.n) < 0.45 + b.r * 0.7 && b.y < Bc.top - 0.25) { k.hit = this.barrelHit = true; this.moverHit(k.e + 1, -k.n, Bc.dmg); }
      const byCar = k.e < nose + 0.3 && Math.abs(k.n - 6) < 1.4;
      if (byCar || k.e < b.x - 14) { k.gone = true; k.mesh.visible = false; if (byCar) { g.fx.chips(k.e, 0.5, -k.n, 8); g.audio.play('brk_metal'); } }
    }
  }

  update(dt) {
    if (this.done) return;
    const g = this.g, p = g.player, b = p.b;
    this.elapsed += dt;
    this.maxCombo = Math.max(this.maxCombo, g.combo.n);
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    this.track();
    this.updateCar(dt);
    g.cam.peek = null;   // (no looks ahead at this speed)
    this.updateBarriers(dt);
    if (!this.noMovers) this.updateMovers(dt);   // noMovers: a test switch
    this.rush(dt);
    this.lightMovers();
    while (this.called < CALLOUTS.length && this.s > CALLOUTS[this.called][0]) { g.hud.say(CALLOUTS[this.called][1]); this.called++; }
    // checkpoints: by the place on the course and the height there, standing on the ground
    for (let i = this.cps.length - 1; i > this.cpIndex; i--) {
      const c = this.cps[i];
      if (this.s >= this.cpS[i] && b.grounded && Math.abs(b.y - c.y) < 1.2) { this.cpIndex = i; c.reached = true; this.log.cps.push({ i, s: +this.s.toFixed(1), H: +b.y.toFixed(2) }); g.hud.say(`SAVED: ${c.label}`); p.hp = Math.min(COMBAT.playerHp, p.hp + CAR.heal); break; }
    }
    // attacks on the car just clang
    if (p.state === 'attack' && !this.clangThis && this.carTouches({ minX: b.x - 0.9, maxX: b.x + 0.9, minZ: b.z - 0.9, maxZ: b.z + 0.9, minY: b.y, maxY: b.y + 1.5 })) { this.clangThis = true; g.audio.play('block'); g.fx.spark(b.x, b.y + 1, b.z, 6); this.log.clangs++; }
    if (p.state !== 'attack') this.clangThis = false;
    // the finish: up the crates, bounce off the canvas, over the truck
    if (b.x > CHASE.truck.e0 - 2 && -b.z < 13) this.finishing = true;
    if (b.x > CHASE.finishE && -b.z < 13 && b.grounded && b.y < 0.1) this.finish();
    if (this.crashed && b.x < CHASE.truck.e1 && b.y < 0.7 && (this.tossT = (this.tossT || 0) + dt) > 1.2) this.toss();   // (left standing at the truck: over he goes)
    const ahead = courseAt(this.s + 12);
    this.goal = { x: ahead.x, y: ahead.y, z: ahead.z };
  }

  isDone() { return false; }
  onKO() {}
  onSeal() {}
  finish() {
    const g = this.g;
    this.done = true; g.frozen = true; g.cam.override = null;
    const grade = directorGrade({ timeSec: this.elapsed, parSec: 78, takes: g.takes, seals: 0, totalSeals: 0 });
    g.clear = { title: 'THE CHASE', sub: 'THE GOLDEN DRAGON', time: this.elapsed, seals: 0, total: 0, takes: g.takes, grade, combo: this.maxCombo, reelLine: 'YOU LOST THE CAR', next: '2', nextLine: 'ENTER  ON TO AREA 2' };
    g.hud.popups.length = 0; g.hud.toast = null; this.msg = null;
    g.music?.play('wrap', { loop: false });
    g.audio.play('pickup');
  }
  // ---------- how it feels ----------
  rush(dt) {
    const g = this.g, P = g.player, b = P.b, p = this.pose, L = this.lunging;
    // a wider lens at speed (camera.js narrows it for a punch and eases back; it leaves a wider one alone)
    const v = Math.hypot(b.vx, b.vz), want = this.finishing ? 0 : -Math.min(1, v / RUN) * 3.6;
    this.lens = (this.lens || 0) + (want - (this.lens || 0)) * Math.min(1, dt * 2.5);
    if (!(g.cam.lens > 0)) g.cam.lens = this.lens;
    if (b.grounded && v > RUN * 0.85 && (this.stepT = (this.stepT || 0) - dt) <= 0) { this.stepT = 0.16; g.fx.dust(b.x - (b.vx / v) * 0.4, b.y + 0.05, b.z - (b.vz / v) * 0.4, 1); }
    for (const f of this.floats) f.t += dt; this.floats = this.floats.filter((f) => f.t < 1.1);
    // its lamps on the road, and the side it will come down
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), flare = L && L.state !== 'back';
    this.headlight.power = flare ? 1.9 : 1.5; this.headlight.range = flare ? 10 : 7;
    this.beam.position.set(p.x + s * 6.6, p.y + 0.06, p.z + c * 6.6); this.beam.rotation.y = p.yaw; this.beam.material.opacity = (flare ? 0.75 : 0.3) * (this.crashed ? 0 : 1); this.beam.visible = Math.abs(p.pitch) < 0.1;
    this.lane.visible = !!(L && L.state === 'warn' && Math.floor(L.t * 9) % 2 === 0) || !!(L && L.state === 'surge');
    if (this.lane.visible) { const q = courseAt(this.s + 2.5), o = L.side * CHASE.lungeOff; this.lane.position.set(q.x - q.tz * o, q.y + 0.07, q.z + q.tx * o); this.lane.rotation.y = Math.atan2(q.tx, q.tz); }
  }
  // the car's bar, the metres won back, speed lines and the way to dodge: drawn with the play HUD
  setupHud() {
    const hud = this.g.hud, draw = hud.drawPlay.bind(hud);
    hud.drawPlay = (ctx, W, H, s, dt, menuOpen) => { if (!menuOpen && !s.clear && !this.done) this.drawLines(ctx, W, H); draw(ctx, W, H, s, dt, menuOpen); if (!menuOpen && !s.clear && !this.done) this.drawBar(ctx, W, H); };
  }
  drawLines(ctx, W, H) {
    const b = this.g.player.b, v = Math.hypot(b.vx, b.vz), k = Math.max(0, (v - RUN * 0.8) / (RUN * 0.4)); if (k <= 0 || this.g.cam.override) return;
    const ew = Math.abs(b.vx) > Math.abs(b.vz), T = this.g.time;
    ctx.fillStyle = `rgba(255,240,210,${(0.16 * Math.min(1, k)).toFixed(3)})`;
    for (let i = 0; i < 16; i++) {
      const r1 = ((i * 73) % 97) / 97, r2 = ((i * 41) % 89) / 89, sp = 1.6 + r2 * 1.4, u = (T * sp + r1) % 1, len = 18 + r2 * 34;
      if (ew) { const y = i % 2 ? r1 * H * 0.3 : H - r1 * H * 0.24; ctx.fillRect(Math.round((b.vx > 0 ? 1 - u : u) * (W + 80) - 40), Math.round(y), Math.round(len), 1); }
      else { const x = i % 2 ? r1 * W * 0.2 : W - r1 * W * 0.2; ctx.fillRect(Math.round(x), Math.round((b.vz > 0 ? 1 - u : u) * (H + 80) - 40), 1, Math.round(len)); }
    }
  }
  drawBar(ctx, W, H) {
    const gap = Math.max(0, this.gap), u = 1 - Math.min(1, gap / CAR.most), w = 84, x = W - w - 10, y = 10, hot = gap < 3 || !!this.lunging, on = Math.floor(this.g.time * 8) % 2 === 0;
    ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, 11); ctx.fillStyle = hot && on ? '#ffe0d0' : '#e8e4d8'; ctx.fillRect(x - 1, y - 1, w + 2, 9); ctx.fillStyle = '#181418'; ctx.fillRect(x, y, w, 7);
    const c = u > 0.66 ? '#e8301c' : u > 0.4 ? '#f08a20' : '#e8c040'; ctx.fillStyle = c; ctx.fillRect(x, y, Math.round(w * Math.max(0.04, u)), 7); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(x, y, Math.round(w * Math.max(0.04, u)), 2);
    drawText(ctx, `THE CAR  ${gap.toFixed(0)}M`, W - 10, y + 12, { align: 'right', color: hot ? '#ff7a5a' : '#e8e4d8' });
    this.floats.forEach((f, i) => drawText(ctx, f.text, x - 8, y - Math.round(f.t * 6) + i * 10, { align: 'right', color: '#7ff4ff' }));
    if (hot && this.grace <= 0) { const a = 0.18 + (on ? 0.14 : 0); const q = courseAt(this.s); ctx.fillStyle = `rgba(255,50,20,${a.toFixed(2)})`; if (q.tx > 0.5) ctx.fillRect(0, 0, 7, H); else if (q.tx < -0.5) ctx.fillRect(W - 7, 0, 7, H); else if (q.tz > 0.5) ctx.fillRect(0, 0, W, 6); else ctx.fillRect(0, H - 6, W, 6); }
    const L = this.lunging;
    if (L && L.state === 'warn' && on) {   // the way to go, beside him
      const q = courseAt(this.s), dx = -q.tz * -L.side, dz = q.tx * -L.side, y = Math.round(H * 0.72);   // (low on the picture: never over him)
      drawText(ctx, 'DODGE!', W / 2, y, { scale: 2, align: 'center', color: '#ffd23f', color2: '#ff5a3a' });
      for (const m of [-1, 1]) for (const [o, col] of [[1, '#000'], [0, '#7ff4ff']]) { const X = W / 2 + m * 62 + o, Y = y + 7 + o; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(X + dx * 10, Y + dz * 10); ctx.lineTo(X - dx * 4 - dz * 9, Y - dz * 4 + dx * 9); ctx.lineTo(X - dx * 4 + dz * 9, Y - dz * 4 - dx * 9); ctx.closePath(); ctx.fill(); }
    }
  }
  objectiveLine() { return 'RUN TO THE GOLDEN DRAGON'; }   // (always the same: a new line would make the guide swing the camera off him)
}
