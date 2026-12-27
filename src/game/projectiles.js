// Plan 09: thrown bottles (the bottle thrower). Each flies in an arc to where Kai was going; a shadow
// circle marks the landing spot for its last 0.6 s. 10 damage in a 0.8 m circle (thugs too: 1).
// A perfect parry as it lands (guard pressed within 0.18 s) sends it straight back and knocks the
// thrower out.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';

export const BOTTLE = { flight: 0.95, warn: 0.6, radius: 0.8, damage: 10, thugDamage: 1, parryWindow: 0.18, back: 0.45 };

export class Projectiles {
  constructor(game, scene, tex) {
    this.g = game;
    this.scene = scene;
    this.list = [];
    this.log = { thrown: 0, hits: 0, parried: 0, missed: 0 };
    this.geo = new THREE.CylinderGeometry(0.05, 0.06, 0.26, 6);
    this.mat = ps1Material({ color: 0x2a7a3a });
    this.shadowGeo = new THREE.CircleGeometry(BOTTLE.radius, 12).rotateX(-Math.PI / 2);
    this.shadowMat = ps1Material({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false });
    this.lastThrow = -9;
  }

  // one thrower at a time: a throw needs 1.1 s since the last one (any thrower)
  canThrow() { return this.g.time - this.lastThrow > 1.1; }

  throwBottle(owner, from, to) {
    const m = new THREE.Mesh(this.geo, this.mat);
    m.position.copy(from);
    this.scene.add(m);
    const sh = new THREE.Mesh(this.shadowGeo, this.shadowMat);
    sh.position.set(to.x, to.y + 0.03, to.z);
    sh.visible = false;
    sh.renderOrder = 2;
    this.scene.add(sh);
    const p = { owner, from: from.clone(), to: to.clone(), t: 0, flight: BOTTLE.flight, mesh: m, shadow: sh, back: false };
    this.list.push(p);
    this.lastThrow = this.g.time;
    this.log.thrown++;
    this.g.audio.play('swing');
    return p;
  }

  update(dt) {
    const g = this.g, P = g.player;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i];
      p.t += dt;
      const u = Math.min(1, p.t / p.flight);
      const arc = p.plate ? 0 : p.back ? 0.6 : 2.2;   // plan 23: plates fly flat
      p.mesh.position.set(p.from.x + (p.to.x - p.from.x) * u, p.from.y + (p.to.y - p.from.y) * u + Math.sin(u * Math.PI) * arc, p.from.z + (p.to.z - p.from.z) * u);
      p.mesh.rotation.x += dt * 12;
      p.shadow.visible = !p.back && !p.plate && p.flight - p.t <= BOTTLE.warn;
      // plan 23: a plate hits whatever it passes through (Kai: 8, or parried straight back at the chef)
      if (p.plate && !p.back) {
        const P2 = this.g.player, b2 = P2.b, m = p.mesh.position;
        if (Math.hypot(b2.x - m.x, b2.z - m.z) < b2.r + 0.25 && m.y > b2.y + 0.3 && m.y < b2.y + (b2.h || 1.72)) {
          this.list.splice(i, 1); this.scene.remove(p.mesh); this.scene.remove(p.shadow);
          if (this.g.time - P2.guardPressAt <= BOTTLE.parryWindow + 0.05 && p.owner && p.owner.alive) {
            this.log.parried++; this.g.hud.popup('PERFECT PARRY!', '#7ff4ff'); this.g.audio.play('parry');
            const ob = p.owner.b;
            this.list.push({ owner: p.owner, from: m.clone(), to: new THREE.Vector3(ob.x, ob.y + 1.3, ob.z), t: 0, flight: BOTTLE.back, mesh: this.respawnMesh(), shadow: p.shadow, back: true, plate: true });
          } else if (P2.invuln <= 0) { const r = P2.takeHit(m.x, m.z, p.dmg || 8, false, null); if (r === true) { this.g.onPlayerHurt(); this.log.hits++; } this.g.audio.play('brk_clay'); this.g.fx.chips(m.x, m.y, m.z, 6); }
          continue;
        }
      }
      if (u < 1) continue;
      this.list.splice(i, 1);
      this.scene.remove(p.mesh);
      this.scene.remove(p.shadow);
      if (p.back) {
        // the parried bottle arrives back: the thrower is knocked out (a parried plate costs the chef 1)
        const o = p.owner;
        if (o && o.alive && o.state !== 'ko') o.takeHit({ b: { x: p.from.x, z: p.from.z } }, p.plate ? { dmg: 1, parried: true } : { heavy: true, dmg: 99, knock: 4 });
        g.fx.chips(p.to.x, p.to.y, p.to.z, 10);
        g.audio.play('brk_glass');
        continue;
      }
      if (p.plate) { g.fx.chips(p.to.x, p.to.y, p.to.z, 4); g.audio.play('brk_clay'); continue; }   // a plate that missed
      const b = P.b;
      const inCircle = Math.hypot(b.x - p.to.x, b.z - p.to.z) < BOTTLE.radius + b.r * 0.5 && Math.abs(b.y - p.to.y) < 1.2;
      if (p.fire && g.hazards) g.hazards.firePatch(p.to.x, p.to.y, p.to.z);   // plan 23: the Lion's firecrackers leave a small fire
      if (inCircle && !p.fire && g.time - P.guardPressAt <= BOTTLE.parryWindow && p.owner && p.owner.alive) {
        // a perfect parry: straight back to the thrower
        this.log.parried++;
        g.hud.popup('PERFECT PARRY!', '#7ff4ff');
        g.audio.play('parry');
        g.fx.parry(p.to.x, p.to.y + 1, p.to.z, 10);
        g.hitStop = Math.max(g.hitStop, 0.08);
        const ob = p.owner.b;
        this.list.push({ owner: p.owner, from: new THREE.Vector3(p.to.x, p.to.y + 1.1, p.to.z), to: new THREE.Vector3(ob.x, ob.y + 1.2, ob.z), t: 0, flight: BOTTLE.back, mesh: this.respawnMesh(p), shadow: p.shadow, back: true });
        continue;
      }
      g.fx.chips(p.to.x, p.to.y + 0.1, p.to.z, 10);
      g.fx.splash(p.to.x, p.to.y + 0.1, p.to.z, 6);
      g.audio.play('brk_glass');
      if (inCircle && P.invuln <= 0) {
        const r = P.takeHit(p.to.x, p.to.z, BOTTLE.damage, false, null);
        if (r === true) { g.onPlayerHurt(); this.log.hits++; }
      } else this.log.missed++;
      for (const t of g.thugs) {
        if (!t.alive || t.down || t === p.owner) continue;
        if (Math.hypot(t.b.x - p.to.x, t.b.z - p.to.z) < BOTTLE.radius && Math.abs(t.b.y - p.to.y) < 1.2) t.takeHit({ b: { x: p.to.x, z: p.to.z } }, { dmg: BOTTLE.thugDamage });
      }
    }
  }

  respawnMesh() { const m = new THREE.Mesh(this.geo, this.mat); this.scene.add(m); return m; }
}
