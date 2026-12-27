// Triad thugs: patrol, notice, close in with a guarded shuffle, take turns attacking.
import { THREE } from '../setup.js';
import { BOUNCE, COMBAT, SEALMOVES, JUGGLE } from '../config.js';
import { moveBody, groundBelow } from './physics.js';
import { shuffleLegs, strafeLegs, lying } from '../anim/pose.js';

const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const _p = new THREE.Vector3();

// Enemy archetypes (plan 04 section 3). These are defaults by body style; any field written in
// a thug def wins (so the Area 1 Bruiser keeps its own numbers).
// - blockChance: chance an upright thug blocks Kai's first front punch of an exchange.
//   Slides, kicks, drop kicks, props and a parry are never blocked, so they break the guard.
// - armor: light hits in a row he shrugs off without flinching (super-armour against jabs).
export const ARCHETYPES = {
  thugRed: {},
  thugSuit: { hp: 5, walk: 1.85, blockChance: 0.4 },
  thugQuick: { walk: 2.1 },   // (16 Dec) the dodger: a little quicker on his feet
  thugBruiser: { hp: 8, scale: 1.18, walk: 1.15, punch: 20, punchRate: 0.72, weight: 1.9, downAt: 4, heavyDowns: true, armor: 1 },
};
const UPRIGHT = ['patrol', 'approach', 'circle', 'recover'];

export const GUARD_BREAK = { hits: 3, within: 2.0, open: 1.3 };   // build step 30
// (16 Dec, the user: "most of the thugs are just three hit enemies, need variation, blocking on their side or dodge")
// Two traits for the Areas' plain thugs (main.js picks who gets which):
//   guard - holds his guard: blocks Kai's front punches through a whole combo (not only the first). Kicks, slides,
//           throws, props and hits from behind get through, and three blocked punches still break the guard.
//   dodge - side-steps a front punch or ground kick (60%), then counters quickly. After two dodges in a row he's out
//           of breath: a flinch, and no dodging for 2.5 s. Slides, throws, props, air and wall kicks always catch him.
export const TRAITS = {
  guard: { blockChance: 1 },   // (always: a clear rule to learn)
  dodge: { chance: 0.6, max: 2, speed: 5.0, time: 0.26, cool: 0.45, rest: 2.5, winded: 0.9, reset: 2.0, jab: 0.22, jabReach: 1.6, jabDmg: 6 },   // (17 Dec: a counter-jab after each dodge)
};
export const TRAIT_HINTS = {
  guard: 'HE BLOCKS PUNCHES. KICK, SLIDE, OR GET BEHIND HIM.',
  dodge: 'HE DODGES AND HITS BACK. GUARD, THEN KICK HIM.',
};
// enemies pillar: the plain punch steps in during its wind-up so it can reach (stop distance, top speed, how
// hard it closes the gap) and flashes for the first part of it
export const STEP_IN = { stop: 1.2, max: 3.2, gain: 5, flash: 0.3 };
// enemies pillar: boss poise. Bosses (boss-flagged fighters on the shared hit reactions: both Iron Vests,
// the Twin Suits, Master Leung) used to be knocked into "hit" by every jab, which cancelled their wind-up,
// so plain mashing won with no damage taken and their moves never showed. Now:
//  - a wind-up he has committed to isn't stopped by Kai's normal hits (they still do their damage; he flashes)
//  - after `chain` hits in a row he breaks out: a quick guard (hits bounce), then a shove that knocks Kai
//    back (`dmg`; a perfect parry turns it into an opening). Answers: stop after two hits, or guard/parry it.
//    (`wind` 0.55 is measured: after J, J, K Kai can guard it from +0.2 s and parry it at about +0.5 s; at
//    0.35 nothing worked, he was still finishing his kick. Stepping away doesn't escape its 2 m reach.)
//  - plain kicks no longer knock a boss down; only openings, slides and special moves do
// enemies pillar: how a group fights. Only one thug swings at a time (as before); the others hold a wider
// ring (`wait`, m times his size) while he does, there's a breather (`gap` plus up to `gapRand`, s) before the next turn starts,
// each circles on his own rhythm (changes side every sideMin..sideMin+sideRand s), and fighters closer than
// `space` m push apart so they spread round Kai.
export const GROUP = { wait: 2.3, gap: 0.35, gapRand: 0.5, space: 1.5, push: 1.1, sideMin: 1.4, sideRand: 2.0 };
export const POISE = { chain: 3, wind: 0.55, reach: 2.0, dmg: 8, after: 0.55, flinch: 0.32 };

export class Thug {
  constructor(game, char, def) {
    this.g = game;
    this.c = char;
    this.def = def;
    const A = { ...(ARCHETYPES[def.style] || {}), ...def };
    this.name = def.name || (def.style === 'thugSuit' ? 'ENFORCER' : def.style === 'thugQuick' ? 'QUICK FIST' : def.style === 'thugBruiser' ? 'IRON VEST' : 'RED FIST');
    // optional def fields (the Area 1 Bruiser uses them); the defaults are the normal thug
    this.scale = A.scale ?? 1;          // drawn size, reach and body size
    this.walkSpeed = A.walk ?? COMBAT.thugWalk;
    this.punchDmg = A.punch ?? COMBAT.thugPunchDamage;
    this.punchRate = A.punchRate ?? 1;  // below 1: a slower, longer telegraph
    this.weight = A.weight ?? 1;        // knockback is divided by this
    this.downAt = A.downAt ?? 3;        // hits in a row that knock him down
    this.heavyDowns = A.heavyDowns ?? true;
    this.blockChance = A.blockChance ?? 0;
    this.trait = def.trait || null;   // (16 Dec) 'guard' | 'dodge' (TRAITS)
    if (this.trait === 'guard') this.blockChance = TRAITS.guard.blockChance;
    this.dodgeT = 0; this.dodgeRun = 0; this.dodgeCool = 0; this.dodgeAt = -9;
    this.armor = A.armor ?? 0;
    this.boss = !!def.boss;
    this.poise = A.poise ?? this.boss;   // (enemies pillar: see POISE)
    this.b = { x: def.x, y: def.y, z: def.z, vx: 0, vy: 0, vz: 0, r: 0.34 * this.scale, h: 1.75 * this.scale, grounded: true };
    if (this.scale !== 1) this.c.root.scale.setScalar(this.scale);
    this.yaw = Math.random() * Math.PI * 2;
    this.hp = A.hp ?? COMBAT.thugHp;
    this.maxHp = this.hp;
    this.state = 'patrol';
    this.t = 0;
    this.dir = 1;
    this.cool = 1.6 + Math.random() * 0.8;
    this.recent = 0;
    this.recentT = 0;
    this.alive = true;
    this.gait = { phase: Math.random(), speed: 0, dirX: 0, dirZ: 1 };
    this.c.play('idle', { fade: 0 });
    this.gait.strafe = strafeLegs(game.lib);   // (18 Dec) the user's Strafe Left and Right, for circling
    this.c.setProcedural((S) => shuffleLegs(S, this.gait), 0, 0.2);
  }
  setState(s) { this.state = s; this.t = 0; if (s === 'attack') this.aim = null; }   // (combat pillar: a fresh aim each swing)
  // fighting Kai (counts toward the 3-at-once cap): every state but these (plan 09's kinds add their own attack states)
  get engaged() { return !['patrol', 'hit', 'stagger', 'down', 'ko', 'getup', 'gone', 'stunned', 'thrown', 'launched', 'entering'].includes(this.state); }
  get down() { return ['down', 'ko', 'gone'].includes(this.state); }

  rng() { return this.g.rng ? this.g.rng() : Math.random(); }

  // Would this hit be blocked? Only an upright, facing thug, only a plain front punch from Kai,
  // and only the first one of an exchange (no hit taken in the last 1.3 s).
  blocks(attacker, o) {
    if (!this.blockChance || !o.punch || o.heavy || o.trip || o.prop) return false;
    if (!UPRIGHT.includes(this.state) || (this.recentT > 0 && this.trait !== 'guard')) return false;   // (16 Dec: a guard thug blocks through a combo)
    const a = angDiff(this.yaw, Math.atan2(attacker.b.x - this.b.x, attacker.b.z - this.b.z));
    if (Math.abs(a) > 1.2) return false;
    return this.rng() < this.blockChance;
  }

  // Knocked down (or out): the Knocked Down clip when it exists, else hitHeavy + the lying pose.
  fallDown(wasDown) {
    if (this.c.moves.knockdown) {
      this.c.setProcedural(null, 0, 0.08);
      // already on the floor: stay down instead of standing up to fall again
      this.c.play('knockdown', wasDown ? { fade: 0.05, from: this.c.moves.knockdown.clip.duration - 0.02 } : { fade: 0.05 });
    } else {
      this.c.play('hitHeavy', { fade: 0.03 });
      this.c.setProcedural((S) => lying(S), 0, 0.3);
    }
  }

  // Kai's timed guard deflected this punch: open for 1.1 s, and the next hit does double damage.
  // Build step 30 (the user: "when I hit the boss ... their health is not going down"): a guard that blocks
  // forever reads as a bug. Every blocked hit from Kai counts; the third in a row (each within 2 s of the last)
  // knocks the guard aside. Returns true on that third block. The first block of a fight shows a hint.
  noteBlock(attacker, hint) {
    const g = this.g;
    if (attacker !== g.player) return false;
    this.blockRun = g.time - (this.blockAt ?? -9) < GUARD_BREAK.within ? (this.blockRun || 0) + 1 : 1;
    this.blockAt = g.time;
    if (hint && !g.blockHints) g.blockHints = new Set();
    if (hint && !g.blockHints.has(hint)) { g.blockHints.add(hint); g.hud.say(hint); }
    if (this.blockRun >= GUARD_BREAK.hits) { this.blockRun = 0; g.hud.popup('GUARD BROKEN!', '#ffd23f'); g.audio.play('brk_metal'); g.cam.shake = Math.max(g.cam.shake, 0.12); return true; }
    return false;
  }

  // (16 Dec) the dodge trait: a quick side-step out of a front punch or ground kick
  tryDodge(attacker, o) {
    const g = this.g, D = TRAITS.dodge;
    if (attacker !== g.player || !UPRIGHT.includes(this.state) || this.dodgeT > 0 || this.dodgeCool > 0) return false;
    if (o.trip || o.prop || o.spin || o.rise || o.wallKick || o.dropKick || o.down || !(o.punch || o.heavy)) return false;
    if (g.time - this.dodgeAt > D.reset) this.dodgeRun = 0;
    if (this.dodgeRun >= D.max) return false;
    const toK = Math.atan2(attacker.b.x - this.b.x, attacker.b.z - this.b.z);
    if (Math.abs(angDiff(this.yaw, toK)) > 1.2 || this.rng() >= D.chance) return false;
    // step to the side (alternating, so he doesn't drift one way), facing Kai
    this.dodgeSide = -(this.dodgeSide || 1);
    const s = this.dodgeSide;
    this.dodgeV = { x: Math.cos(toK) * s * D.speed, z: -Math.sin(toK) * s * D.speed };
    this.yaw = toK; this.dodgeT = D.time; this.dodgeRun++; this.dodgeAt = g.time; this.dodgeCool = D.cool;
    if (this.g.token === this) this.g.token = null;
    this.c.play('guard', { fade: 0.04 });
    g.audio.play('whoosh'); g.fx.dust(this.b.x, this.b.y + 0.05, this.b.z, 3);
    if (!g.blockHints) g.blockHints = new Set();
    if (!g.blockHints.has(TRAIT_HINTS.dodge)) { g.blockHints.add(TRAIT_HINTS.dodge); g.hud.say(TRAIT_HINTS.dodge); }
    return true;
  }
  updateDodge(dt) {
    const D = TRAITS.dodge, b = this.b;
    this.dodgeT -= dt;
    this.walk(dt, this.dodgeV.x, this.dodgeV.z);
    this.c.root.position.set(b.x, b.y, b.z); this.c.root.rotation.y = this.yaw;
    if (this.dodgeT <= 0) {
      b.vx = b.vz = 0;
      if (this.dodgeRun >= D.max) { this.dodgeCool = D.rest; this.stagger(D.winded, false); }   // out of breath
      else { this.jabT = D.jab; this.c.play(this.c.moves.punch ? 'punch' : 'guard', { fade: 0.04, rate: 1.4 }); }   // (17 Dec) and a quick counter-jab
    }
  }
  // (17 Dec, review 2: mashing J beat dodgers) the counter-jab after a dodge: 0.22 s, then 6 if Kai is within reach
  // (his guard or a parry takes it as any punch)
  updateJab(dt, player) {
    const D = TRAITS.dodge, b = this.b, pb = player.b;
    this.jabT -= dt;
    this.yaw = Math.atan2(pb.x - b.x, pb.z - b.z);
    const d0 = Math.hypot(pb.x - b.x, pb.z - b.z), sp = d0 > 0.95 ? Math.min(6.5, (d0 - 0.9) / Math.max(0.05, this.jabT)) : 0;   // he steps back in as he jabs
    this.walk(dt, Math.sin(this.yaw) * sp, Math.cos(this.yaw) * sp);
    this.c.root.position.set(b.x, b.y, b.z); this.c.root.rotation.y = this.yaw;
    if (this.jabT <= 0) {
      b.vx = b.vz = 0;
      const d = Math.hypot(pb.x - b.x, pb.z - b.z);
      const r = d < D.jabReach && Math.abs(pb.y - b.y) < 1.2 ? player.takeHit(b.x, b.z, D.jabDmg, false, this) : false;
      if (r === true) this.g.onPlayerHurt(this); else if (!r) this.g.audio.play('swing');
      this.cool = Math.max(this.cool, 0.8);
    }
  }

  stagger(sec = 1.1, open = true) {   // (plan 07: open = false is a flinch, without the double-damage opening)
    if (!this.alive || this.down) return;
    if (this.g.token === this) this.g.token = null;
    this.setState('stagger');
    this.staggerT = sec;
    this.vulnerable = open;
    this.recent = 0;
    this.recentT = 0;
    this.cool = Math.max(this.cool, 1.2);
    this.c.setProcedural(null, 0, 0.06);
    this.c.play('hitLight', { fade: 0.04, rate: 0.55 });
    this.b.vx = -Math.sin(this.yaw) * 2.4 / this.weight;
    this.b.vz = -Math.cos(this.yaw) * 2.4 / this.weight;
  }

  // Knocked into a ring-out box or the water: out at once, counted like a KO.
  ringOutKO(how = 'edge') {
    if (!this.alive || this.ringOut) return;
    this.ringOut = how;
    this.hp = 0;
    if (this.g.token === this) this.g.token = null;
    if (this.state === 'ko') {
      // already knocked out by the hit (and counted then): just the RING OUT! call, no second K.O.
      this.t = 0;
      this.g.hud.popup('RING OUT!', '#ffd23f');
      return;
    }
    this.setState('ko');
    this.fallDown(false);
    this.g.onKO(this, 'ringout');
  }

  // Plan 08: the counter throw. Flung 4 m the way Kai faces; he knocks down anyone he flies into, breaks
  // what he lands on and takes 2. Over a ring-out edge or the water he is rung out (dynamics.js, by position).
  thrown(yaw, by) {
    if (this.g.token === this) this.g.token = null;
    this.vulnerable = false;
    this.setState('thrown');
    const v = SEALMOVES.throwDist / SEALMOVES.throwAir;
    this.b.vx = Math.sin(yaw) * v; this.b.vz = Math.cos(yaw) * v;
    this.b.vy = SEALMOVES.throwAir * 30 / 2;
    this.b.grounded = false;
    this.throwFrom = { x: this.b.x, z: this.b.z };
    this.throwHits = new Set([this]);
    this.thrownBy = by;
    this.c.setProcedural(null, 0, 0.05);
    this.c.play('hitHeavy', { fade: 0.03 });
  }
  updateThrown(dt) {
    const b = this.b, g = this.g;
    b.vy -= 30 * dt;
    moveBody(b, dt, g.level.colliders, { stepUp: 0.2 });
    for (const o of g.thugs) {
      if (this.throwHits.has(o) || !o.alive || o.down) continue;
      if (Math.hypot(o.b.x - b.x, o.b.z - b.z) < 0.9 && Math.abs(o.b.y - b.y) < 1.2) {
        this.throwHits.add(o);
        o.takeHit({ b: { x: b.x - b.vx * 0.05, z: b.z - b.vz * 0.05 } }, { heavy: true, down: !o.boss && !o.armor, dmg: 1, knock: 4 });
      }
    }
    const smashNear = (r) => { for (const s of g.level.smashables) {
      if (s.broken || s.spot || s.plank || !s.collider) continue;
      const c = s.collider, cx = Math.max(c.minX, Math.min(b.x, c.maxX)), cz = Math.max(c.minZ, Math.min(b.z, c.maxZ));
      if (Math.hypot(cx - b.x, cz - b.z) < r && c.maxY > b.y - 0.2 && c.minY < b.y + 1.4 && g.smash) g.smash(s, { heavy: true });
    } };
    smashNear(0.5);
    if ((b.grounded && this.t > 0.1) || this.t > 2) {
      smashNear(1.0);
      this.throwLog = { dist: Math.hypot(b.x - this.throwFrom.x, b.z - this.throwFrom.z), hits: this.throwHits.size - 1 };
      g.fx.dust(b.x, b.y + 0.05, b.z, 12);
      g.cam.shake = Math.max(g.cam.shake, 0.2);
      g.audio.play('hitHeavy');
      b.vx *= 0.2; b.vz *= 0.2;
      if (!this.alive || this.ringOut) return;
      this.hp -= SEALMOVES.throwDamage;
      if (this.hp <= 0) { this.setState('ko'); this.fallDown(false); g.onKO(this); }
      else { this.setState('down'); this.fallDown(false); this.recent = 0; }
    }
    this.c.root.position.set(b.x, b.y, b.z);
    this.c.root.rotation.y = this.yaw;
  }

  // ---------- plan 07: the rising kick and the juggle ----------
  // Who can be launched: not the Iron Vest, the grabber, a wok chef from the front, mini-bosses or bosses
  // (they take it as a heavy hit and flinch), and only once until he has stood up again.
  canLaunch(attacker) {
    if (this.boss || this.armor || this.noLaunch || this.launchedOnce || this.down) return false;
    // the wok chef: every hit turns him to face Kai, so it goes by where this exchange's first hit came from
    if (this.frontGuard && !(this.recent > 0 ? this.caughtBehind : this.isBehind(attacker))) return false;
    return true;
  }
  isBehind(attacker) {
    const a = Math.atan2(attacker.b.x - this.b.x, attacker.b.z - this.b.z);
    let d = a - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    return Math.abs(d) > 1.3;
  }
  riseHit(attacker, o) {
    if (!this.canLaunch(attacker) || this.hp - o.dmg <= 0) {
      const r = this.takeHit(attacker, { ...o, rise: false, heavy: true, knock: 2.5 });
      if (r === true && this.alive && !this.boss && ['hit', 'stagger'].includes(this.state)) this.stagger(0.7, false);
      return r;
    }
    const b = this.b;
    this.hp -= o.dmg;
    this.recent = 0; this.recentT = 1.3;
    this.launchedOnce = true;
    this.juggleHits = 0; this.spiked = false; this.bounced = false; this.juggleEnded = false;
    if (this.g.token === this) this.g.token = null;
    let dx = b.x - attacker.b.x, dz = b.z - attacker.b.z;
    const l = Math.hypot(dx, dz) || 1;
    this.yaw = Math.atan2(-dx / l, -dz / l);
    b.vx = (dx / l) * JUGGLE.drift; b.vz = (dz / l) * JUGGLE.drift;
    b.vy = Math.sqrt(2 * JUGGLE.gravity * JUGGLE.rise);
    b.grounded = false;
    this.launchY = b.y; this.launchPeak = b.y; this.launchAt = this.g.time;
    this.setState('launched');
    this.c.flash = 0.07;
    this.c.setProcedural(null, 0, 0.05);
    this.c.play('hitHeavy', { fade: 0.03 });
    return true;
  }
  juggleHit(attacker, o) {
    const b = this.b;
    let dmg = o.dmg ?? 1;
    if (o.dropKick) { dmg = JUGGLE.dropKickDamage; this.juggleEnded = true; b.vy = Math.min(b.vy, -8); }   // K ends it at once
    else if (o.spike) { this.spiked = true; this.juggleHits = 3; b.vy = -JUGGLE.spikeSpeed; }             // driven into the ground
    else if (o.juggle) { this.juggleHits = (this.juggleHits || 0) + 1; b.vy = Math.max(b.vy, 0) + JUGGLE.lift; }
    this.hp -= dmg;
    this.c.flash = 0.07;
    if (this.hp <= 0) { this.c.root.rotation.x = 0; this.setState('ko'); this.fallDown(false); this.g.onKO(this); }
    return true;
  }
  updateLaunched(dt) {
    const b = this.b, g = this.g;
    b.vy -= JUGGLE.gravity * dt;
    moveBody(b, dt, g.level.colliders, { stepUp: 0 });
    this.launchPeak = Math.max(this.launchPeak, b.y);
    this.c.root.rotation.x = -0.55;   // the stand-in pose: tilted back while in the air
    if ((b.grounded && this.t > 0.08) || this.t > 3) {
      if (this.spiked && !this.bounced) {
        // the spike: a bounce, 2 more, and everyone standing within 1.5 m is knocked down
        this.bounced = true;
        this.hp -= JUGGLE.spikeDamage;
        b.vy = JUGGLE.bounce; b.grounded = false;
        g.fx.dust(b.x, b.y + 0.05, b.z, 18);
        g.cam.shake = Math.max(g.cam.shake, 0.26);
        g.audio.play('landHard');
        for (const o of g.thugs) {
          if (o === this || !o.alive || o.down || o.state === 'launched') continue;
          if (Math.hypot(o.b.x - b.x, o.b.z - b.z) < JUGGLE.shock && Math.abs(o.b.y - b.y) < 1) o.takeHit({ b: { x: b.x, z: b.z } }, { heavy: true, down: !o.boss && !o.armor, dmg: 0, knock: 3 });
        }
        this.shockLog = { at: g.time };
        if (this.hp <= 0) { this.c.root.rotation.x = 0; this.setState('ko'); this.fallDown(false); g.onKO(this); return; }
      } else {
        this.airTime = g.time - this.launchAt;
        this.c.root.rotation.x = 0;
        b.vx *= 0.3; b.vz *= 0.3;
        this.setState('down'); this.fallDown(false); this.recent = 0;
      }
    }
    this.c.root.position.set(b.x, b.y, b.z);
    this.c.root.rotation.y = this.yaw;
  }

  takeHit(attacker, o) {
    if (!this.alive || this.state === 'ko' || this.state === 'gone') return false;
    if (this.state === 'thrown') return false;   // plan 08: in flight
    this.lastHitBy = attacker === this.g.player ? 'kai' : 'other';   // plan 05: only Kai's finishing hit slows time
    if (this.holdBack && attacker === this.g.player) this.holdBack = () => false;   // (enemies pillar: hit while waiting: he steps in)
    if (this.state === 'entering') { if (this.hidden) return false; this.g.entrances.interrupt(this); }   // plan 10: hit in view: he's out
    if (o.rise) return this.riseHit(attacker, o);                  // plan 07
    if (this.state === 'launched') return this.juggleHit(attacker, o);
    if (this.state === 'down' && !o.heavy) return false;
    if (this.trait === 'dodge' && this.tryDodge(attacker, o)) return 'dodged';   // (16 Dec)
    if (this.blocks(attacker, o)) {
      this.yaw = Math.atan2(attacker.b.x - this.b.x, attacker.b.z - this.b.z);
      this.recentT = 0.95;   // a quick follow-up gets through (18 Dec: 0.6 before; the second punch of the new combo lands later)
      this.c.flash = 0.04;
      this.c.play(this.trait === 'guard' && this.c.moves.block ? 'block' : 'guard', { fade: 0.05 });
      // (16 Dec) a guard thug: three blocked punches in a row knock his guard aside (the hint the first time)
      // (17 Dec, review 2: mashing punches broke it anyway) punches never break a guard thug's guard; kicks, slides, throws
      // and hits from behind get through instead. The hint shows the first time.
      if (this.trait === 'guard') { const g = this.g; if (!g.blockHints) g.blockHints = new Set(); if (!g.blockHints.has(TRAIT_HINTS.guard)) { g.blockHints.add(TRAIT_HINTS.guard); g.hud.say(TRAIT_HINTS.guard); } }
      return 'blocked';
    }
    const wasDown = this.state === 'down';
    let dmg = o.dmg;
    if (o.spin && this.boss) dmg = SEALMOVES.spinBossDamage;   // plan 08: the spin kick does 1 to a boss
    let floor = false;
    if (this.vulnerable) { dmg = o.heavy && o.keepUp ? Math.max(4, dmg * 2) : dmg * 2; floor = true; this.vulnerable = false; }   // (18 Dec: a kick into an opening still does 4, whatever its stage)
    // enemies pillar (POISE): a boss's guard is up while he breaks out, and a wind-up he has committed to
    // goes on through Kai's normal hits (they do their damage; a slide, an opening or a special move still stops him)
    if (this.poise && !floor && !o.trip && !o.down) {
      if (this.state === 'breakout') {
        this.yaw = Math.atan2(attacker.b.x - this.b.x, attacker.b.z - this.b.z);
        this.c.flash = 0.04;
        return 'blocked';
      }
      if (this.windingUp() && this.hp - dmg > 0) {
        this.hp -= dmg;
        this.c.flash = 0.07;
        this.armorHit = true;
        this.poiseLog = (this.poiseLog || 0) + 1;
        return true;
      }
    }
    // super-armour: a light jab (or the first of a chain) lands without a flinch
    if (this.armor && !floor && !o.heavy && !o.trip && this.recent < this.armor && this.hp - dmg > 0 && UPRIGHT.concat(['attack']).includes(this.state)) {
      this.hp -= dmg;
      this.recent++;
      this.recentT = 1.3;
      this.c.flash = 0.07;
      this.armorHit = true;
      return true;
    }
    if (this.frontGuard && this.recent === 0) this.caughtBehind = this.isBehind(attacker);   // plan 07 (before he turns)
    this.hp -= dmg;
    if (!o.soft) this.recent++;   // (18 Dec: a flurry counts as one blow)
    this.recentT = 1.3;
    let dx = this.b.x - attacker.b.x, dz = this.b.z - attacker.b.z;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    this.yaw = Math.atan2(-dx, -dz);
    if (this.g.token === this) this.g.token = null;
    this.c.flash = 0.07;
    const knock = (o.knock ?? (o.heavy ? 6.0 : 3.2) * 1.2) / this.weight;   // plan 02: the wall-run kick knocks harder; plan 04: 20% further
    this.b.vx = dx * knock;
    this.b.vz = dz * knock;
    this.gait.speed = 0;
    if (this.hp <= 0) {
      this.setState('ko');
      this.fallDown(wasDown);
      this.g.onKO(this);
    } else if ((o.wallKick || o.prop) && this.boss) {
      // plan 06: props do their damage but never knock a boss down (plan 02: nor does the wall-run kick)
      this.setState('hit');
      this.c.setProcedural(null, 0, 0.06);
      this.c.play('hitLight', { fade: 0.03 });
    } else if (o.wallKick && (this.armor || this.boss)) {
      // plan 02: the Iron Vest staggers but stays up; bosses take the damage without the knockdown
      this.setState('hit');
      this.c.setProcedural(null, 0, 0.06);
      this.c.play('hitLight', { fade: 0.03 });
    } else if (this.poise && !floor && !o.trip && !o.down && !wasDown && this.recent >= POISE.chain) {
      this.breakout();   // enemies pillar: three in a row and he breaks out (see POISE)
    } else if (!(o.keepUp && !wasDown && !(floor && o.heavy)) && (floor || o.trip || o.down || (!this.poise && o.heavy && (this.heavyDowns || o.dmg >= 3)) || (!this.poise && this.recent >= this.downAt))) {   // (18 Dec, the user: only the third kick of Kai's combo knocks a standing man down)
      this.setState('down');
      this.fallDown(wasDown);
      this.recent = 0;
      if (!wasDown && this.g.banter) this.g.banter.say(this, 'knockedDown');   // plan 11
    } else {
      this.setState('hit');
      this.c.setProcedural(null, 0, 0.06);
      this.c.play(o.big ? 'hitHeavy' : 'hitLight', { fade: o.soft ? 0.06 : 0.03 });
    }
    if (o.stun && this.alive && !['ko', 'down', 'gone'].includes(this.state)) this.stagger(o.stun);   // plan 06: the bottle stuns
    return true;
  }

  // enemies pillar (POISE): is he in a wind-up he has committed to? (Leung has his own moves)
  windingUp() { return this.state === 'attack' && !this.struck; }
  // three hits in a row on a boss: guard up for a moment (flashing), then a shove
  breakout() {
    if (this.g.token === this) this.g.token = null;
    this.setState('breakout');
    this.shoved = false;
    this.recent = 0; this.recentT = 0;
    this.b.vx = this.b.vz = 0;
    this.c.setProcedural(null, 0, 0.06);
    this.c.play('guard', { fade: 0.05 });
    this.g.audio.play('block');
    this.g.hud.popup('!', '#ff5a3a', this.b);
    this.breakoutLog = (this.breakoutLog || 0) + 1;
  }
  updateBreakout(dt, player) {
    const b = this.b, pb = player.b, g = this.g;
    this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(pb.x - b.x, pb.z - b.z)), -8 * dt, 8 * dt);
    if (!this.shoved) this.c.flash = Math.max(this.c.flash || 0, Math.floor(this.t * 20) % 2 === 0 ? 0.045 : 0);
    if (!this.shoved && this.t >= POISE.wind) {
      this.shoved = true;
      const m = this.c.moves.thugPunch;
      if (m) this.c.play('thugPunch', { fade: 0.04, from: Math.max(0, m.strikes[0].t - 0.08) });
      g.fx.dust(b.x + Math.sin(this.yaw) * 0.6, b.y + 0.05, b.z + Math.cos(this.yaw) * 0.6, 6);
      const d = Math.hypot(pb.x - b.x, pb.z - b.z);
      if (d < POISE.reach * this.scale && Math.abs(pb.y - b.y) < 1.2) {
        const r = player.takeHit(b.x, b.z, POISE.dmg, true, this);
        if (r === true) g.onPlayerHurt(this);
      } else g.audio.play('swing');
    }
    if (this.t >= POISE.wind + POISE.after) this.afterBreakout();
  }
  afterBreakout() { this.setState('recover'); }
  // Combat pillar: as the wind-up starts, a red glint at the fist and a short sound (the tell), and a step-in
  // aimed at where Kai stands now, so the fist arrives COMBAT.thugReach from that spot on the strike frame.
  // It doesn't home in: a step back or aside during the wind-up still dodges it. Dummies don't step.
  aimPunch(player, m, s) {
    const b = this.b, dx = player.b.x - b.x, dz = player.b.z - b.z, d = Math.hypot(dx, dz) || 1;
    const rate = this.c.actions?.[this.c.current]?.timeScale || m.rate || 1;
    const left = Math.max(0.12, (s.t - this.c.time) / rate);
    const v = this.isDummy ? 0 : THREE.MathUtils.clamp((d - COMBAT.thugReach * this.scale) / left, 0, COMBAT.thugLunge);
    this.aim = { vx: dx / d * v, vz: dz / d * v };
    this.tellAt = this.g.time;
    this.c.boneWorld(s.effector, _p);
    if (this.g.fx.tell) this.g.fx.tell(_p.x, _p.y, _p.z);
    this.g.audio.play('tell');
  }

  // Move with a ground check ahead so nobody walks off a roof.
  walk(dt, vx, vz) {
    const b = this.b, cols = this.g.level.colliders;
    const ax = b.x + vx * 0.35, az = b.z + vz * 0.35;
    // platforms don't count as ground ahead, so thugs never step onto a moving platform
    const ahead = groundBelow(ax, b.y + 0.4, az, cols, 0.1, 'platform');
    if (ahead < b.y - 0.45) {
      // knocked back over an edge: allowed only where it means a ring-out (or water)
      const knocked = ['hit', 'down', 'ko', 'stagger', 'launched', 'thrown'].includes(this.state);
      if (!(knocked && this.g.dyn && this.g.dyn.isRingOut(ax, az))) {
        // plan 02: a fast slide (the wall-run kick) looks only 0.7 m ahead, so it carries him up to
        // the edge instead of stopping him dead 0.35 s early; walking speeds look exactly as before
        const sp = Math.hypot(vx, vz), k = Math.min(0.35, 0.7 / Math.max(sp, 0.01));
        if (k >= 0.35 || groundBelow(b.x + vx * k, b.y + 0.4, b.z + vz * k, cols, 0.1, 'platform') < b.y - 0.45) { vx = 0; vz = 0; }
      }
    }
    b.vx = vx; b.vz = vz;
    // plan 04: a dust trail while a knocked-back enemy slides
    if (['hit', 'down', 'stagger'].includes(this.state) && Math.hypot(vx, vz) > 2 && (this.dustT = (this.dustT || 0) - dt) <= 0) { this.dustT = 0.06; this.g.fx.dust(b.x, b.y + 0.05, b.z, 1); }
    b.vy -= 30 * dt;
    const vy0 = b.vy;
    moveBody(b, dt, cols, { stepUp: 0.36 });
    // plan 12: knocked onto a bouncer, he bounces once (for a laugh) and lands knocked down
    if (b.grounded && b.ground && b.ground.bounce && vy0 < -3 && !this.bouncedOnce && ['hit', 'down', 'ko', 'stagger', 'launched'].includes(this.state)) {
      this.bouncedOnce = true;
      b.vy = BOUNCE.thugUp; b.grounded = false;
      if (this.state !== 'ko') { this.setState('down'); if (this.fallDown) this.fallDown(false); }
      if (b.ground.bouncer && this.g.bouncers) this.g.bouncers.log.thugBounces = (this.g.bouncers.log.thugBounces || 0) + 1;
      b.ground.wobble = 1;
      this.g.audio.play('bounce');
    }
    if (['patrol', 'approach', 'circle'].includes(this.state)) this.bouncedOnce = false;
  }

  update(dt, player) {
    const b = this.b;
    this.t += dt;
    this.recentT -= dt;
    if (this.recentT <= 0) this.recent = 0;
    if (this.state === 'gone') return;
    // enemies pillar: free a turn held by someone who's no longer fighting (gone, down, back on patrol): it stalled every fight it happened in
    const tk = this.g.token;
    if (tk && (!tk.alive || ['ko', 'gone', 'patrol', 'down', 'getup'].includes(tk.state) || tk.hidden)) this.g.token = null;
    if (this.g.token) { this.g.tokenSeen = this.g.time; this.g.tokenGap = null; }   // (enemies pillar: the breather between turns counts from here)
    if (this.state === 'entering') {   // plan 10: arriving (entrances.js moves him)
      this.g.entrances.step(this, dt);
      if (this.state === 'entering' || this.entered) { this.c.root.position.set(b.x, b.y, b.z); this.c.root.rotation.y = this.yaw; }
      if (this.state === 'entering') return;
    }
    if (this.dodgeCool > 0) this.dodgeCool -= dt;
    if (this.dodgeT > 0 && UPRIGHT.includes(this.state)) { this.updateDodge(dt); return; }   // (16 Dec)
    if (this.jabT > 0 && !UPRIGHT.includes(this.state)) this.jabT = 0;   // (hit during it: no jab later)
    if (this.jabT > 0) { this.updateJab(dt, player); return; }   // (17 Dec)
    if (this.state === 'thrown') { this.updateThrown(dt); return; }   // plan 08
    if (this.state === 'launched') { this.updateLaunched(dt); return; }   // plan 07
    const pb = player.b;
    const dx = pb.x - b.x, dz = pb.z - b.z, dy = pb.y - b.y;
    const dist = Math.hypot(dx, dz);
    const sameLevel = Math.abs(dy) < 1.4;
    const playerBusy = ['climbUp', 'ladderTop', 'hang', 'ladder', 'swing', 'zip'].includes(player.state);   // plans 13/14: swinging or on a zip line too
    let mvx = 0, mvz = 0, sp = 0;

    switch (this.state) {
      case 'patrol': {
        const [a, c] = this.def.patrol;
        const pos = this.def.axis === 'x' ? b.x : b.z;
        if (pos > c) this.dir = -1;
        if (pos < a) this.dir = 1;
        sp = 1.05;
        if (this.def.axis === 'x') mvx = this.dir * sp; else mvz = this.dir * sp;
        // plan 12: a car alarm: he walks over to have a look
        if (this.lure && (this.lure.t -= dt) > 0) {
          const lx = this.lure.x - b.x, lz = this.lure.z - b.z, ld = Math.hypot(lx, lz);
          if (ld > 1.8) { mvx = lx / ld * 1.6; mvz = lz / ld * 1.6; } else { mvx = mvz = 0; }
        } else this.lure = null;
        // enemies pillar: a boss told to wait (the Iron Vest behind the Twin Suits) stands on his mark, arms
        // folded, facing Kai, until he's released (or hit); then he steps in
        if (this.holdBack) {
          if (this.holdBack()) { mvx = mvz = 0; this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -3 * dt, 3 * dt); this.c.play('idle', { fade: 0.25, restart: false }); break; }
          this.holdBack = null;
          if (!this.holdQuiet) { this.g.hud.popup(`${this.name} STEPS IN!`, '#ff5a3a'); this.g.audio.play('taunt'); }
          this.holdQuiet = false;
        }
        this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(mvx, mvz)), -3 * dt, 3 * dt);
        this.c.play('idle', { fade: 0.25, restart: false });
        // step 0: never more than 3 fighting at once (the extra thugs made the cap real)
        if (dist < COMBAT.engageRange && sameLevel && !playerBusy && !(this.g.engagedCount && this.g.engagedCount() >= (this.g.maxFighting || 3))) {
          this.setState('approach');
          if (!this.spotted) { this.spotted = true; if (this.g.banter) this.g.banter.say(this, 'spotted'); }   // plan 11
          this.g.hud.popup('!', '#ff5a3a', b);
          this.c.play('guard', { fade: 0.2 });
        }
        break;
      }
      case 'approach':
      case 'circle': {
        this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -6 * dt, 6 * dt);
        this.c.play('guard', { fade: 0.2, restart: false });
        if (!sameLevel || dist > (this.leash ?? COMBAT.engageRange * 1.6)) { this.setState('patrol'); break; }   // (enemies pillar: a kind may have a longer leash)
        const nx = dx / (dist || 1), nz = dz / (dist || 1);
        // enemies pillar (GROUP): while another thug has the attack turn, the rest hold a wider ring and wait
        const tok = this.g.token, waiting = !this.preferRange && !this.boss && tok && tok !== this && tok.alive;
        const range = this.preferRange ? this.preferRange() : (waiting ? GROUP.wait : COMBAT.attackRange) * this.scale;   // plan 09: some kinds keep their distance
        if (dist > range + 0.25) { mvx = nx * this.walkSpeed; mvz = nz * this.walkSpeed; this.state = 'approach'; }
        else if (dist < range - 0.45) { mvx = -nx * 0.9; mvz = -nz * 0.9; }
        else {
          this.state = 'circle';
          // each circles on his own rhythm (they used to all turn on the same clock)
          if ((this.sideT = (this.sideT ?? 0) - dt) <= 0) { this.sideT = GROUP.sideMin + this.rng() * GROUP.sideRand; this.side = this.rng() < 0.5 ? 1 : -1; }
          const side = this.side || 1;
          mvx = -nz * side * 0.55; mvz = nx * side * 0.55;
        }
        // a kind can choose where to circle (enemies pillar: the Twin Suits' pincer)
        if (this.steer) { const v = this.steer(dist, dx, dz); if (v) { mvx = v.x; mvz = v.z; } }
        // ... and spread round Kai instead of bunching on one side: a push away from any other fighter close by
        if (!this.boss) for (const o of this.g.thugs) {
          if (o === this || !o.alive || o.hidden || !o.engaged || Math.abs(o.b.y - b.y) > 1.2) continue;
          const ox = b.x - o.b.x, oz = b.z - o.b.z, od = Math.hypot(ox, oz);
          if (od < GROUP.space && od > 0.01) { const k = (GROUP.space - od) / GROUP.space * GROUP.push; mvx += ox / od * k; mvz += oz / od * k; }
        }
        this.cool -= dt;
        this.inRange = dist < range + 0.35 ? (this.inRange || 0) + dt : 0;
        // a short breather between one thug's turn and the next (the turn used to pass on at once)
        if (this.g.tokenGap == null) this.g.tokenGap = GROUP.gap + this.rng() * GROUP.gapRand;   // (a little uneven, so it doesn't tick like a clock)
        const breather = tok === this || this.g.time - (this.g.tokenSeen ?? -9) >= this.g.tokenGap;
        // (merged: the enemies pillar's breather between turns, and the combat pillar's occasional swing at Kai's back)
        const flank = !!(this.g.mayFlank && this.g.mayFlank(this));
        if (this.cool <= 0 && this.inRange > 0.5 && !playerBusy && (((!tok || tok === this) && breather) || flank)) {
          if (this.beginAttack) { if (this.beginAttack(player, dist)) this.g.token = this; }   // plan 09: a kind's own attack
          else if (this.c.moves.thugPunch) {
            this.g.token = this;
            this.setState('attack');
            this.struck = false;
            this.c.setProcedural(null, 0, 0.08);
            this.c.play('thugPunch', this.punchRate === 1 ? { fade: 0.08 } : { fade: 0.08, rate: this.c.moves.thugPunch.rate * this.punchRate });
          }
        }
        sp = Math.hypot(mvx, mvz);
        break;
      }
      case 'attack': {
        const m = this.c.moves.thugPunch;
        if (this.t < 0.25) this.yaw += THREE.MathUtils.clamp(angDiff(this.yaw, Math.atan2(dx, dz)), -5 * dt, 5 * dt);
        const s = m.strikes[0];
        const t = this.c.time;
        // (merged: both pillars made the punch step in. The combat pillar's step is aimed once at where Kai stood,
        // with a red glint and a tick as the tell, so a late step aside still dodges; the enemies pillar's flash stays too.)
        if (!this.aim) this.aimPunch(player, m, s);
        if (!this.struck && t < s.t - 0.03 && sameLevel) { mvx = this.aim.vx; mvz = this.aim.vz; }
        if (this.t < STEP_IN.flash) this.c.flash = Math.max(this.c.flash || 0, Math.floor(this.t * 14) % 2 === 0 ? 0.03 : 0);
        if (!this.struck && t >= s.t - 0.03) {
          this.struck = true;
          this.c.boneWorld(s.effector, _p);
          const cx = pb.x, cy = pb.y + 1.15, cz = pb.z;
          const d = Math.hypot(_p.x - cx, (_p.y - cy) * 0.6, _p.z - cz);
          const r = d < 0.85 * this.scale ? player.takeHit(b.x, b.z, this.punchDmg, this.scale > 1.05, this) : false;
          if (r === true) this.g.onPlayerHurt(this);
          else if (!r) this.g.audio.play('swing');
        }
        if (t >= m.clip.duration - 0.25) { this.setState('recover'); }
        break;
      }
      case 'breakout': this.updateBreakout(dt, player); break;   // enemies pillar (POISE)
      case 'recover': {
        this.c.play('guard', { fade: 0.25, restart: false });
        if (this.t > 0.45) {
          if (this.g.token === this) this.g.token = null;
          this.cool = 1.1 + Math.random() * 1.1;
          this.setState('circle');
        }
        break;
      }
      case 'hit': {
        b.vx *= Math.max(0, 1 - dt * 6); b.vz *= Math.max(0, 1 - dt * 6);
        mvx = b.vx; mvz = b.vz;
        // enemies pillar (POISE): a boss's flinch is short and his next attack keeps counting down through it,
        // so steady jabs no longer hold him off forever (his wind-up then goes on through them)
        if (this.poise) this.cool -= dt;
        if (this.t > (this.poise ? POISE.flinch : 0.55)) { this.setState('circle'); this.c.play('guard', { fade: 0.2 }); if (!this.poise) this.cool = Math.max(this.cool, 0.6); }
        break;
      }
      case 'stagger': {
        b.vx *= Math.max(0, 1 - dt * 5); b.vz *= Math.max(0, 1 - dt * 5);
        mvx = b.vx; mvz = b.vz;
        if (this.t > this.staggerT) { this.vulnerable = false; this.setState('circle'); this.c.play('guard', { fade: 0.2 }); this.cool = Math.max(this.cool, 0.5); }
        break;
      }
      case 'down':
      case 'ko': {
        if (!this.ringOut) { b.vx *= Math.max(0, 1 - dt * 4); b.vz *= Math.max(0, 1 - dt * 4); }
        mvx = b.vx; mvz = b.vz;
        if (this.t > 0.2 && !this.c.moves.knockdown) this.c.setProcedural(null, 1, 0.32);
        if (this.state === 'down' && this.t > 1.7) {
          this.setState('getup');
          this.c.setProcedural(null, 0, 0.75);
          this.c.play(this.c.moves.getUp ? 'getUp' : 'guard', { fade: 0.4 });
        }
        if (this.state === 'ko' && this.ringOut) {
          // rung out: keeps flying (no drag) and is gone a moment later
          if (this.t > 0.9) { this.c.root.visible = false; this.alive = false; this.setState('gone'); }
        } else if (this.state === 'ko') {
          if (this.t > 2.3) this.c.root.visible = Math.floor(this.t * 12) % 2 === 0;
          if (this.t > 3.3) { this.c.root.visible = false; this.alive = false; this.setState('gone'); }
        }
        break;
      }
      case 'getup': {
        if (this.t > 0.8) { this.setState('circle'); this.launchedOnce = false; this.c.setProcedural((S) => shuffleLegs(S, this.gait), 0, 0.2); }   // (plan 07: stood up, can be launched again)
        break;
      }
      default: break;
    }

    this.walk(dt, mvx, mvz);
    // shuffle legs while moving in patrol / guard
    const moving = ['patrol', 'approach', 'circle'].includes(this.state);
    if (moving) {
      const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw);
      const lx = mvx * cs - mvz * sn, lz = mvx * sn + mvz * cs;
      const s = Math.hypot(lx, lz);
      this.gait.speed += (s - this.gait.speed) * Math.min(1, dt * 8);
      if (s > 0.05) { this.gait.dirX = lx / s; this.gait.dirZ = lz / s; }
      // (18 Dec) mostly sideways: the strafe clips' legs, in step with the ground they cover
      const sd = this.gait, wantSide = Math.abs(sd.dirX) > 0.65 && s > 0.2 && sd.strafe ? 1 : 0;
      sd.side = (sd.side || 0) + (wantSide - (sd.side || 0)) * Math.min(1, dt * 7); if (wantSide) sd.left = sd.dirX > 0;
      if (sd.strafe) { const k = sd.strafe[sd.left ? 'L' : 'R']; const q = sd.speed / k.speed, r = THREE.MathUtils.clamp(Math.sqrt(q), 0.4, 1.4); sd.amp = THREE.MathUtils.clamp(q / r, 0.15, 1); sd.strideT = ((sd.strideT || 0) + dt * r / k.dur) % 1; }   // (the clips jog at 3 m/s: slower means shorter and slower steps, so the planted foot stays put)
      this.gait.phase = (this.gait.phase + dt * (0.8 + this.gait.speed * 0.95)) % 1;
      this.c.setProcedural((S) => shuffleLegs(S, this.gait), this.gait.speed > 0.08 ? 1 : 0, 0.2);
    }
    this.c.root.position.set(b.x, b.y, b.z);
    this.c.root.rotation.y = this.yaw;
    void sp;
  }
}
