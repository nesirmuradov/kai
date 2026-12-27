// Coins (plan 25, first part; audit fix 2: a trail of coins along each main path).
// - Trail coins sit along the main path from trails.js, spinning, and never run out.
// - Drop coins hop out of things (breakables, enemies, spots) and vanish after 12 s (they blink at the end).
// - Walk within 1.2 m to pick one up (3 m with the shop's coin pull). Saved the moment it's picked up.
// One shared geometry and material; each coin is its own small mesh, culled off screen.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { groundBelow } from './physics.js';
import { addCoins, loadSave } from './save.js';
import { TRAILS } from './trails.js';

export const COIN = { pickup: 1.2, pull: 3.0, life: 12, gap: 2.2, float: 0.55 };

let GEO = null, MAT = null, EDGE = null, MARK = null;
function coinMesh() {
  if (!GEO) {
    GEO = new THREE.CylinderGeometry(0.17, 0.17, 0.05, 8);
    GEO.rotateX(Math.PI / 2);
    MAT = ps1Material({ color: 0xf0c040, fog: true });
    EDGE = new THREE.CylinderGeometry(0.07, 0.07, 0.06, 6);
    EDGE.rotateX(Math.PI / 2);
    MARK = ps1Material({ color: 0xa8761c });
  }
  const m = new THREE.Mesh(GEO, MAT);
  const mark = new THREE.Mesh(EDGE, MARK);
  m.add(mark);
  return m;
}

// is the point inside a solid box (a coin must never sit in a wall)?
function inside(x, y, z, cols) {
  for (const c of cols) {
    if (!c.active || c.tag === 'platform') continue;
    if (x > c.minX + 0.05 && x < c.maxX - 0.05 && z > c.minZ + 0.05 && z < c.maxZ - 0.05 && y > c.minY && y < c.maxY - 0.02) return true;
  }
  return false;
}

export class CoinSystem {
  constructor(game, scene) {
    this.g = game;
    this.scene = scene;
    this.coins = [];
    this.got = 0;          // picked up this visit
    this.sfxT = 0;
    this.enabled = true;
  }

  // lay the trail for this area (map numbers in trails.js: [E, N, H] points, x = E, z = -N, y = H)
  layTrail(areaKey) {
    const lines = TRAILS[areaKey] || [];   // a scene may have no trail but still have air coins (plan 21)
    const cols = this.g.level.colliders;
    let n = 0;
    for (const line of lines) {
      for (let i = 0; i < line.length - 1; i++) {
        const [e0, n0, h0] = line[i], [e1, n1, h1] = line[i + 1];
        const len = Math.hypot(e1 - e0, n1 - n0);
        const steps = Math.max(1, Math.round(len / COIN.gap));
        for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
          const u = s / steps, x = e0 + (e1 - e0) * u, z = -(n0 + (n1 - n0) * u), h = h0 + (h1 - h0) * u;
          const gy = groundBelow(x, h + 0.7, z, cols, 0.12);
          if (!(gy > h - 0.8)) continue;                 // a gap or a drop: no coin
          const y = gy + COIN.float;
          if (inside(x, y, z, cols) || inside(x, gy + 0.2, z, cols)) continue;
          this.add(x, y, z, { trail: true });
          n++;
        }
      }
    }
    // plan 02: coins in the air along wall runs, placed exactly (no floor snap)
    for (const line of this.g.level.airCoins || []) {
      for (let i = 0; i < line.length - 1; i++) {
        const [e0, n0, h0] = line[i], [e1, n1, h1] = line[i + 1];
        const steps = Math.max(1, Math.round(Math.hypot(e1 - e0, n1 - n0) / 1.4));
        for (let s = i === 0 ? 0 : 1; s <= steps; s++) {
          const u = s / steps;
          this.add(e0 + (e1 - e0) * u, h0 + (h1 - h0) * u, -(n0 + (n1 - n0) * u), { trail: true, air: true });
          n++;
        }
      }
    }
    this.trailCount = n;
    return n;
  }

  add(x, y, z, o = {}) {
    const mesh = coinMesh();
    mesh.position.set(x, y, z);
    mesh.rotation.y = (x + z) * 0.7;
    mesh.userData.cutHide = true; this.scene.add(mesh);
    const c = { x, y, z, vx: 0, vy: 0, vz: 0, mesh, trail: !!o.trail, air: !!o.air, value: o.value ?? 1, life: o.trail ? Infinity : (o.life ?? COIN.life), resting: !!o.trail, got: false };
    this.coins.push(c);
    return c;
  }

  // n coins hop out of a point (a broken crate, a knocked-out thug)
  drop(x, y, z, n = 1, o = {}) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 1.2 + Math.random() * 1.6;
      const c = this.add(x, y + 0.3, z, o);
      c.vx = Math.cos(a) * sp; c.vz = Math.sin(a) * sp; c.vy = 3.6 + Math.random() * 1.8;
    }
  }

  update(dt) {
    const g = this.g, p = g.player;
    if (!p) return;
    const b = p.b, cols = g.level.colliders;
    const pull = (loadSave().shop?.coinPull ? COIN.pull : 0);
    this.sfxT = Math.max(0, this.sfxT - dt);
    for (let i = this.coins.length - 1; i >= 0; i--) {
      const c = this.coins[i];
      c.mesh.rotation.y += dt * 4;
      if (!c.resting) {
        c.vy -= 22 * dt;
        const nx = c.x + c.vx * dt, nz = c.z + c.vz * dt, ny = c.y + c.vy * dt;
        if (!inside(nx, ny, nz, cols)) { c.x = nx; c.z = nz; } else { c.vx *= -0.3; c.vz *= -0.3; }
        c.y = ny;
        const gy = groundBelow(c.x, c.y + 0.3, c.z, cols, 0.05);
        if (c.vy < 0 && c.y < gy + 0.18) {
          c.y = gy + 0.18;
          if (c.vy < -2.5) { c.vy *= -0.35; c.vx *= 0.6; c.vz *= 0.6; } else { c.vy = 0; c.vx = 0; c.vz = 0; c.resting = true; c.y = gy + 0.3; }
        }
        if (c.y < (g.level.fallY ?? -20)) c.life = 0;
      }
      if (c.life !== Infinity) {
        c.life -= dt;
        if (c.life < 2) c.mesh.visible = Math.floor(c.life * 10) % 2 === 0;
        if (c.life <= 0) { this.remove(i); continue; }
      }
      // pick up (Kai's middle against the coin)
      const dx = b.x - c.x, dz = b.z - c.z, dy = b.y + 0.8 - c.y;
      const d = Math.hypot(dx, dz);
      if (pull && d < pull && d > COIN.pickup && Math.abs(dy) < 2) {
        const k = Math.min(1, dt * 9);
        c.x += dx * k; c.z += dz * k; c.y += dy * k * 0.5;
      }
      if (this.enabled && d < COIN.pickup && Math.abs(dy) < 1.3) this.collect(i);
    }
  }

  collect(i) {
    const c = this.coins[i], g = this.g;
    const total = addCoins(c.value);
    this.got += c.value;
    g.hud.coinFlash(total);
    if (this.sfxT <= 0) { g.audio.play('coin'); this.sfxT = 0.06; }
    g.fx.gold(c.x, c.y, c.z, 3);
    this.remove(i);
  }

  remove(i) {
    const c = this.coins[i];
    this.scene.remove(c.mesh);
    this.coins.splice(i, 1);
  }
}
