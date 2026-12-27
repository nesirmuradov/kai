// Plan 17: the neon sign that breaks loose. A big sign hangs over a gap, held back toward the start side by a
// bracket. Kai grabs its lower rail (the swing state, kind 'sign': src/game/player.js); 0.4 s later the
// bracket snaps with sparks, the sign drops 0.5 m and swings him across on its cables (1.4 s to the far
// end, where it rides higher than it started: let go in the last 0.4 s and he lands on the far roof). On
// the third swing the second bracket goes: the sign falls and smashes, its light goes out, and a pole
// (plan 13) appears in its place so the gap can still be crossed.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';

export const SIGN = { snapAfter: 0.4, drop: 0.5, period: 2.8, breakAt: 2.75 };   // breakAt: in periods (the third swing, over the gap)
const D2R = Math.PI / 180;

export class SignSystem {
  constructor(game, level, scene) {
    this.g = game;
    this.scene = scene;
    this.list = ((level.W && level.W.signs) || []).map((o) => this.make(o, level));
    this.log = { grabs: 0, snaps: 0, falls: 0 };
  }

  make(o, level) {
    const S = { ...o, state: 'hung', t: 0, py0: o.py, th: o.th0 * D2R, grabT: -1, prev: null, vel: { x: 0, y: 0, z: 0 } };
    // the sign: a panel above its rail, with a neon face and two cables to the pivot
    const g = new THREE.Group();
    const panel = new THREE.Mesh(new THREE.BoxGeometry(o.w, o.h, 0.18), ps1Material({ color: 0x2a2a30, lit: true }));
    panel.position.set(0, o.h / 2, 0); g.add(panel);
    const face = new THREE.Mesh(new THREE.BoxGeometry(o.w - 0.3, o.h - 0.3, 0.04), ps1Material({ color: o.color ?? 0xff3a6a, lit: false }));
    face.position.set(0, o.h / 2, 0.1); g.add(face);
    const rail = new THREE.Mesh(new THREE.BoxGeometry(o.w + 0.1, 0.08, 0.12), ps1Material({ color: 0x9a9ea4, lit: true }));
    g.add(rail);
    S.mesh = g; S.face = face;
    S.cables = [0, 1].map(() => { const c = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1, 0.04), ps1Material({ color: 0x3a3c40, lit: true })); this.scene.add(c); return c; });
    this.scene.add(g);
    // its light (in the area's lights list: characters are lit by it; it goes when the sign falls)
    S.light = { pos: new THREE.Vector3(o.px, o.py - o.R, o.pz + 0.6), color: [1, 0.3, 0.5], power: 0.9, range: 4.5 };
    level.lights.push(S.light);
    S.lights = level.lights;
    this.place(S);
    return S;
  }

  // the rail's centre and direction for the sign's angle
  railAt(S) {
    const sn = Math.sin(S.th), cs = Math.cos(S.th);
    return { x: S.px + S.dir * S.R * sn, y: S.py - S.R * cs, z: S.pz, ax: S.dir * cs, ay: sn };
  }
  // a point on the rail, u metres from its centre along it
  grip(S, u) { const r = this.railAt(S); return { x: r.x + r.ax * u, y: r.y + r.ay * u, z: r.z }; }

  place(S) {
    const r = this.railAt(S);
    S.mesh.position.set(r.x, r.y, r.z);
    S.mesh.rotation.set(0, 0, S.dir * S.th);
    // cables from the pivot to the panel's top corners
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1, tx = r.x + r.ax * s * S.w * 0.4 - S.dir * Math.sin(S.th) * S.h, ty = r.y + r.ay * s * S.w * 0.4 + Math.cos(S.th) * S.h;
      const c = S.cables[i], dx = S.px - tx, dy = S.py - ty, l = Math.hypot(dx, dy);
      if (S.state === 'fallen') { c.visible = false; continue; }
      c.scale.y = Math.max(0.05, l); c.position.set((S.px + tx) / 2, (S.py + ty) / 2, S.pz); c.rotation.set(0, 0, Math.atan2(-dx, dy));
    }
  }

  // Kai has grabbed it (from the player's catch)
  grabbed(S) { this.log.grabs++; if (S.state === 'hung') S.grabT = 0; }

  update(dt) {
    const g = this.g;
    for (const S of this.list) {
      const r0 = this.railAt(S);
      if (S.state === 'hung' && S.grabT >= 0) {
        S.grabT += dt;
        if (S.grabT >= SIGN.snapAfter) {
          // the bracket snaps: sparks, a 0.5 m drop, and the swing
          S.state = 'swing'; S.t = 0; S.py = S.py0 - SIGN.drop; this.log.snaps++;
          g.fx.spark(r0.x - S.dir * S.w * 0.4, S.py0, S.pz, 18); g.audio.play('snap'); g.audio.play('buzz');
          g.cam.shake = Math.max(g.cam.shake, 0.15);
        }
      } else if (S.state === 'swing') {
        S.t += dt;
        // from th0 to th1 in half a period and back (it rides higher on the far side: the snap's kick)
        const k = (1 - Math.cos(2 * Math.PI * S.t / SIGN.period)) / 2;
        S.th = (S.th0 + (S.th1 - S.th0) * k) * D2R;
        if (S.flickerT === undefined || (S.flickerT -= dt) <= 0) { S.flickerT = 0.1 + Math.random() * 0.4; S.face.visible = Math.random() > 0.2; S.light.power = S.face.visible ? 0.9 : 0.2; }
        if (S.t >= SIGN.breakAt * SIGN.period) this.fall(S);
      } else if (S.state === 'fallen') {
        S.fallV -= 22 * dt; S.fallY += S.fallV * dt; S.mesh.position.y = S.fallY; S.mesh.rotation.x += dt * 1.5;
        if (S.fallY <= S.groundY + 0.3 && !S.smashed) {
          S.smashed = true; S.mesh.visible = false;
          const p = S.mesh.position; g.fx.chips(p.x, S.groundY + 0.5, p.z, 30); g.fx.dust(p.x, S.groundY + 0.3, p.z, 16); g.fx.spark(p.x, S.groundY + 0.6, p.z, 20);
          g.audio.play('crash'); g.cam.shake = Math.max(g.cam.shake, 0.3);
        }
      }
      if (S.state !== 'fallen') this.place(S);
      const r1 = this.railAt(S);
      S.vel = { x: (r1.x - r0.x) / Math.max(dt, 1e-4), y: (r1.y - r0.y) / Math.max(dt, 1e-4), z: 0 };
    }
  }

  // the second bracket goes: the sign falls (Kai drops off it if he's still there), the light goes out, the pole appears
  fall(S) {
    const g = this.g, p = g.player;
    S.state = 'fallen'; S.fallV = 0; S.fallY = S.mesh.position.y; this.log.falls++;
    S.groundY = S.groundAt ?? 0;
    for (const c of S.cables) c.visible = false;
    const i = S.lights.indexOf(S.light); if (i >= 0) S.lights.splice(i, 1);
    g.audio.play('snap');
    if (p.state === 'swing' && p.sw && p.sw.kind === 'sign' && p.sw.S === S) p.swingDrop();
    if (S.pole) {
      S.pole.disabled = false;
      const P = S.pole, len = P.len, m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(P.ax) * len + 0.1, 0.1, Math.abs(P.az) * len + 0.1), ps1Material({ color: 0xc8c0a8, lit: true }));
      m.position.set((P.x0 + P.x1) / 2, P.y, (P.z0 + P.z1) / 2); this.scene.add(m); S.poleMesh = m;
    }
  }
}
