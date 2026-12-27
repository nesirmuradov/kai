// Hazards (plan 19): the stage bites back, and it bites thugs as hard as Kai, so they're tools too.
//   steam vent  - hisses 0.5 s, blows 1.5 s, rests 2.5 s. 8 damage and a 2 m push; a thug in it is stunned 1 s.
//   ice / oil   - grip drops to a quarter (Kai skids), slides go 30% further, a running thug slips and falls.
//                 Oil set alight (a spark or a firework) burns 4 s at 10 a second.
//   live puddle / sparking sign - on 1.2 s, off 2 s, buzzing and flickering 0.5 s before. 12 and a 0.6 s stun.
//   falling crate - a shadow grows 0.9 s, then 15 in a 1.2 m circle; the crate is a breakable after.
//   fireworks crate - hit it: a 1.2 s fuse, then a 2.5 m pop (10, knockdown) that sets off the others in reach.
//   hot stove   - a thug knocked into it is stunned and hops away.
// Rules: every hazard warns at least 0.5 s; none does more than 15 in one hit (fire ticks); the same hazard
// can't hurt Kai again within 0.8 s; none within 4 m of a checkpoint; they pause during scripted moments.
// Placed from HAZARD_SPOTS below (map numbers: E, N, H), each checked against the floor and checkpoints.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { groundBelow } from './physics.js';

export const HAZ = {
  steam: { hiss: 0.5, blow: 1.5, rest: 2.5, dmg: 8, push: 10, thugStun: 1.0 },   // push: m/s (the hit state's drag makes it about 2 m)
  grip: 0.25, slideFar: 1.3,
  oil: { burn: 4, dps: 10 },
  spark: { on: 1.2, off: 2.0, warn: 0.5, dmg: 12, stun: 0.6 },
  crate: { warn: 0.9, dmg: 15, r: 1.2, from: 9 },
  fireworks: { fuse: 1.2, r: 2.5, dmg: 10 },
  stove: { stun: 1.5 },
  rehit: 0.8, clearCheckpoint: 4,
};

// [kind, E, N, H, w, d, opts]: w x d is the zone's size in metres (centred on E, N)
export const HAZARD_SPOTS = {
  '1': [
    ['steam', -1, 6, 0.15, 1, 1], ['steam', -1.2, 9.5, 0.15, 1, 1],
    // (the market's fireworks crates come with the Lion fight, plan 23)
    ['fireworks', 21, 33.5, 0], ['fireworks', 33, 36, 0],
    ['oil', 24, -7, 0, 2.6, 2],
  ],
  '2': [
    ['steam', 13.5, 2.9, 0.15, 1, 0.8], ['steam', 16, 2.9, 0.15, 1, 0.8], ['steam', 18.5, 2.9, 0.15, 1, 0.8],
    ['stove', 15.5, 3.5, 0.15, 7, 0.4],
    ['ice', 23, 14.5, 0.15, 5, 8.6],   // from just inside the door (N 10.2) to the far end: the doorway stays dry
    ['crates', 18, 27, 0.15, 18, 12],
    ['oil', 26, 23.5, 0.15, 2.6, 2],
  ],
  '3': [
    ['spark', 8, 6, 3, 1.4, 1.4], ['spark', 0, 14.6, 3, 1.4, 0.8],
    ['spark', 26, 27, 6.8, 1.4, 1.4],
    ['crates', 20, 28.5, 6.8, 14, 7],
  ],
  // the lab's test strip (south, below the breakables field)
  lab: [
    ['steam', -8, -28, 0, 1, 1], ['ice', -3.5, -28, 0, 3, 3], ['oil', 0.5, -28, 0, 3, 3], ['spark', 4, -28, 0, 1.2, 1.2],
    ['fireworks', 6.5, -28, 0], ['fireworks', 8.3, -28, 0], ['fireworks', 10.1, -28, 0], ['stove', 12.5, -28, 0, 1, 1],
  ],
};

const inZone = (z, x, zz, pad = 0) => x > z.x0 - pad && x < z.x1 + pad && zz > z.z0 - pad && zz < z.z1 + pad;

export class Hazards {
  constructor(game, level, scene, areaKey) {
    this.g = game;
    this.L = level;
    this.scene = scene;
    this.list = [];
    this.fuses = [];
    this.falling = [];
    this.log = { steamHits: 0, sparkHits: 0, crateHits: 0, pops: [], burns: 0, slips: 0, stoveStuns: 0, thugSteam: 0 };
    this.mats = {
      steam: ps1Material({ color: 0x2a2e34 }), ice: ps1Material({ color: 0xa8d8f0, transparent: true, opacity: 0.45, depthWrite: false }),
      oil: ps1Material({ color: 0x14161a, transparent: true, opacity: 0.8, depthWrite: false }), fire: ps1Material({ color: 0xff8a20, transparent: true, opacity: 0.7, depthWrite: false }),
      spark: ps1Material({ color: 0x3a5a8a, transparent: true, opacity: 0.55, depthWrite: false }), live: ps1Material({ color: 0x9ae8ff }),
      stove: ps1Material({ color: 0xc03018 }), shadow: ps1Material({ color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false }),
    };
    for (const s of HAZARD_SPOTS[areaKey] || []) this.place(...s);
  }

  // one hazard from the spot list; returns null if the spot fails its checks
  place(kind, e, n, h, w = 1, d = 1, o = {}) {
    const x = e, z = -n, cols = this.L.colliders.filter((c) => c.tag !== 'breakable' && c.tag !== 'platform' && c.tag !== 'belt');
    const y = groundBelow(x, h + 0.6, z, cols, 0.1);
    if (!(Math.abs(y - h) < 0.4)) return null;
    for (const cp of this.L.checkpoints || []) if (!['fireworks', 'stove', 'crates'].includes(kind) && Math.hypot(cp.x - x, cp.z - z) < HAZ.clearCheckpoint) return null;   // (crates check each drop instead)
    // like the breakables: clear of gates and ladders (1.6 m)
    if (kind !== 'crates') {
      for (const sc of Object.values(this.L.shortcuts || this.L.W?.shortcuts || {})) { const c = sc.collider || sc.entry?.collider; if (c && x > c.minX - 1.6 - w / 2 && x < c.maxX + 1.6 + w / 2 && z > c.minZ - 1.6 - d / 2 && z < c.maxZ + 1.6 + d / 2) return null; }
      for (const L of this.L.ladders || []) if (Math.hypot(L.x - x, L.z - z) < 1.6 + Math.max(w, d) / 2) return null;
    }
    // (each timed hazard starts at a point in its cycle fixed by where it stands, not at random: the same every run)
    const phase = ((Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1 + 1) % 1;
    const Z = { kind, x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, y, t: phase * 2, hitT: 0, cx: x, cz: z, w, d, ...o };
    if (kind === 'fireworks') {
      if (!this.g.breakables) return null;
      Z.crate = this.g.breakables.addRuntime('fireworks', x, y, z, { drop: 'none', noCount: true });
      Z.crate.haz = Z;
    } else if (kind === 'steam') {
      Z.mesh = this.quad(Z, this.mats.steam, 0.02);
      Z.t = phase * 4.5;
    } else if (kind === 'ice' || kind === 'oil') {
      Z.mesh = this.quad(Z, kind === 'ice' ? this.mats.ice : this.mats.oil, 0.015);
      Z.grip = HAZ.grip; Z.burnT = 0;
      if (kind === 'oil') { Z.fire = this.quad(Z, this.mats.fire, 0.05); Z.fire.visible = false; }
    } else if (kind === 'spark') {
      Z.mesh = this.quad(Z, this.mats.spark, 0.015);
      Z.live = this.quad(Z, this.mats.live, 0.02); Z.live.visible = false;
      Z.t = phase * 3.2;
    } else if (kind === 'stove') {
      Z.mesh = this.quad(Z, this.mats.stove, 0.03);
    } else if (kind === 'crates') {
      Z.nextT = 2.5;
    }
    this.list.push(Z);
    return Z;
  }
  quad(Z, mat, lift) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(Z.w, Z.d).rotateX(-Math.PI / 2), mat);
    m.position.set(Z.cx, Z.y + lift, Z.cz);
    m.renderOrder = 1;
    this.scene.add(m);
    return m;
  }

  // ---------- for the player and thugs ----------
  gripAt(b) {
    if (!b.grounded) return 1;
    let grip = 1;
    for (const Z of this.list) if (Z.grip && inZone(Z, b.x, b.z) && Math.abs(b.y - Z.y) < 0.25) grip = Math.min(grip, Z.grip);
    return grip;
  }

  hurtKai(Z, dmg, heavy, fromX, fromZ) {
    const p = this.g.player;
    if (p.state === 'moment' || Z.hitT > 0) return false;
    Z.hitT = HAZ.rehit;
    p.invuln = 0;
    const r = p.takeHit(fromX, fromZ, dmg, heavy, null);
    if (r === true) this.g.onPlayerHurt();
    return r === true;
  }

  // ---------- fireworks ----------
  lightFuse(s) {
    if (s.broken || s.fuse) return;
    s.fuse = HAZ.fireworks.fuse;
    this.fuses.push(s);
    this.g.audio.play('fuse');
  }
  explode(s) {
    const g = this.g, c = s.center, R = HAZ.fireworks.r;
    this.log.pops.push(s);
    g.breakables.hit(s, { full: true, explode: true });
    g.fx.spark(c.x, c.y + 0.6, c.z, 22); g.fx.gold(c.x, c.y + 1, c.z, 18); g.fx.dust(c.x, c.y, c.z, 8);
    g.audio.play('pop'); g.audio.play('hitHeavy');
    g.cam.shake = Math.max(g.cam.shake, 0.3);
    const p = g.player, b = p.b;
    if (Math.hypot(b.x - c.x, b.z - c.z) < R && Math.abs(b.y - c.y) < 2) this.hurtKai(s.haz || {}, HAZ.fireworks.dmg, true, c.x, c.z);
    for (const t of g.thugs) if (t.alive && !t.down && Math.hypot(t.b.x - c.x, t.b.z - c.z) < R && Math.abs(t.b.y - c.y) < 2) t.takeHit({ b: { x: c.x, z: c.z } }, { heavy: true, dmg: HAZ.fireworks.dmg > 3 ? 2 : 1, knock: 7, explosion: true });
    // sets off the other fireworks crates in reach, breaks the breakables, lights oil
    for (const o of g.breakables.list) {
      if (o.broken || o === s || Math.hypot(o.center.x - c.x, o.center.z - c.z) > R) continue;
      if (o.shape.fireworks) this.lightFuse(o); else g.breakables.hit(o, { full: true });
    }
    for (const Z of this.list) if (Z.kind === 'oil' && Math.hypot(Z.cx - c.x, Z.cz - c.z) < R + Math.max(Z.w, Z.d) / 2) this.ignite(Z);
  }
  ignite(Z, sec = HAZ.oil.burn) { if (Z.kind !== 'oil' || Z.burnT > 0) return; Z.burnT = sec; Z.fire.visible = true; this.g.audio.play('pop'); }
  // plan 23: a small fire for 3 s where a firecracker lands (then it's gone)
  firePatch(x, y, z) {
    const Z = { kind: 'oil', x0: x - 0.7, x1: x + 0.7, z0: z - 0.7, z1: z + 0.7, y, t: 0, hitT: 0, cx: x, cz: z, w: 1.4, d: 1.4, grip: 1, burnT: 0, temp: true };
    Z.mesh = this.quad(Z, this.mats.oil, 0.015);
    Z.fire = this.quad(Z, this.mats.fire, 0.05);
    this.list.push(Z);
    this.ignite(Z, 3);
    return Z;
  }

  // ---------- falling crates ----------
  dropCrate(x, y, z) {
    const sh = new THREE.Mesh(new THREE.CircleGeometry(HAZ.crate.r, 12).rotateX(-Math.PI / 2), this.mats.shadow);
    sh.position.set(x, y + 0.03, z); sh.scale.setScalar(0.1); sh.renderOrder = 2;
    this.scene.add(sh);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.66, 0.66), ps1Material({ color: 0xc8a878, lit: true }));
    box.position.set(x, y + HAZ.crate.from, z);
    this.scene.add(box);
    const f = { x, y, z, t: 0, sh, box };
    this.falling.push(f);
    this.g.audio.play('creak');
    return f;
  }

  update(dt) {
    const g = this.g;
    if (g.moments?.active) return;
    const p = g.player, b = p.b;
    for (const Z of this.list) {
      Z.t += dt;
      Z.hitT = Math.max(0, Z.hitT - dt);
      if (Z.kind === 'steam') {
        const S = HAZ.steam, cyc = S.hiss + S.blow + S.rest, u = Z.t % cyc;
        Z.phase = u < S.hiss ? 'hiss' : u < S.hiss + S.blow ? 'blow' : 'rest';
        if (Z.phase === 'hiss' && !Z.hissed) { Z.hissed = true; g.audio.play('hiss'); }
        if (Z.phase === 'rest') Z.hissed = false;
        if (Z.phase !== 'rest' && Math.floor(Z.t * 20) !== Math.floor((Z.t - dt) * 20)) g.fx.emit('dust', Z.cx, Z.y + 0.2, Z.cz, Z.phase === 'blow' ? 3 : 1, Z.phase === 'blow' ? 2.6 : 0.8);
        if (Z.phase === 'blow') {
          if (inZone(Z, b.x, b.z, b.r * 0.6) && b.y < Z.y + 2.2 && b.y > Z.y - 0.3 && this.hurtKai(Z, S.dmg, false, Z.cx, Z.cz)) {
            const dx = b.x - Z.cx, dz = b.z - Z.cz, l = Math.hypot(dx, dz) || 1;
            b.vx = (dx / l || 0) * S.push; b.vz = (dz / l || 1) * S.push;
            this.log.steamHits++;
          }
          for (const t of g.thugs) if (t.alive && !t.down && t.state !== 'stagger' && inZone(Z, t.b.x, t.b.z, 0.2) && Math.abs(t.b.y - Z.y) < 1) { t.stagger(S.thugStun); this.log.thugSteam++; }
        }
      } else if (Z.kind === 'spark') {
        const S = HAZ.spark, cyc = S.on + S.off, u = Z.t % cyc;
        const on = u < S.on, warn = !on && u > cyc - S.warn;
        Z.on = on;
        Z.live.visible = on || (warn && Math.floor(Z.t * 16) % 2 === 0);
        if (warn && !Z.buzzed) { Z.buzzed = true; g.audio.play('buzz'); }
        if (on) Z.buzzed = false;
        if (on) {
          if (Math.floor(Z.t * 10) !== Math.floor((Z.t - dt) * 10)) g.fx.spark(Z.cx + (Math.random() - 0.5) * Z.w, Z.y + 0.1, Z.cz + (Math.random() - 0.5) * Z.d, 2);
          if (inZone(Z, b.x, b.z) && Math.abs(b.y - Z.y) < 0.3 && this.hurtKai(Z, S.dmg, false, Z.cx, Z.cz)) this.log.sparkHits++;   // the hit state holds him 0.62 s: the stun
          for (const t of g.thugs) if (t.alive && !t.down && t.state !== 'stagger' && inZone(Z, t.b.x, t.b.z) && Math.abs(t.b.y - Z.y) < 0.3) { t.takeHit({ b: { x: Z.cx, z: Z.cz } }, { dmg: 1 }); if (t.alive && !t.down) t.stagger(S.stun); }
          // a live puddle lights oil next to it
          for (const O of this.list) if (O.kind === 'oil' && Math.hypot(O.cx - Z.cx, O.cz - Z.cz) < (O.w + Z.w) / 2 + 0.3) this.ignite(O);
        }
      } else if (Z.kind === 'oil' || Z.kind === 'ice') {
        // a running thug slips and falls (once per visit)
        for (const t of g.thugs) {
          if (!t.alive || t.down) continue;
          const on = inZone(Z, t.b.x, t.b.z) && Math.abs(t.b.y - Z.y) < 0.3;
          if (on && !t.onSlip && Math.hypot(t.b.vx, t.b.vz) > 1.4) { t.onSlip = true; t.takeHit({ b: { x: t.b.x - t.b.vx, z: t.b.z - t.b.vz } }, { trip: true, dmg: 0 }); this.log.slips++; }
          if (!on) t.onSlip = false;
        }
        if (Z.kind === 'oil' && Z.temp && Z.burnT <= 0 && Z.t > 0.1) { this.scene.remove(Z.mesh); this.scene.remove(Z.fire); Z.dead = true; }
        if (Z.kind === 'oil' && Z.burnT > 0) {
          Z.burnT -= dt;
          Z.fire.visible = Z.burnT > 0;
          Z.fire.scale.y = 1 + Math.sin(Z.t * 30) * 0.1;
          if (Math.floor(Z.t * 12) !== Math.floor((Z.t - dt) * 12)) g.fx.emit('spark', Z.cx + (Math.random() - 0.5) * Z.w, Z.y + 0.2, Z.cz + (Math.random() - 0.5) * Z.d, 2, 2);
          // fire ticks: 5 every half second (10 a second), the one hazard that ticks
          Z.tick = (Z.tick || 0) + dt;
          if (Z.tick >= 0.5) {
            Z.tick = 0;
            if (inZone(Z, b.x, b.z) && Math.abs(b.y - Z.y) < 0.4 && p.state !== 'moment') {
              // fire burns but doesn't push (a knock-back would carry him out between ticks)
              const vx = b.vx, vz = b.vz;
              p.invuln = 0;
              if (p.takeHit(Z.cx, Z.cz, HAZ.oil.dps / 2, false, null) === true) { g.onPlayerHurt(); this.log.burns++; }
              b.vx = vx; b.vz = vz;
            }
            for (const t of g.thugs) if (t.alive && t.state !== 'ko' && inZone(Z, t.b.x, t.b.z) && Math.abs(t.b.y - Z.y) < 0.4) t.takeHit({ b: { x: Z.cx, z: Z.cz } }, { dmg: 1 });
          }
        }
      } else if (Z.kind === 'stove') {
        for (const t of g.thugs) {
          if (!t.alive || !['hit', 'down', 'stagger'].includes(t.state) || t.stoveT > 0) continue;
          if (inZone(Z, t.b.x, t.b.z, t.b.r) && Math.abs(t.b.y - Z.y) < 1.2) {
            t.stoveT = 2.5; t.vulnerable = false;
            t.stagger(HAZ.stove.stun);
            const hx = t.b.x - Z.cx, hz = t.b.z - Z.cz, hl = Math.hypot(hx, hz) || 1;
            t.b.vx = (hx / hl) * 3; t.b.vz = (hz / hl) * 3;   // hops away from it
            g.fx.dust(t.b.x, t.b.y + 0.5, t.b.z, 6); g.audio.play('hiss'); g.hud.popup('HOT!', '#ff8a3a');
            this.log.stoveStuns++;
          }
        }
        for (const t of g.thugs) if (t.stoveT > 0) t.stoveT -= dt;
      } else if (Z.kind === 'crates') {
        // a crate drops where Kai is heading while he's in the zone
        if (inZone(Z, b.x, b.z) && Math.abs(b.y - Z.y) < 0.5) {
          Z.nextT -= dt;
          if (Z.nextT <= 0) {
            Z.nextT = 4.2;
            const x = b.x + b.vx * 0.6, z = b.z + b.vz * 0.6;
            // never within 4 m of a checkpoint
            if (!(this.L.checkpoints || []).some((cp) => Math.hypot(cp.x - x, cp.z - z) < HAZ.clearCheckpoint)) this.dropCrate(x, Z.y, z);
          }
        } else Z.nextT = Math.max(Z.nextT, 1.5);
      }
    }
    for (let i = this.list.length - 1; i >= 0; i--) if (this.list[i].dead) this.list.splice(i, 1);
    // fuses
    for (let i = this.fuses.length - 1; i >= 0; i--) {
      const s = this.fuses[i];
      s.fuse -= dt;
      if (Math.floor(s.fuse * 14) !== Math.floor((s.fuse + dt) * 14)) g.fx.spark(s.center.x, s.collider.maxY + 0.2, s.center.z, 1);
      s.mesh.visible = Math.floor(s.fuse * 10) % 2 === 0 || s.fuse < 0.3;
      if (s.fuse <= 0) { this.fuses.splice(i, 1); s.mesh.visible = true; this.explode(s); }
    }
    // falling crates
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.t += dt;
      const u = Math.min(1, f.t / HAZ.crate.warn);
      f.sh.scale.setScalar(0.15 + u * 0.85);
      f.box.position.y = f.y + HAZ.crate.from * (1 - u * u) + 0.33;
      if (u < 1) continue;
      this.falling.splice(i, 1);
      this.scene.remove(f.sh); this.scene.remove(f.box);
      g.fx.dust(f.x, f.y + 0.1, f.z, 10); g.fx.chips(f.x, f.y + 0.3, f.z, 6); g.audio.play('brk_wood');
      g.cam.shake = Math.max(g.cam.shake, 0.18);
      if (Math.hypot(b.x - f.x, b.z - f.z) < HAZ.crate.r && Math.abs(b.y - f.y) < 1.5) { if (this.hurtKai(f, HAZ.crate.dmg, true, f.x, f.z)) this.log.crateHits++; }
      for (const t of g.thugs) if (t.alive && !t.down && Math.hypot(t.b.x - f.x, t.b.z - f.z) < HAZ.crate.r && Math.abs(t.b.y - f.y) < 1.5) t.takeHit({ b: { x: f.x, z: f.z } }, { heavy: true, dmg: 2 });
      // it stays as a breakable crate (it may hold coins)
      if (g.breakables) g.breakables.addRuntime('crate', f.x, f.y, f.z, { drop: Math.random() < 0.5 ? 'coins' : 'none', noCount: true });
    }
  }
}
