// Plan 22: the train top (?area=train), between Area 2 and Area 3. About 90 seconds.
// The train stands still and the world moves (scroller.js), so thugs fight on its roof as on any floor.
//   car 1: one signal gantry (learn to slide) - car 2: two Red Fists climb up - car 3: gantry, sign,
//   gantry, then an acrobat - car 4 (flat wagon): a batter, and the second train pulls up; a thug leaps
//   across - car 5: the tunnel, two thugs in the dark - car 6 (engine): a grabber. Then the train brakes
//   beside the construction tower and Kai jumps onto the lift hut roof: Area 3's start.
// Never more than 2 enemies fight at once here (the roof is narrow). Checkpoints at cars 1, 3 and 5.
import { COMBAT } from '../config.js';
import { buildTrain, TRAIN } from '../world/districts/train.js';
import { Scroller } from './scroller.js';
import { directorGrade } from './missions.js';

export function buildArea(scene, tex) { return buildTrain(scene, tex); }

export const RIDE = { speed: 12, warn: 1.2, gantryLow: 1.1, gantryHigh: 1.5, signTop: 0.55, gantryDamage: 12, signDamage: 8, duck: 0.7, darkSec: 2, train2Stop: 8, minGap: 1.5 };

// plan 09's kinds now stand in for the plan's acrobat, batter, thrower and grabber
const R = 'thugRed', S = 'thugSuit', AC = 'thugAcrobat', BA = 'thugBatter', TH = 'thugThrower', GR = 'thugGrabber';
const T = TRAIN;
const carOf = (x) => Math.max(0, Math.min(T.cars - 1, Math.floor((x + 0.75) / 13.5)));

export class AreaRuntime {
  constructor(game, level, scene) {
    this.g = game;
    this.L = level;
    this.scene = scene;
    this.msg = null;
    this.elapsed = 0;
    this.maxCombo = 0;
    this.reached = -1;
    this.events = [];
    this.groups = {};
    this.done = false;
    this.warnT = 0;
    this.dark = 0;
    this.lastHazardAt = -9;
    this.clackT = 0;
    this.phase = 'ride';          // 'ride' -> 'brake' -> 'jump' -> done
    this.log = { gantryHits: 0, signHits: 0, ducks: 0, thugHits: 0, warnings: 0, spawned: 0 };
    this.sc = new Scroller({ speed: RIDE.speed });
    level.pieces.forEach((m, i) => this.sc.addPiece(m, -80 + i * 22, 8 * 22));
    this.sc.addPiece(level.lamps, -60, 120);
    this.pool = { gantry: [0, 1, 2].map((k) => level.groups['gantry' + k]), sign: [0, 1].map((k) => level.groups['sign' + k]) };
    this.cps = level.checkpoints;
    this.cpIndex = 0;
    game.maxFighting = 2;
    game.respawnPoint = () => { const c = this.cps[this.cpIndex]; return { x: c.x, y: c.y, z: c.z }; };
    game.onPlayerDown = () => {
      const p = game.player;
      p.hp = COMBAT.playerHp; p.hpLag = p.hp;
      game.token = null;
      p.respawn('CUT! BACK TO ONE');
      game.cam.snap(p.b.x, p.b.y, p.b.z);
    };
    game.onRespawn = ((prev) => () => { if (prev) prev(); this.clearNearHazards(); })(game.onRespawn);
  }

  isDone() { return false; }
  say(text, t = 4) { this.msg = { text, t }; }
  at(delay, fn) { this.events.push({ t: this.elapsed + delay, fn }); }

  start() {
    this.g.music?.play('train');   // (build step 31: its own track)
    this.g.audio.play('horn');
    this.say('DIRECTOR: DROP IN AND WORK FORWARD TO THE ENGINE. SLIDE (SHIFT OR L) UNDER THE LOW BARS! HOLD SPACE TO JUMP HIGHER.', 5.5);   // (17 Dec, review 2)
    this.at(2.6, () => this.hazard('gantry'));
  }

  // ---------- hazards ----------
  // launched far enough east that Kai gets the 1.2 s warning; never two within 1.5 s at Kai, never
  // while he's mid-jump over a gap (it waits until he lands on a roof)
  hazard(kind) {
    const b = this.g.player.b;
    const overGap = b.y < -0.05 || !b.grounded;
    if (overGap || this.elapsed - this.lastHazardAt < RIDE.minGap) { this.at(0.3, () => this.hazard(kind)); return; }
    this.lastHazardAt = this.elapsed;
    if (kind === 'tunnel') return this.sc.launch({ kind, mesh: this.L.groups.tunnel, x: b.x + RIDE.speed * 2.6, hit: new Set() });
    const list = this.pool[kind], mesh = list.find((m) => !this.sc.hazards.some((h) => h.mesh === m)) || list[0];
    return this.sc.launch({ kind, mesh, x: b.x + RIDE.speed * 2.4, hit: new Set() });
  }
  clearNearHazards() {
    const b = this.g.player.b;
    for (const h of this.sc.hazards) if (['gantry', 'sign', 'tunnel'].includes(h.kind) && Math.abs(h.x - b.x) < 30 && h.x > b.x - 2) h.x = b.x - 40;
    this.warnT = 0;
  }

  updateHazards(dt) {
    const g = this.g, p = g.player, b = p.b, v = Math.max(0.1, this.sc.speed);
    this.warnT = Math.max(0, this.warnT - dt);
    this.dark = Math.max(0, this.dark - dt);
    for (const h of this.sc.hazards) {
      if (!['gantry', 'sign', 'tunnel'].includes(h.kind)) continue;
      const ahead = h.x - b.x;
      if (!h.warned && ahead > 0 && ahead / v <= RIDE.warn) { h.warned = true; this.warnT = RIDE.warn + 0.3; g.audio.play('bell'); this.log.warnings++; }
      // Kai: the bar passes his body this step
      if (!h.hit.has(p) && Math.abs(ahead) < b.r + 0.25 && p.state !== 'moment') {
        const top = b.y + (b.h || 1.72);
        let dmg = 0;
        if (h.kind === 'sign') { if (b.y < RIDE.signTop - 0.02 && b.y > -0.6) dmg = RIDE.signDamage; }
        else if (top > RIDE.gantryLow && b.y < RIDE.gantryHigh) dmg = RIDE.gantryDamage;
        if (dmg) {
          h.hit.add(p);
          p.invuln = 0;
          const r = p.takeHit(b.x + 1, b.z, dmg, true, null);
          if (r === true) { g.onPlayerHurt(); this.log[h.kind === 'sign' ? 'signHits' : 'gantryHits']++; }
          // knocked flat on the roof, never off the train
          b.vx = 0; b.vz = 0;
        }
      }
      if (h.kind === 'tunnel' && !h.darkened && ahead < 0) { h.darkened = true; this.dark = RIDE.darkSec; g.audio.play('whoosh'); }
      // thugs: 70% duck in time, the rest are knocked down
      for (const t of g.thugs) {
        if (!t.alive || t.down || h.hit.has(t) || Math.abs(h.x - t.b.x) > 0.5) continue;
        h.hit.add(t);
        if (t.rng() < RIDE.duck) { this.log.ducks++; continue; }
        t.takeHit({ b: { x: t.b.x + 1, z: t.b.z } }, { heavy: true, dmg: 2 });
        t.b.vx = 0; t.b.vz = 0;
        this.log.thugHits++;
      }
    }
  }

  // ---------- who comes, car by car ----------
  spawn(group, defs) {
    const list = (this.groups[group] = this.groups[group] || []);
    for (const [style, x, y, z] of defs) {
      const t = this.g.spawnThug({ style, x, y, z, patrol: [x - 1.2, x + 1.2], axis: 'x', group });
      t.cool = Math.max(t.cool, 1.0);
      this.g.fx.dust(x, y + 0.3, z, 8);
      list.push(t);
      this.log.spawned++;
    }
    return list;
  }
  alive(group) { return (this.groups[group] || []).filter((t) => t.alive && t.state !== 'ko' && t.state !== 'gone').length; }

  enterCar(i) {
    this.reached = i;
    const x0 = T.carX(i);
    if (i === 1) this.spawn('car2', [[R, x0 + 10.5, 0, 0.5], [R, x0 + 11.5, 0, -0.5]]);
    if (i === 2) {
      this.at(0.4, () => this.hazard('gantry'));
      this.at(2.2, () => this.hazard('sign'));
      this.at(4.0, () => this.hazard('gantry'));
      this.at(6.2, () => this.spawn('car3', [[AC, x0 + 10, 0, 0]]));
    }
    if (i === T.wagon) {
      this.spawn('car4', [[BA, x0 + 7, T.wagonFloor, 0]]);
      this.at(1.5, () => this.secondTrain());
    }
    if (i === 4) {
      this.at(0.5, () => this.hazard('tunnel'));
      this.at(2.4, () => this.spawn('car5', [[R, x0 + 8, 0, 0.4], [S, x0 + 10, 0, -0.4]]));
    }
    if (i === T.engine) { this.spawn('car6', [[GR, x0 + 5.5, 0, 0]]); this.g.tell?.('grabber', 0.3); }
  }

  // the second train pulls up on the north track and stops level for 8 s; a bottle thrower climbs out of
  // its roof hatch, and ducks back in before it pulls away (thugs never ride moving things)
  secondTrain() {
    const b = this.g.player.b;
    const h = this.sc.launch({ kind: 'train2', mesh: this.L.groups.train2, x: b.x + 70, stopAt: T.train2Stop });
    this.train2 = h;
    this.say('DIRECTOR: ANOTHER TRAIN! WATCH THE NORTH SIDE.', 3.5);
  }
  updateTrain2(dt) {
    const h = this.train2;
    if (!h) return;
    if (!h.stopped && h.x <= h.stopAt + 0.05 && !h.left) { h.stopped = true; h.stopT = 0; this.L.t2Col.active = true; this.thrower(); }
    if (h.stopped) {
      h.stopT += dt;
      h.x = h.stopAt;
      if (h.stopT >= RIDE.train2Stop) {
        h.stopped = false; h.left = true; this.L.t2Col.active = false; this.g.audio.play('horn');
        // he ducks back in through the hatch before it moves
        const t = this.t2thug;
        if (t && t.alive && t.state !== 'ko') { this.g.fx.dust(t.b.x, t.b.y + 0.3, t.b.z, 6); t.alive = false; t.state = 'gone'; t.c.root.visible = false; this.log.duckedIn = true; }
      }
    }
    // the leaper's arc from its roof hatch onto ours
    const L = this.leap;
    if (L && L.u < 1) {
      L.u = Math.min(1, L.u + dt / 0.8);
      const t = L.t, u = L.u;
      t.b.x = L.x0 + (L.x1 - L.x0) * u; t.b.z = L.z0 + (L.z1 - L.z0) * u; t.b.y = L.y0 + Math.sin(u * Math.PI) * 1.6;
      t.b.vx = t.b.vy = t.b.vz = 0;
      t.c.root.position.set(t.b.x, t.b.y, t.b.z);
      if (u >= 1) { t.b.y = 0; t.b.grounded = true; this.g.fx.dust(t.b.x, 0.1, t.b.z, 8); this.g.audio.play('land'); }
    }
  }
  thrower() {
    const hx = this.train2.stopAt - 8;
    const [t] = this.spawn('car4', [[TH, hx, 0, -5.7]]);
    this.t2thug = t;
    t.throwT = 1.2;
  }
  leaper() {
    const hx = this.train2.stopAt - 8, x1 = T.carX(T.wagon) + 10;
    const [t] = this.spawn('car4', [[R, hx, 0, -5.7]]);
    this.leap = { t, u: 0, x0: hx, z0: -5.7, y0: 0, x1, z1: -0.6 };
    t.cool = 2.0;
    // his own moves wait until he has landed (else he'd fall before the leap: the other train's roof isn't a floor)
    const orig = t.update.bind(t), L = this.leap;
    t.update = (dt, p) => { if (L.u < 1) return; orig(dt, p); };
  }

  // ---------- the end: brake at the tower, jump to the lift hut ----------
  brake() {
    this.phase = 'brake';
    this.g.audio.play('horn');
    this.say('DIRECTOR: SHE IS BRAKING AT THE TOWER. GET TO THE FRONT AND JUMP!', 4);
    // stopping from 12 m/s at 3 m/s/s takes 24 m: start the tower 24 m east of its stop
    this.tower = this.sc.launch({ kind: 'tower', mesh: this.L.groups.tower, x: T.hut.x0 + (this.sc.speed * this.sc.speed) / (2 * this.sc.accel) });
    this.sc.brakeTo(0);
  }

  update(dt) {
    if (this.done) return;
    const g = this.g, p = g.player, b = p.b;
    this.elapsed += dt;
    this.maxCombo = Math.max(this.maxCombo, g.combo.n);
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    this.sc.update(dt);
    for (let i = this.events.length - 1; i >= 0; i--) if (this.events[i].t <= this.elapsed) { const e = this.events.splice(i, 1)[0]; e.fn(); }
    // the wheels
    if (this.sc.speed > 1) { this.clackT -= dt; if (this.clackT <= 0) { this.clackT = 5.8 / this.sc.speed; g.audio.play('clack'); } }
    this.updateHazards(dt);
    this.updateTrain2(dt);
    // progress along the train (on a roof, not in a gap)
    if (b.grounded && b.y > -1.2) {
      const car = carOf(b.x);
      while (this.reached < car) this.enterCar(this.reached + 1);
      for (let i = this.cps.length - 1; i > this.cpIndex; i--) if (b.x >= this.cps[i].x) { this.cpIndex = i; this.cps[i].reached = true; g.hud.say(`SLATE SAVED: ${this.cps[i].label}`); break; }
    }
    // the engine's grabber down: brake
    if (this.phase === 'ride' && this.reached === T.engine && this.groups.car6 && this.alive('car6') === 0) this.brake();
    if (this.phase === 'brake' && this.sc.speed === 0) {
      this.phase = 'jump';
      this.L.hutCol.active = true;
      g.hud.popup('JUMP!', '#ffd23f');
    }
    if (this.phase === 'jump' && b.grounded && b.ground === this.L.hutCol) this.finish();
    this.goal = this.phase === 'jump' ? { x: T.hut.x0 + 2, y: 0, z: 0 } : this.phase === 'ride' ? this.nextFoe() : { x: T.carX(T.engine) + T.len - 0.5, y: 0, z: 0 };
  }

  nextFoe() {
    const b = this.g.player.b;
    let best = null, bd = 1e9;
    for (const t of this.g.thugs) { if (!t.alive || t.down) continue; const d = Math.hypot(t.b.x - b.x, t.b.z - b.z); if (d < bd) { bd = d; best = t; } }
    return best ? { x: best.b.x, y: best.b.y, z: best.b.z } : { x: T.carX(Math.min(T.engine, this.reached + 1)) + 2, y: 0, z: 0 };
  }

  onKO() {}
  onSeal() {}

  finish() {
    const g = this.g;
    this.done = true;
    g.frozen = true;
    g.maxFighting = 3;
    const grade = directorGrade({ timeSec: this.elapsed, parSec: 120, takes: g.takes, seals: 0, totalSeals: 0 });
    g.clear = { title: 'THE TRAIN', sub: 'ON TO THE ROOFTOPS', time: this.elapsed, seals: 0, total: 0, takes: g.takes, grade, combo: this.maxCombo, reelLine: 'YOU MADE THE JUMP', next: '3', nextLine: 'ENTER  ON TO AREA 3' };
    g.hud.popups.length = 0;
    g.hud.toast = null;
    this.msg = null;
    g.music?.play('wrap', { loop: false });
    g.audio.play('pickup');
  }

  objectiveLine() {
    if (this.phase === 'jump') return 'JUMP TO THE LIFT HUT';
    if (this.phase === 'brake') return 'GET TO THE FRONT';
    return `REACH THE ENGINE  CAR ${Math.max(1, this.reached + 1)}/6`;
  }
}
