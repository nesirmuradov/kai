// The little training room behind the MOVES page and the tutorial (18 Dec 2026): Kai shows the chosen move live, on a
// Red Fist where it needs one, over and over. It stands far under the map with its own figures, so the game's Kai, his
// clip and the level are never touched; made the first time it's opened.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { Character } from '../anim/rig.js';
import { currentStyle } from './costumes.js';
import { MOVES } from './movelist.js';

const Y = -300, GAP = 1.15;
const box = (w, h, d, color, x, y, z, parent) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ps1Material({ color, lit: false, fog: false })); m.position.set(x, y, z); parent.add(m); return m; };

export class Studio {
  constructor(game, scene, opts) { this.g = game; this.scene = scene; this.o = opts; this.on = false; this.id = null; this.t = 0; }

  build() {
    const G = this.group = new THREE.Group(); G.position.set(0, Y, 0); this.scene.add(G);
    for (let i = 0; i < 16; i++) box(0.72, 0.1, 9, i % 2 ? 0x4a3020 : 0x53371f, -5.6 + i * 0.74, -0.05, 0, G);          // floor boards
    box(14, 5, 0.1, 0x3a1a18, 0, 2.5, -2.4, G);                                                                          // a dark red wall
    box(14, 0.12, 0.14, 0x1c0f0c, 0, 0.9, -2.33, G); box(14, 0.3, 0.14, 0x1c0f0c, 0, 0.15, -2.33, G);
    for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) box(0.16, 5, 0.18, 0x1c0f0c, x, 2.5, -2.3, G);
    const sun = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), ps1Material({ color: 0xb03020, lit: false, fog: false })); sun.position.set(-1.3, 2.1, -2.32); G.add(sun);
    for (const x of [-3.4, 0.9]) { box(0.02, 0.7, 0.02, 0x201410, x, 3.0, -1.9, G); const l = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), ps1Material({ color: 0xff7a3a, lit: false, fog: false })); l.position.set(x, 2.55, -1.9); G.add(l); }
    const fig = (style) => { const c = new Character(this.o.lib, this.o.moves, this.o.rest, style); this.scene.add(c.root); return c; };
    this.kai = fig(currentStyle()); this.foe = fig('thugRed');
    const bat = this.bat = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.028, 0.9, 7), ps1Material({ color: 0xc8a060, lit: false, fog: false }));
    const holder = this.batIn = new THREE.Group(); holder.add(bat); bat.position.y = 0.4; holder.scale.setScalar(100); holder.position.set(9, 9, 2); holder.rotation.set(0, 0, Math.PI / 2);
    this.kai.bones[this.kai.boneIndex.RightHand].add(holder);
    this.lights = [{ pos: new THREE.Vector3(-1.6, Y + 2.6, 2.6), color: [1, 0.93, 0.82], power: 2.1, range: 9 }, { pos: new THREE.Vector3(2.2, Y + 2.2, 1.6), color: [0.75, 0.82, 1], power: 1.1, range: 8 }];
  }

  // show one move (an id from movelist.js); cam: how far right of him the camera looks (the panel covers the right side)
  show(id, once = false) {
    if (!this.group) this.build();
    this.on = true; this.group.visible = this.kai.root.visible = true;
    if (this.id === id && !once) return;
    this.id = id; this.loops = 0; this.mv = MOVES.find((m) => m.id === id) || MOVES[0];
    const D = this.mv.demo; this.kai.setStyle(D.gold ? 'kaiGold' : currentStyle());
    this.foe.setStyle(D.who || 'thugRed'); this.batIn.visible = !!D.bat;
    this.plan = this.schedule(D); this.restart();
  }
  hide() {
    if (!this.on) return;
    this.on = false; this.id = null;
    if (this.group) { this.group.visible = this.kai.root.visible = this.foe.root.visible = false; }
    this.g.cam.override = null; this.g.cam.apply(0);
  }

  // the steps laid out in time: when each starts and ends, when each blow lands, how he moves
  schedule(D) {
    const M = this.o.moves, out = [], hits = []; let t = 0.35, x = 0, y = 0;
    D.steps.forEach((s, i) => {
      const m = s.m === 'loco' ? null : M[s.m]; if (!m && s.m !== 'loco') return;
      const rate = s.rate ?? (m ? m.rate : 1), next = D.steps[i + 1];
      const air = s.hop != null || s.from != null || s.drop != null;
      let dur = s.hold ?? (m ? (next && m.cancel ? m.cancel : m.end || m.clip.duration) / rate : 1);
      if (s.hop) dur = (s.part ?? 1) * Math.sqrt(8 * s.hop / 20);                         // a hop of that height
      if (s.drop) dur = Math.sqrt(2 * s.drop / (s.quick ? 60 : 20));
      const e = { ...s, t0: t, t1: t + dur, rate, x0: x, x1: x + (s.dash || 0), y0: s.from ?? y, air, m: s.m };
      if (s.from != null && !s.drop) e.fall = true;
      out.push(e); x = e.x1; y = s.hop && s.part ? s.hop : s.rise ? y + s.rise : 0;
      const land = s.foe || 'hit';
      if (!D.solo && land !== 'none') {
        if (s.at != null) hits.push({ t: t + s.at, kind: land });
        else if (m && m.strikes && m.strikes.length) {
          if (m.loop) for (let k = 0, q = 0.12; q < dur - 0.02; k++, q += 0.2) hits.push({ t: t + q, kind: q + 0.2 >= dur - 0.02 ? land : 'hit' });
          else m.strikes.forEach((st, k) => hits.push({ t: t + st.t / rate, kind: k === m.strikes.length - 1 ? land : 'hit' }));
        } else if (land === 'down') hits.push({ t: t + (s.drop ? dur : 0.2), kind: land });
      }
      t += dur;
    });
    const foe = (D.foe || []).map((f) => ({ ...f, t0: 0.35 }));
    const down = hits.some((h) => h.kind === 'down');
    return { steps: out, hits, foe, total: t + (down ? 1.7 : 1.0) };
  }
  restart() {
    this.t = 0; this.si = -1; this.hi = 0; this.fi = 0; this.lit = -1;
    this.kai.setProcedural(null, 0, 0.01);
    this.kai.play(this.mv.demo.solo || !this.o.moves.guard ? 'idle' : 'guard', { fade: 0.15 });
    this.foe.play(this.mv.demo.who ? 'idle' : 'guard', { fade: 0.12 });
    this.foe.flash = 0;
  }

  update(dt) {
    if (!this.on) return;
    this.t += dt;
    const P = this.plan, D = this.mv.demo, k = this.kai;
    if (this.t >= P.total) { this.loops++; this.restart(); }
    while (this.si + 1 < P.steps.length && P.steps[this.si + 1].t0 <= this.t) {
      const s = P.steps[++this.si];
      if (s.key != null) this.lit = s.key;
      if (s.m === 'loco') { k.setLocoSpeed(s.speed || 0); k.play('loco', { fade: 0.12 }); }
      else k.play(s.m, { fade: 0.07, rate: s.rate });
    }
    const cur = this.si >= 0 ? P.steps[this.si] : null;
    let x = 0, y = 0;
    if (cur) {
      const u = Math.max(0, Math.min(1, (this.t - cur.t0) / (cur.t1 - cur.t0)));
      x = cur.x0 + (cur.x1 - cur.x0) * u;
      if (cur.hop) { const w = u * (cur.part ?? 1); y = 4 * cur.hop * w * (1 - w); }
      else if (cur.drop) y = cur.drop * (1 - u * u);
      else if (cur.rise) y = cur.rise * u;
      else if (cur.fall) y = cur.y0 * (cur.hold ? (u < 0.75 ? 1 - 0.35 * u : 0.74 * (1 - (u - 0.75) / 0.25)) : 1 - u * u);
      // done: back to his stance
      if (this.si === P.steps.length - 1 && this.t > cur.t1 + 0.02 && !this.rested) { this.rested = true; this.lit = -1; if (cur.m === 'loco') k.setLocoSpeed(0); if (cur.m !== 'blockRaise') k.play(D.solo ? 'idle' : 'guard', { fade: 0.2 }); }
      if (this.t < cur.t1) this.rested = false;
    } else this.rested = false;
    while (this.hi < P.hits.length && P.hits[this.hi].t <= this.t) {
      const h = P.hits[this.hi++]; this.foe.flash = 0.06;
      this.foe.play(h.kind === 'down' ? 'knockdown' : h.kind === 'heavy' ? 'hitHeavy' : 'hitLight', { fade: 0.04 });
    }
    while (this.fi < P.foe.length && P.foe[this.fi].t0 <= this.t) { const f = P.foe[this.fi++]; this.foe.play(f.m, { fade: 0.08 }); }
    const gap = D.gap ?? GAP, mid = gap / 2 - Math.max(0, gap - GAP) * 0.28;
    const kx = (D.solo ? 0 : mid - gap) + x;
    k.root.position.set(kx, Y + y, 0); k.root.rotation.y = D.solo && cur && cur.m === 'wallClimb' ? Math.PI * 0.85 : D.solo ? 0.9 : Math.PI / 2;
    this.foe.root.visible = !D.solo; this.foe.root.position.set(mid, Y, 0); this.foe.root.rotation.y = -Math.PI / 2;
    if (D.bat) this.batIn.visible = !(cur && cur.throws && this.t > P.hits[0]?.t - 0.1 && this.t < P.total);
    k.update(dt); this.foe.update(dt); k.lightFrom(this.lights); this.foe.lightFrom(this.lights);
    // he stands in the middle of what the panel leaves free (the left 46%)
    const W = this.g.pipe.w, H = this.g.pipe.h, dist = 4.7, fov = 40, half = Math.tan(fov * Math.PI / 360) * dist * (W / H), off = half * 0.53;
    this.g.cam.override = { pos: [off, Y + 1.55, dist], look: [off, Y + 1.12, 0], fov };
    this.g.cam.apply(0);
  }
}
