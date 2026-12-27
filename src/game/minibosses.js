// Plan 23: three mini-bosses, one per area, where the room is the puzzle.
//   The Lion (Area 1 market, after the trio) - two men in a festival lion. Front hits bounce off its head
//     ("BONK!"). It paws 0.7 s then charges (15), or swings its head up close (0.5 s warning, 10). Lure a
//     charge into one of the four fireworks crates around the court: it pops, the Lion is stunned 3 s with
//     the head off. After two crates it also throws firecrackers that leave small fires for 3 s. 10 health.
//   The Head Chef (Area 2 kitchen, after the kitchen pair) - he throws one fan of three plates (0.5 s warning,
//     8 each, parry them back) from behind the serving counter, then jumps over it and fights in the kitchen
//     (18 Dec: he used to stay behind it and shove Kai out). Part 1: a wok swing up close, plates from further
//     off, front hits blocked; every 8 s he's out of plates and open (up to 3 hits). Part 2 at 6 health: two woks
//     and a spin across the room (1.0 s warning, 14); a spin that ends in steam stuns him 2 s. 12 health.
//   Hook (Area 3 hotel roof, with the hotel pair) - the crane's hook sweeps the roof every 5 s along a
//     painted line that lights 0.9 s before (15, knocked flat, never off the roof); every third sweep he
//     drops a crate instead. After a sweep the hook hangs still 1.5 s with its bar 2.0 m up: grab it, ride
//     it up to the arm and hit the cable clamp there. Three clamps and the hook drops onto the generator's
//     cage and breaks it; Hook climbs down, hands up, and is out with one punch.
// Each has the boss bar and stays inside its court. A knockout restarts the fight from its door with full
// health on both sides. None needs anything bought or unlocked.
import { THREE } from '../setup.js';
import { ps1Material, setNearestLights } from '../ps1/material.js';
import { Thug, GUARD_BREAK } from './thug.js';
import { Chef } from './kinds.js';

const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const clampCourt = (t) => { const c = t.court; if (!c) return; t.b.x = Math.max(c.x0, Math.min(c.x1, t.b.x)); t.b.z = Math.max(c.z0, Math.min(c.z1, t.b.z)); };
const freeToken = (g) => { const k = g.token; if (k && (!k.alive || k.state === 'ko' || k.state === 'gone')) g.token = null; };
const flash = (t) => { t.c.flash = Math.max(t.c.flash || 0, Math.floor(t.t * 12) % 2 === 0 ? 0.03 : 0); };
const M = (c) => ps1Material({ color: c, lit: true });

export const LION = { hp: 10, paw: 0.7, charge: 9, chargeMax: 9, chargeDmg: 15, swingWarn: 0.5, swingDmg: 10, stun: 3, fireEvery: 4,
  // enemies pillar: the aim locks this long before a charge (the lane stops turning); the dance beat (bobs a
  // second); the rear-up stamp: wind-up, tilt, how far ahead it lands, its reach and damage, how long it's
  // dazed after, how close Kai must be for it, and the least time between two
  lock: 0.3, beat: 1.6, rearWind: 0.9, rearTilt: 0.42, rearAhead: 1.2, rearR: 1.9, rearDmg: 12, dazed: 1.3, rearNear: 2.8, rearEvery: 5,
  introLook: 1.1, introLift: 0.6,   // (the opening: he looks at Kai, then lifts the head on)
  chargeR: 1.1 };   // (a charge hits within this of its centre, as before; the lane is now painted 2x this wide: at 1.3 m, just outside the paint still hurt)
export const HEADCHEF = { hp: 12, plateWarn: 0.5, plateDmg: 8, plateSpeed: 9, fanEvery: 2.4, restockEvery: 8, restock: 2.6, part2: 6, spinWarn: 1.0, spinDmg: 14, spinDist: 6, steamStun: 2,
  lock: 0.3, spinR: 1.2,
  hop: 0.6, hopUp: 1.5, near: 2.4, fanMin: 2.6, follow: 1.5, stay: 4 };   // (18 Dec: the jump over the counter: its time and height; Kai this close brings him out at once; plates only from further off than fanMin; Kai hiding behind the counter: he follows after this long, and stays in there this long)
  // (enemies pillar: the spin's aim locks this long before it goes; it hits within spinR, as before, and its lane is painted 2x that wide)
// a camera zone for a fight: a little further back than the area's own camera, only while it lasts
export function fightZone(level, x0, z0, x1, z1, yMin, yMax, cam) { const z = { x0, z0, x1, z1, yMin, yMax, cam, fight: true }; level.zones.push(z); return z; }
export function endFightZone(level, z) { const i = level.zones.indexOf(z); if (i >= 0) level.zones.splice(i, 1); }
// enemies pillar: plan 23 says enemies from other groups don't wander into a named fight. They did (an Enforcer
// into the Lion's, a wok chef into the Head Chef's: measured in f29's mission order). Extra thugs near the boss
// now wait on their spot while it's up (or until Kai hits them), without the "steps in" call.
const HOLD_R = 14;
function holdOutsiders(boss, upFn) {
  const g = boss.g;
  if ((boss.holdT = (boss.holdT ?? 0) - 1 / 30) > 0) return;
  boss.holdT = 0.5;
  for (const t of g.thugs) {
    if (t === boss || !t.alive || t.down || t.holdBack || !t.def.extra || t.def.helper) continue;
    if (Math.hypot(t.b.x - boss.b.x, t.b.z - boss.b.z) > HOLD_R || Math.abs(t.b.y - boss.b.y) > 2) continue;
    if (g.token === t) g.token = null;
    if (t.engaged && !['entering'].includes(t.state)) t.setState('patrol');
    t.holdQuiet = true;
    t.holdBack = upFn;
  }
}
export const HOOK = { every: 5, warn: 0.9, sweepSpeed: 9, dmg: 15, hang: 2.2, barUp: 2.0, rise: 3.6, clamps: 3 };   // (16 Dec: hang 1.5 -> 2.2 s, time to read it)

// ======================================================================= the Lion
export class Lion extends Thug {
  constructor(g, c, def) {
    super(g, c, { hp: LION.hp, walk: 1.6, weight: 4, heavyDowns: false, downAt: 99, boss: true, ...def });
    this.name = 'THE LION';
    this.court = def.court;
    this.blockWord = 'BONK!';
    this.crates = def.crates || [];
    this.popped = 0;
    this.fireT = LION.fireEvery;
    this.b.r = 0.62;
    this.buildCostume(c);
    this.makeMarks(c.root.parent);
    this.lastRear = -9;
    // enemies pillar: the fight opens with the front man in plain sight, the head at his feet; he lifts it on
    // and the lion starts to dance (so it's clear from the start that it's men in a costume)
    if (!def.noIntro) { this.setState('intro'); this.headOff(); this.man.visible = true; }
  }

  // Enemies pillar: the costume reads as a lion dance with two men inside (the user: "why is the first boss a
  // tiger, not a human?"). Two pairs of human legs in gold fur trousers with white cuffs and black shoes that
  // stride and bend at the knee, the front man's hands holding the head up, and the lion-dance face: a big
  // snapping mouth with teeth, round eyes that blink, a mirror on the brow, a horn, pompoms and a white beard.
  // With the head off, the front man shows: headband, costume shirt, arms. The collider and court are as before.
  // The whole costume pivots at the back man's feet, so it can rear up (the front man lifted high).
  buildCostume(c) {
    c.mesh.visible = false;
    const add = (p, geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); p.add(m); return m; };
    const B = (w, h, d) => new THREE.BoxGeometry(w, h, d);
    // every costume material shares one set of light and flash uniforms, fed each frame in animate(): the old
    // costume never got the street lamps (so it looked dark and muddy) nor the wind-up flash (its warnings
    // flashed only the hidden body underneath)
    this.mats = [];
    const CM = (col) => { const m = M(col); const r = this.mats[0]; if (r) for (const k of ['uLightPos', 'uLightCol', 'uLightRange', 'uFlash']) m.uniforms[k] = r.uniforms[k]; this.mats.push(m); return m; };
    const RED = CM(0xff3a26), DRED = CM(0xa01818), GOLD = CM(0xffd040), WHITE = CM(0xfaf6ee), INK = CM(0x101010), GREEN = CM(0x3ac070),
      SKIN = CM(0xe0a878), FUR = CM(0xf0b828), SILVER = CM(0xd8e4f0), PINK = CM(0xff7ab0), MOUTH = CM(0x401010), SHIRT = CM(0xffd040);
    const PIVOT = -1.15;                                   // the back man's feet: the rear-up pivot
    const L = new THREE.Group(); L.position.z = PIVOT;
    const body = new THREE.Group(); body.position.z = -PIVOT; L.add(body);
    // ---- the head (held up by the front man) ----
    const head = new THREE.Group();
    add(head, B(0.95, 0.8, 0.85), RED, 0, 0, 0);
    add(head, B(1.05, 0.22, 0.3), GOLD, 0, 0.45, -0.1);                 // the brow ridge
    add(head, B(0.22, 0.2, 0.06), SILVER, 0, 0.3, 0.45);                // the mirror on the brow
    add(head, B(0.16, 0.3, 0.16), GREEN, 0, 0.68, 0.08);                // the horn
    add(head, B(0.1, 0.1, 0.1), GOLD, 0, 0.86, 0.1);
    for (const [x, m] of [[-0.3, PINK], [0.3, GREEN], [0, GOLD]]) add(head, B(0.14, 0.14, 0.14), m, x, 0.62, -0.25);   // pompoms
    for (const sx of [-1, 1]) add(head, B(0.16, 0.22, 0.08), GOLD, sx * 0.42, 0.5, -0.2);   // ears
    this.eyes = [];
    for (const sx of [-1, 1]) {
      add(head, B(0.28, 0.26, 0.06), WHITE, sx * 0.23, 0.12, 0.44);      // big round eyes
      add(head, B(0.12, 0.12, 0.05), INK, sx * 0.23, 0.11, 0.48);
      const lid = add(head, B(0.3, 0.28, 0.05), GOLD, sx * 0.23, 0.12, 0.5);   // the lid: scaled down when open
      lid.scale.y = 0.12; lid.position.y = 0.25;
      this.eyes.push(lid);
      add(head, B(0.08, 0.36, 0.08), WHITE, sx * 0.53, -0.05, 0.25);     // cheek fur
    }
    add(head, B(0.9, 0.12, 0.12), GOLD, 0, -0.14, 0.44);                // upper lip
    add(head, B(0.7, 0.06, 0.06), WHITE, 0, -0.22, 0.43);               // upper teeth
    add(head, B(0.75, 0.2, 0.5), MOUTH, 0, -0.28, 0.15);                // inside the mouth
    // the jaw hinges at its back edge
    this.jaw = new THREE.Group(); this.jaw.position.set(0, -0.32, -0.2); head.add(this.jaw);
    add(this.jaw, B(0.85, 0.16, 0.7), GOLD, 0, -0.05, 0.33);
    add(this.jaw, B(0.6, 0.05, 0.05), WHITE, 0, 0.04, 0.64);            // lower teeth
    add(this.jaw, B(0.9, 0.3, 0.12), WHITE, 0, -0.24, 0.62);            // the beard
    head.position.set(0, 1.28, 0.6);
    body.add(head);
    // the front man's hands, holding the head up from below (they stay with him when the head drops)
    this.hands = new THREE.Group();
    for (const sx of [-1, 1]) { add(this.hands, B(0.13, 0.13, 0.13), SKIN, sx * 0.4, 0.88, 0.62); add(this.hands, B(0.14, 0.34, 0.14), RED, sx * 0.4, 0.68, 0.48); }
    body.add(this.hands);
    // ---- the cloth body: red with gold scale bands, white fur along the hem, a tail ----
    add(body, B(0.98, 0.62, 1.85), RED, 0, 1.06, -0.5);
    add(body, B(0.3, 0.08, 1.9), GOLD, 0, 1.4, -0.5);
    for (const z of [-0.05, -0.5, -0.95]) add(body, B(1.0, 0.06, 0.12), GOLD, 0, 1.2, z);
    for (const sx of [-1, 1]) add(body, B(0.1, 0.14, 1.85), WHITE, sx * 0.5, 0.76, -0.5);
    add(body, B(1.0, 0.14, 0.1), WHITE, 0, 0.76, -1.43);
    add(body, B(0.24, 0.24, 0.42), WHITE, 0, 1.2, -1.6);                 // the tail tuft
    // ---- the two men's legs: gold fur trousers, white cuffs, black shoes; hip and knee joints ----
    this.legs = [];
    for (const [x, z, bend] of [[-0.2, 0.32, 0], [0.2, 0.32, 0], [-0.2, -1.15, 0.35], [0.2, -1.15, 0.35]]) {
      const hip = new THREE.Group(); hip.position.set(x, 0.86, z); body.add(hip);
      add(hip, B(0.2, 0.44, 0.22), FUR, 0, -0.2, 0);
      const knee = new THREE.Group(); knee.position.set(0, -0.42, 0); hip.add(knee);
      add(knee, B(0.18, 0.36, 0.2), FUR, 0, -0.18, 0);
      add(knee, B(0.22, 0.07, 0.24), WHITE, 0, -0.34, 0);                // the fur cuff
      add(knee, B(0.18, 0.09, 0.3), INK, 0, -0.41, 0.05);                // the shoe
      hip.rotation.x = -bend; knee.rotation.x = bend * 2;                // the back man stoops
      this.legs.push({ hip, knee, bend });
    }
    // ---- the front man, seen when the head comes off ----
    this.man = new THREE.Group();
    add(this.man, B(0.46, 0.5, 0.28), SHIRT, 0, 0, 0);              // costume shirt
    add(this.man, B(0.48, 0.08, 0.3), DRED, 0, -0.18, 0);                 // sash
    add(this.man, B(0.28, 0.3, 0.28), SKIN, 0, 0.42, 0);                  // head
    add(this.man, B(0.3, 0.07, 0.3), DRED, 0, 0.5, 0);                    // headband
    add(this.man, B(0.3, 0.08, 0.3), INK, 0, 0.6, 0);                     // hair
    for (const sx of [-1, 1]) { add(this.man, B(0.12, 0.44, 0.12), SHIRT, sx * 0.3, -0.05, 0.05); add(this.man, B(0.12, 0.12, 0.12), SKIN, sx * 0.3, -0.32, 0.05); }
    this.man.position.set(0, 1.35, 0.42);
    this.man.visible = false;
    body.add(this.man);
    this.head = head;
    this.body = body;
    c.root.add(L);
    this.costume = L;
  }

  // the charge lane (painted on the floor while it paws) and the rear-up ring
  makeMarks(scene) {
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(LION.chargeR * 2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5),
      ps1Material({ color: 0xff3020, transparent: true, opacity: 0.45, depthWrite: false }));
    lane.visible = false; lane.renderOrder = 1;
    const ring = new THREE.Mesh(new THREE.RingGeometry(LION.rearR - 0.25, LION.rearR, 28).rotateX(-Math.PI / 2),
      ps1Material({ color: 0xffd23f, fog: false, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
    ring.visible = false; ring.renderOrder = 3;
    scene.add(lane, ring);
    this.lane = lane; this.ring = ring;
  }
  // how far a charge from here along (dx, dz) can run before the court edge stops it
  laneLength(dx, dz) {
    const c = this.court, b = this.b;
    let len = LION.chargeMax;
    if (c) {
      if (dx > 1e-3) len = Math.min(len, (c.x1 - b.x) / dx); else if (dx < -1e-3) len = Math.min(len, (c.x0 - b.x) / dx);
      if (dz > 1e-3) len = Math.min(len, (c.z1 - b.z) / dz); else if (dz < -1e-3) len = Math.min(len, (c.z0 - b.z) / dz);
    }
    return Math.max(0.5, len + this.b.r);
  }
  showLane(on, flashOn = true) {
    const ln = this.lane; if (!ln) return;
    ln.visible = on && flashOn;
    if (!on) return;
    const d = this.dir || { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
    ln.position.set(this.b.x, this.b.y + 0.03, this.b.z);
    ln.rotation.y = Math.atan2(d.x, d.z);
    ln.scale.z = this.laneLength(d.x, d.z);
  }

  // the Lion keeps 3 to 4 m off, then charges; up close it swings its head or rears up and stomps
  preferRange() { return 3.6; }
  beginAttack(p, dist) {
    // (it rears only when it isn't between Kai and the camera: the raised head would hide him)
    if (dist < LION.rearNear && p.b.z > this.b.z - 0.3 && this.g.time - this.lastRear > LION.rearEvery && this.rng() < 0.5) { this.setState('rear'); this.lastRear = this.g.time; this.g.audio.play('taunt'); return true; }
    if (dist < 1.9) { this.setState('swingwind'); return true; }
    if (dist < 7) { this.setState('paw'); this.dir = null; this.g.audio.play('taunt'); return true; }
    return false;
  }

  // the costume's own motion: striding legs, the dance bob, the snapping jaw, blinking eyes
  animate(dt) {
    const g = this.g, b = this.b, sp = Math.hypot(b.vx, b.vz), s = this.state;
    // the street lamps and the wind-up flash reach the costume (see buildCostume)
    const m0 = this.mats[0];
    if (m0 && g.level && g.level.lights) setNearestLights(m0, g.level.lights, b.x, b.y + 1.1, b.z);   // (the flash is copied in place(), after this step's warnings are set)
    this.stride = (this.stride || 0) + dt * (sp > 0.3 ? 4 + sp * 1.4 : 0);
    this.legs.forEach((l, i) => {
      const ph = this.stride * Math.PI * 2 + (i % 2) * Math.PI + (i > 1 ? Math.PI / 2 : 0), k = sp > 0.3 ? 1 : 0;
      l.hip.rotation.x = -l.bend + Math.sin(ph) * 0.55 * k;
      l.knee.rotation.x = l.bend * 2 + Math.max(0, -Math.cos(ph)) * 0.9 * k;
    });
    if (s === 'paw') { this.legs[0].hip.rotation.x = -0.5 + Math.max(0, Math.sin(this.t * 22)) * 0.6; this.legs[0].knee.rotation.x = 0.6; }
    // the lion-dance bob and sway while it circles (the head nods to a beat, the body rocks)
    const beat = g.time * LION.beat * Math.PI * 2, idle = !['charge', 'stunned', 'rear', 'dazed', 'ko', 'gone'].includes(s);
    if (!this.headIsOff) {
      this.head.position.y = 1.28 + (idle ? Math.abs(Math.sin(beat)) * 0.12 : 0);
      if (idle && s !== 'swingwind') this.head.rotation.z = Math.sin(beat * 0.5) * 0.18;
      // the jaw: snaps open and shut to the beat, wide open in a charge, hanging open when dazed
      const open = s === 'charge' ? 0.55 : s === 'dazed' ? 0.45 : s === 'paw' || s === 'swingwind' || s === 'rear' ? 0.3 + Math.max(0, Math.sin(this.t * 18)) * 0.3 : Math.max(0, Math.sin(beat)) * 0.35;
      this.jaw.rotation.x += (open - this.jaw.rotation.x) * Math.min(1, dt * 18);
      // the eyes blink now and then (the lids drop)
      this.blinkT = (this.blinkT ?? 2) - dt;
      if (this.blinkT <= 0) this.blinkT = 1.6 + this.rng() * 2.4;
      const shut = this.blinkT < 0.14 || s === 'dazed';
      for (const lid of this.eyes) { lid.scale.y = shut ? 1 : 0.12; lid.position.y = shut ? 0.12 : 0.25; }
    } else {
      // the front man, dazed, looks about
      this.man.rotation.y = Math.sin(g.time * 3) * 0.5;
    }
    this.body.rotation.z = idle && !this.headIsOff ? Math.sin(beat * 0.5) * 0.04 : 0;
  }

  update(dt, p) {
    freeToken(this.g);
    const s = this.state, b = this.b, pb = p.b;
    if (this.alive) holdOutsiders(this, () => this.alive);
    this.animate(dt);
    if (s !== 'paw' && s !== 'charge') this.showLane(false);
    if (s !== 'rear' && this.ring) this.ring.visible = false;
    if (s !== 'rear') this.costume.rotation.x *= Math.max(0, 1 - dt * 10);
    if (s === 'ko' || s === 'gone') {
      // the two men running off after the split
      for (const t of this.runners || []) {
        if (t.fleeT <= 0) continue;
        t.fleeT -= dt;
        t.b.x += t.fleeDir * 4.5 * dt;
        t.yaw = t.fleeDir > 0 ? Math.PI / 2 : -Math.PI / 2;
        t.c.root.position.set(t.b.x, t.b.y, t.b.z); t.c.root.rotation.y = t.yaw;
        t.c.play(t.c.moves.run ? 'run' : 'idle', { fade: 0.1, restart: false });
        t.c.update(dt); t.c.lightFrom(this.g.level.lights);
        if (t.fleeT <= 0) { t.c.root.visible = false; t.alive = false; t.state = 'gone'; }
      }
      return super.update(dt, p);
    }
    // firecrackers once two crates have popped
    if (this.popped >= 2 && s !== 'stunned' && this.alive) {
      this.fireT -= dt;
      if (this.fireT <= 0 && this.g.projectiles && this.g.projectiles.canThrow()) {
        this.fireT = LION.fireEvery;
        const P = this.g.projectiles.throwBottle(this, new THREE.Vector3(b.x, b.y + 1.6, b.z), new THREE.Vector3(pb.x, pb.y, pb.z));
        P.fire = true;
      }
    }
    if (!['paw', 'charge', 'swingwind', 'stunned', 'rear', 'dazed', 'intro'].includes(s)) { super.update(dt, p); clampCourt(this); return this.place(); }
    this.t += dt;
    let vx = 0, vz = 0;
    if (s === 'intro') {
      this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)), -3 * dt, 3 * dt);
      const u = THREE.MathUtils.clamp((this.t - LION.introLook) / LION.introLift, 0, 1);
      if (u > 0) {
        // the head comes up off the floor and onto him
        this.head.position.set(0.95 * (1 - u), 0.42 + (1.28 - 0.42) * u + Math.sin(u * Math.PI) * 0.5, 0.75 + (0.6 - 0.75) * u);
        this.head.rotation.set(0, 0.4 * (1 - u), 1.25 * (1 - u));
      }
      if (this.t >= LION.introLook + LION.introLift) {
        this.headOn();
        this.g.hud.popup('THE LION DANCES!', '#ffd23f');
        this.g.hud.banner('THE LION: TWO MEN, ONE BAD TEMPER', 3);
        this.g.audio.play('taunt'); this.g.cam.shake = Math.max(this.g.cam.shake, 0.15);
        this.g.fx.gold && this.g.fx.gold(b.x, b.y + 1.4, b.z + 0.6, 18);
        this.setState('circle'); this.cool = 1.0;
      }
      this.walk(dt, 0, 0); clampCourt(this); return this.place();
    }
    if (s === 'paw') {
      // it turns to face Kai, then its aim locks for the last part of the paw: the lane shows where it will run
      if (this.t < LION.paw - LION.lock) this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)), -5 * dt, 5 * dt);
      else if (!this.dir) this.dir = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
      flash(this);
      this.showLane(true, this.dir ? true : Math.floor(this.t * 10) % 2 === 0);
      if (this.t >= LION.paw) { this.setState('charge'); this.ran = 0; this.dir = this.dir || { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }; this.hitKai = false; this.g.audio.play('whoosh'); }
    } else if (s === 'charge') {
      this.showLane(true);
      vx = this.dir.x * LION.charge; vz = this.dir.z * LION.charge;
      const x0 = b.x, z0 = b.z;
      this.walk(dt, vx, vz);
      clampCourt(this);
      this.ran += Math.hypot(b.x - x0, b.z - z0);
      if (!this.hitKai && Math.hypot(pb.x - b.x, pb.z - b.z) < LION.chargeR && Math.abs(pb.y - b.y) < 1 && p.state !== 'moment') {   // (the lane is painted exactly this wide)
        this.hitKai = true;
        p.invuln = Math.min(p.invuln, 0);
        if (p.takeHit(b.x, b.z, LION.chargeDmg, true, null) === true) this.g.onPlayerHurt();
      }
      // a fireworks crate in the way: it pops, the head comes off
      for (const k of this.crates) {
        if (!k || k.broken) continue;
        const c = k.collider;
        const cx = Math.max(c.minX, Math.min(b.x, c.maxX)), cz = Math.max(c.minZ, Math.min(b.z, c.maxZ));
        if (Math.hypot(b.x - cx, b.z - cz) < this.b.r + 0.15) { this.g.hazards.explode(k); if (this.state !== 'stunned') this.stun(); return this.place(); }   // (enemies pillar: the blast already stunned it; stunning twice counted each crate as two, so its firecrackers started after one crate)
      }
      const stopped = Math.hypot(b.x - x0, b.z - z0) < LION.charge * dt * 0.3;
      if (this.ran >= LION.chargeMax || stopped) { this.releaseToken(); this.setState('recover'); this.cool = 1.2; }
      return this.place();
    } else if (s === 'swingwind') {
      this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)), -6 * dt, 6 * dt);
      flash(this);
      if (!this.headIsOff) this.head.rotation.y = Math.sin(this.t * 10) * 0.2;
      if (this.t >= LION.swingWarn) {
        if (!this.headIsOff) this.head.rotation.y = 0.6;
        const d = Math.hypot(pb.x - b.x, pb.z - b.z), a = Math.abs(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)));
        if (d < 2.0 && a < 1.0 && Math.abs(pb.y - b.y) < 1) { const r = p.takeHit(b.x, b.z, LION.swingDmg, true, this); if (r === true) this.g.onPlayerHurt(); }
        else this.g.audio.play('swing');
        this.releaseToken(); this.setState('recover'); this.cool = 1.4;
      }
    } else if (s === 'rear') {
      // the lion dance's big move: the back man lifts the front man high, then the lion stamps down.
      // A ring on the floor shows how far the stamp reaches; step out of it (or be in the air). Then it's
      // dazed for a moment, head low, and hits from the front land.
      const u = Math.min(1, this.t / LION.rearWind);
      this.costume.rotation.x = -LION.rearTilt * Math.sin(u * Math.PI / 2);
      this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)), -2 * dt, 2 * dt);
      const cx = b.x + Math.sin(this.yaw) * LION.rearAhead, cz = b.z + Math.cos(this.yaw) * LION.rearAhead;
      this.ring.position.set(cx, b.y + 0.04, cz);
      this.ring.visible = Math.floor(this.t * 12) % 2 === 0;
      flash(this);
      if (this.t >= LION.rearWind) {
        this.costume.rotation.x = 0;
        this.ring.visible = false;
        this.g.audio.play('landHard'); this.g.cam.shake = Math.max(this.g.cam.shake, 0.3);
        this.g.fx.dust(cx, b.y + 0.05, cz, 16);
        if (Math.hypot(pb.x - cx, pb.z - cz) < LION.rearR && pb.y - b.y < 0.3) { p.invuln = Math.min(p.invuln, 0); if (p.takeHit(cx, cz, LION.rearDmg, true, null) === true) this.g.onPlayerHurt(); }
        this.rearLog = (this.rearLog || 0) + 1;
        this.releaseToken(); this.setState('dazed');
      }
    } else if (s === 'dazed') {
      if (this.t >= LION.dazed) { this.setState('circle'); this.cool = 0.9; }
    } else if (s === 'stunned') {
      if (this.t >= LION.stun) { this.vulnerable = false; this.headOn(); this.setState('circle'); this.cool = 1.0; this.g.hud.say('THE HEAD IS BACK ON'); }
    }
    this.walk(dt, vx, vz);
    clampCourt(this);
    this.place();
  }
  place() { if (this.mats && this.mats[0]) this.mats[0].uniforms.uFlash.value.setScalar(this.c.flash > 0 ? 0.55 : 0); this.c.root.position.set(this.b.x, this.b.y, this.b.z); this.c.root.rotation.y = this.yaw; if (!this.headIsOff && this.state !== 'swingwind' && this.state !== 'recover') this.head.rotation.y *= 0.8; }
  releaseToken() { if (this.g.token === this) this.g.token = null; }

  // the head drops to the floor beside it, the man inside shows; and back on again
  headOff() { this.head.position.set(0.95, 0.42, 0.75); this.head.rotation.set(0, 0.4, 1.25); this.man.visible = true; this.hands.visible = false; this.headIsOff = true; }
  headOn() { this.head.position.set(0, 1.28, 0.6); this.head.rotation.set(0, 0, 0); this.man.visible = false; this.hands.visible = true; this.headIsOff = false; }

  stun() {
    this.releaseToken();
    this.popped++;
    this.setState('stunned');
    this.vulnerable = true;
    this.costume.rotation.x = 0;
    this.headOff();
    this.g.hud.popup('THE HEAD CAME OFF!', '#ffd23f');
    this.g.cam.shake = Math.max(this.g.cam.shake, 0.3);
  }

  takeHit(a, o) {
    if (!this.alive || this.state === 'ko' || this.state === 'gone' || this.state === 'intro') return false;
    // a firework popping close by also stuns it
    if (o.explosion) { if (this.state !== 'stunned') this.stun(); return true; }
    const open = this.state === 'stunned' || this.state === 'dazed';   // (enemies pillar: dazed after a stamp too)
    // enemies pillar: floor hazards (the live wire in its court) don't touch it unless it's open. Its charges ran
    // over the wire again and again and it wore itself down to nothing while Kai stood still. Its weak point is the crates.
    if ((!a || !a.c) && !open) { this.hazardAt = this.g.time; return false; }
    const front = Math.abs(angDiff(this.yaw, Math.atan2(a.b.x - this.b.x, a.b.z - this.b.z))) < 1.4;
    if (!open && front) { this.c.flash = 0.04; this.recentT = 0.4; if (this.noteBlock(a, 'THE LION BLOCKS: LURE ITS CHARGE INTO A CRATE, OR KEEP HITTING')) this.stun(); return 'blocked'; }   // (build step 30: a guard break, so it can be beaten with no crates left)
    if (!open && (o.prop || o.wallKick)) return 'blocked';   // props and wall-run kicks only while the weak point is open
    // hits land: damage, but it never goes down; it stays stunned if it was
    this.hp -= o.dmg || 1;
    this.c.flash = 0.07;
    this.b.vx = this.b.vz = 0;
    if (this.hp <= 0) { this.split(); return true; }
    return true;
  }

  // a hazard calls stagger() right after its hit: ignore that one (a parry's stagger still works)
  stagger(sec, open) { if (this.hazardAt === this.g.time) return; super.stagger(sec, open); }

  // the costume splits: the two men run off in opposite directions
  split() {
    const g = this.g, b = this.b;
    this.hp = 0;
    this.setState('ko');
    this.alive = false;
    this.costume.visible = false;
    this.c.root.visible = false;
    g.fx.chips(b.x, b.y + 1, b.z, 20); g.fx.dust(b.x, b.y + 0.5, b.z, 12);
    g.audio.play('ko');
    g.hud.popup('THE LION SPLITS!', '#ffd23f');
    if (g.coins && !this.def.noCoins) g.coins.drop(b.x, b.y + 0.6, b.z, 10);   // (plan 28: the dojo pays per wave)
    // the two men are only scenery: kept off the thug list (they don't fight or count), moved here
    this.runners = [];
    for (const sd of [-1, 1]) {
      const t = g.spawnThug({ style: 'thugRed', x: b.x + sd * 0.6, y: b.y, z: b.z, patrol: [b.x - 20, b.x + 20], axis: 'x', group: 'lionmen', extra: true, noCoins: true });
      g.thugs.splice(g.thugs.indexOf(t), 1);
      t.fleeDir = sd; t.fleeT = 1.6;
      this.runners.push(t);
    }
    if (this.onDown) this.onDown(this);
  }
}

// ======================================================================= the Head Chef
export class HeadChef extends Chef {
  constructor(g, c, def) {
    super(g, c, { hp: HEADCHEF.hp, scale: 1.4, walk: 1.4, weight: 4, heavyDowns: false, downAt: 99, boss: true, ...def });
    this.name = 'HEAD CHEF';
    this.room = def.room;            // the kitchen, the strip behind the counter too
    this.counter = def.counter;
    this.leash = 40;                 // (the whole kitchen is his: he never wanders off)
    this.part = 1;
    this.out = false;                // still behind his counter (the opening)
    this.fanT = 1.5;
    this.stockT = HEADCHEF.restockEvery;
    this.restockHits = 0;
    g.hud.banner('THE HEAD CHEF: HIS KITCHEN, HIS RULES', 3);   // (enemies pillar: each named fight opens with a title)
    // enemies pillar: the spin's line is painted while he winds up (as wide as it hits), and its aim locks just before
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(HEADCHEF.spinR * 2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5),
      ps1Material({ color: 0xff3020, transparent: true, opacity: 0.45, depthWrite: false }));
    lane.visible = false; lane.renderOrder = 1;
    c.root.parent.add(lane);
    this.lane = lane;
  }
  showLane(on, flashOn = true) {
    const ln = this.lane; if (!ln) return;
    ln.visible = on && flashOn;
    if (!on) return;
    const d = this.dir || { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
    ln.position.set(this.b.x, this.b.y + 0.03, this.b.z); ln.rotation.y = Math.atan2(d.x, d.z);
    // as far as it can go: its spin distance, cut short by the kitchen's edge
    let len = HEADCHEF.spinDist; const r = this.room, b = this.b;
    if (r) { if (d.x > 1e-3) len = Math.min(len, (r.x1 - b.x) / d.x); else if (d.x < -1e-3) len = Math.min(len, (r.x0 - b.x) / d.x); if (d.z > 1e-3) len = Math.min(len, (r.z1 - b.z) / d.z); else if (d.z < -1e-3) len = Math.min(len, (r.z0 - b.z) / d.z); }
    ln.scale.z = Math.max(0.5, len + HEADCHEF.spinR);
  }
  preferRange() { return this.part === 1 ? 1.15 : 2.2; }   // (part 1: he stops inside his swing's reach, 1.65 m)
  beginAttack(p, dist) {
    if (this.across(p)) return false;                              // the counter is between them: he jumps it first
    if (this.part === 1) return super.beginAttack(p, dist);        // the wok chef's swing
    this.setState('spinwind');
    return true;
  }

  // ---- the counter: tables close off both ends of it, so the only way past is over the top ----
  behind(b) { const k = this.counter; return !!(k && k.active && b.x > k.minX - 0.3 && b.z < (k.minZ + k.maxZ) / 2); }
  across(p) { return p.b.y - this.b.y < 0.7 && this.behind(p.b) !== this.behind(this.b); }   // (Kai standing on top counts as neither side)
  // Kai on the other side: he walks up to the counter level with Kai (hopAt), then jumps
  hopAt(p) { const k = this.counter; return { x: THREE.MathUtils.clamp(p.b.x, k.minX + 0.8, k.maxX - 0.8), z: this.behind(this.b) ? k.minZ - this.b.r - 0.1 : k.maxZ + this.b.r + 0.1 }; }
  steer() {
    const p = this.g.player;
    if (!this.across(p)) return null;
    const h = this.hopAt(p), dx = h.x - this.b.x, dz = h.z - this.b.z, d = Math.hypot(dx, dz);
    // (out he comes at once; in after Kai only if Kai stays in there a moment)
    if (d < 0.35) { this.wantHop = this.behind(this.b) || this.g.time - this.sideAt > HEADCHEF.follow; return { x: 0, z: 0 }; }
    return { x: dx / d * this.walkSpeed * 1.4, z: dz / d * this.walkSpeed * 1.4 };
  }
  startHop() {
    const k = this.counter, b = this.b, from = this.behind(b);
    this.out = true; this.wantHop = false;
    this.hop = { x0: b.x, z0: b.z, y0: b.y, x1: THREE.MathUtils.clamp(b.x, k.minX + 0.8, k.maxX - 0.8), z1: from ? k.maxZ + b.r + 0.5 : k.minZ - b.r - 0.35 };
    // never down on top of Kai (pushing the two apart squeezed him through the counter): beside him instead
    const h = this.hop, pb = this.g.player.b, gap = b.r + pb.r + 0.4;
    if (Math.abs(pb.z - h.z1) < gap && Math.abs(pb.x - h.x1) < gap) {
      const lo = k.minX + 0.8, hi = k.maxX - 0.8, dir = h.x1 >= pb.x ? 1 : -1, x = pb.x + dir * gap;
      h.x1 = x >= lo && x <= hi ? x : pb.x - dir * gap;
    }
    if (this.g.token === this) this.g.token = null;
    this.yaw = from ? 0 : Math.PI;
    this.setState('hop');
    this.c.setProcedural(null, 0, 0.06);
    this.c.play(this.c.moves.jumpAir ? 'jumpAir' : 'guard', { fade: 0.08 });
    this.g.audio.play('jump'); this.g.fx.dust(b.x, b.y + 0.05, b.z, 6);
  }

  update(dt, p) {
    freeToken(this.g);
    const s = this.state, b = this.b, pb = p.b;
    if (s !== 'spinwind' && s !== 'spin' && this.lane) this.lane.visible = false;
    if (!this.sitting) holdOutsiders(this, () => !this.sitting && this.alive);
    if (['ko', 'gone', 'stagger', 'hit'].includes(s) && !this.sitting) { super.update(dt, p); this.clampRoom(); return; }
    if (this.sitting) { this.c.root.position.set(b.x, b.y, b.z); return; }
    this.t += dt;
    const turn = (rate) => { this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)), -rate * dt, rate * dt); };
    if (s === 'hop') {
      // over the counter: an arc from one side to the other, landing heavily
      const h = this.hop, u = Math.min(1, this.t / HEADCHEF.hop);
      b.x = h.x0 + (h.x1 - h.x0) * u; b.z = h.z0 + (h.z1 - h.z0) * u; b.y = h.y0 + Math.sin(u * Math.PI) * HEADCHEF.hopUp;
      b.vx = b.vy = b.vz = 0;
      // Kai ran in under him: it's the chef who comes down to one side, Kai isn't moved
      const min = b.r + pb.r + 0.02, oz = pb.z - b.z;
      if (Math.abs(oz) < min && Math.abs(pb.x - b.x) < min && Math.hypot(pb.x - b.x, oz) < min && Math.abs(b.y - pb.y) < 1.3) {
        const k = this.counter, w = Math.sqrt(min * min - oz * oz), dir = b.x >= pb.x ? 1 : -1, x = pb.x + dir * w;
        b.x = x > k.minX + 0.6 && x < k.maxX - 0.6 ? x : pb.x - dir * w;
        h.x0 = h.x1 = b.x;
      }
      if (u >= 1) {
        b.y = h.y0; b.grounded = true;
        this.g.audio.play('landHard'); this.g.fx.dust(b.x, b.y + 0.05, b.z, 12); this.g.cam.shake = Math.max(this.g.cam.shake, 0.2);
        this.setState('circle'); this.cool = 0.6;
      }
    } else if (s === 'restock') {
      // out of plates: open till the break ends or 3 hits have landed
      flash(this);
      this.c.play('hitLight', { fade: 0.1, rate: 0.3, restart: false });
      if (this.t >= HEADCHEF.restock || this.restockHits >= 3) { this.setState('circle'); this.cool = 0.5; }
      this.walk(dt, 0, 0);
    } else if (s === 'fanwind') {
      turn(5); flash(this);
      if (this.t >= HEADCHEF.plateWarn) { this.throwFan(p); this.setState('circle'); this.threw = true; }
      this.walk(dt, 0, 0);
    } else if (!this.out) {
      // the opening: one fan of plates from behind his counter, then he jumps it (at once if Kai comes close)
      this.state = 'circle';
      turn(5);
      this.c.play('guard', { fade: 0.2, restart: false });
      this.fanT -= dt;
      const near = Math.hypot(pb.x - b.x, pb.z - b.z) < HEADCHEF.near || this.part === 2;
      if (near && this.behind(pb)) this.out = true;                      // Kai is already in there with him
      else if (p.state !== 'vault' && (near || (this.threw && this.t > 0.7))) this.startHop();   // (never while Kai is on his way over it: they'd swap sides)
      else if (this.fanT <= 0) { this.fanT = HEADCHEF.fanEvery; this.setState('fanwind'); }
      this.walk(dt, 0, 0);
    } else if (s === 'spinwind') {
      if (this.t < HEADCHEF.spinWarn - HEADCHEF.lock) { turn(4); this.dir = null; }
      else if (!this.dir) this.dir = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
      flash(this);
      this.showLane(true, this.dir ? true : Math.floor(this.t * 10) % 2 === 0);
      if (this.t >= HEADCHEF.spinWarn) { this.setState('spin'); this.dir = this.dir || { x: Math.sin(this.yaw), z: Math.cos(this.yaw) }; this.ran = 0; this.hitKai = false; this.g.audio.play('whoosh'); }
      this.walk(dt, 0, 0);
    } else if (s === 'spin') {
      this.c.root.rotation.y += dt * 18;
      const x0 = b.x, z0 = b.z;
      this.walk(dt, this.dir.x * 8, this.dir.z * 8);
      this.clampRoom();
      this.ran += Math.hypot(b.x - x0, b.z - z0);
      this.showLane(true);
      if (!this.hitKai && Math.hypot(pb.x - b.x, pb.z - b.z) < HEADCHEF.spinR && Math.abs(pb.y - b.y) < 1) { this.hitKai = true; p.invuln = Math.min(p.invuln, 0); if (p.takeHit(b.x, b.z, HEADCHEF.spinDmg, true, null) === true) this.g.onPlayerHurt(); }
      if (this.ran >= HEADCHEF.spinDist || Math.hypot(b.x - x0, b.z - z0) < 0.03) {
        // ending in steam (a vent's zone): stunned 2 s
        const steam = (this.g.hazards?.list || []).find((Z) => Z.kind === 'steam' && b.x > Z.x0 - 0.6 && b.x < Z.x1 + 0.6 && b.z > Z.z0 - 0.6 && b.z < Z.z1 + 0.6);
        if (this.g.token === this) this.g.token = null;
        if (steam) { this.setState('stunned'); this.vulnerable = true; this.g.hud.popup('STEAMED!', '#ffd23f'); this.g.audio.play('hiss'); }
        else { this.setState('recover'); this.cool = 1.2; }
      }
      return this.c.root.position.set(b.x, b.y, b.z);
    } else if (s === 'stunned') {
      flash(this);
      if (this.t >= HEADCHEF.steamStun) { this.vulnerable = false; this.setState('circle'); this.cool = 1.0; }
      this.walk(dt, 0, 0);
    } else {
      // on his feet: the base fighter walks, circles and swings (which counts the time itself)
      this.t -= dt;
      const free = s === 'circle' || s === 'approach';
      // which side of the counter each of them is on, and since when
      const side = (this.behind(b) ? 2 : 0) + (this.behind(pb) ? 1 : 0);
      if (side !== this.side2) { this.side2 = side; this.sideAt = this.g.time; }
      if (free && side === 3 && this.g.time - this.sideAt > HEADCHEF.stay) this.wantHop = true;   // (both in there: he takes the fight back out to the kitchen)
      if (free && this.part === 1) {
        this.fanT -= dt; this.stockT -= dt;
        if (this.stockT <= 0) { this.setState('restock'); this.stockT = HEADCHEF.restockEvery; this.restockHits = 0; this.g.hud.say('HE IS OUT OF PLATES: HIT HIM NOW!'); return; }
        if (this.fanT <= 0 && Math.hypot(pb.x - b.x, pb.z - b.z) > HEADCHEF.fanMin && this.g.token !== this) { this.fanT = HEADCHEF.fanEvery; this.c.setProcedural(null, 0, 0.08); this.setState('fanwind'); return; }
      }
      super.update(dt, p);
      if (this.state === 'patrol' && Math.abs(pb.y - b.y) < 1.4) this.setState('circle');   // (he never loses interest)
      if (this.wantHop && p.state !== 'vault' && (this.state === 'circle' || this.state === 'approach')) this.startHop();
      this.clampRoom();
      return;
    }
    b.x = Math.max(this.room.x0, Math.min(this.room.x1, b.x));
    this.c.root.position.set(b.x, b.y, b.z);
    this.c.root.rotation.y = this.yaw;
  }
  clampRoom() { const r = this.room; if (!r) return; this.b.x = Math.max(r.x0, Math.min(r.x1, this.b.x)); this.b.z = Math.max(r.z0, Math.min(r.z1, this.b.z)); }

  // a fan of three plates, flat and fast at chest height
  throwFan(p) {
    const P = this.g.projectiles, b = this.b, pb = p.b;
    if (!P) return;
    const yaw = Math.atan2(pb.x - b.x, pb.z - b.z);
    for (const da of [-0.32, 0, 0.32]) {
      const a = yaw + da, d = Math.min(9, Math.hypot(pb.x - b.x, pb.z - b.z) + 2);
      const to = new THREE.Vector3(b.x + Math.sin(a) * d, pb.y + 1.1, b.z + Math.cos(a) * d);
      const pr = P.throwBottle(this, new THREE.Vector3(b.x, b.y + 1.5, b.z), to);
      pr.plate = true; pr.flight = d / HEADCHEF.plateSpeed; pr.dmg = HEADCHEF.plateDmg;
    }
    P.lastThrow = this.g.time - 2;   // a fan isn't a thrower's throw (doesn't hold back other throws)
    this.c.play('thugPunch', { fade: 0.05, rate: 1.4 });
  }

  // nothing staggers him in the middle of his jump (he'd come down on the counter)
  stagger(sec, open) { if (this.state !== 'hop') super.stagger(sec, open); }

  takeHit(a, o) {
    if (!this.alive || this.sitting) return false;
    if (o.parried) { this.hp -= 1; this.c.flash = 0.07; if (this.hp <= HEADCHEF.part2 && this.part === 1) this.toPart2(); if (this.hp <= 0) this.sitDown(); return true; }   // a plate parried back
    if (this.state === 'hop') return 'blocked';
    // the wok (two in part 2) blocks from the front unless he's open; props and wall-run kicks only while he's open
    const open = this.vulnerable || ['restock', 'stunned', 'recover', 'spinwind', 'open', 'stagger'].includes(this.state);
    const front = Math.abs(angDiff(this.yaw, Math.atan2(a.b.x - this.b.x, a.b.z - this.b.z))) < 1.4;
    if (!open && (front || o.prop || o.wallKick)) {
      this.c.flash = 0.04; this.recentT = 0.4;
      // build step 30: three blocks in a row knock him off balance: part 1 the same opening as a restock (3 hits), part 2 a stun
      if (this.noteBlock(a, this.part === 1 ? 'HE BLOCKS: GET BEHIND HIM, OR KEEP HITTING TO BREAK HIS GUARD' : 'TWO WOKS: KEEP HITTING TO BREAK HIS GUARD, OR DODGE THE SPIN')) {
        if (this.g.token === this) this.g.token = null;
        this.c.setProcedural(null, 0, 0.06);
        if (this.part === 1) { this.setState('restock'); this.restockHits = 0; } else { this.setState('stunned'); this.vulnerable = true; }
      }
      return 'blocked';
    }
    if (this.state === 'restock') this.restockHits++;
    this.hp -= o.dmg || 1; this.c.flash = 0.07;
    if (this.hp <= 0) this.sitDown();
    else if (this.hp <= HEADCHEF.part2 && this.part === 1) this.toPart2();
    return true;
  }

  // half his health gone: the second wok comes out, right where he stands
  toPart2() {
    this.part = 2;
    this.vulnerable = false;
    if (this.g.token === this) this.g.token = null;
    if (this.state !== 'hop') { this.setState('circle'); this.cool = 1.0; }
    this.g.hud.popup('TWO WOKS!', '#ffd23f');
    this.g.audio.play('taunt');
  }

  sitDown() {
    const g = this.g;
    this.hp = 0; this.sitting = true;
    this.setState('ko');
    if (this.g.token === this) this.g.token = null;
    this.c.play(this.c.moves.knockdown ? 'knockdown' : 'hitHeavy', { fade: 0.1 });
    g.fx.chips(this.b.x, this.b.y + 0.4, this.b.z, 18);
    g.audio.play('brk_metal'); g.audio.play('ko');
    g.hud.popup('HE SITS DOWN IN THE POTS', '#ffd23f');
    if (g.coins) g.coins.drop(this.b.x, this.b.y + 0.6, this.b.z, 10);
    this.alive = false;
    if (this.onDown) this.onDown(this);
  }
}

// ======================================================================= Hook's crane
// The hook is a moving collider with a ledge: Kai can be hit by it, stand on it, or hang from it, and it
// carries him (moved before he does: WorldDynamics calls pre()).
export class HookCrane {
  constructor(game, scene, o) {
    this.g = game;
    this.scene = scene;
    this.o = o;                         // { x0, x1, z, roofY, armY, cage (collider + mesh), clampXs }
    this.state = 'wait';
    this.t = 0;
    this.sweeps = 0;
    this.clampsLeft = HOOK.clamps;
    this.dir = 1;
    this.x = o.x0;
    this.y = o.roofY + 0.6;             // its bottom
    this.log = { sweeps: 0, hits: 0, crates: 0, clamps: 0 };
    const mat = M(0xd8a830), dark = M(0x30343a);
    this.mesh = new THREE.Group();
    const add = (geo, m, x, y, z) => { const k = new THREE.Mesh(geo, m); k.position.set(x, y, z); this.mesh.add(k); return k; };
    add(new THREE.BoxGeometry(0.9, 0.5, 0.9), mat, 0, 0.25, 0);
    add(new THREE.BoxGeometry(0.12, 0.6, 0.12), dark, 0, -0.25, 0);                       // the hook itself
    this.cable = add(new THREE.BoxGeometry(0.05, 1, 0.05), dark, 0, 0.5, 0);
    scene.add(this.mesh);
    this.col = { minX: 0, maxX: 0, minY: 0, maxY: 0, minZ: o.z - 0.45, maxZ: o.z + 0.45, ledge: true, occluder: false, active: true, tag: 'platform' };
    game.level.colliders.push(this.col);
    // the painted line, lit 0.9 s before a sweep
    this.line = new THREE.Mesh(new THREE.PlaneGeometry(o.x1 - o.x0 + 1, 0.5).rotateX(-Math.PI / 2), ps1Material({ color: 0xff3020, transparent: true, opacity: 0.5, depthWrite: false }));
    this.line.position.set((o.x0 + o.x1) / 2, o.roofY + 0.02, o.z);
    this.line.renderOrder = 1;
    scene.add(this.line);
    this.lineDim = ps1Material({ color: 0x5a2010, transparent: true, opacity: 0.35, depthWrite: false });
    this.lineLit = this.line.material;
    this.line.material = this.lineDim;
    // the clamps on the arm (one over each stop and one in the middle), and the arm itself
    // the arm runs above head height; each cable clamp hangs from it on a rod, at chest height for Kai
    // standing on the raised hook
    this.armTop = o.armY + 2.0;
    this.clamps = o.clampXs.map((x) => {
      const m = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.6), M(0xb03020)); box.position.y = 0.4; m.add(box);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.08, this.armTop - o.armY - 0.65, 0.08), dark); rod.position.y = 0.65 + (this.armTop - o.armY - 0.65) / 2; m.add(rod);
      m.position.set(x, o.armY, o.z);
      scene.add(m);
      return { x, mesh: m, broken: false };
    });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(o.x1 - o.x0 + 3, 0.3, 0.4), dark);
    arm.position.set((o.x0 + o.x1) / 2, this.armTop + 0.15, o.z);
    scene.add(arm);
    if (o.mast) {
      // a beam back to the mast on the north edge (high above the roof, clear of the camera's line)
      const len = Math.abs(o.mast.z - o.z), beam = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, len), dark);
      beam.position.set(o.mast.x, this.armTop + 0.15, (o.mast.z + o.z) / 2);
      scene.add(beam);
    }
    this.stops = [o.x0, (o.x0 + o.x1) / 2, o.x1];
    // (16 Dec, the user: "hook section of the map is not fully clear on what to do") a bobbing arrow points at what to do
    // next (the stopped hook, then the clamp above him), the hook flashes while it can be grabbed, the clamps blink
    // while he rides, and short popups say it in words until he has done it once
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.7, 4).rotateX(Math.PI), ps1Material({ color: 0xffd23f, fog: false }));
    this.arrow.visible = false; scene.add(this.arrow);
    this.hookBody = this.mesh.children[0]; this.hookCol = this.hookBody.material; this.hookFlash = M(0xfff2a0);
    this.clampLit = M(0xff7a30); this.clampCol = this.clamps[0].mesh.children[0].material;
    this.rode = false; this.topSaid = false;
    this.place();
  }

  place() {
    const c = this.col;
    c.minX = this.x - 0.45; c.maxX = this.x + 0.45; c.minY = this.y; c.maxY = this.y + 0.5;
    this.mesh.position.set(this.x, this.y, this.o.z);
    const len = Math.max(0.3, this.armTop - (this.y + 0.5));
    this.cable.scale.y = len; this.cable.position.y = 0.5 + len / 2;
  }

  // moved before Kai: carry him if he stands on it or hangs from it
  pre(dt) {
    if (this.done) return;
    const px = this.x, py = this.y;
    this.step(dt);
    const dx = this.x - px, dy = this.y - py;
    const pl = this.g.player, b = pl.b;
    if (b.grounded && b.ground === this.col) { b.x += dx; b.y += dy; }
    const L = pl.ledge;
    if (L && L.col === this.col && (pl.state === 'hang' || pl.state === 'climbUp')) { L.top += dy; L.ex += dx; L.rootX += dx; L.rootY += dy; }
  }

  step(dt) {
    const g = this.g, o = this.o, pl = g.player, b = pl.b;
    // off the hotel roof the crane waits (no sweeps, no crates dropped on other roofs)
    if (this.state === 'wait' && o.onRoof && !o.onRoof(b)) { this.t = 0; this.line.material = this.lineDim; this.y = o.roofY + 0.6; this.place(); return; }
    if (!this.titled) { this.titled = true; g.hud.banner('HOOK: THE CRANE IS HIS', 3); }   // (enemies pillar: each named fight opens with a title)
    this.t += dt;
    if (this.state === 'wait') {
      this.y = o.roofY + 0.6;
      this.line.material = this.t > HOOK.every - HOOK.warn ? (Math.floor(this.t * 10) % 2 ? this.lineLit : this.lineDim) : this.lineDim;
      if (this.t >= HOOK.every) {
        this.sweeps++;
        this.line.material = this.lineDim;
        if (this.sweeps % 3 === 0) {
          // every third sweep: a crate instead
          this.t = 0;
          if (g.hazards) { g.hazards.dropCrate(b.x, o.roofY, b.z); this.log.crates++; }
        } else {
          // it hangs at each of the three stops in turn (one clamp above each): east, middle, west, middle...
          this.leg = (this.leg || 0) + 1;
          this.target = this.stops[[2, 1, 0, 1][(this.leg - 1) % 4]];
          this.state = 'sweep'; this.t = 0; this.hitDone = false; g.audio.play('whoosh');
        }
      }
    } else if (this.state === 'sweep') {
      const s = Math.sign(this.target - this.x), step = HOOK.sweepSpeed * dt;
      this.x = Math.abs(this.target - this.x) <= step ? this.target : this.x + s * step;
      this.log.sweeps += 0;
      // hits Kai in its way: 15, knocked flat along the line, never off the roof
      if (!this.hitDone && Math.abs(b.x - this.x) < 0.45 + b.r && Math.abs(b.z - o.z) < 0.45 + b.r && b.y < this.y + 0.5 && b.y + b.h > this.y && pl.state !== 'moment') {
        this.hitDone = true;
        pl.invuln = 0;
        if (pl.takeHit(this.x - s, b.z, HOOK.dmg, true, null) === true) { g.onPlayerHurt(); this.log.hits++; }
        b.vz = 0; b.vx = s * 3;
      }
      if (this.x === this.target) { this.state = 'hang'; this.t = 0; this.log.sweeps++; }
    } else if (this.state === 'hang') {
      // still, with its bar 2.0 m up: grab it
      this.y += (o.roofY + HOOK.barUp - 0.5 - this.y) * Math.min(1, dt * 8);
      if (this.t < dt * 1.5 && !this.rode) g.hud.popup('JUMP ON THE HOOK!', '#ffd23f');   // (16 Dec) until he has ridden it once
      if (this.riding()) { this.state = 'rise'; this.t = 0; this.offT = 0; this.rode = true; this.topSaid = false; g.hud.popup('RIDE IT UP!', '#ffd23f'); }
      else if (this.t >= HOOK.hang) { this.state = 'return'; this.t = 0; }
    } else if (this.state === 'rise') {
      // up to the arm and it stays there while he is on it (a short grace covers the climb onto it)
      this.y = Math.min(o.armY - 0.5 - 0.5, this.y + 1.6 * dt);
      if (!this.topSaid && this.y >= o.armY - 1.05 && this.riding()) { this.topSaid = true; g.hud.popup('PUNCH THE CLAMP!', '#ffd23f'); }   // (16 Dec)
      this.offT = this.riding() ? 0 : this.offT + dt;
      if (this.offT > 0.5 || this.t > 20) { this.state = 'return'; this.t = 0; }
    } else if (this.state === 'return') {
      this.y += (o.roofY + 0.6 - this.y) * Math.min(1, dt * 3);
      if (Math.abs(this.y - (o.roofY + 0.6)) < 0.05) { this.y = o.roofY + 0.6; this.state = 'wait'; this.t = 0; }
    }
    this.place();
    this.cues();
  }

  // (16 Dec) the cues: the arrow, the hook's flash, the clamps' blink
  cues() {
    const g = this.g, o = this.o, a = this.arrow, bob = Math.sin(g.time * 6) * 0.15;
    const next = this.clamps.filter((c) => !c.broken).sort((p, q) => Math.abs(p.x - this.x) - Math.abs(q.x - this.x))[0];
    const flash = this.state === 'hang' && Math.floor(g.time * 6) % 2 === 0;
    this.hookBody.material = flash ? this.hookFlash : this.hookCol;
    for (const c of this.clamps) if (!c.broken) c.mesh.children[0].material = this.state === 'rise' && Math.floor(g.time * 4) % 2 === 0 ? this.clampLit : this.clampCol;
    if (this.done || !(o.onRoof && o.onRoof(g.player.b))) { a.visible = false; return; }
    if (this.state === 'hang') { a.visible = true; a.position.set(this.x, this.y + 1.5 + bob, o.z); }
    else if (this.state === 'rise' && next) { a.visible = true; a.position.set(next.x, o.armY + 1.35 + bob, o.z + 0.1); }
    else a.visible = false;
  }

  riding() {
    const pl = this.g.player, b = pl.b;
    return (b.grounded && b.ground === this.col) || !!(pl.ledge && pl.ledge.col === this.col && ['hang', 'climbUp'].includes(pl.state));
  }

  // a punch near a clamp (called from the area's strike hook): only reachable from the top of the hook
  hitClamp(p) {
    for (const c of this.clamps) {
      if (c.broken) continue;
      if (Math.abs(p.x - c.x) < 1.2 && Math.abs(p.z - this.o.z) < 1.3 && Math.abs(p.y - (this.o.armY + 0.4)) < 0.9) {
        c.broken = true;
        c.mesh.visible = false;
        this.clampsLeft--;
        this.log.clamps++;
        this.g.fx.spark(c.x, this.o.armY, this.o.z, 14);
        this.g.audio.play('brk_metal');
        this.g.hud.popup(this.clampsLeft ? `CLAMP ${HOOK.clamps - this.clampsLeft}/${HOOK.clamps}!` : 'THE HOOK FALLS!', '#ffd23f');
        if (!this.clampsLeft) this.fall();
        else { this.state = 'return'; this.t = 0; }   // it lowers him back to the roof
        return true;
      }
    }
    return false;
  }

  // three clamps: the hook drops onto the generator's cage and breaks it
  fall() {
    const g = this.g, o = this.o, pl = g.player;
    if (pl.ledge && pl.ledge.col === this.col && pl.state === 'hang') pl.letGo();
    if (pl.b.ground === this.col) { pl.b.grounded = false; pl.setState('air'); }
    this.done = true;
    this.col.active = false;
    this.mesh.position.set(o.cage.x, o.roofY + 0.4, o.cage.z);
    o.cage.collider.active = false;
    o.cage.mesh.visible = false;
    g.fx.chips(o.cage.x, o.roofY + 1, o.cage.z, 20); g.fx.dust(o.cage.x, o.roofY + 0.3, o.cage.z, 10);
    g.audio.play('smash'); g.cam.shake = Math.max(g.cam.shake, 0.4);
    if (this.onFall) this.onFall();
  }

  // a knockout restarts the fight: the clamps are whole again
  reset() {
    if (this.done) return;
    for (const c of this.clamps) { c.broken = false; c.mesh.visible = true; }
    this.clampsLeft = HOOK.clamps;
    this.state = 'wait'; this.t = 0; this.x = this.o.x0; this.y = this.o.roofY + 0.6; this.leg = 0;
    this.place();
  }
}
