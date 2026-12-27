// Plan 12: the bouncers' moving parts. The bounce itself is in player.js (each tagged box has its own speed);
// here: the umbrella folds for 1.5 s after a bounce, the dumpster lid flips open after one, the car alarm
// blinks and honks for 4 s and idle thugs within 12 m walk over to it, and Kai carries a rubbish bag for
// 2 s after climbing out of a dumpster.
import { THREE } from '../setup.js';
import { BOUNCE } from '../config.js';
import { ps1Material } from '../ps1/material.js';

export class BouncerSystem {
  constructor(game, level, scene) {
    this.g = game;
    this.scene = scene;
    this.list = (level.W && level.W.bouncers) || [];
    this.log = { bounces: {}, alarms: 0, lured: 0, folds: 0, lids: 0, bags: 0 };
    this.bagT = 0;
    this.bag = null;
  }

  // called by the player on each bounce (after the launch)
  onBounce(rec) {
    const g = this.g;
    this.log.bounces[rec.kind] = (this.log.bounces[rec.kind] || 0) + 1;
    if (rec.kind === 'umbrella') {
      // folds: no double bounce, and Kai drops through if he lands on it again in time
      rec.foldT = BOUNCE.fold;
      rec.col.active = false;
      this.log.folds++;
      this.shape(rec, 0.22, 2.6);
    } else if (rec.kind === 'dumpster') {
      // the lid flips open and stays open: the inside is a soft landing
      if (!rec.open) { rec.open = true; rec.col.active = false; this.log.lids++; this.openLid(rec); g.audio.play('brk_metal'); }
    } else if (rec.kind === 'car') {
      rec.alarmT = BOUNCE.alarm;
      rec.hornT = 0;
      this.log.alarms++;
      // idle thugs within 12 m turn and walk to it (never a boss, a mini-boss or a held-back enemy)
      for (const t of g.thugs) {
        if (!t.alive || t.boss || t.suspended || t.state !== 'patrol') continue;
        if (Math.hypot(t.b.x - rec.x, t.b.z - rec.z) > BOUNCE.lure) continue;
        t.lure = { x: rec.x, z: rec.z, t: BOUNCE.alarm + 2 };
        this.log.lured++;
      }
    } else if (rec.kind === 'drum') {
      g.audio.play('boom');
      g.cam.shake = Math.max(g.cam.shake, 0.08);
    }
    rec.col.wobble = 1;
  }

  // the umbrella's canopy: squeezed narrow and tall about its own middle (folded), or back to normal
  shape(rec, sxz, sy) {
    const m = rec.entry && rec.entry.mesh;
    if (!m) return;
    const cx = rec.x, cy = rec.top - 0.1, cz = rec.z;
    m.scale.set(sxz, sy, sxz);
    m.position.set(cx * (1 - sxz), cy * (1 - sy), cz * (1 - sxz));
  }

  openLid(rec) {
    const m = rec.entry && rec.entry.mesh;
    if (!m) return;
    const H = rec.along === 'z' ? new THREE.Vector3(rec.x - 0.6, rec.top, rec.z) : new THREE.Vector3(rec.x, rec.top, rec.hinge.z);
    const e = rec.along === 'z' ? new THREE.Euler(0, 0, 1.9) : new THREE.Euler(-1.9, 0, 0);
    m.rotation.copy(e);
    m.position.copy(H).sub(H.clone().applyEuler(e));
  }

  update(dt) {
    const g = this.g, p = g.player;
    for (const rec of this.list) {
      if (rec.foldT > 0) {
        rec.foldT -= dt;
        if (rec.foldT <= 0) { rec.col.active = true; this.shape(rec, 1, 1); }
      }
      if (rec.alarmT > 0) {
        rec.alarmT -= dt;
        rec.hornT -= dt;
        if (rec.hornT <= 0) { g.audio.play('horn'); rec.hornT = 0.6; }
        const on = rec.alarmT > 0 && Math.floor(rec.alarmT * 4) % 2 === 0;
        for (const L of rec.lights || []) if (L.mesh) L.mesh.visible = on;
      } else for (const L of rec.lights || []) if (L.mesh && !L.mesh.visible) L.mesh.visible = true;
    }
    // the rubbish bag: on his shoulder for 2 s once he has climbed out of a dumpster (lands outside it)
    const gr = p.b.grounded && p.b.ground;
    if (gr && p.b.ground.bounceKind === 'binSoft') this.inBin = true;
    else if (gr && this.inBin) { this.inBin = false; this.giveBag(); }
    this.wasOnBin = gr && p.b.ground.bounceKind === 'binSoft';
    if (this.bagT > 0) {
      this.bagT -= dt;
      if (this.bagT <= 0 && this.bag) { this.bag.parent && this.bag.parent.remove(this.bag); }
    }
  }

  giveBag() {
    const p = this.g.player;
    if (!this.bag) {
      this.bag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.45, 0.35), ps1Material({ color: 0x28282a, lit: true }));
      this.bag.position.set(0.22, 1.55, -0.05);
    }
    p.c.root.add(this.bag);
    this.bagT = BOUNCE.bag;
    this.log.bags++;
  }
}
