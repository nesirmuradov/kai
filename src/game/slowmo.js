// Plan 05: the last hit of a fight plays in slow motion from a second camera, then snaps back.
// - When: Kai's hit knocks out the last living enemy of a mission group (or of any group of 3 or more).
// - After the normal hit-stop, the game runs at 25% for 0.9 s of real time (bosses 1.6 s, the camera
//   circling 30 degrees). Kai can't be hurt; his presses still act (slowly). Not more than once every 20 s.
// - The second camera: side-on from the east (5 m, 1.2 m up), then the west, then low from the south-east
//   (4 m, 0.6 m up, looking up); the first with a clear line to both, else the normal camera moved in to
//   75%. Kai in the air over a drop: the fallback (no cut).
// - Not on a ring-out, the water or a hazard (only a hit of Kai's), not when a new group spawned this second,
//   not during a scripted moment, and not with SLOW-MO off in the options. Hit sounds drop a third.
import { groundBelow } from './physics.js';
import { loadSave } from './save.js';

let NO_SLOWMO = false;   // ?noslowmo (the old lab checks, written before it)
try { NO_SLOWMO = new URLSearchParams(location.search).has('noslowmo'); } catch { /* node */ }
export const SLOWMO = { scale: 0.25, real: 0.9, boss: 1.6, every: 20, circle: 30, side: 5, sideH: 1.2, low: 4, lowH: 0.6, near: 0.75, pitch: 0.67 };

export class SlowMo {
  constructor(game) { this.g = game; this.active = false; this.last = -99; this.pending = null; this.log = []; }
  enabled() { return !NO_SLOWMO && loadSave().settings?.slowmo !== false; }

  // from game.onKO: is this the finish of a fight?
  consider(t, how) {
    const g = this.g;
    if (!this.enabled() || this.active || this.pending) return false;
    if (how === 'ringout' || t.lastHitBy !== 'kai') return false;
    if (g.moments && g.moments.active) return false;
    if (g.area && g.area.slowmoOK && !g.area.slowmoOK(t)) return false;   // plan 28: the dojo's own rule (a fifth wave's last enemy)
    if (g.time - this.last < SLOWMO.every) return false;
    const grp = t.def.group;
    const mates = g.thugs.filter((x) => x !== t && grp && x.def.group === grp);
    if (mates.some((x) => x.alive && x.state !== 'ko' && x.state !== 'gone')) return false;
    if (!(t.boss || (grp && !t.def.extra) || mates.length + 1 >= 3)) return false;
    // a new group this second, in view (the next mission's group spawning far off, or hidden for its entrance, doesn't count)
    const P = g.player.b;
    if (g.thugs.some((x) => x !== t && x.alive && !x.hidden && x.spawnedAt != null && g.time - x.spawnedAt < 1 && x.def.group !== grp && Math.hypot(x.b.x - P.x, x.b.z - P.z) < 15)) return false;
    this.pending = { t, boss: !!t.boss };
    return true;
  }

  // every step, with the real (unscaled) step length; starts once the hit-stop is over
  update(rawDt) {
    const g = this.g;
    if (this.pending && g.hitStop <= 0) this.start(this.pending);
    if (!this.active) return;
    this.t += rawDt;
    const S = this.shot;
    if (S && S.circle) {   // a boss: the camera circles 30 degrees round the pair
      const u = Math.min(1, this.t / this.dur), a = S.a0 + (SLOWMO.circle * Math.PI / 180) * u;
      S.pos = [S.mid.x + Math.sin(a) * S.r, S.y, S.mid.z + Math.cos(a) * S.r];
      g.cam.override = { pos: S.pos, look: S.look, fov: S.fov };
    }
    g.timeScale = SLOWMO.scale;
    if (this.t >= this.dur) this.end();
  }

  start(p) {
    const g = this.g, P = g.player.b, e = p.t.b;
    this.pending = null;
    this.active = true; this.t = 0; this.last = g.time;
    this.dur = p.boss ? SLOWMO.boss : SLOWMO.real;
    g.timeScale = SLOWMO.scale;
    g.audio.pitch = SLOWMO.pitch;
    const mid = { x: (P.x + e.x) / 2, y: Math.max(P.y, e.y), z: (P.z + e.z) / 2 };
    const look = [mid.x, mid.y + 1.0, mid.z];
    const overDrop = !g.player.b.grounded && groundBelow(P.x, P.y, P.z, g.level.colliders, 0.2) < P.y - 3;
    let shot = null;
    if (!overDrop) {
      const tries = [
        ['east', [mid.x + SLOWMO.side, mid.y + SLOWMO.sideH, mid.z]],
        ['west', [mid.x - SLOWMO.side, mid.y + SLOWMO.sideH, mid.z]],
        ['low', [mid.x + SLOWMO.low * 0.707, mid.y + SLOWMO.lowH, mid.z + SLOWMO.low * 0.707]],
      ];
      for (const [kind, pos] of tries) if (this.clear(pos, [P, e])) { shot = { kind, pos, look, fov: 55 }; break; }
    }
    if (!shot) {   // the normal camera, moved in to 75%
      const c = g.cam, pr = c.pitch * Math.PI / 180, d = c.dist * SLOWMO.near, f = c.focus;
      shot = { kind: 'near', pos: [f.x + Math.sin(c.yaw) * Math.cos(pr) * d, f.y + Math.sin(pr) * d, f.z + Math.cos(c.yaw) * Math.cos(pr) * d], look: [f.x, f.y, f.z], fov: 48 };
    }
    if (p.boss && shot.kind !== 'near') { shot.circle = true; shot.mid = mid; shot.r = Math.hypot(shot.pos[0] - mid.x, shot.pos[2] - mid.z); shot.y = shot.pos[1]; shot.a0 = Math.atan2(shot.pos[0] - mid.x, shot.pos[2] - mid.z); }
    this.shot = shot;
    g.cam.override = { pos: shot.pos, look: shot.look, fov: shot.fov };
    this.log.push({ kind: shot.kind, boss: p.boss, at: +g.time.toFixed(2), name: p.t.name });
  }
  end() {
    const g = this.g;
    this.active = false; this.shot = null;
    g.timeScale = 1; g.audio.pitch = 1;
    if (!(g.moments && g.moments.active) && !(g.ending && g.ending.active)) g.cam.override = null;
    this.log.at(-1).endAt = +g.time.toFixed(2);
  }

  // a clear line: the camera not inside a collider nor below the floor, nothing between it and each fighter
  clear(pos, bodies) {
    const cols = this.g.level.colliders;
    const inside = (x, y, z) => cols.some((c) => c.active && x > c.minX && x < c.maxX && y > c.minY && y < c.maxY && z > c.minZ && z < c.maxZ);
    if (inside(pos[0], pos[1], pos[2])) return false;
    if (groundBelow(pos[0], pos[1] + 0.05, pos[2], cols, 0.1) < pos[1] - 6) return false;   // over a drop: no floor under it
    for (const b of bodies) {
      const tx = b.x, ty = b.y + 1.0, tz = b.z;
      for (let i = 1; i < 12; i++) { const u = i / 12; if (inside(pos[0] + (tx - pos[0]) * u, pos[1] + (ty - pos[1]) * u, pos[2] + (tz - pos[2]) * u)) return false; }
    }
    return true;
  }
}
