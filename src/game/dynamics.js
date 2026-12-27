// The moving parts of a district, shared by every area (stage 2):
// - moving platforms (crane R3, lift T3): stop-to-stop paths with hold times, or the old sine swing.
//   Kai standing on one is carried by its displacement each step (no slipping, no extra jump speed).
//   Thugs are never carried, and their edge check ignores platforms, so they don't step onto them.
// - collapsing planks: shake 1.0 s after Kai first steps on, drop out of collision, back 4.5 s later.
// - water: an animated dark surface; Kai falling in goes back to the checkpoint, a thug is rung out.
// - ring-out boxes: a thug inside one (below its yMax) is out at once ("RING OUT!"), counted as a KO.
// - fall zones: Kai below a roof gap's height goes back to the checkpoint.
// Everything is optional: a level without these lists (the old test street, Area 1) is untouched.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { groundBelow } from './physics.js';
import { SCAFF } from '../config.js';

const RIDE_STATES = ['ground', 'squat', 'land', 'attack', 'slide', 'hit', 'guard', 'airKickLand', 'roll'];
const NO_RESET = ['ladder', 'ladderTop', 'hang', 'climbUp', 'vault', 'swing', 'zip'];   // plans 13/14: over a gap on a rope or a line is fine (the fall counts once he lets go)
const inRect = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
// does a circle (feet) overlap a collider's footprint?
const overXZ = (x, z, r, c) => { const cx = Math.max(c.minX, Math.min(x, c.maxX)), cz = Math.max(c.minZ, Math.min(z, c.maxZ)); return (x - cx) ** 2 + (z - cz) ** 2 < r * r; };
const _euler = new THREE.Euler();
const _v = new THREE.Vector3();

export class WorldDynamics {
  constructor(game, level, scene) {
    this.g = game;
    this.L = level;
    const W = level.W || {};
    this.platforms = level.platforms || W.platforms || [];
    this.planks = level.planks || W.planks || [];
    // plan 16: chained planks (a scaffold): fall in order once Kai passes the first bay's 1 m mark
    this.chains = {};
    for (const k of this.planks) if (k.chain) (this.chains[k.chain] || (this.chains[k.chain] = { id: k.chain, planks: [], started: false, t: 0, done: -1 })).planks.push(k);
    for (const c of Object.values(this.chains)) c.planks.sort((a, b) => a.order - b.order);
    this.scaffolds = W.scaffolds || [];
    this.ringOuts = level.ringOuts || W.ringOuts || [];
    this.waters = level.waters || W.waters || [];
    this.fallZones = level.fallZones || W.fallZones || [];
    this.belts = level.belts || W.belts || [];   // plan 18
    this.active = !!(this.platforms.length || this.planks.length || this.ringOuts.length || this.waters.length || this.fallZones.length || this.belts.length);
    for (const p of this.platforms) this.initPlatform(p);
    this.waterMeshes = this.waters.map((w) => this.makeWater(scene, w));
    this.slats = this.belts.map((bt) => this.makeSlats(scene, bt));
    this.log = { pushes: 0, hurts: 0, crushSaves: 0, waits: 0, bells: 0 };   // for the checks
    this.extra = [];   // plan 23: other movers (Hook's crane hook), each with pre(dt), moved before Kai
  }
  addMover(m) { this.extra.push(m); this.active = true; }

  // ---------- plan 18: belts, pushers, movers that hurt ----------
  makeSlats(scene, bt) {
    const along = Math.abs(bt.vx) >= Math.abs(bt.vz) ? 'x' : 'z';
    const len = along === 'x' ? bt.x1 - bt.x0 : bt.z1 - bt.z0, wid = along === 'x' ? bt.z1 - bt.z0 : bt.x1 - bt.x0;
    const geo = along === 'x' ? new THREE.BoxGeometry(0.08, 0.02, wid * 0.92) : new THREE.BoxGeometry(wid * 0.92, 0.02, 0.08);
    const mat = ps1Material({ color: 0x24262a });
    const n = Math.max(2, Math.round(len / 0.6)), list = [];
    for (let i = 0; i < n; i++) { const m = new THREE.Mesh(geo, mat); scene.add(m); list.push(m); }
    return { bt, along, len, list, gap: len / n };
  }
  animateSlats(t) {
    for (const S of this.slats) {
      const { bt, along, len, list, gap } = S, v = along === 'x' ? bt.vx : bt.vz;
      list.forEach((m, i) => {
        const u = ((i * gap + t * v) % len + len) % len;
        if (along === 'x') m.position.set(bt.x0 + u, bt.y + 0.012, (bt.z0 + bt.z1) / 2);
        else m.position.set((bt.x0 + bt.x1) / 2, bt.y + 0.012, bt.z0 + u);
      });
    }
  }

  // does a body's circle overlap a collider at the same height?
  static bodyHits(b, c, lift = 0.05) {
    if (b.y + lift >= c.maxY || b.y + (b.h || 1.72) <= c.minY) return false;
    const cx = Math.max(c.minX, Math.min(b.x, c.maxX)), cz = Math.max(c.minZ, Math.min(b.z, c.maxZ));
    return (b.x - cx) ** 2 + (b.z - cz) ** 2 < b.r * b.r;
  }
  // Kai inside some other solid box (not the mover, not the floor under his feet)?
  stuck(b, skip) {
    for (const c of this.g.level.colliders) {
      if (!c.active || c === skip || c.tag === 'breakable') continue;
      if (c.maxY <= b.y + 0.36 || c.minY >= b.y + b.h - 0.02) continue;
      const cx = Math.max(c.minX, Math.min(b.x, c.maxX)), cz = Math.max(c.minZ, Math.min(b.z, c.maxZ));
      if ((b.x - cx) ** 2 + (b.z - cz) ** 2 < (b.r - 0.02) ** 2) return true;
    }
    return false;
  }
  // can Kai slide in a straight line from (x0,z0) to (x1,z1) without passing through a wall?
  slideClear(b, x0, z0, x1, z1, skip) {
    for (const c of this.g.level.colliders) {
      if (!c.active || c === skip || c.tag === 'breakable') continue;
      if (c.maxY <= b.y + 0.36 || c.minY >= b.y + b.h - 0.02) continue;
      // the segment against the box (2D slab test)
      let t0 = 0, t1 = 1, hit = true;
      for (const [o, d, mn, mx] of [[x0, x1 - x0, c.minX + 0.01, c.maxX - 0.01], [z0, z1 - z0, c.minZ + 0.01, c.maxZ - 0.01]]) {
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

  // a pushing or hurting mover met Kai (or a thug) from the side this step
  moverContact(p, dt, prevOff) {
    const g = this.g, pl = g.player, b = pl.b, c = p.collider;
    const len = Math.hypot(p.dx, p.dz);
    if (len < 1e-6) return;
    const ux = p.dx / len, uz = p.dz / len, speed = len / Math.max(dt, 1e-5);
    const cxm = (c.minX + c.maxX) / 2, czm = (c.minZ + c.maxZ) / 2;
    // thugs: movers don't stop for them. A hurting one knocks them down (2 damage); a pusher shoves them.
    for (const t of g.thugs) {
      if (!t.alive || t.state === 'gone' || !WorldDynamics.bodyHits(t.b, c)) continue;
      if (p.hurt && speed > 3 && !t.down) {
        const side = Math.sign((t.b.x - cxm) * -uz + (t.b.z - czm) * ux) || 1;
        t.takeHit({ b: { x: t.b.x + uz * side, z: t.b.z - ux * side } }, { heavy: true, dmg: 2, knock: 6 });
      }
      t.b.x += p.dx; t.b.z += p.dz;
    }
    if (pl.state === 'moment' || !WorldDynamics.bodyHits(b, c)) return;
    if (p.hurt && speed > 3 && pl.invuln <= 0) {
      // thrown aside, away from the mover's line, with a little of its speed
      const side = Math.sign((b.x - cxm) * -uz + (b.z - czm) * ux) || 1;
      const r = pl.takeHit(b.x + uz * side, b.z - ux * side, p.hurt, true, null);
      if (r === true) { g.onPlayerHurt(); b.vx += ux * speed * 0.4; b.vz += uz * speed * 0.4; this.log.hurts++; }
    }
    // pushed along: out of the box in the mover's direction
    const ox = b.x, oz = b.z;
    b.x += p.dx; b.z += p.dz;
    for (let i = 0; i < 6 && WorldDynamics.bodyHits(b, c); i++) { b.x += ux * 0.05; b.z += uz * 0.05; }
    this.log.pushes++;
    // never crush: slide out sideways to the nearest free spot, else the mover waits
    if (this.stuck(b, c)) {
      for (const d of [0.3, -0.3, 0.6, -0.6, 0.9, -0.9, 1.2, -1.2, 1.5, -1.5]) {
        const sx = b.x - uz * d, sz = b.z + ux * d, keep = { x: b.x, z: b.z };
        if (!this.slideClear(b, keep.x, keep.z, sx, sz, c)) continue;   // never through a wall
        b.x = sx; b.z = sz;
        if (!this.stuck(b, c) && !WorldDynamics.bodyHits(b, c)) { this.log.crushSaves++; return; }
        b.x = keep.x; b.z = keep.z;
      }
      b.x = ox; b.z = oz;
      if (p.running) p.clock -= dt;
      this.placePlatform(p, prevOff);
      p.dx = p.dy = p.dz = 0;
      p.waiting = true;
      this.log.waits++;
    }
  }

  // ---------- platforms ----------
  initPlatform(p) {
    const m = p.motion;
    p.clock = 0;
    p.off = 0;
    p.running = m.travel == null ? true : !(m.startOnBoard || m.locked);
    p.rider = false;
    if (m.travel != null) {
      const move = Math.abs(m.travel) / Math.max(0.1, m.speed);
      p.legs = [m.hold, move, m.holdEnd, move];
      p.period = p.legs.reduce((a, b) => a + b, 0);
    }
    this.placePlatform(p, this.offsetAt(p, 0));
  }

  // offset along the axis at cycle time t
  offsetAt(p, t) {
    const m = p.motion;
    if (m.travel == null) return m.amp * Math.sin(t * m.speed + m.phase);
    let u = ((t % p.period) + p.period) % p.period;
    const [h0, mv, h1] = p.legs;
    if (u < h0) return 0;
    u -= h0;
    if (u < mv) return m.travel * (u / mv);
    u -= mv;
    if (u < h1) return m.travel;
    u -= h1;
    return m.travel * (1 - u / mv);
  }

  // which part of the cycle: 'holdStart' | 'out' | 'holdEnd' | 'back' (for docking lights, tests)
  phaseOf(p) {
    if (p.motion.travel == null) return 'swing';
    const u = ((p.clock % p.period) + p.period) % p.period;
    const [h0, mv, h1] = p.legs;
    return u < h0 ? 'holdStart' : u < h0 + mv ? 'out' : u < h0 + mv + h1 ? 'holdEnd' : 'back';
  }

  placePlatform(p, off) {
    const ax = p.motion.axis;
    const ox = ax === 'x' ? off : 0, oy = ax === 'y' ? off : 0, oz = ax === 'z' ? off : 0;
    const c = p.collider, B = p.baseBounds;
    c.minX = B.minX + ox; c.maxX = B.maxX + ox;
    c.minY = B.minY + oy; c.maxY = B.maxY + oy;
    c.minZ = B.minZ + oz; c.maxZ = B.maxZ + oz;
    if (p.mesh) p.mesh.position.set(ox, oy, oz);
    p.off = off;
  }

  // Interlock and reset hooks for the areas (lift T3: held low until the gauntlet clears).
  unlock(p) { p.motion.locked = false; if (!p.motion.startOnBoard) p.running = true; }
  resetPlatform(p) { p.clock = 0; p.rang = false; p.running = p.motion.travel == null ? true : !(p.motion.startOnBoard || p.motion.locked); this.placePlatform(p, this.offsetAt(p, 0)); }   // plan 18: a reset rings the bell again

  // plan 18: a bell before a mover leaves a stop (once per stop), if Kai is within 30 m
  ringBell(p) {
    const ph = this.phaseOf(p);
    if (ph !== 'holdStart' && ph !== 'holdEnd') { p.rang = false; return; }
    const u = ((p.clock % p.period) + p.period) % p.period, [h0, mv, h1] = p.legs;
    const left = ph === 'holdStart' ? h0 - u : h0 + mv + h1 - u;
    if (!p.rang && p.running && left <= p.bell) {
      p.rang = true;
      const b = this.g.player.b;
      if (Math.hypot(b.x - p.center.x, b.z - p.center.z) < 30) { this.g.audio.play('bell'); this.log.bells++; }
    }
  }

  // Called every step before Kai moves.
  prePlayer(dt) {
    if (!this.active) return;
    const pl = this.g.player, b = pl.b;
    for (const m of this.extra) m.pre(dt);
    // plan 18: belts carry whoever stands on them (Kai, and thugs, who may stand on belts)
    if (this.belts.length) {
      if (b.grounded && b.ground && b.ground.belt && RIDE_STATES.includes(pl.state)) { b.x += b.ground.belt.vx * dt; b.z += b.ground.belt.vz * dt; }
      for (const t of this.g.thugs) if (t.alive && t.b.grounded && t.b.ground && t.b.ground.belt) { t.b.x += t.b.ground.belt.vx * dt; t.b.z += t.b.ground.belt.vz * dt; }
      this.animateSlats(this.g.time);
    }
    for (const p of this.platforms) {
      const riding = b.grounded && b.ground === p.collider && RIDE_STATES.includes(pl.state);
      p.rider = riding;
      if (!p.running && riding && p.motion.startOnBoard && !p.motion.locked) p.running = true;
      const prev = p.off, prevTop = p.collider.maxY;
      if (p.running) p.clock += dt;
      this.placePlatform(p, this.offsetAt(p, p.clock));
      const d = p.off - prev, ax = p.motion.axis;
      p.dx = ax === 'x' ? d : 0; p.dy = ax === 'y' ? d : 0; p.dz = ax === 'z' ? d : 0;
      p.waiting = false;
      if ((p.push || p.hurt) && !riding) this.moverContact(p, dt, prev);
      if (p.bell) this.ringBell(p);
      if (riding) { b.x += p.dx; b.y += p.dy; b.z += p.dz; }
      else if (p.dy > 0 && !NO_RESET.includes(pl.state) && b.y < p.collider.maxY && b.y >= prevTop - 0.06 && overXZ(b.x, b.z, b.r * 0.55, p.collider)) {
        // a rising top met Kai's feet this step (just jumped off it, or landing on it): lift him onto
        // it, so the side push-out never sees him inside the platform
        b.y = p.collider.maxY;
      }
      // hanging from a moving platform's lip: the hold moves with it
      const L = pl.ledge;
      if (L && L.col === p.collider && (pl.state === 'hang' || pl.state === 'climbUp')) {
        L.top += p.dy; L.ex += p.dx; L.ez += p.dz;
        L.rootX += p.dx; L.rootY += p.dy; L.rootZ += p.dz;
        // carried down until the feet would go through the floor: let go and stand there instead
        if (pl.state === 'hang' && p.dy < 0) {
          const dropX = L.ex - L.fx * (b.r + 0.06), dropZ = L.ez - L.fz * (b.r + 0.06);
          const floor = groundBelow(dropX, L.top - 0.1, dropZ, this.g.level.colliders, 0.05);
          if (L.rootY < floor + 0.02) pl.letGo(floor);
        }
      }
    }
  }

  // ---------- planks, water, ring-outs, fall zones (after everyone moved) ----------
  post(dt) {
    const g = this.g;
    if (this.waterMeshes.length) this.animateWater(g.time);
    if (!this.active) return;
    const pl = g.player, b = pl.b;
    this.updateChains(dt, pl);   // plan 16
    for (const k of this.planks) this.updatePlank(k, dt, pl);
    // thugs knocked into a ring-out box or the water are out at once
    for (const t of g.thugs) {
      if (!t.alive || t.ringOut || t.state === 'gone') continue;
      const tb = t.b;
      let out = null;
      for (const r of this.ringOuts) if (inRect(r, tb.x, tb.z) && tb.y < r.yMax && tb.y >= (r.yMin ?? -Infinity)) { out = 'edge'; break; }
      if (!out) for (const w of this.waters) if (inRect(w, tb.x, tb.z) && tb.y < w.y + 0.1) { out = 'water'; break; }
      if (out) {
        if (out === 'water') { g.fx.splash(tb.x, (this.waterAt(tb.x, tb.z) ?? tb.y) + 0.1, tb.z, 20); g.audio.play('splash'); }
        t.ringOutKO(out);
      }
    }
    // Kai in the water, or below a roof gap: back to the last checkpoint, one more take
    if (!NO_RESET.includes(pl.state)) {
      let why = null;
      for (const w of this.waters) if (inRect(w, b.x, b.z) && b.y < w.y - 0.25) { why = 'water'; break; }
      if (!why) for (const f of this.fallZones) if (inRect(f, b.x, b.z) && b.y < f.yBelow && b.y >= (f.yAbove ?? -Infinity)) { why = 'fall'; break; }
      if (why) {
        if (why === 'water') { g.fx.splash(b.x, this.waterAt(b.x, b.z) + 0.1, b.z, 22); g.audio.play('splash'); }
        pl.respawn(`TAKE ${g.takes + 1}!`);
        g.cam.snap(pl.b.x, pl.b.y, pl.b.z);
      }
    }
  }

  waterAt(x, z) { for (const w of this.waters) if (inRect(w, x, z)) return w.y; return null; }
  // Is this spot over a ring-out box or water? (thugs may be knocked off an edge only there)
  isRingOut(x, z) {
    for (const r of this.ringOuts) if (inRect(r, x, z)) return true;
    for (const w of this.waters) if (inRect(w, x, z)) return true;
    return false;
  }

  // plan 16: a chain starts when Kai, on its first bay, passes 1 m along it; bay n then drops when the
  // collapse (moving at SCAFF.speed from the start) reaches it; the chain comes back together SCAFF.back
  // after its last bay falls (never while Kai is inside a bay), or at once on a retry
  updateChains(dt, pl) {
    const b = pl.b;
    for (const c of Object.values(this.chains)) {
      const S = this.scaffolds.find((s) => s.id === c.id), first = c.planks[0];
      if (!first) continue;
      if (!c.started) {
        if (!S) continue;   // (a chain without a scaffold waits to be started by hand: plan 15's stall hop)
        const along = (b.x - S.xStart) * S.dir;
        if (b.grounded && b.ground === first.collider && along >= SCAFF.mark) { c.started = true; c.t = 0; this.log.chains = (this.log.chains || 0) + 1; this.g.audio.play('clatter'); }
        continue;
      }
      c.t += dt;
      c.front = c.t * SCAFF.speed;   // how far along the collapse has come
      for (const k of c.planks) if (k.state === 'idle' && k.order * SCAFF.bay <= c.front) { k.state = 'shaking'; k.timer = 0; k.creakT = 0; }
      if (c.done < 0 && c.planks.every((k) => k.state === 'fallen')) c.done = 0;
      if (c.done >= 0) {
        c.done += dt;
        const inside = c.planks.some((k) => { const q = k.collider; return b.x > q.minX - b.r && b.x < q.maxX + b.r && b.z > q.minZ - b.r && b.z < q.maxZ + b.r && b.y < q.maxY + 0.05 && b.y + b.h > q.minY; });
        if (c.done >= SCAFF.back && !inside) this.resetChain(c);
      }
    }
  }
  startChain(id) { const c = this.chains[id]; if (c && !c.started) { c.started = true; c.t = 0; this.g.audio.play('clatter'); } }   // plan 15: a spot's moment starts it
  resetChain(c) { for (const k of c.planks) this.resetPlank(k); c.started = false; c.t = 0; c.front = 0; c.done = -1; }

  updatePlank(k, dt, pl) {
    const g = this.g, b = pl.b, m = k.mesh;
    if (k.chain && k.state === 'idle') return;   // plan 16: a chained plank waits for its chain
    if (k.chain && k.state === 'fallen') {        // ... falls like any plank, comes back with the chain
      k.timer += dt;
      if (m && m.visible) { k.vy -= 22 * dt; k.drop += k.vy * dt; m.position.set(0, k.drop, 0); m.rotation.set(0, 0, 0); if (k.drop < -9) m.visible = false; }
      return;
    }
    if (k.state === 'idle') {
      if (b.grounded && b.ground === k.collider) {
        k.state = 'shaking'; k.timer = 0; k.creakT = 0;
        g.audio.play('creak');
      }
    } else if (k.state === 'shaking') {
      k.timer += dt;
      k.creakT += dt;
      if (k.creakT > 0.32) { k.creakT = 0; g.audio.play('creak'); }
      const amp = 0.05 * Math.min(1, 0.4 + k.timer / k.collapseDelay);
      if (m) m.position.set((Math.random() - 0.5) * 2 * amp, (Math.random() - 0.5) * amp, (Math.random() - 0.5) * 2 * amp);
      if (k.timer >= k.collapseDelay) {
        k.state = 'fallen'; k.timer = 0; k.vy = 0; k.drop = 0;
        k.collider.active = false;
        if (k.chain) { g.audio.play('clatter'); if (g.breakables) for (const s of g.breakables.list) if (!s.broken && s.scaffoldBay === k) g.breakables.hit(s, { full: true }); }   // plan 16: a bucket on it goes too
        g.audio.play('plankDrop');
        g.fx.chips(k.center.x, k.center.y, k.center.z, 10);
        g.fx.dust(k.center.x, k.center.y, k.center.z, 6);
      }
    } else if (k.state === 'fallen') {
      k.timer += dt;
      if (m && m.visible) {
        k.vy -= 22 * dt;
        k.drop += k.vy * dt;
        // tip over around the plank's own centre (its geometry is baked in world space, so turning
        // the mesh alone would swing it around the world origin)
        m.rotation.z += dt * 0.6;
        _v.copy(k.center).applyEuler(_euler.set(0, 0, m.rotation.z));
        m.position.set(k.center.x - _v.x, k.center.y - _v.y + k.drop, k.center.z - _v.z);
        if (k.drop < -9) m.visible = false;
      }
      // back after respawnDelay, but never inside Kai
      const c = k.collider;
      const inside = b.x > c.minX - b.r && b.x < c.maxX + b.r && b.z > c.minZ - b.r && b.z < c.maxZ + b.r && b.y < c.maxY + 0.05 && b.y + b.h > c.minY;
      if (k.timer >= k.respawnDelay && !inside) this.resetPlank(k);
    }
  }

  resetPlank(k) {
    k.state = 'idle'; k.timer = 0; k.collider.active = true;
    if (k.mesh) { k.mesh.position.set(0, 0, 0); k.mesh.rotation.set(0, 0, 0); k.mesh.visible = true; }
  }
  resetPlanks() { for (const k of this.planks) if (k.state !== 'idle') this.resetPlank(k); for (const c of Object.values(this.chains || {})) { c.started = false; c.t = 0; c.front = 0; c.done = -1; } }   // (plan 16: chains start over)

  // ---------- water ----------
  makeWater(scene, w) {
    const sx = w.x1 - w.x0, sz = w.z1 - w.z0;
    const nx = Math.max(2, Math.round(sx / 1.6)), nz = Math.max(2, Math.round(sz / 1.6));
    const geo = new THREE.PlaneGeometry(sx, sz, nx, nz).rotateX(-Math.PI / 2);
    geo.translate((w.x0 + w.x1) / 2, w.y, (w.z0 + w.z1) / 2);
    const n = geo.attributes.position.count;
    geo.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const mesh = new THREE.Mesh(geo, ps1Material({ baked: true, color: w.color }));
    mesh.renderOrder = 1;
    scene.add(mesh);
    const base = Float32Array.from(geo.attributes.position.array);
    const W = { mesh, geo, base, w };
    this.waveWater(W, 0);
    return W;
  }
  waveWater(W, t) {
    const pos = W.geo.attributes.position, col = W.geo.attributes.color, B = W.base;
    for (let i = 0; i < pos.count; i++) {
      const x = B[i * 3], z = B[i * 3 + 2];
      const h = Math.sin(x * 0.55 + t * 1.3) * 0.07 + Math.sin(z * 0.8 - t * 1.7 + x * 0.2) * 0.05;
      pos.array[i * 3 + 1] = B[i * 3 + 1] + h;
      // dark slate with moving glints on the crests
      const k = 0.55 + h * 3.2 + (Math.sin(x * 1.7 + z * 1.3 + t * 2.3) > 0.93 ? 0.6 : 0);
      col.array[i * 3] = 0.55 * k; col.array[i * 3 + 1] = 0.85 * k; col.array[i * 3 + 2] = 1.05 * k;
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
  }
  animateWater(t) {
    // about 20 updates a second is plenty at 240 lines
    if (this.lastWave !== undefined && t - this.lastWave < 0.05) return;
    this.lastWave = t;
    for (const W of this.waterMeshes) this.waveWater(W, t);
  }
}
