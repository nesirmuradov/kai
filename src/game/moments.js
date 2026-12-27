// Scripted moments (plan 15's tool; the reveal, the slow-mo finish, the scaffold, the sign swing,
// the car chase and the train use it too).
//
// A moment moves Kai along a set path with timed moves, an optional camera shot, a time-scale
// curve, sounds and things to break. While it plays:
// - Kai can't be hurt, and thugs within 10 m wait where they are.
// - The camera shot is used only if its line of sight is clear (else the normal camera stays),
//   and no cut lasts under 0.6 s.
// - When it ends, Kai keeps the path's last speed and facing, so holding the same direction keeps
//   him running (or falling, if he ends in the air).
//
// script = {
//   id, duration,
//   path:  [{ t, x, y, z }, ...]                 positions over time (smooth curve through them)
//   anim:  [{ t, move, rate?, from? }, ...]      moves to play (moves.js names: jumpAir, flip, slide, roll ...)
//   cam:   [{ t, pos: [x,y,z], look: [x,y,z], fov? }, ...]   shots; none = the normal camera
//   slow:  [[t, scale], ...]                     time scale over the moment (1 = normal)
//   sounds:[[t, name], ...]
//   breaks:[[t, smashable], ...]                 breakables (plan 03) smashed on cue
//   end:   { vx, vz } (optional; otherwise the path's last direction at the end speed)
//   endSpeed (optional, m/s, default 5)
//   onStart(g), tick(t, dt, g), onEnd(g)   (optional, plan 15: a spot's own moving parts)
// }
//
// SpotTrigger (plan 15's spots use it; built here so the tool can be tested): a run-up lane and a
// launch strip. Press Jump in the strip at 4 m/s or more: a good moment. Within 0.6 m of the strip:
// the moment still plays, but ends in a stumble (-10 health, no bonus). No press: nothing happens.
import { THREE } from '../setup.js';

export const MOMENT = { minCut: 0.6, holdRange: 10, endSpeed: 5, spotSpeed: 4, spotSlack: 0.6, badDamage: 10 };

const lerp = (a, b, u) => a + (b - a) * u;
// Catmull-Rom through the path points (times needn't be even)
function samplePath(path, t, out) {
  if (t <= path[0].t) { out.x = path[0].x; out.y = path[0].y; out.z = path[0].z; return out; }
  const last = path[path.length - 1];
  if (t >= last.t) { out.x = last.x; out.y = last.y; out.z = last.z; return out; }
  let i = 0;
  while (i < path.length - 2 && path[i + 1].t < t) i++;
  const p0 = path[Math.max(0, i - 1)], p1 = path[i], p2 = path[i + 1], p3 = path[Math.min(path.length - 1, i + 2)];
  const u = (t - p1.t) / Math.max(1e-6, p2.t - p1.t), u2 = u * u, u3 = u2 * u;
  for (const k of ['x', 'y', 'z']) {
    out[k] = 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * u3);
  }
  return out;
}
function sampleKeys(keys, t, def = 1) {
  if (!keys || !keys.length) return def;
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [t0, v0] = keys[i], [t1, v1] = keys[i + 1];
    if (t <= t1) return lerp(v0, v1, (t - t0) / Math.max(1e-6, t1 - t0));
  }
  return keys[keys.length - 1][1];
}

// segment a-b against the solid boxes: true if nothing is in the way
export function clearLine(a, b, colliders, pad = 0.05) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  for (const c of colliders) {
    if (!c.active) continue;
    let t0 = 0, t1 = 1, hit = true;
    for (const [o, d, mn, mx] of [[a[0], dx, c.minX + pad, c.maxX - pad], [a[1], dy, c.minY + pad, c.maxY - pad], [a[2], dz, c.minZ + pad, c.maxZ - pad]]) {
      if (Math.abs(d) < 1e-9) { if (o < mn || o > mx) { hit = false; break; } continue; }
      let ta = (mn - o) / d, tb = (mx - o) / d;
      if (ta > tb) [ta, tb] = [tb, ta];
      t0 = Math.max(t0, ta); t1 = Math.min(t1, tb);
      if (t0 > t1) { hit = false; break; }
    }
    if (hit) return false;
  }
  return true;
}

export class Moments {
  constructor(game) {
    this.g = game;
    this.cur = null;
    this.played = 0;
    this.log = [];        // the last few moments, for the checks: { id, bad, fellBack, shots }
  }
  get active() { return !!this.cur; }

  // Kai's camera shots, cleaned: each kept only if its line is clear; each lasts at least 0.6 s
  planShots(script) {
    const out = [];
    let fellBack = false;
    const cols = this.g.level.colliders;
    for (const s of script.cam || []) {
      if (!clearLine(s.pos, s.look, cols)) { fellBack = true; continue; }
      out.push({ ...s });
    }
    // a cut shorter than 0.6 s merges into the shot before it
    for (let i = out.length - 1; i > 0; i--) if (out[i].t - out[i - 1].t < MOMENT.minCut) out.splice(i, 1);
    // the last shot must also last 0.6 s before the end, else it is dropped
    if (out.length && script.duration - out[out.length - 1].t < MOMENT.minCut) out.pop();
    return { shots: out, fellBack };
  }

  play(script, o = {}) {
    const g = this.g, p = g.player;
    if (this.cur || !script.path || script.path.length < 2) return null;
    const { shots, fellBack } = this.planShots(script);
    this.cur = { s: script, t: 0, o, shots, fellBack, ai: 0, si: 0, bi: 0, prev: { x: p.b.x, y: p.b.y, z: p.b.z }, pos: { x: 0, y: 0, z: 0 } };
    p.setState('moment');
    p.c.setProcedural(null, 0, 0.05);
    p.b.vx = p.b.vy = p.b.vz = 0;
    this.played++;
    this.log.push({ id: script.id, bad: !!o.bad, fellBack, shots: shots.length });
    if (this.log.length > 8) this.log.shift();
    if (script.onStart) script.onStart(g);
    return this.cur;
  }

  // thugs near the moment wait where they are
  holds(t) {
    if (!this.cur) return false;
    const b = this.g.player.b;
    return Math.hypot(t.b.x - b.x, t.b.z - b.z) < MOMENT.holdRange;
  }

  update(dt) {
    const m = this.cur;
    if (!m) return;
    const g = this.g, p = g.player, b = p.b, s = m.s;
    m.t = Math.min(s.duration, m.t + dt);
    // moves
    const anim = s.anim || [];
    while (m.ai < anim.length && anim[m.ai].t <= m.t) {
      const a = anim[m.ai++];
      if (p.c.moves[a.move]) p.c.play(a.move, { fade: a.fade ?? 0.08, rate: a.rate, from: a.from, restart: true });
    }
    const snd = s.sounds || [];
    while (m.si < snd.length && snd[m.si][0] <= m.t) g.audio.play(snd[m.si++][1]);
    const brk = s.breaks || [];
    while (m.bi < brk.length && brk[m.bi][0] <= m.t) { const k = brk[m.bi++][1]; if (k && g.smash) g.smash(k); }
    if (s.tick) s.tick(m.t, dt, g);
    // the path
    m.prev.x = b.x; m.prev.y = b.y; m.prev.z = b.z;
    samplePath(s.path, m.t, m.pos);
    b.x = m.pos.x; b.y = m.pos.y; b.z = m.pos.z;
    const vx = (b.x - m.prev.x) / Math.max(dt, 1e-5), vz = (b.z - m.prev.z) / Math.max(dt, 1e-5);
    if (Math.hypot(vx, vz) > 0.3) p.yaw = Math.atan2(vx, vz);
    b.grounded = false;
    // time scale and camera
    g.timeScale = sampleKeys(s.slow, m.t, 1);
    let shot = null;
    for (const sh of m.shots) if (sh.t <= m.t) shot = sh;
    g.cam.override = shot ? { pos: shot.pos, look: shot.look, fov: shot.fov } : null;
    p.c.root.position.set(b.x, b.y, b.z);
    p.c.root.rotation.y = p.yaw;
    if (m.t >= s.duration) this.end();
  }

  end() {
    const m = this.cur;
    if (!m) return;
    const g = this.g, p = g.player, b = p.b, s = m.s;
    this.cur = null;
    g.timeScale = 1;
    g.cam.override = null;
    // leave with the path's last direction, so holding the same way keeps him going
    const path = s.path, a = path[path.length - 2], z = path[path.length - 1];
    let dx = z.x - a.x, dz = z.z - a.z;
    const l = Math.hypot(dx, dz) || 1;
    const sp = s.endSpeed ?? MOMENT.endSpeed;
    b.vx = s.end?.vx ?? (dx / l) * sp;
    b.vz = s.end?.vz ?? (dz / l) * sp;
    b.vy = 0;
    if (Math.hypot(b.vx, b.vz) > 0.3) p.yaw = Math.atan2(b.vx, b.vz);
    p.invuln = Math.max(p.invuln, 0.3);
    p.setState('air');
    p.airAnim = 'fall';
    p.jumpCut = true;
    p.peakFall = 0;
    if (m.o.bad) {
      // a late or early press: he still does it, but stumbles on landing
      b.vx *= 0.3; b.vz *= 0.3;
      p.hp = Math.max(1, p.hp - MOMENT.badDamage);
      p.stumble = true;
    }
    if (s.onEnd) s.onEnd(g);
    if (m.o.onEnd) m.o.onEnd({ bad: !!m.o.bad, fellBack: m.fellBack });
  }
}

// A marked run-up with a launch strip (plan 15). lane and strip are boxes in game numbers:
// { x0, x1, z0, z1 }; dir is the run direction (unit x, z). script(trigger) builds the moment.
export class SpotTrigger {
  constructor(game, o) {
    this.g = game;
    Object.assign(this, { id: o.id, lane: o.lane, strip: o.strip, dir: o.dir, y: o.y ?? 0, script: o.script, onDone: o.onDone || null, canStart: o.canStart || null });
    this.uses = 0;
    this.last = null;     // 'good' | 'bad' | 'blocked' | null
  }
  // inside a box, grown by `pad` along the run direction only
  inBox(r, x, z, pad = 0) {
    const px = Math.abs(this.dir.x) * pad, pz = Math.abs(this.dir.z) * pad;
    return x >= r.x0 - px && x <= r.x1 + px && z >= r.z0 - pz && z <= r.z1 + pz;
  }
  // called each step before Kai moves (main.js): returns true if a moment started
  check() {
    const g = this.g, p = g.player, b = p.b, I = g.input;
    if (g.moments.active || !I.jumpPressed) return false;
    if (!['ground', 'land'].includes(p.state) || Math.abs(b.y - this.y) > 0.3) return false;
    if (!this.inBox(this.lane, b.x, b.z, MOMENT.spotSlack)) return false;
    const along = b.vx * this.dir.x + b.vz * this.dir.z;
    if (along < MOMENT.spotSpeed) return false;
    const good = this.inBox(this.strip, b.x, b.z, 0);
    const bad = !good && this.inBox(this.strip, b.x, b.z, MOMENT.spotSlack);
    if (!good && !bad) return false;
    if (this.canStart && !this.canStart()) { this.last = 'blocked'; return false; }
    const sc = this.script(this, { x: b.x, y: b.y, z: b.z });
    g.moments.play(sc, { bad, onEnd: (r) => { this.uses++; if (this.onDone) this.onDone(r); } });
    this.last = good ? 'good' : 'bad';
    return true;
  }
}

void THREE;
