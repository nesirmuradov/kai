// Plan 13: poles and ropes. The level lists them (W.poles, W.ropes, from builder.pole / builder.rope);
// this draws the ropes (6 short segments each, moved every frame), keeps each rope's swing going after
// Kai lets go, and answers the player's catch test. The swing itself is the player's 'swing' state.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { SWING, ZIP } from '../config.js';

const SEGS = 6;

// closest point on segment a-b to p (3D), with its parameter u in 0..1
function closestOnSeg(px, py, pz, ax, ay, az, bx, by, bz) {
  const dx = bx - ax, dy = by - ay, dz = bz - az;
  const L2 = dx * dx + dy * dy + dz * dz || 1;
  const u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy + (pz - az) * dz) / L2));
  const x = ax + dx * u, y = ay + dy * u, z = az + dz * u;
  return { x, y, z, u, d: Math.hypot(px - x, py - y, pz - z) };
}

export class SwingSystem {
  constructor(game, level, scene) {
    this.g = game;
    this.scene = scene;
    const W = level.W || {};
    this.poles = W.poles || [];
    this.ropes = (W.ropes || []).map((r) => this.makeRope(r));
    this.zips = W.zips || [];
    this.log = { catches: 0, releases: 0, drops: 0, kicks: 0, zips: 0, zipKicks: 0, zipEnds: 0, zipStops: 0, washing: 0 };
    // plan 14: washing on the lines, hanging under the cable (a breakable: it flies off as he passes)
    for (const Z of this.zips) {
      Z.items = [];
      for (let i = 0; i < Z.washing; i++) {
        const u = 0.25 + 0.5 * (Z.washing === 1 ? 0.5 : i / (Z.washing - 1));
        const x = Z.x0 + (Z.x1 - Z.x0) * u, y = Z.y0 + (Z.y1 - Z.y0) * u - Z.sag * 4 * u * (1 - u), z = Z.z0 + (Z.z1 - Z.z0) * u;
        const alongX = Math.abs(Z.dx) > Math.abs(Z.dz), c = [0x4a7ab0, 0xe0d0b0, 0xc84a3a, 0xf0f0e8][i % 4], c2 = [0xe0d0b0, 0x6a9a5a, 0xf0f0e8, 0x4a7ab0][i % 4];
        const shape = { boxes: alongX ? [[-0.28, -0.6, -0.02, 0.02, -0.02, 0.02, 'bkPlain', c], [0.06, -0.5, -0.02, 0.32, -0.02, 0.02, 'bkPlain', c2]]
                                      : [[-0.02, -0.6, -0.28, 0.02, -0.02, 0.02, 'bkPlain', c], [-0.02, -0.5, 0.06, 0.02, -0.02, 0.32, 'bkPlain', c2]],
                        sound: 'squelch', chips: [c, c2] };
        if (game.breakables) { const it = game.breakables.addRuntime('lineWash', x, y, z, { shape, drop: 'none', noCount: true }); it.hanging = true; Z.items.push(it); }
      }
    }
  }

  makeRope(r) {
    const mat = ps1Material({ color: r.color, lit: true });
    const segs = [];
    for (let i = 0; i < SEGS; i++) {
      const th = r.thick || 0.06;
      const m = new THREE.Mesh(new THREE.BoxGeometry(th, r.len / SEGS, th), mat);
      this.scene.add(m);
      segs.push(m);
    }
    let lantern = null;
    if (r.lantern) {
      lantern = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.3, 0.26), ps1Material({ color: 0xe0302a, lit: false }));
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.05, 0.3), ps1Material({ color: 0x2a2a2a, lit: true }));
      cap.position.y = 0.17; lantern.add(body, cap);
      this.scene.add(lantern);
    }
    if (r.hook) {
      // a cargo hook at the end of a chain
      lantern = new THREE.Group();
      const shank = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.3, 0.1), ps1Material({ color: 0x9a9ea4, lit: true }));
      const curl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.1), ps1Material({ color: 0x9a9ea4, lit: true }));
      curl.position.y = -0.17; lantern.add(shank, curl);
      this.scene.add(lantern);
    }
    // its swing: angle th in the plane along (dx, dz); w its speed (rad/s)
    const R = { ...r, segs, lantern, th: 0, w: 0, dx: 1, dz: 0, held: false, lockT: 0 };
    this.place(R);
    return R;
  }

  // the rope's point at distance s from the top
  pointAt(R, s) {
    const sn = Math.sin(R.th), cs = Math.cos(R.th);
    return { x: R.x + R.dx * sn * s, y: R.yTop - cs * s, z: R.z + R.dz * sn * s };
  }

  place(R) {
    const sn = Math.sin(R.th), cs = Math.cos(R.th), seg = R.len / SEGS;
    for (let i = 0; i < SEGS; i++) {
      const m = R.segs[i], c = this.pointAt(R, seg * (i + 0.5));
      m.position.set(c.x, c.y, c.z);
      // tilt the segment along the rope
      m.rotation.set(0, 0, 0);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(-R.dx * sn, cs, -R.dz * sn));
    }
    if (R.lantern) { const e = this.pointAt(R, R.len + 0.18); R.lantern.position.set(e.x, e.y, e.z); R.lantern.rotation.set(0, 0, 0); }
  }

  // ropes nobody holds keep swinging and slowly settle
  update(dt) {
    const g = SWING.ropeG;
    for (const R of this.ropes) {
      if (R.lockT > 0) R.lockT -= dt;
      if (R.held) continue;
      R.w += -(g / R.len) * Math.sin(R.th) * dt;
      R.w *= 1 - 0.35 * dt;
      R.th += R.w * dt;
      this.place(R);
    }
  }

  // Plan 14: the zip catch test (in the air): hands within 0.6 m of a line, not within 2 m of its low end
  findZip(pl) {
    const b = pl.b, hx = b.x, hy = b.y + SWING.hands, hz = b.z;
    let best = null;
    for (const Z of this.zips) {
      if (pl.lastZip === Z && this.g.time - pl.lastZipAt < ZIP.regrab) continue;
      const c = closestOnSeg(hx, hy, hz, Z.x0, Z.y0, Z.z0, Z.x1, Z.y1, Z.z1);
      if (c.d > ZIP.reach || (1 - c.u) * Z.len < ZIP.lowLock) continue;
      if (!best || c.d < best.d) best = { Z, s: c.u * Z.len, d: c.d };
    }
    return best;
  }

  // The catch test (called from the player in the air). Returns { kind, ... } or null.
  findCatch(pl) {
    const b = pl.b, hx = b.x, hy = b.y + SWING.hands, hz = b.z;
    const sp = Math.hypot(b.vx, b.vz);
    if (sp < SWING.catchSpeed && b.vy > -SWING.catchSpeed) return null;
    let best = null;
    for (const P of this.poles) {
      if (P.disabled) continue;   // plan 17: a pole that hasn't appeared yet
      if (pl.lastPole === P && this.g.time - pl.lastPoleAt < SWING.poleRegrab) continue;
      const c = closestOnSeg(hx, hy, hz, P.x0, P.y, P.z0, P.x1, P.y, P.z1);
      if (c.d > SWING.reach || c.u * P.len < 0.15 || (1 - c.u) * P.len < 0.15) continue;
      // moving across the bar (the swing goes the way he came from); falling onto it counts too
      const nx = -P.az, nz = P.ax, across = b.vx * nx + b.vz * nz;
      const dir = Math.abs(across) >= SWING.catchSpeed ? Math.sign(across) : 0;
      if (!dir) continue;
      if (!best || c.d < best.d) best = { kind: 'pole', P, x: c.x, y: P.y, z: c.z, d: c.d, nx: nx * dir, nz: nz * dir };
    }
    // plan 17: a neon sign's rail, only while it hangs whole, and only coming from its start side
    for (const S of (this.g.signs && this.g.signs.list) || []) {
      if (S.state !== 'hung' || (b.vx * S.dir) < SWING.catchSpeed) continue;
      const r = this.g.signs.railAt(S), hw = S.w / 2 - 0.2;
      const c = closestOnSeg(hx, hy, hz, r.x - r.ax * hw, r.y - r.ay * hw, r.z, r.x + r.ax * hw, r.y + r.ay * hw, r.z);
      if (c.d > SWING.reach) continue;
      if (!best || c.d < best.d) best = { kind: 'sign', S, u: (c.x - r.x) * r.ax + (c.y - r.y) * r.ay, d: c.d };
    }
    for (const R of this.ropes) {
      if (R.lockT > 0) continue;
      const top = this.pointAt(R, Math.max(0, R.len - SWING.ropeGrip)), end = this.pointAt(R, R.len);
      const c = closestOnSeg(hx, hy, hz, top.x, top.y, top.z, end.x, end.y, end.z);
      if (c.d > SWING.reach + 0.05 || sp < SWING.catchSpeed) continue;
      if (!best || c.d < best.d) best = { kind: 'rope', R, x: c.x, y: c.y, z: c.z, d: c.d, s: Math.hypot(c.x - R.x, c.y - R.yTop, c.z - R.z) };
    }
    return best;
  }
}
