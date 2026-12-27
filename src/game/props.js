// Pick-up props (stage 2's stool and pot; plan 06 adds 7 more kinds, the throw, put-down and drops).
// - Punch next to one (within 1.1 m) picks it up into the striking hand. Punches then swing it with the
//   kind's reach, damage and speed until it breaks.
// - Throw: Q or I (unlocked at 5 seals, plan 08). It flies 8 m at 12 m/s (the tray 12 m, like a disc),
//   hits the first thug (2 damage, knocked down; the bottle stuns instead) and breaks. It breaks any
//   breakable it hits. Over an edge, it's gone.
// - Put down: hold the slide key 0.3 s while standing still.
// - Kai drops it on a heavy hit, a knockdown, a ledge grab, a ladder or a wall run. It lands where he
//   stood and can be picked up again.
// - The wok: while it's held, a guard stops all the damage of one hit, and the wok wears 1.
// - On its last hit a prop flashes. Thugs never pick props up. Props never knock a boss down.
// Props come from the district as builder pickups (W.pickup('prop', x, y, z, { type })) and from the
// per-area list PROP_SPOTS below (placed on the floor when the area loads).
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { groundBelow } from './physics.js';
import { hasMove } from './save.js';
import { toughBonus } from './shop.js';
import { PROP_LOOKS, objectAtlas, lookMeshes } from './looks.js';
let OLD_LOOK = false;
try { OLD_LOOK = new URLSearchParams(location.search).has('oldlook'); } catch { /* node */ }
let LOOK_MAT = null;   // build step 28: the props' new look (one textured material, lit by the sky and the moon)

const PICK_RANGE = 1.1;
export const THROW = { speed: 12, range: 8, discRange: 12, seals: 5, putDownHold: 0.3 };

// reach: how far the swing reaches (m); dmg; hits before it breaks; rate: swing speed; special
export const PROP_KINDS = {
  stool: { name: 'STOOL', reach: 1.45, dmg: 2, hits: 3, rate: 1 },
  pot: { name: 'CLAY POT', reach: 1.45, dmg: 2, hits: 3, rate: 1, bigBreak: true },
  pole: { name: 'BAMBOO POLE', reach: 1.9, dmg: 1, hits: 5, rate: 0.95, sweep: true },
  wok: { name: 'WOK', reach: 1.2, dmg: 2, hits: 4, rate: 1.3, wokGuard: true },
  bottle: { name: 'BOTTLE', reach: 1.1, dmg: 1, hits: 1, rate: 1.1, stun: 1.0 },
  chair: { name: 'FOLDING CHAIR', reach: 1.4, dmg: 2, hits: 2, rate: 0.95, down: true },
  tray: { name: 'TRAY', reach: 1.1, dmg: 1, hits: 6, rate: 1.5, disc: true },
  fish: { name: 'FISH', reach: 1.2, dmg: 1, hits: 3, rate: 1.1, slap: true },
  bat: { name: 'BAT', reach: 1.5, dmg: 2, hits: 5, rate: 1.05 },
};

// where they go (map numbers E, N, H): 3-5 per fight space, single ones along the paths. Kitchens get
// woks and trays, the market fish and bottles, the yard poles, the roofs chairs.
export const PROP_SPOTS = {
  '1': [['bottle', -27, -7.5, 0], ['stool', -24.5, -3.2, 0], ['pole', -29.5, -9, 0],
    ['fish', 22.5, 18, 0.15], ['bottle', 27.5, 23.5, 0.15], ['fish', 25.5, 24.5, 0.15], ['stool', 29, 19, 0.15],
    ['pole', 3, 31.5, 0], ['pole', -4, 37.5, 0], ['bat', 6, 35, 0], ['chair', -20, 36.5, 6.4], ['chair', -27, 47, 9.1], ['bottle', 12, -6, 0]],
  '2': [['tray', -6, 2, 0.15], ['stool', -3, -3, 0.15], ['bottle', 0, 4, 0.15],
    ['wok', 16, -2, 0.15], ['tray', 20, 1, 0.15], ['wok', 13.5, 2.5, 0.15], ['tray', 22, -5, 0.15],
    ['pole', 16, 28, 0.15], ['bottle', 21, 26, 0.15], ['chair', 19, 31, 0.15],
    ['pole', -14, 15, 0.15], ['chair', -8, 20, 0.15], ['stool', -15, 21, 0.15], ['fish', 2, 41, 0.15], ['fish', -12, 39, 0.15]],
  '3': [['chair', 0, 9, 3], ['bottle', 3, 12, 3], ['chair', 25, 28, 6.8], ['pole', 22, 30.5, 6.8],
    ['chair', -22, 21, 7], ['bottle', -19, 24, 7], ['pole', -5, 34, 12], ['chair', 2, 31, 12], ['stool', 26, 7, 3], ['tray', 8, 38.5, 12]],
};

// ---------- meshes ----------
const M = (c) => ps1Material({ color: c, lit: true });
function mesh(type) {
  const look = PROP_LOOKS[type] || (!['pot', 'pole', 'wok', 'bottle', 'chair', 'tray', 'fish', 'bat'].includes(type) ? PROP_LOOKS.stool : null);
  if (look && !OLD_LOOK) return lookMeshes(look, 0, () => LOOK_MAT || (LOOK_MAT = ps1Material({ map: objectAtlas(), baked: true, lit: true })), false);
  const g = new THREE.Group();
  const add = (geo, mat, x = 0, y = 0, z = 0, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); g.add(m); return m; };
  if (type === 'pot') {
    const pts = [[0.0, 0], [0.13, 0], [0.2, 0.08], [0.23, 0.2], [0.19, 0.32], [0.12, 0.38], [0.14, 0.42]].map(([r, y]) => new THREE.Vector2(r, y));
    add(new THREE.LatheGeometry(pts, 8), M(0xb0603a));
    const lip = add(new THREE.TorusGeometry(0.13, 0.025, 4, 8), M(0x7a3a22), 0, 0.42, 0, Math.PI / 2);
    void lip;
  } else if (type === 'pole') {
    add(new THREE.CylinderGeometry(0.035, 0.035, 1.7, 5), M(0xb0a848), 0, 0.85, 0);
    add(new THREE.CylinderGeometry(0.045, 0.045, 0.06, 5), M(0x8a8030), 0, 0.5, 0);
  } else if (type === 'wok') {
    add(new THREE.SphereGeometry(0.24, 8, 3, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), M(0x30343a), 0, 0.24, 0);
    add(new THREE.BoxGeometry(0.05, 0.05, 0.32), M(0x5a3a20), 0, 0.22, 0.36);
  } else if (type === 'bottle') {
    add(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 6), M(0x2a6a3a), 0, 0.12, 0);
    add(new THREE.CylinderGeometry(0.025, 0.04, 0.12, 6), M(0x2a6a3a), 0, 0.3, 0);
  } else if (type === 'chair') {
    add(new THREE.BoxGeometry(0.4, 0.04, 0.38), M(0x8a8f96), 0, 0.45, 0);
    add(new THREE.BoxGeometry(0.4, 0.42, 0.04), M(0x8a8f96), 0, 0.66, -0.18);
    add(new THREE.BoxGeometry(0.03, 0.9, 0.03), M(0x5a5e66), -0.18, 0.42, 0.15, 0.25);
    add(new THREE.BoxGeometry(0.03, 0.9, 0.03), M(0x5a5e66), 0.18, 0.42, 0.15, 0.25);
  } else if (type === 'tray') {
    add(new THREE.CylinderGeometry(0.24, 0.24, 0.03, 10), M(0xc8b080), 0, 0.02, 0);
  } else if (type === 'fish') {
    add(new THREE.BoxGeometry(0.12, 0.1, 0.42), M(0x8aa0b0), 0, 0.06, 0);
    add(new THREE.BoxGeometry(0.02, 0.14, 0.1), M(0x6a7e8c), 0, 0.06, -0.24);
  } else if (type === 'bat') {
    add(new THREE.CylinderGeometry(0.05, 0.025, 0.9, 6), M(0xc8a060), 0, 0.45, 0);
  } else {
    const wood = M(0x8a5a30), dark = M(0x5a3818);
    add(new THREE.CylinderGeometry(0.2, 0.2, 0.06, 8), wood, 0, 0.46, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const leg = add(new THREE.BoxGeometry(0.05, 0.46, 0.05), dark, Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13);
      leg.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
    }
  }
  return g;
}

// is the throw unlocked? (plan 08: 5 seals; ?allmoves for tests)
export function throwUnlocked() { return hasMove('throw'); }   // plan 08 (save.js): the list, 5 seals, or ?allmoves

export class PropSystem {
  constructor(game, level, scene) {
    this.g = game;
    this.scene = scene;
    this.L = level;
    this.items = [];
    this.flying = [];
    this.held = null;
    this.putT = 0;
    this.log = { thrown: 0, throwHits: 0, broke: 0, drops: 0 };
    const list = (level.pickups || level.W?.pickups || []).filter((p) => p.kind === 'prop');
    for (const p of list) this.spawn(p.type || p.subtype || 'stool', p.x, p.y, p.z, { def: p, yaw: p.yaw });
  }

  // place this area's props (called once the area is known)
  placeArea(areaKey) {
    const cols = this.L.colliders;
    for (const [type, e, n, h] of PROP_SPOTS[areaKey] || []) {
      const y = groundBelow(e, h + 0.6, -n, cols.filter((c) => c.tag !== 'platform' && c.tag !== 'belt'), 0.15);
      if (Math.abs(y - h) < 0.5) this.spawn(type, e, y, -n);
    }
  }

  spawn(type, x, y, z, o = {}) {
    const K = PROP_KINDS[type] || PROP_KINDS.stool;
    const m = mesh(type);
    m.position.set(x, y, z);
    m.rotation.y = o.yaw ?? 0.4;
    this.scene.add(m);
    const it = { def: o.def || null, type, K, mesh: m, x, y, z, state: 'floor', hits: 0, durability: o.def?.durability ?? K.hits };
    this.items.push(it);
    return it;
  }

  nearest(b, range = PICK_RANGE) {
    let best = null, bd = range;
    for (const it of this.items) {
      if (it.state !== 'floor') continue;
      const d = Math.hypot(it.x - b.x, it.z - b.z);
      if (d < bd && Math.abs(it.y - b.y) < 0.7) { best = it; bd = d; }
    }
    return best;
  }

  // Kai pressed E: pick up a prop if one is close enough. Returns true when picked up.
  tryPick(player) {
    if (this.g.moments?.active || this.g.timeScale < 1) return false;
    const it = this.nearest(player.b);
    if (!it) return false;
    it.state = 'held';
    this.held = it;
    player.prop = it;
    if (!it.tough) { it.tough = true; it.durability += toughBonus(); }   // plan 25: tough hands, 2 more hits
    // into the hand that lands the punch, so the swing reads right
    // (18 Dec) Item On Hand Fight swings the right hand, the thing held like a sword: along the thumb side (the hand's -x)
    const own = !!player.c.moves.swing1;
    const hand = own ? 'RightHand' : player.c.moves.punch?.strikes?.[0]?.effector || 'RightHand';
    const bone = player.c.bones[player.c.boneIndex[hand]];
    bone.add(it.mesh);
    it.mesh.scale.setScalar(100);          // bones live under a 0.01-scaled container (cm)
    it.mesh.position.set(0, 6, 0);
    it.mesh.rotation.set(it.type === 'pot' || it.type === 'wok' ? 0 : Math.PI, 0, 0);
    if (own) { it.mesh.position.set(9, 9, 2); it.mesh.rotation.set(0, 0, Math.PI / 2); }
    player.yaw = Math.atan2(it.x - player.b.x, it.z - player.b.z);
    player.c.play(player.c.moves.jumpSquat ? 'jumpSquat' : 'idle', { fade: 0.05 });
    player.setState('land');
    player.hardLand = false;
    if (this.g.banter) this.g.banter.say(player, 'kaiProp');   // plan 11: "BORROWING THIS."
    this.g.audio.play('grab');
    this.g.hud.popup(it.K.name + '!', '#ffd23f');
    return true;
  }

  // a swing's numbers, for player.checkStrikes
  swing(it) {
    const K = it.K;
    return { heavy: !K.stun, dmg: K.dmg, radius: K.sweep ? 1.15 : 0.95, prop: true, reachOffset: K.reach - 0.9, stun: K.stun, down: K.down, slap: K.slap };   // the bottle stuns instead of knocking down
  }

  // A swing landed on n thugs: wear it down; it breaks on its last hit (and flashes before that one).
  onPropHit(player, n) {
    const it = player.prop;
    if (!it) return;
    if (it.K.slap) this.g.audio.play('brk_squelch');
    it.hits += n;
    if (it.hits >= it.durability) this.breakHeld(player);
  }

  // the wok: a guarded hit costs one wear instead of health
  wokBlock(player) {
    const it = player.prop;
    if (!it || !it.K.wokGuard) return false;
    it.hits += 1;
    this.g.audio.play('block');
    if (it.hits >= it.durability) this.breakHeld(player);
    return true;
  }

  breakHeld(player) {
    const it = player.prop;
    if (!it) return;
    const p = new THREE.Vector3();
    it.mesh.getWorldPosition(p);
    it.mesh.parent?.remove(it.mesh);
    it.state = 'broken';
    player.prop = null;
    this.held = null;
    this.breakFx(p, it);
    this.log.broke++;
  }

  breakFx(p, it) {
    const g = this.g;
    g.fx.chips(p.x, p.y, p.z, it.K.bigBreak ? 22 : 14);
    g.fx.dust(p.x, p.y, p.z, 5);
    g.audio.play(it.type === 'bottle' ? 'brk_glass' : 'propBreak');
    g.hud.popup(it.K.name + ' SMASHED!', '#ffd23f');
    g.cam.shake = Math.max(g.cam.shake, 0.14);
  }

  // Kai lets go of it: it falls where he stood
  drop(player, why = 'drop') {
    const it = player.prop;
    if (!it) return;
    it.mesh.parent?.remove(it.mesh);
    const b = player.b;
    const y = groundBelow(b.x, b.y + 0.3, b.z, this.L.colliders, 0.1);
    it.x = b.x + Math.sin(player.yaw) * 0.4; it.z = b.z + Math.cos(player.yaw) * 0.4; it.y = y > -50 ? y : b.y;
    it.mesh.scale.setScalar(1);
    it.mesh.rotation.set(0, player.yaw, 0);
    it.mesh.position.set(it.x, it.y, it.z);
    this.scene.add(it.mesh);
    it.state = 'floor';
    player.prop = null;
    this.held = null;
    this.log.drops++;
    if (why === 'put') this.g.audio.play('grab');
  }

  // Q / I: throw the held prop forward
  throw(player) {
    const it = player.prop;
    if (!it) return false;
    if (!throwUnlocked()) { this.g.hud.say('THROWING COMES WITH 5 SEALS'); return false; }
    const g = this.g, b = player.b;
    const target = g.nearestThug(b.x, b.z, 9, player.yaw, 0.6);
    if (target) player.yaw = Math.atan2(target.b.x - b.x, target.b.z - b.z);
    it.mesh.parent?.remove(it.mesh);
    it.mesh.scale.setScalar(1);
    this.scene.add(it.mesh);
    const dx = Math.sin(player.yaw), dz = Math.cos(player.yaw);
    const f = { it, x: b.x + dx * 0.5, y: b.y + 1.2, z: b.z + dz * 0.5, vx: dx * THROW.speed, vz: dz * THROW.speed, left: it.K.disc ? THROW.discRange : THROW.range, by: player };
    it.state = 'flying';
    player.prop = null;
    this.held = null;
    this.flying.push(f);
    this.log.thrown++;
    player.c.play('punch', { fade: 0.05, rate: 1.3 });
    g.audio.play('swing');
    return true;
  }

  update(dt) {
    const g = this.g, p = g.player;
    if (!p) return;
    // the held prop flashes before its last hit
    const h = p.prop;
    if (h) h.mesh.visible = !(h.hits === h.durability - 1 && h.durability > 1 && Math.floor(g.time * 10) % 2 === 0);
    // put it down: hold the slide key 0.3 s, standing still
    const I = g.input;
    if (h && I.slideHeld && Math.hypot(p.b.vx, p.b.vz) < 0.5 && p.state === 'ground') { this.putT += dt; if (this.putT >= THROW.putDownHold) { this.drop(p, 'put'); this.putT = 0; } }
    else this.putT = 0;
    // flying props
    const cols = this.L.colliders;
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i], it = f.it;
      const step = Math.hypot(f.vx, f.vz) * dt;
      f.x += f.vx * dt; f.z += f.vz * dt; f.left -= step;
      if (!it.K.disc) f.y -= 1.2 * dt;
      it.mesh.position.set(f.x, f.y, f.z);
      it.mesh.rotation.x += dt * 14;
      let done = null;
      // the first thug it meets
      for (const t of g.thugs) {
        if (!t.alive || t.state === 'ko' || t.state === 'gone') continue;
        if (Math.hypot(t.b.x - f.x, t.b.z - f.z) < 0.55 && f.y > t.b.y && f.y < t.b.y + 1.9) {
          const o = { heavy: !it.K.stun, dmg: it.K.stun ? 1 : 2, prop: true, thrown: true, knock: 9 };
          const r = t.takeHit({ b: { x: f.x - f.vx * 0.05, z: f.z - f.vz * 0.05 } }, o);
          if (r === true && it.K.stun && t.alive && t.state !== 'ko') t.stagger(it.K.stun);
          g.combo.add();
          g.audio.play('hitHeavy');
          g.fx.spark(f.x, f.y, f.z, 8);
          this.log.throwHits++;
          done = 'hit';
          break;
        }
      }
      // breakables in the way
      if (!done && g.breakables) for (const s of g.breakables.list) {
        if (s.broken) continue;
        const c = s.collider;
        if (f.x > c.minX - 0.15 && f.x < c.maxX + 0.15 && f.z > c.minZ - 0.15 && f.z < c.maxZ + 0.15 && f.y < c.maxY + 0.3 && f.y > c.minY - 0.2) { g.breakables.hit(s, { full: true }); done = 'hit'; break; }
      }
      // walls
      if (!done) for (const c of cols) {
        if (!c.active || c.tag === 'breakable') continue;
        if (f.x > c.minX && f.x < c.maxX && f.z > c.minZ && f.z < c.maxZ && f.y > c.minY && f.y < c.maxY) { done = 'wall'; break; }
      }
      if (!done && f.left <= 0) {
        // landed: on a floor it breaks there; over an edge it's gone
        const floor = groundBelow(f.x, f.y, f.z, cols, 0.1);
        done = floor > f.y - 3 ? 'floor' : 'gone';
      }
      if (done) {
        this.flying.splice(i, 1);
        it.state = 'broken';
        if (done === 'gone') { this.scene.remove(it.mesh); continue; }
        this.scene.remove(it.mesh);
        this.breakFx({ x: f.x, y: f.y, z: f.z }, it);
        this.log.broke++;
      }
    }
  }
}
