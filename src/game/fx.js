// Particles (dust, sparks, wood chips), blob shadows, and the golden dragon pickups.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { groundBelow } from './physics.js';

const KINDS = {
  dust: { color: 0x4e5664, grav: -0.5, drag: 3.6, life: 0.45, size: 0.09, grow: 1.6 },
  spark: { color: 0xffe9a0, grav: 6, drag: 2.5, life: 0.28, size: 0.09, grow: -0.8 },
  chip: { color: 0x8a6a3a, grav: 18, drag: 0.6, life: 0.9, size: 0.12, grow: 0 },
  gold: { color: 0xffd040, grav: 4, drag: 1.5, life: 0.7, size: 0.1, grow: -0.5 },
  splash: { color: 0xa8c8d8, grav: 14, drag: 0.8, life: 0.7, size: 0.12, grow: -0.3 },
  parry: { color: 0x7ff4ff, grav: 3, drag: 2.2, life: 0.4, size: 0.11, grow: -0.6 },
  tell: { color: 0xff3a24, grav: 0, drag: 6, life: 0.3, size: 0.11, grow: -0.7 },   // combat pillar: a thug's wind-up
};

export class FX {
  constructor(scene, tex) {
    this.scene = scene;
    this.tex = tex;
    this.pool = [];
    this.live = [];
    const geo = new THREE.BoxGeometry(1, 1, 1);
    this.mats = {};
    for (const [k, v] of Object.entries(KINDS)) this.mats[k] = ps1Material({ color: v.color, fog: true });
    for (let i = 0; i < 160; i++) {
      const m = new THREE.Mesh(geo, this.mats.dust);
      m.visible = false;
      scene.add(m);
      this.pool.push({ m, vx: 0, vy: 0, vz: 0, life: 0, max: 1, kind: KINDS.dust, s0: 0.1, spin: 0 });
    }
    this.shadowMat = ps1Material({ map: tex.shadow, transparent: true, depthWrite: false, color: 0xffffff });
    this.shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.shadows = [];
  }

  emit(kind, x, y, z, n, speed = 2) {
    const K = KINDS[kind];
    for (let i = 0; i < n; i++) {
      const p = this.pool.find((q) => q.life <= 0);
      if (!p) return;
      const a = Math.random() * Math.PI * 2, u = Math.random();
      p.vx = Math.cos(a) * speed * (0.3 + u);
      p.vz = Math.sin(a) * speed * (0.3 + u);
      p.vy = speed * (0.4 + Math.random() * 0.8) * (kind === 'dust' ? 0.3 : 1);
      p.life = p.max = K.life * (0.7 + Math.random() * 0.6);
      p.kind = K;
      p.s0 = K.size * (0.7 + Math.random() * 0.6);
      p.spin = (Math.random() - 0.5) * 12;
      p.m.material = this.mats[kind];
      p.m.position.set(x, y, z);
      p.m.visible = true;
      this.live.push(p);
    }
  }
  dust(x, y, z, n) { this.emit('dust', x, y, z, n, 1.6); }
  spark(x, y, z, n = 8) { this.emit('spark', x, y, z, n, 4.5); }
  chips(x, y, z, n = 14) { this.emit('chip', x, y, z, n, 4.2); }
  gold(x, y, z, n = 16) { this.emit('gold', x, y, z, n, 3.5); }
  splash(x, y, z, n = 18) { this.emit('splash', x, y, z, n, 4.2); }
  tell(x, y, z, n = 7) { this.emit('tell', x, y, z, n, 1.4); }
  parry(x, y, z, n = 14) { this.emit('parry', x, y, z, n, 5); this.emit('gold', x, y, z, Math.ceil(n / 2), 4); }

  addShadow(target, size = 0.95) {
    const m = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    m.renderOrder = 2;
    this.scene.add(m);
    this.shadows.push({ m, target, size });
  }

  update(dt, colliders) {
    for (let i = this.live.length - 1; i >= 0; i--) {
      const p = this.live[i];
      p.life -= dt;
      if (p.life <= 0) { p.m.visible = false; this.live.splice(i, 1); continue; }
      const K = p.kind;
      p.vy -= K.grav * dt;
      const d = Math.max(0, 1 - K.drag * dt);
      p.vx *= d; p.vz *= d;
      p.m.position.x += p.vx * dt; p.m.position.y += p.vy * dt; p.m.position.z += p.vz * dt;
      p.m.rotation.x += p.spin * dt; p.m.rotation.y += p.spin * dt * 0.7;
      const age = 1 - p.life / p.max;
      const s = Math.max(0.01, p.s0 * (1 + K.grow * age) * (K.grow >= 0 ? 1 - age * 0.6 : 1));
      p.m.scale.setScalar(s);
    }
    for (const sh of this.shadows) {
      const t = sh.target();
      if (!t || t.hidden) { sh.m.visible = false; continue; }
      const gy = groundBelow(t.x, t.y + 0.2, t.z, colliders, 0.05);
      if (gy < -50) { sh.m.visible = false; continue; }
      sh.m.visible = true;
      const h = Math.max(0, t.y - gy);
      sh.m.position.set(t.x, gy + 0.025, t.z);
      sh.m.scale.setScalar(sh.size * Math.max(0.4, 1 - h * 0.12));
    }
  }
}

// Golden dragon idol: a coiled gold body, horned head and a red pearl. Our own design.
export function makeDragon() {
  const g = new THREE.Group();
  const gold = ps1Material({ color: 0xf0c040, lit: true });
  const dark = ps1Material({ color: 0xa8761c, lit: true });
  const red = ps1Material({ color: 0xff3a24, fog: true });
  const segGeo = new THREE.CylinderGeometry(0.075, 0.09, 0.2, 6);
  for (let i = 0; i < 9; i++) {
    const a = i * 0.85;
    const s = new THREE.Mesh(segGeo, i % 2 ? gold : dark);
    s.position.set(Math.cos(a) * 0.2, 0.08 + i * 0.075, Math.sin(a) * 0.2);
    s.rotation.set(0.9, -a, 0.3);
    s.scale.setScalar(1 - i * 0.05);
    g.add(s);
  }
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.3, 5), gold);
  head.position.set(0.05, 0.82, 0.12);
  head.rotation.x = 1.6;
  g.add(head);
  for (const sx of [-1, 1]) {
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.18, 4), dark);
    horn.position.set(0.05 + sx * 0.07, 0.92, 0.04);
    horn.rotation.set(-0.6, 0, -sx * 0.4);
    g.add(horn);
  }
  const pearl = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), red);
  pearl.position.set(0.05, 0.84, 0.42);
  g.add(pearl);
  g.userData = { gold, dark, pearl };
  return g;
}
