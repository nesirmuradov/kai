// Plan 09: five new kinds of gang member, each asking for a different answer. They're Thug subclasses:
// the base class still does noticing, patrol, getting hit, knockdowns, knock-outs and the turn rules;
// each kind adds its own attack (with a warning) and its own weakness.
//   thrower - perched 2.5-4 m up, throws a bottle every 2.2 s (a shadow marks the spot 0.6 s ahead);
//             climb up, knock his perch, or parry the bottle back. No melee; panics when Kai is close.
//   batter  - winds up 0.6 s, charges 6 m in a line for 15. Slide or step aside: he runs on, and a wall
//             or a big breakable stuns him 1.5 s. Drops his bat (a prop) when knocked out.
//   grabber - big and slow; reaches 0.5 s, then a bear hug for up to 2 s (others get a free hit).
//             Tap guard three times to break free (he's stunned 1 s); he flinches from kicks.
//   acrobat - fast; after two hits in a row he flips back out of reach (open 0.3 s as he lands).
//             A jumping kick (0.45 s warning, 12) that can be parried. Hops over slides.
//   chef    - his wok blocks every hit from the front ("CLANG!"). His swing (0.55 s warning, 14) leaves
//             him open 0.7 s. Hit him then, from behind, with the wall-run kick, or parry the swing.
import { THREE } from '../setup.js';
import { Thug, GUARD_BREAK } from './thug.js';

const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const toward = (t, x, z) => Math.atan2(x - t.b.x, z - t.b.z);
const BLOCK_STATES = ['ladder', 'ladderTop', 'hang', 'climbUp', 'wallRun', 'moment', 'grabbed'];

export const KIND = {
  thrower: { every: 2.2, range: 14, panic: 2, back: 1.6 },
  batter: { wind: 0.6, speed: 8, dist: 6, damage: 15, stun: 1.5, min: 2.4, max: 6.5 },
  grabber: { reach: 0.5, hold: 2.0, squeeze: 10, taps: 3, stun: 1.0, again: 3, range: 1.15 },
  acrobat: { wind: 0.45, leap: 2.6, damage: 12, flipDist: 3, flipTime: 0.6, open: 0.3 },
  chef: { wind: 0.55, damage: 14, open: 0.7, reach: 1.35 },
};

// shared bits: move with the base class's edge-safe walk, then place the body
function finish(t, dt, vx, vz) {
  t.walk(dt, vx, vz);
  t.c.root.position.set(t.b.x, t.b.y, t.b.z);
  t.c.root.rotation.y = t.yaw;
}
function face(t, x, z, dt, rate = 6) { t.yaw += THREE.MathUtils.clamp(angDiff(t.yaw, toward(t, x, z)), -rate * dt, rate * dt); }
function windFlash(t) { t.c.flash = Math.max(t.c.flash || 0, Math.floor(t.t * 12) % 2 === 0 ? 0.03 : 0); }
function releaseToken(t) { if (t.g.token === t) t.g.token = null; }

// ---------- the bottle thrower ----------
export class Thrower extends Thug {
  constructor(g, c, def) { super(g, c, { hp: 2, ...def }); this.name = 'THROWER'; this.throwT = 1.0 + Math.random(); this.ranged = true; }
  preferRange() { return 99; }
  update(dt, p) {
    // from his perch he notices Kai below too (the base patrol only looks on its own level)
    if (this.state === 'patrol' && Math.hypot(p.b.x - this.b.x, p.b.z - this.b.z) < KIND.thrower.range && !(this.g.engagedCount && this.g.engagedCount() >= (this.g.maxFighting || 3))) {
      this.setState('circle');
      this.g.hud.popup('!', '#ff5a3a');
    }
    if (!['approach', 'circle', 'panic'].includes(this.state)) return super.update(dt, p);
    this.t += dt;
    const b = this.b, pb = p.b, dist = Math.hypot(pb.x - b.x, pb.z - b.z), same = Math.abs(pb.y - b.y) < 1.2;
    face(this, pb.x, pb.z, dt);
    this.c.play('guard', { fade: 0.2, restart: false });
    let vx = 0, vz = 0;
    if (same && dist < KIND.thrower.panic) {
      // too close on his level: he backs away, no throwing
      this.state = 'panic';
      vx = -(pb.x - b.x) / (dist || 1) * KIND.thrower.back; vz = -(pb.z - b.z) / (dist || 1) * KIND.thrower.back;
    } else {
      this.state = 'circle';
      if (dist > KIND.thrower.range * 1.6) { this.setState('patrol'); return finish(this, dt, 0, 0); }
      this.throwT -= dt;
      const P = this.g.projectiles;
      if (this.throwT <= 0 && dist < KIND.thrower.range && P && P.canThrow() && !['ladder', 'hang', 'climbUp'].includes(p.state)) {
        this.throwT = KIND.thrower.every;
        this.c.play('thugPunch', { fade: 0.06, rate: 1.4 });
        const lead = 0.35;
        const to = new THREE.Vector3(pb.x + pb.vx * lead, pb.y, pb.z + pb.vz * lead);
        P.throwBottle(this, new THREE.Vector3(b.x, b.y + 1.7, b.z), to);
      }
    }
    finish(this, dt, vx, vz);
  }
}

// ---------- the batter ----------
export class Batter extends Thug {
  constructor(g, c, def) { super(g, c, { hp: 4, walk: 2.2, ...def }); this.name = 'BATTER'; }
  preferRange() { return 4.2; }
  beginAttack(p, dist) {
    if (dist < KIND.batter.min || dist > KIND.batter.max || Math.abs(p.b.y - this.b.y) > 0.6) return false;
    this.setState('windup');
    this.c.play('guard', { fade: 0.08 });
    return true;
  }
  update(dt, p) {
    const s = this.state;
    if (s !== 'windup' && s !== 'charge' && s !== 'stunned') return super.update(dt, p);
    this.t += dt;
    const b = this.b, pb = p.b;
    if (s === 'windup') {
      face(this, pb.x, pb.z, dt, 8);
      windFlash(this);
      if (this.t >= KIND.batter.wind) {
        this.setState('charge');
        this.dir = { x: Math.sin(this.yaw), z: Math.cos(this.yaw) };
        this.ran = 0; this.struckKai = false;
        this.c.play(this.c.moves.run ? 'run' : 'guard', { fade: 0.06 });
        this.g.audio.play('swing');
      }
      return finish(this, dt, 0, 0);
    }
    if (s === 'charge') {
      const v = KIND.batter.speed, vx = this.dir.x * v, vz = this.dir.z * v;
      const x0 = b.x, z0 = b.z;
      finish(this, dt, vx, vz);
      this.ran += Math.hypot(b.x - x0, b.z - z0);
      // Kai in the way: 15 (unless he's sliding under it)
      if (!this.struckKai && Math.hypot(pb.x - b.x, pb.z - b.z) < 0.7 && Math.abs(pb.y - b.y) < 1 && pb.h > 1.2) {
        this.struckKai = true;
        p.invuln = Math.min(p.invuln, 0);
        if (p.takeHit(b.x, b.z, KIND.batter.damage, true, null) === true) this.g.onPlayerHurt();
      }
      // a big breakable or a wall stops him dead: stunned
      let hitWall = !!b.wall && b.wall.col.tag !== 'breakable' && Math.hypot(b.x - x0, b.z - z0) < v * dt * 0.4;
      const B = this.g.breakables;
      if (B) for (const k of B.list) if (!k.broken && k.shape.solid && B.touches(b, k, 0.12)) { B.hit(k, { full: true }); hitWall = true; break; }
      if (hitWall) { this.stun(KIND.batter.stun); this.g.audio.play('hitHeavy'); this.g.fx.spark(b.x, b.y + 1.2, b.z, 8); this.g.hud.popup('BONK!', '#ffd23f'); return; }
      if (this.ran >= KIND.batter.dist) { releaseToken(this); this.setState('recover'); this.cool = 1.4; }
      return;
    }
    // stunned: open for a big hit
    windFlash(this);
    if (this.t >= this.stunT) { this.vulnerable = false; this.setState('circle'); this.cool = 1.2; }
    finish(this, dt, 0, 0);
  }
  stun(sec) { releaseToken(this); this.setState('stunned'); this.stunT = sec; this.vulnerable = true; this.c.play('hitLight', { fade: 0.05, rate: 0.5 }); }
  takeHit(a, o) {
    const r = super.takeHit(a, o);
    if (r === true && this.hp <= 0 && this.g.props && !this.batDropped) { this.batDropped = true; this.g.props.spawn('bat', this.b.x + 0.4, Math.max(this.b.y, 0), this.b.z); }
    return r;
  }
}

// ---------- the grabber ----------
export class Grabber extends Thug {
  constructor(g, c, def) { super(g, c, { scale: 1.22, walk: 1.3, hp: 7, weight: 3.5, heavyDowns: false, downAt: 6, ...def }); this.name = 'GRABBER'; this.lastGrab = -9; this.noThrow = true; this.noLaunch = true; }   // (plans 07/08: never thrown or launched)
  preferRange() { return 1.15; }   // he stays close (the usual circling distance would leave him out of reach)
  beginAttack(p, dist) {
    if (this.g.time - this.lastGrab < KIND.grabber.again) return false;
    this.setState('reach');
    this.c.play('guard', { fade: 0.08 });
    return true;
  }
  update(dt, p) {
    const s = this.state;
    if (s !== 'reach' && s !== 'grab' && s !== 'stunned') return super.update(dt, p);
    this.t += dt;
    const b = this.b, pb = p.b;
    if (s === 'reach') {
      face(this, pb.x, pb.z, dt, 5);
      windFlash(this);
      if (this.t >= KIND.grabber.reach) {
        const d = Math.hypot(pb.x - b.x, pb.z - b.z);
        const can = d < KIND.grabber.range * this.scale && Math.abs(pb.y - b.y) < 0.6 && pb.grounded && !BLOCK_STATES.includes(p.state) && p.invuln <= 0;
        if (can) {
          this.setState('grab');
          this.lastGrab = this.g.time;
          p.grab(this);
          this.g.hud.popup('GRABBED! TAP Q!', '#ff8a3a');
          this.g.audio.play('grab');
          // the others get one free swing
          for (const o of this.g.thugs) if (o !== this && o.alive && o.engaged) o.cool = Math.min(o.cool, 0);
        } else { releaseToken(this); this.setState('recover'); this.cool = 1.2; }
      }
      return finish(this, dt, 0, 0);
    }
    if (s === 'grab') {
      // holds him in front; squeezes at the end
      if (p.state !== 'grabbed' || p.grabbedBy !== this) { releaseToken(this); this.setState('recover'); this.cool = 1.5; return finish(this, dt, 0, 0); }
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), reach = 0.75 * this.scale;
      pb.x = b.x + fx * reach; pb.z = b.z + fz * reach;
      if (this.t >= KIND.grabber.hold) {
        p.release();
        p.invuln = 0;
        if (p.takeHit(b.x, b.z, KIND.grabber.squeeze, true, null) === true) this.g.onPlayerHurt();
        releaseToken(this); this.setState('recover'); this.cool = 1.6;
      }
      return finish(this, dt, 0, 0);
    }
    windFlash(this);
    if (this.t >= this.stunT) { this.vulnerable = false; this.setState('circle'); this.cool = 1.2; }
    finish(this, dt, 0, 0);
  }
  // Kai tapped guard three times
  breakFree() {
    releaseToken(this);
    this.setState('stunned'); this.stunT = KIND.grabber.stun; this.vulnerable = true;
    this.c.play('hitLight', { fade: 0.05, rate: 0.5 });
    this.g.hud.popup('BROKE FREE!', '#ffd23f');
    this.g.audio.play('block');
  }
  takeHit(a, o) {
    // hit by anyone while holding: the grab breaks at once
    if (this.state === 'grab') { const p = this.g.player; if (p.grabbedBy === this) p.release(); }
    return super.takeHit(a, o);
  }
}

// ---------- the acrobat ----------
export class Acrobat extends Thug {
  constructor(g, c, def) { super(g, c, { walk: 2.6, hp: 3, ...def }); this.name = 'ACROBAT'; this.streak = 0; }
  beginAttack(p, dist) {
    if (dist > 3.2 || Math.abs(p.b.y - this.b.y) > 0.6) return false;
    this.setState('kickwind');
    this.c.play('guard', { fade: 0.06 });
    return true;
  }
  update(dt, p) {
    const s = this.state;
    if (!['kickwind', 'kickjump', 'flipback', 'landed', 'hop'].includes(s)) return super.update(dt, p);
    this.t += dt;
    const b = this.b, pb = p.b;
    if (s === 'kickwind') {
      face(this, pb.x, pb.z, dt, 9); windFlash(this);
      if (this.t >= KIND.acrobat.wind) {
        this.setState('kickjump'); this.struckKai = false;
        const d = Math.min(KIND.acrobat.leap, Math.hypot(pb.x - b.x, pb.z - b.z) - 0.4);
        this.jump = { x0: b.x, z0: b.z, x1: b.x + Math.sin(this.yaw) * d, z1: b.z + Math.cos(this.yaw) * d, y0: b.y };
        if (this.c.moves.airKick) this.c.play('airKick', { fade: 0.05, rate: 1.3 });
        this.g.audio.play('swing');
      }
      return finish(this, dt, 0, 0);
    }
    if (s === 'kickjump' || s === 'flipback' || s === 'hop') {
      const dur = s === 'kickjump' ? 0.45 : s === 'flipback' ? KIND.acrobat.flipTime : 0.35, j = this.jump, u = Math.min(1, this.t / dur);
      b.x = j.x0 + (j.x1 - j.x0) * u; b.z = j.z0 + (j.z1 - j.z0) * u; b.y = j.y0 + Math.sin(u * Math.PI) * (s === 'hop' ? 0.9 : 1.1);
      b.vx = b.vy = b.vz = 0;
      this.c.root.position.set(b.x, b.y, b.z); this.c.root.rotation.y = this.yaw;
      if (s === 'kickjump' && !this.struckKai && u > 0.55 && Math.hypot(pb.x - b.x, pb.z - b.z) < 0.9 && Math.abs(pb.y - j.y0) < 1) {
        this.struckKai = true;
        const r = p.takeHit(b.x, b.z, KIND.acrobat.damage, true, this);
        if (r === true) this.g.onPlayerHurt();
      }
      if (u >= 1) {
        b.y = j.y0;
        if (s === 'flipback') { this.setState('landed'); this.vulnerable = true; }
        else { releaseToken(this); this.setState('recover'); this.cool = 1.3; }
      }
      return;
    }
    // landed from a flip: open for a moment
    if (this.t >= KIND.acrobat.open) { this.vulnerable = false; this.setState('circle'); this.cool = 0.8; }
    finish(this, dt, 0, 0);
  }
  takeHit(a, o) {
    if (['kickjump', 'flipback', 'hop'].includes(this.state)) return false;
    if (o.trip && this.alive && !this.down) {
      // a slide: he hops over it
      this.setState('hop');
      this.jump = { x0: this.b.x, z0: this.b.z, x1: this.b.x, z1: this.b.z, y0: this.b.y };
      return false;
    }
    const r = super.takeHit(a, o);
    if (r === true && this.alive && this.hp > 0 && !this.down) {
      this.streak = this.recent;
      if (this.recent >= 2) {
        // two in a row: a back flip out of reach
        releaseToken(this);
        const d = KIND.acrobat.flipDist, ax = this.b.x - a.b.x, az = this.b.z - a.b.z, l = Math.hypot(ax, az) || 1;
        this.setState('flipback');
        this.recent = 0;
        this.jump = { x0: this.b.x, z0: this.b.z, x1: this.b.x + ax / l * d, z1: this.b.z + az / l * d, y0: this.b.y };
        // never flip off an edge (unless it's a ring-out)
        const gy = this.g.level.colliders && this.groundAhead(this.jump.x1, this.jump.z1);
        if (!gy) { this.jump.x1 = this.b.x; this.jump.z1 = this.b.z; }
        if (this.c.moves.flip) this.c.play('flip', { fade: 0.05, rate: 1.6 });
      }
    }
    return r;
  }
  groundAhead(x, z) {
    let best = -Infinity;
    for (const c of this.g.level.colliders) { if (!c.active || c.tag === 'platform') continue; if (x > c.minX && x < c.maxX && z > c.minZ && z < c.maxZ && c.maxY <= this.b.y + 0.4 && c.maxY > best) best = c.maxY; }
    return best > this.b.y - 0.45;
  }
}

// ---------- the wok chef ----------
export class Chef extends Thug {
  constructor(g, c, def) { super(g, c, { hp: 5, ...def }); this.name = 'WOK CHEF'; this.blockWord = 'CLANG!'; this.frontGuard = true; }   // (plan 07: not launched from the front)
  beginAttack(p, dist) {
    if (dist > KIND.chef.reach + 0.3) return false;
    this.setState('swingwind');
    this.c.play('guard', { fade: 0.06 });
    return true;
  }
  update(dt, p) {
    const s = this.state;
    if (s !== 'swingwind' && s !== 'open') return super.update(dt, p);
    this.t += dt;
    const b = this.b, pb = p.b;
    if (s === 'swingwind') {
      face(this, pb.x, pb.z, dt, 6); windFlash(this);
      if (this.t >= KIND.chef.wind) {
        if (this.c.moves.thugPunch) this.c.play('thugPunch', { fade: 0.05, from: this.c.moves.thugPunch.strikes?.[0]?.t ? Math.max(0, this.c.moves.thugPunch.strikes[0].t - 0.1) : 0 });
        const d = Math.hypot(pb.x - b.x, pb.z - b.z), a = Math.abs(angDiff(this.yaw, toward(this, pb.x, pb.z)));
        if (d < KIND.chef.reach + 0.2 && a < 1.1 && Math.abs(pb.y - b.y) < 1) {
          const r = p.takeHit(b.x, b.z, KIND.chef.damage, true, this);
          if (r === true) this.g.onPlayerHurt();
        } else this.g.audio.play('swing');
        releaseToken(this);
        if (this.state === 'swingwind') { this.setState('open'); this.c.play('hitLight', { fade: 0.1, rate: 0.4 }); }
      }
      return finish(this, dt, 0, 0);
    }
    if (this.t >= KIND.chef.open) { this.setState('circle'); this.cool = 1.0; }
    finish(this, dt, 0, 0);
  }
  takeHit(a, o) {
    // the wok blocks every hit from the front, unless he's open, staggered or down, or it's the wall-run kick
    const front = Math.abs(angDiff(this.yaw, Math.atan2(a.b.x - this.b.x, a.b.z - this.b.z))) < 1.25;
    if (front && this.alive && !o.wallKick && !['open', 'stagger', 'down', 'ko', 'getup', 'hit'].includes(this.state)) {
      this.c.flash = 0.04;
      this.recentT = 0.3;
      // build step 30: three blocks in a row knock the wok aside (he's open, as after his swing)
      if (this.noteBlock(a, 'THE WOK BLOCKS: GET BEHIND HIM, OR KEEP HITTING TO KNOCK IT ASIDE')) { this.stagger(GUARD_BREAK.open); }
      return 'blocked';
    }
    return super.takeHit(a, o);
  }
}

// which class a style spawns as (main.js: game.spawnThug)
export const KIND_CLASSES = { thugThrower: Thrower, thugBatter: Batter, thugGrabber: Grabber, thugAcrobat: Acrobat, thugChef: Chef };
