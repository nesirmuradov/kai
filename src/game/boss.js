// Master Leung, the final boss (plan 04 section 4, arena numbers from the Area 3 answer).
// He is a Thug underneath (same body physics, hit reactions, K.O. hook and HUD focus), with his
// own fight on top:
// Phases change at two-thirds and one-third of his health (24 HP: at 16 and 8).
//   Phase 1 (24 -> 16 HP)  calm circling; blocks a third raw punch in a row; 2-hit punch (0.55 s
//                          wind-up) and a Martelo kick (0.5 s wind-up, 18 dmg) with a 0.85 s opening.
//   Phase 2 (16 -> 8 HP)   taunt, calls 2 Red Fist Brawlers once, adds a leaping drop kick: a
//                          flashing square marks the landing, then a shockwave ring (2.6 m) runs
//                          along the floor. Jump over it.
//   Phase 3 (8 -> 0 HP)    helpers dismissed, faster (2.1 m/s), punch -> punch -> kick chains,
//                          shorter pauses, delayed leaps mixed in, no more blocking.
//   Final blow             a dramatic freeze, he stays down, and the area drops Film Reel #3.
// Spawn with game.spawnThug(leungDef({ x, y, z, court, helpers }), Leung). The court rectangle
// keeps him (and his knockback) inside the clear floor; helpers are the 2 phase-2 spawn points.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { Thug } from './thug.js';

const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const _p = new THREE.Vector3();

export const LEUNG = {
  hp: 24, phase2: 2 / 3, phase3: 1 / 3,   // phase changes as a share of max health
  walk: 1.6, walk3: 2.1,
  punchWind: 0.55, punchDmg: 12,
  kickWind: 0.5, kickDmg: 18, kickOpen: 0.85,
  leapWind: 0.4, leapWindLong: 0.85, leapTime: 0.75, leapDmg: 16, landDmg: 18, leapOpen: 0.9,
  shockR: 2.6, shockTime: 0.55, shockDmg: 15,
  rawBlockAfter: 2,
  // enemies pillar: the phase-3 counter stance. He stops and glows (a steady glow, not the wind-up flicker);
  // a hit on him then is turned into a counter (stanceDmg); wait it out and he lunges into a kick (its opening as usual)
  stance: 1.4, stanceGrace: 0.3, stanceDmg: 12, stanceEvery: 6, stanceNear: 2.8, stanceChance: 0.35,
};

export function leungDef(o) {
  return { style: 'bossLeung', name: 'MASTER LEUNG', hp: LEUNG.hp, boss: true, missionId: 'master_leung',
    weight: 1.6, downAt: 5, heavyDowns: false, patrol: [o.x - 1, o.x + 1], axis: 'x', ...o };
}

// HUD boss bar for one boss or a pair (Twin Suits: one bar for both).
export function bossBarFor(list, name) {
  const alive = list.filter((t) => t.alive || t.state === 'ko');
  if (!alive.length) return null;
  const hp = list.reduce((a, t) => a + Math.max(0, t.hp), 0), max = list.reduce((a, t) => a + t.maxHp, 0);
  if (hp <= 0 && list.every((t) => !t.alive)) return null;
  return { name, hp, max, phase: list[0].phase || 0 };
}

// Twin Suit Enforcers (Area 2 boss pair): two ordinary Suits with a boss flag, sharing one bar.
// spots: [{ x, y, z }, { x, y, z }]; returns the two thugs. o: extra def fields (hp, missionId...).
export function spawnTwinSuits(game, spots, o = {}) {
  const twins = spots.slice(0, 2).map((s, i) => game.spawnThug({ style: 'thugSuit', name: i ? 'TWIN B' : 'TWIN A', hp: 6, boss: true,
    x: s.x, y: s.y, z: s.z, patrol: [s.x - 1, s.x + 1], axis: 'x', ...o }, TwinSuit));
  // enemies pillar: they fight as a pair (see TwinSuit)
  const pair = { t: TWINS.scissorFirst };
  twins[0].twin = twins[1]; twins[1].twin = twins[0];
  for (const t of twins) t.pair = pair;
  game.bossBar = () => bossBarFor(twins, 'TWIN SUITS');
  game.hud.banner('THE TWIN SUITS: TWO AS ONE', 3);
  return twins;
}

// Enemies pillar: the Twin Suits fight as a pair, not as two plain Suits.
//  - the pincer: while one has the attack turn, the other goes round to Kai's far side
//  - the scissors: every so often, with Kai between them, both flash and paint a lane through him, aim
//    (locked just before), then dash through. Step out of the lanes: if neither hits him they run into each
//    other and both are stunned and open for 2 s.
//  - when one falls the other is furious: quicker on his feet and with his fists.
export const TWINS = { flank: 1.6, scissorFirst: 6, scissorEvery: 8, near: 4.2, apart: 1.2, wind: 0.85, lock: 0.25, speed: 9, dist: 5.2, dmg: 14, bonk: 2.0, after: 0.9, furyWalk: 1.3, furyRate: 1.3, furyCool: 0.5, hitR: 0.8 };   // (hitR: the dash hits within this; the lane is painted 2x this wide)
const up = (t) => t && t.alive && !['ko', 'gone', 'down'].includes(t.state);
export class TwinSuit extends Thug {
  constructor(game, char, def) {
    super(game, char, def);
    this.leash = 18;   // (he follows his brother into the fight from across the floor)
    const lane = new THREE.Mesh(new THREE.PlaneGeometry(TWINS.hitR * 2, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5),
      ps1Material({ color: 0xff3020, transparent: true, opacity: 0.45, depthWrite: false }));
    lane.visible = false; lane.renderOrder = 1;
    char.root.parent.add(lane);
    this.lane = lane;
  }
  windingUp() { return super.windingUp() || this.state === 'scissor' || this.state === 'dash'; }
  // the pincer: the twin without the turn circles to the far side of Kai from his brother
  steer(dist, dx, dz) {
    const o = this.twin, g = this.g;
    if (!up(o) || !o.engaged || g.token === this) return null;
    // one flanks, his brother is the anchor (the one with the turn, else the pair's lead): both flanking each other left them stacked on one spot
    const anchor = g.token === o ? o : (this.pair && this.pair.lead) || o;
    if (anchor === this) return null;
    const pb = g.player.b, b = this.b;
    const aMe = Math.atan2(b.x - pb.x, b.z - pb.z), aWant = Math.atan2(pb.x - o.b.x, pb.z - o.b.z);
    const d = angDiff(aMe, aWant);
    if (Math.abs(d) < 0.35) return null;
    const side = Math.sign(d), nx = dx / (dist || 1), nz = dz / (dist || 1), radial = (dist - TWINS.flank) * 1.5;
    // round him (a tangent), keeping about 1.9 m off
    return { x: -nz * side * this.walkSpeed * 1.2 + nx * radial, z: nx * side * this.walkSpeed * 1.2 + nz * radial };
  }
  update(dt, p) {
    const g = this.g, s = this.state;
    // fury: his brother is down
    if (!this.furious && this.alive && this.twin && !this.twin.alive && !['ko', 'gone'].includes(s)) {
      this.furious = true;
      this.walkSpeed *= TWINS.furyWalk; this.punchRate = TWINS.furyRate; this.cool = Math.min(this.cool, TWINS.furyCool);
      g.hud.popup(`${this.name} IS FURIOUS!`, '#ff5a3a');
      g.audio.play('taunt');
    }
    if (s === 'scissor' || s === 'dash' || s === 'stunned') return this.updateScissor(dt, p);
    if (this.lane) this.lane.visible = false;
    // when his brother is fighting he comes too (they used to wait apart, so only one ever fought)
    if (s === 'patrol' && this.t > 1.2 && up(this.twin) && this.twin.engaged && Math.abs(p.b.y - this.b.y) < 1.4 && Math.hypot(p.b.x - this.b.x, p.b.z - this.b.z) < 16) {
      this.setState('approach'); this.c.play('guard', { fade: 0.2 });
    }
    // the pair's clock: the scissors when both are up, on opposite sides of Kai and close enough
    const o = this.twin;
    if (this.pair && this === (this.pair.lead || this)) {
      this.pair.lead = this;
      this.pair.t -= dt;
      const pb = p.b;
      if (this.pair.t <= 0 && up(o) && ['circle', 'approach'].includes(s) && ['circle', 'approach', 'recover'].includes(o.state) && !p.state?.startsWith?.('climb')) {
        const d1 = Math.hypot(pb.x - this.b.x, pb.z - this.b.z), d2 = Math.hypot(pb.x - o.b.x, pb.z - o.b.z);
        const a = Math.abs(angDiff(Math.atan2(this.b.x - pb.x, this.b.z - pb.z), Math.atan2(o.b.x - pb.x, o.b.z - pb.z)));
        if (d1 < TWINS.near && d2 < TWINS.near && a > TWINS.apart && Math.abs(pb.y - this.b.y) < 0.6 && (!g.token || g.token === this || g.token === o)) {
          this.pair.t = TWINS.scissorEvery;
          this.pair.hitKai = false;
          for (const t of [this, o]) t.startScissor();
          g.token = this;
          g.hud.popup('SCISSORS!', '#ff5a3a');
          g.audio.play('taunt');
          return this.updateScissor(dt, p);
        }
      }
    }
    return super.update(dt, p);
  }
  startScissor() {
    this.setState('scissor');
    this.sdir = null;
    this.c.setProcedural(null, 0, 0.06);
    this.c.play('guard', { fade: 0.06 });
  }
  updateScissor(dt, p) {
    const g = this.g, b = this.b, pb = p.b, s = this.state;
    this.t += dt;
    let vx = 0, vz = 0;
    if (s === 'scissor') {
      if (this.t < TWINS.wind - TWINS.lock) this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)), -8 * dt, 8 * dt);
      else if (!this.sdir) this.sdir = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
      this.c.flash = Math.max(this.c.flash || 0, Math.floor(this.t * 12) % 2 === 0 ? 0.03 : 0);
      const d = this.sdir || { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
      this.lane.visible = !!this.sdir || Math.floor(this.t * 10) % 2 === 0;
      this.lane.position.set(b.x, b.y + 0.03, b.z); this.lane.rotation.y = Math.atan2(d.x, d.z); this.lane.scale.z = TWINS.dist + 0.4;
      if (this.t >= TWINS.wind) { this.setState('dash'); this.sdir = this.sdir || d; this.ran = 0; this.c.play(this.c.moves.run ? 'run' : 'guard', { fade: 0.05 }); g.audio.play('whoosh'); }
    } else if (s === 'dash') {
      this.lane.visible = true;
      vx = this.sdir.x * TWINS.speed; vz = this.sdir.z * TWINS.speed;
      const x0 = b.x, z0 = b.z;
      this.walk(dt, vx, vz);
      this.ran += Math.hypot(b.x - x0, b.z - z0);
      if (!this.pair.hitKai && Math.hypot(pb.x - b.x, pb.z - b.z) < TWINS.hitR && Math.abs(pb.y - b.y) < 1 && p.state !== 'moment') {
        p.invuln = Math.min(p.invuln, 0);
        if (p.takeHit(b.x, b.z, TWINS.dmg, true, null) === true) { g.onPlayerHurt(this); this.pair.hitKai = true; }
      }
      // the payoff: Kai stepped out of both lanes and they meet in the middle
      const o = this.twin;
      if (!this.pair.hitKai && o && o.state === 'dash' && Math.hypot(o.b.x - b.x, o.b.z - b.z) < 0.85) {
        for (const t of [this, o]) t.bonk();
        g.hud.popup('THEY RAN INTO EACH OTHER!', '#ffd23f');
        g.audio.play('hitHeavy'); g.cam.shake = Math.max(g.cam.shake, 0.3);
        g.fx.spark((b.x + o.b.x) / 2, b.y + 1.3, (b.z + o.b.z) / 2, 14);
        return this.place();
      }
      const stopped = Math.hypot(b.x - x0, b.z - z0) < TWINS.speed * dt * 0.3;
      if (this.ran >= TWINS.dist || stopped) { this.lane.visible = false; if (g.token === this) g.token = null; this.setState('recover'); this.cool = TWINS.after + 0.6; }
      return this.place();
    } else if (s === 'stunned') {
      this.c.flash = Math.max(this.c.flash || 0, Math.floor(this.t * 6) % 2 === 0 ? 0.03 : 0);
      if (this.t >= TWINS.bonk) { this.vulnerable = false; this.setState('circle'); this.cool = 0.8; }
    }
    this.walk(dt, 0, 0);
    this.place();
  }
  bonk() {
    this.lane.visible = false;
    if (this.g.token === this) this.g.token = null;
    this.setState('stunned');
    this.vulnerable = true;
    this.bonkLog = (this.bonkLog || 0) + 1;
    this.b.vx = this.b.vz = 0;
    this.c.play('hitLight', { fade: 0.05, rate: 0.5 });
  }
  place() { this.c.root.position.set(this.b.x, this.b.y, this.b.z); this.c.root.rotation.y = this.yaw; }
  takeHit(a, o) {
    const r = super.takeHit(a, o);
    if (r === true && this.state !== 'scissor' && this.state !== 'dash' && this.lane) this.lane.visible = false;
    return r;
  }
}

export class Leung extends Thug {
  constructor(game, char, def) {
    super(game, char, def);
    this.isLeung = true;
    this.phase = 1;
    this.court = def.court || null;
    this.helperSpots = def.helpers || [];
    this.helpers = [];
    this.calledHelpers = false;
    this.raw = 0;
    this.rawT = 0;
    this.cool = 1.2;
    this.setState('intro');
    this.c.play('guard', { fade: 0 });
    this.c.setProcedural(null, 0, 0.01);
    this.makeMarkers(char.root.parent);
  }

  makeMarkers(scene) {
    const mark = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.7).rotateX(-Math.PI / 2),
      ps1Material({ color: 0xffd23f, fog: false, transparent: true, opacity: 0.85, depthWrite: false }));
    mark.visible = false; mark.renderOrder = 3;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2),
      ps1Material({ color: 0xffe080, fog: false, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide }));
    ring.visible = false; ring.renderOrder = 3;
    scene.add(mark, ring);
    this.mark = mark;
    this.ring = ring;
  }

  get phaseLine() { return `PHASE ${this.phase}`; }

  // ---------- being hit ----------
  takeHit(attacker, o) {
    if (['intro', 'taunt', 'leap'].includes(this.state)) return false;
    if (this.state === 'stance' && attacker === this.g.player) {
      // (enemies pillar) a punch already on its way as the stance begins only bounces (grace); after that it's countered
      if (this.t < LEUNG.stanceGrace) { this.c.flash = 0.04; return 'blocked'; }
      return this.counter(attacker);
    }
    // phase 1-2: a third raw punch in a row (inside 1.4 s) is blocked; phase 3 drops the guard
    if (o.punch && !o.prop && this.phase < 3 && !this.vulnerable && ['circle', 'approach'].includes(this.state)) {
      if (this.raw >= LEUNG.rawBlockAfter || this.g.time < (this.flurryTill ?? -1)) {
        this.raw = 0; if (o.soft) this.flurryTill = this.g.time + 0.45;   // (18 Dec: the third punch is four quick blows: he blocks them all)
        this.yaw = Math.atan2(attacker.b.x - this.b.x, attacker.b.z - this.b.z);
        this.c.play('guard', { fade: 0.05 });
        this.c.flash = 0.04;
        return 'blocked';
      }
    }
    if (o.punch) { if (!o.soft) this.raw++; this.rawT = 1.4; } else this.raw = 0;   // (18 Dec: a flurry counts once)
    // enemies pillar: his health stops at each phase line until that phase has begun, so a flurry can't
    // skip a phase (and its moves); the phase change then starts at once
    const line = this.nextPhaseLine();
    const due = this.answer && this.g.time >= this.answerAt && !o.trip && !o.down && ['circle', 'approach', 'recover', 'hit'].includes(this.state);
    if (due) this.recent = 0;
    const r = super.takeHit(attacker, o);
    if (due && r === true && this.state === 'hit' && this.hp > Math.max(0, line)) { this.answer = false; if (this.startKick()) this.lightKick = true; else this.startPunch(1); }   // (as light as his punch)
    if (r === true && line > 0 && this.hp < line && this.hp > 0) {   // (a blow that knocks him out stays a knockout)
      this.hp = line;
      if (this.state !== 'ko') { this.b.vx = this.b.vz = 0; this.c.setProcedural(null, 0, 0.1); this.checkPhase(); }
    }
    if (r === true && this.hp <= 0) this.finalBlow();
    return r;
  }
  // the health at which the next phase begins (0 in the last phase)
  nextPhaseLine() {
    if (this.phase === 1 && !this.def.skipPhase2) return Math.floor(this.maxHp * LEUNG.phase2);
    if (this.phase <= 2) return Math.floor(this.maxHp * LEUNG.phase3);
    return 0;
  }
  // enemies pillar: the counter stance (phase 3)
  startStance() {
    this.setState('stance');
    this.lastStance = this.g.time;
    this.c.setProcedural(null, 0, 0.06);
    this.c.play('guard', { fade: 0.08 });
    this.g.hud.popup('HE WAITS...', '#7ff4ff');
    this.g.audio.play('taunt');
    if (this.g.token === this) this.g.token = null;
  }
  counter(attacker) {
    const g = this.g, p = g.player;
    this.yaw = Math.atan2(attacker.b.x - this.b.x, attacker.b.z - this.b.z);
    g.hud.popup('COUNTER!', '#ff5a3a');
    g.audio.play('parry'); g.cam.shake = Math.max(g.cam.shake, 0.2);
    p.invuln = Math.min(p.invuln, 0);
    const r = p.takeHit(this.b.x, this.b.z, LEUNG.stanceDmg, true, null);
    if (r === true) g.onPlayerHurt(this);
    this.counterLog = (this.counterLog || 0) + 1;
    this.recover(0.5);
    return 'blocked';
  }
  // enemies pillar (POISE in thug.js): his committed wind-ups go on through Kai's normal hits
  windingUp() { return (['punch', 'cross', 'kick'].includes(this.state) && !this.struck) || this.state === 'leapWind'; }
  // (18 Dec) his own strike comes soon after a break-out: the three-stage combo lands three blows faster than his usual wait
  // (and blows that land after his opening can't keep him flinching: he strikes back through them, see takeHit)
  afterBreakout() { this.recover(0.5); this.answer = true; this.answerAt = this.g.time + 0.5; }

  finalBlow() {
    const g = this.g;
    if (g.hud.bannerMsg) g.hud.bannerMsg.t = 0;   // (17 Dec, review 2: his title banner sat on the K.O. words)
    this.hideFx();
    for (const h of this.helpers) this.dismiss(h);
    g.hud.popup('THAT\'S A WRAP!', '#ffd23f');
    g.cam.shake = Math.max(g.cam.shake, 0.3);
    this.freezeNext = true;
    if (g.onBossDefeated) g.onBossDefeated(this);
  }

  // Area 3 duel flow: a failed duel puts him back on his mark, full health, phase 1, waiting in his
  // intro for Kai to step into the court again. His phase-2 helpers are dismissed and reused later.
  reset(spot) {
    this.hideFx();
    for (const h of this.helpers) this.dismiss(h);
    this.calledHelpers = false;
    this.hp = this.maxHp;
    this.phase = 1;
    this.raw = 0; this.rawT = 0; this.recent = 0; this.recentT = 0; this.answer = false;
    this.vulnerable = false; this.freezeNext = false; this.ringOut = null;
    this.alive = true;
    this.cool = 1.2;
    Object.assign(this.b, { x: spot.x, y: spot.y, z: spot.z, vx: 0, vy: 0, vz: 0, grounded: true });
    this.yaw = Math.PI;
    this.c.root.visible = true;
    if (this.g.token === this) this.g.token = null;
    this.setState('intro');
    this.c.setProcedural(null, 0, 0.01);
    this.c.play('guard', { fade: 0 });
    this.c.root.position.set(spot.x, spot.y, spot.z);
  }

  // bring a dismissed helper back at a spawn point (instead of making a new character each time)
  reviveHelper(h, s) {
    Object.assign(h.b, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0, grounded: true });
    h.hp = h.maxHp; h.alive = true; h.ringOut = null; h.vulnerable = false; h.recent = 0;
    h.c.root.visible = true;
    h.setState('patrol');
    h.c.setProcedural(null, 0, 0.01);
    h.c.play('idle', { fade: 0 });
  }

  dismiss(h) {
    if (!h.alive || h.state === 'gone') return;
    this.g.fx.dust(h.b.x, h.b.y + 0.5, h.b.z, 8);
    h.alive = false;
    h.setState('gone');
    h.c.root.visible = false;
    if (this.g.token === h) this.g.token = null;
  }

  // ---------- phases ----------
  checkPhase() {
    const g = this.g;
    let want = this.hp <= this.maxHp * LEUNG.phase3 ? 3 : this.hp <= this.maxHp * LEUNG.phase2 ? 2 : 1;
    if (want === 2 && this.def.skipPhase2) want = 1;   // plan 28: the dojo's Leung has phases 1 and 3 only
    if (want <= this.phase) return false;
    this.phase = want;
    this.setState('taunt');
    this.b.vx = this.b.vz = 0;
    if (g.token === this) g.token = null;
    if (this.c.moves.bossTaunt) this.c.play('bossTaunt', { fade: 0.1 });
    else this.c.play('guard', { fade: 0.1 });
    g.fx.gold(this.b.x, this.b.y + 1.2, this.b.z, 26);
    g.audio.play('taunt');
    g.cam.shake = Math.max(g.cam.shake, 0.15);
    if (want === 2) {
      g.hud.popup('PHASE 2: STUNT SHOWDOWN', '#ffd23f');
      if (!this.calledHelpers) {
        this.calledHelpers = true;
        this.helperSpots.slice(0, 2).forEach((s, i) => {
          if (this.helpers[i]) { this.reviveHelper(this.helpers[i], s); return; }   // after a reset()
          const h = g.spawnThug({ style: 'thugRed', x: s.x, y: s.y, z: s.z, patrol: [s.x - 1, s.x + 1], axis: 'x', helper: true, name: 'RED FIST' });
          this.helpers.push(h);
        });
      }
    } else {
      g.hud.popup('PHASE 3: FINAL TAKE', '#ff5a3a');
      for (const h of this.helpers) this.dismiss(h);
    }
    if (g.onBossPhase) g.onBossPhase(this, want);
    return true;
  }

  // ---------- attacks ----------
  strikePlayer(player, dmg, heavy, reach, parryable) {
    const pb = player.b;
    const eff = this.c.moves[this.c.current]?.strikes?.[0]?.effector || 'RightHand';
    this.c.boneWorld(eff, _p);
    const d = Math.hypot(_p.x - pb.x, (_p.y - (pb.y + 1.1)) * 0.6, _p.z - pb.z);
    const flat = Math.hypot(this.b.x - pb.x, this.b.z - pb.z);
    if (d > reach && flat > reach + 0.6) { this.g.audio.play('swing'); return false; }
    const r = player.takeHit(this.b.x, this.b.z, dmg, heavy, parryable ? this : null);
    if (r === true) this.g.onPlayerHurt(this);
    else if (!r) this.g.audio.play('swing');
    return r;
  }

  // Each start returns false when its clip is missing, so the caller can pick another move.
  startPunch(n) {
    const m = this.c.moves.thugPunch;
    if (!m) return false;
    this.setState('punch');
    this.combo = n;          // how many more blows follow: punch -> punch2 (-> kick)
    this.struck = false;
    this.move = 'thugPunch';
    this.c.setProcedural(null, 0, 0.06);
    this.c.play('thugPunch', { fade: 0.06, rate: m.strikes[0].t / LEUNG.punchWind });
    this.g.token = this.g.token || this;
    return true;
  }
  startCross() {
    const m = this.c.moves.punch2;
    if (!m) return false;
    this.setState('cross');
    this.struck = false;
    this.c.play('punch2', { fade: 0.05, rate: m.rate * 0.95 });
    return true;
  }
  startKick() {
    const m = this.c.moves.kick;
    if (!m) return false;
    this.setState('kick');
    this.lightKick = false;
    this.struck = false;
    this.c.setProcedural(null, 0, 0.06);
    this.c.play('kick', { fade: 0.06, rate: m.strikes[0].t / LEUNG.kickWind });
    this.g.token = this.g.token || this;
    return true;
  }
  startLeap(player, delayed) {
    this.setState('leapWind');
    this.windT = delayed ? LEUNG.leapWindLong : LEUNG.leapWind;
    this.c.setProcedural(null, 0, 0.06);
    if (this.c.moves.jumpSquat) this.c.play('jumpSquat', { fade: 0.06, rate: this.c.moves.jumpSquat.clip.duration / this.windT });
    else this.c.play('guard', { fade: 0.06 });
    const t = this.clampXZ(player.b.x, player.b.z, 0.6);
    this.leap = { x0: this.b.x, z0: this.b.z, y0: this.b.y, x1: t.x, z1: t.z };
    this.mark.position.set(t.x, this.b.y + 0.03, t.z);
    this.mark.visible = true;
    this.g.audio.play('swing');
  }
  recover(sec) {
    this.setState('recover');
    this.openT = sec;
    if (this.g.token === this) this.g.token = null;
    this.c.play('guard', { fade: 0.25 });
  }

  clampXZ(x, z, pad = 0) {
    const C = this.court;
    if (!C) return { x, z };
    return { x: THREE.MathUtils.clamp(x, C.x0 + pad, C.x1 - pad), z: THREE.MathUtils.clamp(z, C.z0 + pad, C.z1 - pad) };
  }

  hideFx() { if (this.mark) this.mark.visible = false; if (this.ring) this.ring.visible = false; this.shock = null; }

  // ---------- per step ----------
  update(dt, player) {
    const g = this.g, b = this.b, pb = player.b;
    this.rawT -= dt;
    if (this.rawT <= 0) this.raw = 0;
    this.updateShock(dt, player);
    // the landing square shows only during the wind-up and the leap (a hit can cut the wind-up short)
    if (this.mark && this.state !== 'leapWind' && this.state !== 'leap') this.mark.visible = false;
    if (this.state === 'gone') return;
    const own = ['intro', 'circle', 'approach', 'punch', 'cross', 'kick', 'recover', 'leapWind', 'leap', 'leapLand', 'taunt', 'ko', 'stance'];
    if (!own.includes(this.state)) {
      // hit, stagger, down, get-up: the normal thug reactions, then back inside the court
      super.update(dt, player);
      if (this.state === 'circle') this.c.setProcedural(null, 0, 0.2);
      this.keepInCourt();
      return;
    }
    this.t += dt;
    this.recentT -= dt;
    if (this.recentT <= 0) this.recent = 0;
    const dx = pb.x - b.x, dz = pb.z - b.z, dist = Math.hypot(dx, dz);
    const face = (rate) => { this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -rate * dt, rate * dt); };
    const inCourt = !this.court || (pb.x > this.court.x0 - 0.5 && pb.x < this.court.x1 + 0.5 && pb.z > this.court.z0 - 0.5 && pb.z < this.court.z1 + 0.5);
    let mvx = 0, mvz = 0;
    const walk = this.phase === 3 ? LEUNG.walk3 : LEUNG.walk;

    switch (this.state) {
      case 'intro':
        face(4);
        this.c.play('guard', { fade: 0.2, restart: false });
        if (inCourt && Math.abs(pb.y - b.y) < 0.8 && player.b.grounded) {
          g.hud.popup('MASTER LEUNG!', '#ffd23f');
          g.hud.banner('MASTER LEUNG: THE LAST DOOR', 3);   // (enemies pillar: each named fight opens with a title)
          g.audio.play('taunt');
          this.setState('circle');
          this.cool = 1.0;
        }
        break;
      case 'taunt':
        face(3);
        if (this.t > (this.c.moves.bossTaunt ? Math.min(2.2, this.c.duration) : 1.3)) { this.setState('circle'); this.cool = 0.6; }
        break;
      case 'approach':
      case 'circle': {
        face(7);
        this.c.play('guard', { fade: 0.2, restart: false });
        if (this.checkPhase()) break;
        const nx = dx / (dist || 1), nz = dz / (dist || 1);
        const range = 1.7;
        if (dist > range + 0.3) { mvx = nx * walk; mvz = nz * walk; this.state = 'approach'; }
        else if (dist < range - 0.5) { mvx = -nx; mvz = -nz; }
        else {
          this.state = 'circle';
          const side = Math.sin(g.time * 0.9) > 0 ? 1 : -1;
          mvx = -nz * side * 0.8; mvz = nx * side * 0.8;
        }
        this.cool -= dt;
        const playerBusy = ['climbUp', 'ladderTop', 'hang', 'ladder', 'swing', 'zip'].includes(player.state);   // plans 13/14: swinging or on a zip line too
        // enemies pillar: the deck is bigger than the court, and a Kai standing just past the line used to
        // leave him waiting at the line for ever. Now he still strikes a Kai within reach, and leaps at one
        // who stays out for a second (the leap's mark and ring are clamped to the court as before).
        this.outT = inCourt ? 0 : (this.outT || 0) + dt;
        const outLeap = this.outT > 1.0 && Math.abs(pb.y - b.y) < 0.8 && player.b.grounded;
        if (this.cool <= 0 && (inCourt || dist < range + 0.45 || outLeap) && !playerBusy) {
          const r = this.rng();
          if (outLeap && dist >= range + 0.45) { this.startLeap(player, false); this.outT = 0; }
          else if (this.phase === 3 && dist < LEUNG.stanceNear && g.time - (this.lastStance ?? -99) > LEUNG.stanceEvery && r < LEUNG.stanceChance) this.startStance();
          else if (this.phase >= 2 && (dist > 3.2 || r < 0.22)) this.startLeap(player, this.phase === 3 && this.rng() < 0.5);
          else if (dist < range + 0.45) {
            if (this.phase === 3) this.startPunch(2) || this.startKick();
            else if (r < 0.58) this.startPunch(1) || this.startKick();
            else this.startKick() || this.startPunch(1);
            if (this.state === 'circle' || this.state === 'approach') this.cool = 1.0;   // no strike clip at all
          }
        }
        break;
      }
      case 'punch': {
        if (this.t < 0.3) face(6);
        const m = this.c.moves.thugPunch, s = m.strikes[0];
        b.vx = Math.sin(this.yaw) * (this.t < 0.45 ? 1.2 : 0); b.vz = Math.cos(this.yaw) * (this.t < 0.45 ? 1.2 : 0);
        mvx = b.vx; mvz = b.vz;
        if (!this.struck && this.c.time >= s.t - 0.03) { this.struck = true; this.strikePlayer(player, LEUNG.punchDmg, false, 0.95, true); }
        if (this.state === 'punch' && this.struck && this.c.time >= s.t + 0.12 && !this.startCross()) {
          if (!(this.combo >= 2 && this.startKick())) this.recover(this.phase === 3 ? 0.45 : 0.85);
        }
        break;
      }
      case 'cross': {
        face(4);
        const m = this.c.moves.punch2, s = m.strikes[0];
        if (!this.struck && this.c.time >= s.t - 0.03) { this.struck = true; this.strikePlayer(player, LEUNG.punchDmg, false, 0.95, true); }
        if (this.state === 'cross' && this.struck && this.c.time >= s.t + 0.15) {
          if (!(this.combo >= 2 && this.startKick())) this.recover(this.phase === 3 ? 0.45 : 0.85);
        }
        break;
      }
      case 'kick': {
        if (this.t < 0.25) face(5);
        const m = this.c.moves.kick, s = m.strikes[0];
        if (!this.struck && this.c.time >= s.t - 0.03) { this.struck = true; this.strikePlayer(player, this.lightKick ? LEUNG.punchDmg : LEUNG.kickDmg, true, 1.15, false); }
        if (this.state === 'kick' && this.c.time >= m.clip.duration - 0.1) this.recover(this.phase === 3 ? 0.5 : LEUNG.kickOpen);
        break;
      }
      case 'stance':
        // a steady glow (the wind-ups flicker): hit him now and he counters
        face(5);
        this.c.flash = Math.max(this.c.flash || 0, 0.03);
        // waited out: in reach he kicks; out of reach he leaps at Kai (a kick from out there only whiffed, and a
        // patient player and a waiting Leung stood off for good)
        if (this.t >= LEUNG.stance) { if (dist > 1.7 + 0.45) this.startLeap(player, false); else if (!this.startKick()) this.recover(0.6); }
        break;
      case 'recover':
        this.c.play('guard', { fade: 0.25, restart: false });
        if (this.t > this.openT) {
          this.cool = this.answer ? 0.25 : this.phase === 3 ? 0.6 + this.rng() * 0.4 : this.phase === 2 ? 1.1 + this.rng() * 0.6 : 1.4 + this.rng() * 0.6;
          this.answer = false;
          this.setState('circle');
        }
        break;
      case 'leapWind':
        face(6);
        this.mark.visible = Math.floor(this.t * 12) % 2 === 0;
        if (this.t >= this.windT) {
          this.setState('leap');
          this.c.play(this.c.moves.airKick ? 'airKick' : 'guard', { fade: 0.05 });
          g.audio.play('jump');
          g.fx.dust(b.x, b.y + 0.05, b.z, 6);
        }
        break;
      case 'leap': {
        const L = this.leap, u = Math.min(1, this.t / LEUNG.leapTime);
        this.mark.visible = Math.floor(this.t * 14) % 2 === 0;
        b.x = L.x0 + (L.x1 - L.x0) * u;
        b.z = L.z0 + (L.z1 - L.z0) * u;
        b.y = L.y0 + 2.4 * 4 * u * (1 - u);
        this.yaw = Math.atan2(L.x1 - L.x0, L.z1 - L.z0) || this.yaw;
        if (u >= 1) {
          b.y = L.y0;
          this.mark.visible = false;
          this.setState('leapLand');
          if (this.c.moves.airKickLand) this.c.play('airKickLand', { fade: 0.05, rate: 1.2 });
          g.audio.play('shockwave');
          g.cam.shake = Math.max(g.cam.shake, 0.28);
          g.fx.dust(b.x, b.y + 0.05, b.z, 14);
          // landing right on Kai hurts; then the ring runs out along the floor
          if (Math.hypot(pb.x - b.x, pb.z - b.z) < 0.9 && pb.y - b.y < 0.5) {
            const r = player.takeHit(b.x, b.z, LEUNG.landDmg, true, null);
            if (r === true) g.onPlayerHurt(this);
          }
          this.shock = { x: b.x, y: b.y, z: b.z, t: 0, hit: false };
        }
        stillInAir(this);
        this.c.root.position.set(b.x, b.y, b.z);
        this.c.root.rotation.y = this.yaw;
        return;
      }
      case 'leapLand':
        if (this.t > LEUNG.leapOpen) this.recover(this.phase === 3 ? 0.3 : 0.4);
        break;
      case 'ko':
        // the final blow: a freeze, then he stays down
        if (this.freezeNext) { this.freezeNext = false; g.hitStop = Math.max(g.hitStop, 0.2); }
        b.vx *= Math.max(0, 1 - dt * 4); b.vz *= Math.max(0, 1 - dt * 4);
        mvx = b.vx; mvz = b.vz;
        break;
      default: break;
    }
    this.walk(dt, mvx, mvz);
    this.keepInCourt();
    this.c.root.position.set(b.x, b.y, b.z);
    this.c.root.rotation.y = this.yaw;
  }

  keepInCourt() {
    if (!this.court) return;
    const p = this.clampXZ(this.b.x, this.b.z);
    if (p.x !== this.b.x) { this.b.x = p.x; this.b.vx = 0; }
    if (p.z !== this.b.z) { this.b.z = p.z; this.b.vz = 0; }
    this.c.root.position.set(this.b.x, this.b.y, this.b.z);
  }

  // The landing shockwave: a ring that grows to 2.6 m; Kai on the floor where it passes is hit.
  updateShock(dt, player) {
    const S = this.shock;
    if (!S) { if (this.ring) this.ring.visible = false; return; }
    S.t += dt;
    const u = S.t / LEUNG.shockTime, r = LEUNG.shockR * Math.min(1, u);
    this.ring.visible = u < 1.05;
    this.ring.position.set(S.x, S.y + 0.04, S.z);
    this.ring.scale.setScalar(Math.max(0.05, r));
    const pb = player.b, d = Math.hypot(pb.x - S.x, pb.z - S.z);
    const onFloor = pb.y - S.y < 0.3;
    if (!S.hit && onFloor && Math.abs(d - r) < 0.35 && d <= LEUNG.shockR + 0.2) {
      S.hit = true;
      const res = player.takeHit(S.x, S.z, LEUNG.shockDmg, true, null);
      if (res === true) { this.g.onPlayerHurt(this); this.g.hud.popup('JUMP THE WAVE!', '#ff5a3a'); }
    }
    if (u > 1.05) { this.shock = null; this.ring.visible = false; }
  }
}

// during the scripted leap the body is placed by hand: no leftover speed, not grounded
function stillInAir(t) { t.b.vx = 0; t.b.vz = 0; t.b.vy = 0; t.b.grounded = false; }
