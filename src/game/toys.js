// Plan 20: toys to play with. Things in the street that do something when Kai hits or uses them, there to
// be poked; none blocks a path or is needed for a mission, and none counts as a breakable.
//   vending  rocks and drops a can per hit (5), the 6th bursts the door (3 more, sparks, dark); cans heal 5
//            (1 in 20 is gold: 25), roll a little, wait 20 s, and wait for Kai if his health is full; a thug
//            knocked into it shakes one out; a slide into it tilts it and it rocks back (it never falls)
//   gong     a huge note; thugs within 4 m hold their ears for 0.8 s (not bosses); again after 10 s
//   trolley  jump into it: it rolls 12 m at 6 m/s the way Kai was running, bowling thugs over and smashing
//            breakables; Space jumps out; at the end, a wall or an edge it tips and he rolls out
//   arcade   the screen flashes and plays a jingle; the third punch pays 5 coins, once
//   payphone rings as Kai walks past; a hit dribbles 3 coins, once (after the ending: the caterer)
//   radio    another of the game's tracks for 20 s, then back (never over the boss music)
//   cat      a lucky cat waving; hit the paw and it speeds up for 10 s, and a coin pops out once
//   chimes   ring and sway when touched
// Specs come from W.toy(kind, e, h, n, { yaw }) in the area's build (map numbers; yaw 0 = its front faces
// the camera, south). The "once" payouts are once per area run (a restart reloads the area).
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { groundBelow } from './physics.js';
import { loadSave } from './save.js';
import { filmMode } from './strings.js';
import { TOY_LOOKS, objectAtlas, lookMeshes, tileRect } from './looks.js';
let OLD_LOOK = false;
try { OLD_LOOK = new URLSearchParams(location.search).has('oldlook'); } catch { /* node */ }
// build step 28: textured faces for the toys' own moving parts (a box with one tile on its front)
const ATLAS_MAT = {};
const atlasMat = (glow) => ATLAS_MAT[glow ? 'g' : 'l'] || (ATLAS_MAT[glow ? 'g' : 'l'] = ps1Material({ map: objectAtlas(), lit: !glow }));
function tiledBox(w, h, d, tile, glow = false) {
  const g = new THREE.BoxGeometry(w, h, d), r = tileRect(tile), uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * uv.getX(i), r[1] + (r[3] - r[1]) * uv.getY(i));
  return new THREE.Mesh(g, ps1Material({ map: objectAtlas(), lit: !glow }));   // (its own material: some toys change its colour)
}

export const TOY = {
  cans: 5, burst: 3, canHeal: 5, goldHeal: 25, goldChance: 1 / 20, canLife: 20,
  gongR: 4, gongStun: 0.8, gongCool: 10,
  trolley: { speed: 6, dist: 12, top: 0.9 },
  radioFor: 20, catFast: 10, arcadePay: 5, phonePay: 3,
};
const M = (w, h, d, color, lit = true) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ps1Material({ color, lit }));
const SIZE = { vending: [1.0, 1.8, 0.8], arcade: [0.8, 1.7, 0.7], payphone: [0.45, 0.7, 0.28], gong: [1.4, 1.7, 0.4], radio: [0.6, 0.85, 0.5], cat: [0.3, 0.42, 0.3], chimes: [0.5, 0.7, 0.2], trolley: [0.8, 1.0, 1.0] };
const TRACKS = ['backstreets', 'harbor', 'rooftops', 'title'];

export class ToySystem {
  constructor(game, level, scene) {
    this.g = game; this.L = level; this.scene = scene;
    this.cans = [];
    this.log = { cans: 0, healed: 0, coins: 0, stunned: 0, bowled: 0, rides: 0 };
    this.toys = (level.W.toys || []).map((s) => this.make(s));
  }

  // ---------- building ----------
  make(s) {
    const T = { ...s, x: s.e, y: s.h, z: -s.n, hits: 0, t: 0, rock: 0, cool: 0, paid: false };
    const [w, h, d] = SIZE[s.kind];
    const g = new THREE.Group(); g.position.set(T.x, T.y, T.z); g.rotation.y = s.yaw || 0; T.mesh = g; this.scene.add(g);
    const put = (m, x, y, z) => { m.position.set(x, y, z); g.add(m); return m; };
    const NEW = !OLD_LOOK && TOY_LOOKS[s.kind];
    if (NEW) { const lm = lookMeshes(TOY_LOOKS[s.kind](w, h, d), 0, () => atlasMat(false), true); g.add(lm); }
    if (s.kind === 'vending') {
      if (!NEW) put(M(w, h, d, 0xb82020), 0, h / 2, 0);
      T.panel = put(NEW ? tiledBox(w * 0.7, h * 0.55, 0.03, 'vendFront', true) : M(w * 0.7, h * 0.55, 0.03, 0xf0f0ff, false), 0, h * 0.62, d / 2 + 0.01);
      if (!NEW) put(M(w * 0.5, 0.18, 0.04, 0x101010), 0, 0.35, d / 2 + 0.01);
      T.door = put(M(w * 0.92, h * 0.9, 0.04, 0xd83030), 0, h * 0.5, d / 2 + 0.03); T.door.visible = false;
      // after the ending: the sticker
      if (filmMode() && loadSave().finished) put(M(0.42, 0.12, 0.01, 0xf0e040, false), 0, 1.0, d / 2 + 0.025);
    } else if (s.kind === 'arcade') {
      if (!NEW) put(M(w, h, d, 0x2a2a6a), 0, h / 2, 0);
      T.screen = put(NEW ? tiledBox(w * 0.7, 0.45, 0.03, 'arcadeScreen', true) : M(w * 0.7, 0.45, 0.03, 0x40e0a0, false), 0, h * 0.75, NEW ? d / 2 - 0.14 : d / 2 + 0.01);
    } else if (s.kind === 'payphone') {
      if (!NEW) put(M(w, h, d, 0xc8a020), 0, 1.0 + h / 2, 0);
      put(M(0.1, 0.25, 0.08, 0x1a1a1a), 0.12, 1.45, d / 2 + 0.03);
    } else if (s.kind === 'gong') {
      for (const x of [-w / 2, w / 2]) put(M(0.1, h, 0.1, 0x5a2a1a), x, h / 2, 0);
      put(M(w + 0.1, 0.1, 0.1, 0x5a2a1a), 0, h, 0);
      T.disc = put(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 14), ps1Material({ color: 0xd8a830, lit: true })), 0, 0.95, 0); T.disc.rotation.x = Math.PI / 2;
      if (!OLD_LOOK) { const r = tileRect('gongFace'), uv = T.disc.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, r[0] + (r[2] - r[0]) * uv.getX(i), r[1] + (r[3] - r[1]) * uv.getY(i)); T.disc.material = ps1Material({ map: objectAtlas(), lit: true }); }
      if (!OLD_LOOK) for (const x of [-w / 2, w / 2]) put(M(0.18, 0.08, 0.18, 0x3a1a10), x, 0.04, 0);   // feet
    } else if (s.kind === 'radio') {
      if (!NEW) put(M(0.6, 0.55, 0.5, 0x6a4a2a), 0, 0.275, 0);
      T.box = put(NEW ? tiledBox(0.5, 0.28, 0.22, 'radioFront') : M(0.5, 0.28, 0.22, 0x3a3a3a), 0, 0.69, 0);
      put(M(0.14, 0.14, 0.01, 0xc0c0c0), -0.12, 0.69, 0.115);
    } else if (s.kind === 'cat') {
      if (OLD_LOOK) { put(M(0.26, 0.3, 0.22, 0xf0f0e8), 0, 0.15, 0); put(M(0.2, 0.16, 0.18, 0xf0f0e8), 0, 0.36, 0); }
      else {   // build step 28: a cat you can tell is a cat: a round body, a head with ears, a tail
        put(tiledBox(0.24, 0.22, 0.32, 'fur'), 0, 0.13, -0.02); put(tiledBox(0.2, 0.17, 0.17, 'fur'), 0, 0.33, 0.1);
        for (const x of [-0.06, 0.06]) { const e = put(M(0.05, 0.07, 0.03, 0xe8a050), x, 0.44, 0.1); e.rotation.z = x > 0 ? -0.2 : 0.2; }
        for (const x of [-0.045, 0.045]) put(M(0.03, 0.03, 0.01, 0x2a3a1a, false), x, 0.35, 0.19);
        const tl = put(M(0.04, 0.04, 0.3, 0x3a3030), 0.06, 0.2, -0.28); tl.rotation.x = -0.7;
      }
      T.paw = new THREE.Group(); T.paw.position.set(0.12, 0.3, 0.06); g.add(T.paw);
      const p = M(0.07, 0.14, 0.07, 0xf0f0e8); p.position.y = 0.07; T.paw.add(p);
    } else if (s.kind === 'chimes') {
      put(M(w, 0.04, 0.04, 0x5a3a20), 0, 0.7, 0);
      T.bars = [-0.18, -0.06, 0.06, 0.18].map((x, i) => { const b = new THREE.Group(); b.position.set(x, 0.7, 0); const r = M(0.025, 0.3 + i * 0.06, 0.025, 0xc8c8d0); r.position.y = -(0.15 + i * 0.03); b.add(r); g.add(b); return b; });
    } else if (s.kind === 'trolley') {
      T.basket = put(NEW ? tiledBox(0.6, 0.45, 0.85, 'grid') : M(0.6, 0.45, 0.85, 0xa8b0b8), 0, 0.72, 0);
      if (NEW) { const hd = put(M(0.62, 0.04, 0.04, 0xd02a20), 0, 1.02, -0.46); void hd; }
      else for (const [x, z] of [[-0.25, -0.35], [0.25, -0.35], [-0.25, 0.35], [0.25, 0.35]]) put(M(0.05, 0.5, 0.05, 0x6a7078), x, 0.25, z);
      T.home = { x: T.x, z: T.z };
    }
    // the solid ones get a collider (the trolley, the cat on its stand and the chimes don't)
    if (['vending', 'arcade', 'gong', 'radio'].includes(s.kind)) {
      const hw = (Math.abs(Math.sin(s.yaw || 0)) > 0.5 ? d : w) / 2, hd = (Math.abs(Math.sin(s.yaw || 0)) > 0.5 ? w : d) / 2;
      T.collider = { minX: T.x - hw, maxX: T.x + hw, minY: T.y, maxY: T.y + h, minZ: T.z - hd, maxZ: T.z + hd, active: true, ledge: false, occluder: false, tag: 'toy' };
      this.L.colliders.push(T.collider);
    }
    return T;
  }

  // ---------- the "hit me" hook (from strikeAt, Kai's strikes only) ----------
  strike(p, attacker, o) {
    if (attacker !== this.g.player || o.soft) return 0;   // (18 Dec: the third punch's quick blows count as one hit)
    let n = 0;
    for (const T of this.toys) {
      if (attacker.hitSet.has(T)) continue;
      if (!this.inReach(T, p, o.trip ? 0.35 : 0.3)) continue;
      attacker.hitSet.add(T);
      this.hit(T, o);
      n++;
    }
    return n;
  }
  inReach(T, p, pad) {
    const [w, h, d] = SIZE[T.kind], r = Math.max(w, d) / 2 + pad;
    // (a punch reaches down to the low ones, as it does to low breakables)
    const y0 = T.kind === 'payphone' ? T.y + 0.9 : T.y, y1 = T.kind === 'payphone' ? T.y + 1.8 : T.y + h + (h < 1.2 ? 1.0 : pad);
    return Math.abs(p.x - T.x) < r && Math.abs(p.z - T.z) < r && p.y > y0 - pad && p.y < y1;
  }
  front(T, out = 0.6) { const yw = T.yaw || 0; return { x: T.x + Math.sin(yw) * out, z: T.z + Math.cos(yw) * out }; }

  hit(T, o = {}) {
    const g = this.g;
    T.hits++;
    if (g.jobs) g.jobs.onToyHit(T);   // plan 27: the three gongs
    if (T.kind === 'vending') {
      T.rock = 1;
      if (T.burst) { g.audio.play('block'); return; }
      if (T.hits <= TOY.cans) { this.dropCan(T); g.audio.play('cans'); }   // (build step 31: the cans file, else the clack)
      else {   // the door bursts: three more, sparks, and the light goes out
        T.burst = true; T.door.visible = true; T.door.rotation.y = -1.2; T.door.position.x = -0.35;
        for (let i = 0; i < TOY.burst; i++) this.dropCan(T, 2.6);
        T.panel.material.uniforms.uColor.value.setHex(0x202028);
        const f = this.front(T, 0.5); g.fx.spark(f.x, T.y + 1.0, f.z, 16); g.audio.play('brk_glass'); g.cam.shake = Math.max(g.cam.shake, 0.15);
      }
    } else if (T.kind === 'gong') {
      T.swing = 1; g.audio.play('gong');
      if (T.cool <= 0) {
        T.cool = TOY.gongCool;
        for (const t of g.thugs) {
          if (!t.alive || t.down || t.boss || t.state === 'entering' || t.hidden) continue;
          if (Math.hypot(t.b.x - T.x, t.b.z - T.z) < TOY.gongR && Math.abs(t.b.y - T.y) < 1.5) { t.stagger(TOY.gongStun, false); this.log.stunned++; }
        }
      }
    } else if (T.kind === 'arcade') {
      T.flash = 0.25; g.audio.play('jingle');
      if (T.hits >= 3 && !T.paid) { T.paid = true; this.coins(T, TOY.arcadePay); }
    } else if (T.kind === 'payphone') {
      g.audio.play('ring');
      if (!T.paid) { T.paid = true; this.coins(T, TOY.phonePay); }
      if (loadSave().finished && filmMode()) g.hud.say("IT'S THE CATERER: THE BUNS ARE HOT.");
    } else if (T.kind === 'radio') {
      const m = g.music;
      if (!m || m.track === 'boss') { g.audio.play('buzz'); return; }
      if (!this.radioBack) this.radioBack = m.track;
      const cur = m.track, next = TRACKS[(TRACKS.indexOf(cur) + 1) % TRACKS.length];
      m.play(next === this.radioBack && TRACKS.length > 2 ? TRACKS[(TRACKS.indexOf(next) + 1) % TRACKS.length] : next);
      this.radioT = TOY.radioFor;
      g.audio.play('clack');
    } else if (T.kind === 'cat') {
      T.fast = TOY.catFast; g.audio.play('bell');
      if (!T.paid) { T.paid = true; this.coins(T, 1); }
    } else if (T.kind === 'chimes') {
      this.chime(T);
    }
  }
  coins(T, n) { const f = this.front(T, 0.7); if (this.g.coins) this.g.coins.drop(f.x, T.y + 1.0, f.z, n); this.log.coins += n; }
  chime(T) { if (T.cool > 0) return; T.cool = 0.8; T.sway = 1; this.g.audio.play('bell'); }

  dropCan(T, spread = 1) {
    const f = this.front(T, T.kind === 'vending' ? 0.5 : 0.3);
    const gold = this.g.rng ? this.g.rng() < TOY.goldChance : Math.random() < TOY.goldChance;
    const col = gold ? 0xffd040 : [0xd82020, 0x20a040, 0xf08020][Math.floor(Math.random() * 3)];
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.13, 8), ps1Material({ color: col, lit: true }));
    const a = (T.yaw || 0) + (Math.random() - 0.5) * 0.9 * spread, sp = 1.4 + Math.random() * spread;
    const c = { m, x: f.x, y: T.y + 0.35, z: f.z, vx: Math.sin(a) * sp, vz: Math.cos(a) * sp, vy: 1.2, life: TOY.canLife, gold };
    m.position.set(c.x, c.y, c.z); m.rotation.z = Math.PI / 2; this.scene.add(m);
    this.cans.push(c); this.log.cans++;
    return c;
  }

  // ---------- every frame ----------
  update(dt) {
    const g = this.g, P = g.player, b = P.b, cols = g.level.colliders;
    for (const T of this.toys) {
      T.t += dt; T.cool = Math.max(0, T.cool - dt);
      if (T.kind === 'vending') {
        T.rock = Math.max(0, T.rock - dt * 2.2);
        T.mesh.rotation.z = Math.sin(T.t * 26) * 0.05 * T.rock + (T.tilt || 0);
        T.tilt = (T.tilt || 0) * Math.max(0, 1 - dt * 3);
        // a slide into it tilts it (and it rocks back); a thug knocked into it shakes a can out
        const c = T.collider, near = (o, pad) => o.x > c.minX - pad && o.x < c.maxX + pad && o.z > c.minZ - pad && o.z < c.maxZ + pad && Math.abs(o.y - c.minY) < 1;
        if (P.state === 'slide' && near(b, 0.5) && !(T.tilt > 0.05)) { T.tilt = 0.12; T.rock = 1; g.audio.play('clack'); }
        if (T.shakeCool > 0) T.shakeCool -= dt;
        for (const t of g.thugs) {
          if (!t.alive || !['hit', 'down', 'thrown', 'launched', 'stagger'].includes(t.state) || T.shakeCool > 0) continue;
          if (near(t.b, 0.6) && Math.hypot(t.b.vx, t.b.vz) > 1.2) { T.shakeCool = 0.8; T.rock = 1; if (!T.burst && T.hits < TOY.cans) { T.hits++; this.dropCan(T); } }
        }
      } else if (T.kind === 'gong') {
        T.swing = Math.max(0, (T.swing || 0) - dt * 0.8); T.disc.rotation.z = Math.sin(T.t * 9) * 0.25 * T.swing;
      } else if (T.kind === 'arcade') {
        T.flash = Math.max(0, (T.flash || 0) - dt);
        T.screen.material.uniforms.uColor.value.setHex(T.flash > 0 ? 0xffffff : Math.floor(T.t * 3) % 2 ? 0x40e0a0 : 0x40a0e0);
      } else if (T.kind === 'payphone') {
        const d = Math.hypot(b.x - T.x, b.z - T.z);
        if (d < 4 && Math.abs(b.y - T.y) < 2 && T.cool <= 0 && !T.rang) { T.rang = true; T.cool = 6; g.audio.play('ring'); }
        if (d > 7) T.rang = false;
      } else if (T.kind === 'cat') {
        T.fast = Math.max(0, (T.fast || 0) - dt);
        T.paw.rotation.x = -0.3 + Math.sin(T.t * (T.fast > 0 ? 18 : 4)) * 0.5;
      } else if (T.kind === 'chimes') {
        T.sway = Math.max(0, (T.sway || 0) - dt * 0.7);
        T.bars.forEach((bar, i) => { bar.rotation.z = Math.sin(T.t * 7 + i) * 0.3 * T.sway; });
        if (Math.hypot(b.x - T.x, b.z - T.z) < 0.45 && b.y + 1.8 > T.y && b.y < T.y + 0.7) this.chime(T);
      } else if (T.kind === 'trolley') this.updateTrolley(T, dt);
    }
    // the radio's track comes back
    if (this.radioT > 0) { this.radioT -= dt; if (this.radioT <= 0) { if (g.music && g.music.track !== 'boss' && this.radioBack) g.music.play(this.radioBack); this.radioBack = null; } }
    // cans: roll a little, stop, wait 20 s (blink the last 3), drink one by walking over it
    for (let i = this.cans.length - 1; i >= 0; i--) {
      const c = this.cans[i];
      c.life -= dt;
      const floor = groundBelow(c.x, c.y + 0.3, c.z, cols, 0.05);
      c.vy -= 20 * dt; c.y += c.vy * dt;
      if (c.y <= floor + 0.07 && floor > -50) { c.y = floor + 0.07; c.vy = 0; c.vx *= Math.max(0, 1 - dt * 3); c.vz *= Math.max(0, 1 - dt * 3); }
      c.x += c.vx * dt; c.z += c.vz * dt; c.m.rotation.y += Math.hypot(c.vx, c.vz) * dt * 4;
      c.m.position.set(c.x, c.y, c.z);
      c.m.visible = c.life > 3 || Math.floor(c.life * 8) % 2 === 0;
      const gone = c.life <= 0 || c.y < floor - 4 || floor < -50 && c.y < -20;
      const close = Math.hypot(b.x - c.x, b.z - c.z) < 0.6 && Math.abs(b.y + 0.3 - c.y) < 1;
      if (!gone && close && P.hp < (P.maxHp || 100)) {
        const heal = c.gold ? TOY.goldHeal : TOY.canHeal;
        P.hp = Math.min(P.maxHp || 100, P.hp + heal); this.log.healed += heal;
        g.hud.popup(`+${heal}`, c.gold ? '#ffd040' : '#a8ffb0'); g.audio.play('fizz');
        this.scene.remove(c.m); this.cans.splice(i, 1); continue;
      }
      if (gone) { this.scene.remove(c.m); this.cans.splice(i, 1); }
    }
  }

  // ---------- the trolley ----------
  // jumping into it: from Kai's air state (player.js asks); he must be coming down onto its basket
  tryBoard(P) {
    const g = this.g, b = P.b;
    if (g.bossBar && g.bossBar()) return false;
    for (const T of this.toys) {
      if (T.kind !== 'trolley' || T.ride || T.tipped) continue;
      // (in the air over its basket, rising or falling: a run and a jump into it)
      if (Math.abs(b.x - T.x) < 0.55 && Math.abs(b.z - T.z) < 0.65 && b.y > T.y + TOY.trolley.top - 0.45 && b.y < T.y + TOY.trolley.top + 1.2) {
        const sp = Math.hypot(b.vx, b.vz), dir = sp > 0.5 ? { x: b.vx / sp, z: b.vz / sp } : { x: Math.sin(P.yaw), z: Math.cos(P.yaw) };
        T.ride = { dir, dist: 0, hit: new Set() };
        T.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        P.setState('trolley'); P.trolley = T; b.vx = b.vz = b.vy = 0;
        if (P.c.moves.landHard) P.c.play('landHard', { fade: 0.05 }); g.audio.play('clack');
        this.log.rides++;
        return true;
      }
    }
    return false;
  }
  // Space: he jumps out; the empty trolley rolls on to its stop and tips (it can't be boarded while it moves)
  jumpOut(P) { const T = P.trolley; if (!T) return; if (T.ride) T.ride.empty = true; P.trolley = null; P.launch(7.5); }
  updateTrolley(T, dt) {
    const g = this.g, P = g.player, b = P.b, cols = g.level.colliders;
    if (T.tipped) { T.tipT -= dt; if (T.tipT <= 0) { T.tipped = false; T.mesh.rotation.z = 0; T.x = T.home.x; T.z = T.home.z; T.mesh.position.set(T.x, T.y, T.z); } return; }
    if (!T.ride) return;
    const R = T.ride, step = TOY.trolley.speed * dt, nx = T.x + R.dir.x * step, nz = T.z + R.dir.z * step;
    // a wall, or the edge of the floor, or the end of its 12 m: it tips and Kai rolls out
    const lead = { x: nx + R.dir.x * 0.5, z: nz + R.dir.z * 0.5 };
    const floorAhead = groundBelow(lead.x, T.y + 0.3, lead.z, cols, 0.1);
    const wall = cols.some((c) => c.active && c.tag !== 'toy' && c.maxY > T.y + 0.25 && c.minY < T.y + 1.0 && lead.x > c.minX && lead.x < c.maxX && lead.z > c.minZ && lead.z < c.maxZ);
    if (R.dist + step > TOY.trolley.dist || wall || floorAhead < T.y - 0.3) { this.endRide(T, true); return; }
    T.x = nx; T.z = nz; R.dist += step; T.mesh.position.set(T.x, T.y, T.z);
    if (!R.empty) { Object.assign(b, { x: T.x, y: T.y + 0.5, z: T.z, vx: R.dir.x * TOY.trolley.speed, vz: R.dir.z * TOY.trolley.speed, vy: 0 }); P.yaw = Math.atan2(R.dir.x, R.dir.z); }
    // thugs in the way are bowled over; breakables smash
    for (const t of g.thugs) {
      if (!t.alive || t.down || R.hit.has(t) || t.hidden) continue;
      if (Math.hypot(t.b.x - T.x, t.b.z - T.z) < 0.85 && Math.abs(t.b.y - T.y) < 1) { R.hit.add(t); t.takeHit({ b: { x: T.x - R.dir.x, z: T.z - R.dir.z } }, { heavy: true, down: !t.boss && !t.armor, dmg: 1, knock: 5 }); this.log.bowled++; g.audio.play('hitHeavy'); }
    }
    for (const s of g.level.smashables) {
      if (s.broken || s.spot || !s.collider) continue;
      const c = s.collider;
      if (T.x > c.minX - 0.5 && T.x < c.maxX + 0.5 && T.z > c.minZ - 0.5 && T.z < c.maxZ + 0.5 && c.minY < T.y + 1 && c.maxY > T.y && g.smash) g.smash(s);
    }
  }
  endRide(T, tip) {
    const g = this.g, P = g.player;
    const R = T.ride; T.ride = null;
    if (!tip) return;
    T.tipped = true; T.tipT = 6; T.mesh.rotation.z = 0.9;
    g.audio.play('clatter');
    if (P.trolley === T) {
      P.trolley = null;
      Object.assign(P.b, { vx: R.dir.x * 4, vz: R.dir.z * 4 });
      P.yaw = Math.atan2(R.dir.x, R.dir.z);
      if (P.c.moves.roll) P.startRoll(); else P.setState('ground');
    }
    this.lastRide = { dist: +R.dist.toFixed(2) };
  }
}
