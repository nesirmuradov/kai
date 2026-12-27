// Plan 10: enemies arrive with style. A thug def with an `entrance` (made with W.entrance in the area's
// build) arrives by one of six scripts; with none he stands and patrols as before:
//   door  - a door panel flies off and he runs out to his spot
//   drop  - a shadow grows for 0.6 s, then he lands from above with dust and the landing clip
//   van   - a van drives in along a set line, stops, the back doors swing open, up to 3 climb out 0.5 s apart
//   crate - a crate lid flies up and he climbs out (table: he kicks a table over and stands up behind it)
//   pole  - he slides down a pole
//   run   - he runs in from the side
// Rules: an entrance starts only once Kai is near (so it's seen); a "!" and a sound for 0.6 s first (Area 3
// gives its own warning, `noWarn`); never on top of Kai (it waits up to 3 s, then uses the group's spare
// spot); he can be hit once he's in view (that ends his entrance), can't be hit while hidden (in the van,
// behind the door), and can't attack until 0.5 s after it ends. A checkpoint restart replays any entrance
// still under way. ?noentrances switches them off (the old route and flow checks were written before them).
// Map numbers in the specs: E, N, H (x = E, z = -N, y = H).
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { drawText } from './font.js';
import { T } from './strings.js';
import { OLD_LOOK, PICKUP_LOOKS, objectAtlas, lookMeshes } from './looks.js';
let LMAT = null;
const look = (k) => lookMeshes(PICKUP_LOOKS[k], 0, () => LMAT || (LMAT = ps1Material({ map: objectAtlas(), baked: true, lit: true })), false);   // build step 29

export const ENTER = {
  near: 12, nearUp: 2.2,   // an entrance starts once Kai is this close (and about level), so he sees it
  warn: 0.6,               // the warning: "!" and a sound
  clear: 2.5, wait: 3,     // Kai on the spot: wait up to 3 s, then the spare spot
  noAttack: 0.5,           // no attack until this long after the entrance ends
  run: 5,                  // run-ins and run-outs (m/s)
  drop: 4.5,               // a roof drop starts this high above the spot
  doorFly: 6,              // the door panel flies off at this speed
  vanSpeed: 6, vanStep: 0.5, vanLen: 4.4, vanWide: 2.0, vanTall: 2.1, vanOpen: 0.4,
  pole: 4,                 // pole slide speed
  rise: 0.5, hop: 0.35,    // crate pop: climbing out, then the hop down in front
};
const G = 30;   // thug gravity
const mat = (color, lit = true) => ps1Material({ color, lit });
const M = (w, h, d, color, lit) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, lit));

export class EntranceSystem {
  constructor(game, scene, on) {
    this.g = game; this.scene = scene; this.on = on;
    this.active = [];      // thugs still entering
    this.flying = [];      // door panels, lids and tables on their way
    this.vans = new Map(); // van id -> van
    this.log = [];         // finished entrances (kind, time, spare) for the checks
  }

  // the pieces that stand there from the start (door panels, crates, tables, poles); the area's thug defs
  prepare(defs) { if (this.on) for (const d of defs) if (d.entrance) this.build(d.entrance); }
  build(e) {
    if (e.built) return;
    e.built = true;
    const sc = this.scene, g = this.g;
    if (e.kind === 'door') {
      const p = OLD_LOOK ? M(1.1, 2.2, 0.08, 0x6a4a2e) : look('door'); p.position.set(e.x, e.y + 1.1, -e.n); p.rotation.y = e.yaw || 0; sc.add(p);
      e.panel = p; e.home = { pos: p.position.clone(), rot: p.rotation.clone() };
    } else if (e.kind === 'crate') {
      e.crate = g.breakables.addRuntime('crate', e.cx, e.y, -e.cn, { noCount: true, drop: 'none' });
      e.crate.entranceCrate = true;
      const lid = OLD_LOOK ? M(1.0, 0.08, 1.0, 0xa87a48) : look('lid'); const top = e.crate.collider.maxY; lid.position.set(e.cx, top + 0.04, -e.cn); sc.add(lid);
      e.lid = lid; e.home = { pos: lid.position.clone(), rot: lid.rotation.clone() };
    } else if (e.kind === 'table') {
      const t = new THREE.Group();
      const top = OLD_LOOK ? M(1.2, 0.06, 0.8, 0x7a4a2a) : look('tableTop'); top.position.y = 0.72; t.add(top);
      for (const [x, z] of [[-0.52, -0.32], [0.52, -0.32], [-0.52, 0.32], [0.52, 0.32]]) { const l = M(0.06, 0.7, 0.06, 0x3a2a1a); l.position.set(x, 0.35, z); t.add(l); }
      t.position.set(e.tx, e.y, -e.tn); sc.add(t);
      e.table = t; e.home = { pos: t.position.clone(), rot: t.rotation.clone() };
    } else if (e.kind === 'pole') {
      const p = M(0.12, e.top - e.y, 0.12, 0x5a5e66); p.position.set(e.px, (e.top + e.y) / 2, -e.pn); sc.add(p); e.poleMesh = p;
    }
  }

  hide(t, h) { t.hidden = h; t.c.root.visible = !h; }

  // called by spawnThug for a def with an entrance
  begin(t) {
    const e = t.def.entrance;
    this.build(e);
    t.ent = { e, kind: e.kind, phase: 'idle', t: 0, waited: 0, spare: false };
    t.setState('entering');
    this.hide(t, true);
    this.park(t);
    if (e.kind === 'van') this.van(e).kids.push(t);
    if (!this.active.includes(t)) this.active.push(t);
  }
  // where a hidden thug waits (out of the way, on the floor at his spot)
  park(t) { const s = t.def; Object.assign(t.b, { x: s.x, y: s.y, z: s.z, vx: 0, vy: 0, vz: 0 }); }

  // the point Kai must come near, and the point he must not stand on
  origin(t) {
    const E = t.ent, e = E.e;
    if (E.spare) return { x: e.spare.e, y: t.def.y, z: -e.spare.n };
    if (e.kind === 'door') return { x: e.x, y: e.y, z: -e.n };
    if (e.kind === 'van') return { x: e.to[0], y: e.y, z: -e.to[1] };
    if (e.stand) return { x: e.stand[0], y: t.def.y, z: -e.stand[1] };
    return { x: t.def.x, y: t.def.y, z: t.def.z };
  }

  // per thug, from Thug.update while he's 'entering'
  step(t, dt) {
    const g = this.g, E = t.ent, e = E.e, b = t.b, P = g.player.b;
    if (!E) return;
    E.t += dt;
    const o = this.origin(t), dK = Math.hypot(P.x - o.x, P.z - o.z), lvl = Math.abs(P.y - o.y) < (e.nearUp || ENTER.nearUp);   // (plan 28: a spec may allow more height, as the dojo's perches do)
    switch (E.phase) {
      case 'idle': {
        if (e.kind === 'van') { this.vanKid(t, dt); return; }
        if (!(e.noWarn || (dK < (e.near || ENTER.near) && lvl))) return;
        E.phase = 'check'; E.t = 0;
      }
      // falls through
      case 'check': {
        if (dK < ENTER.clear && lvl) {   // Kai stands on the spot: wait, then the spare spot
          E.waited += dt;
          if (E.waited >= ENTER.wait && e.spare && !E.spare) { E.spare = true; E.kind = e.spare.kind || 'run'; }
          else return;
        }
        E.phase = 'warn'; E.t = 0;
        if (!e.noWarn) { g.hud.popup('!', '#ff5a3a'); g.audio.play('taunt'); }
        if (E.kind === 'drop') this.shadow(t, true);
        return;
      }
      case 'warn': {
        if (E.kind === 'door' && e.panel) e.panel.rotation.z = Math.sin(E.t * 60) * 0.03;   // rattling
        if (E.kind === 'crate' && e.lid) e.lid.rotation.z = Math.sin(E.t * 50) * 0.08;
        if (E.kind === 'drop' && E.shadow) { const s = 0.2 + 0.8 * Math.min(1, E.t / ENTER.warn); E.shadow.scale.set(s, s, s); }
        if (E.t < ENTER.warn) return;
        this.act(t);
        return;
      }
      case 'act': this.move(t, dt); return;
      default:
    }
  }

  // the warning is over: the entrance itself starts
  act(t) {
    const g = this.g, E = t.ent, e = E.e, b = t.b;
    E.phase = 'act'; E.t = 0;
    const spot = E.spare ? { x: e.spare.e, y: t.def.y, z: -e.spare.n } : e.stand ? { x: e.stand[0], y: t.def.y, z: -e.stand[1] } : { x: t.def.x, y: t.def.y, z: t.def.z };
    E.to = spot;
    if (E.kind === 'door') {
      const f = { x: Math.sin(e.yaw || 0), z: Math.cos(e.yaw || 0) };
      if (e.panel) { e.panel.rotation.z = 0; this.flying.push({ m: e.panel, vx: f.x * ENTER.doorFly, vy: 2.5, vz: f.z * ENTER.doorFly, spin: 7, floor: e.y + 0.05, t: 0 }); }
      g.audio.play('brk_wood'); g.fx.chips(e.x, e.y + 1.1, -e.n, 14); g.cam.shake = Math.max(g.cam.shake, 0.12);
      Object.assign(b, { x: e.x + f.x * 0.45, y: e.y, z: -e.n + f.z * 0.45 });
      E.path = [{ x: b.x, z: b.z }, { x: spot.x, z: spot.z }];
      this.reveal(t, 'run');
    } else if (E.kind === 'drop') {
      Object.assign(b, { x: spot.x, y: spot.y + ENTER.drop, z: spot.z, vy: 0 });
      this.reveal(t, 'fall');
    } else if (E.kind === 'crate') {
      if (e.lid) { e.lid.rotation.z = 0; this.flying.push({ m: e.lid, vx: -Math.sin(e.yaw || 0) * 1.2, vy: 5, vz: -Math.cos(e.yaw || 0) * 1.2, spin: 9, floor: e.y + 0.04, t: 0 }); }
      g.audio.play('brk_wood');
      E.top = e.crate ? (e.crate.broken ? e.y : e.crate.collider.maxY) : e.y + 0.9;
      Object.assign(b, { x: e.cx, y: E.top - 1.1, z: -e.cn });
      this.reveal(t, 'climbUp');
    } else if (E.kind === 'table') {
      if (e.table) this.flying.push({ m: e.table, tip: true, dir: e.yaw || 0, t: 0 });
      g.audio.play('brk_wood');
      Object.assign(b, { x: spot.x, y: spot.y, z: spot.z });
      this.reveal(t, 'getUp');
    } else if (E.kind === 'pole') {
      Object.assign(b, { x: e.px, y: e.top - 1.85, z: -e.pn });
      this.reveal(t, 'hang');
      g.audio.play('step');
    } else {   // run (and the spare spot)
      const from = E.spare || e.kind === 'van' || !e.from ? this.spareFrom(t, spot) : { x: e.from[0], z: -e.from[1] };
      Object.assign(b, { x: from.x, y: spot.y, z: from.z });
      E.path = [{ x: from.x, z: from.z }, { x: spot.x, z: spot.z }];
      this.reveal(t, 'run');
    }
  }
  // a spare run-in starts 6 m to the side, away from Kai
  spareFrom(t, spot) { const P = this.g.player.b; const s = P.x > spot.x ? -1 : 1; return { x: spot.x + s * 6, z: spot.z }; }

  reveal(t, clip) {
    this.hide(t, false);
    if (clip && t.c.moves[clip]) t.c.play(clip, { fade: 0.05 }); else if (t.c.moves.run && clip === 'run') t.c.play('run', { fade: 0.05 });
    t.c.setProcedural(null, 0, 0.05);
  }

  // the entrance itself, frame by frame
  move(t, dt) {
    const g = this.g, E = t.ent, e = E.e, b = t.b, to = E.to;
    const runTo = (p, sp) => {   // along a path of points; true at the end
      const q = E.path[E.pi || 1]; const dx = q.x - b.x, dz = q.z - b.z, d = Math.hypot(dx, dz);
      if (d < sp * dt + 0.02) { b.x = q.x; b.z = q.z; E.pi = (E.pi || 1) + 1; return E.pi >= E.path.length; }
      b.x += dx / d * sp * dt; b.z += dz / d * sp * dt; t.yaw = Math.atan2(dx, dz); return false;
    };
    if (E.kind === 'door' || E.kind === 'run' || E.kind === 'vanOut') {
      if (runTo(null, ENTER.run)) this.end(t);
    } else if (E.kind === 'drop') {
      if (!E.landed) { b.vy -= G * dt; b.y += b.vy * dt; } else b.y = to.y;
      if (b.y <= to.y && !E.landed) {
        b.y = to.y; b.vy = 0; E.landed = true; E.t = 0;
        this.shadow(t, false);
        g.fx.dust(b.x, b.y + 0.05, b.z, 14); g.audio.play('landHard'); g.cam.shake = Math.max(g.cam.shake, 0.1);
        if (t.c.moves.landHard) t.c.play('landHard', { fade: 0.04 });
      }
      if (E.landed && E.t > 0.45) this.end(t);
    } else if (E.kind === 'crate') {
      const f = { x: Math.sin(e.yaw || 0), z: Math.cos(e.yaw || 0) };
      if (E.t < ENTER.rise) { b.y = E.top - 1.1 + (E.t / ENTER.rise) * 1.1; t.yaw = e.yaw || 0; }
      else {
        const u = Math.min(1, (E.t - ENTER.rise) / ENTER.hop);
        b.x = e.cx + f.x * 1.0 * u; b.z = -e.cn + f.z * 1.0 * u; b.y = E.top + (to.y - E.top) * u + Math.sin(u * Math.PI) * 0.4;
        if (u >= 1) { b.y = to.y; this.end(t); }
      }
    } else if (E.kind === 'table') {
      t.yaw = e.yaw || 0;
      if (E.t > 0.8) this.end(t);
    } else if (E.kind === 'pole') {
      b.y = Math.max(e.y, b.y - ENTER.pole * dt);
      if (b.y <= e.y + 0.001 && !E.down) { E.down = true; E.t = 0; E.path = [{ x: b.x, z: b.z }, { x: to.x, z: to.z }]; if (t.c.moves.run) t.c.play('run', { fade: 0.08 }); g.fx.dust(b.x, b.y + 0.05, b.z, 6); }
      if (E.down && runTo(null, ENTER.run * 0.6)) this.end(t);
    }
  }

  // the entrance is over: he fights (not for another 0.5 s)
  end(t) {
    const E = t.ent;
    if (!E) return;
    this.shadow(t, false);
    this.log.push({ name: t.name, kind: E.kind, spare: E.spare, at: this.g.time });
    t.ent = null;
    this.hide(t, false);
    t.b.vx = t.b.vz = 0; t.b.grounded = true;
    // he joins the fight the normal way (patrol -> approach), so the "never more than 3 at once" cap holds
    const full = this.g.engagedCount && this.g.engagedCount() >= (this.g.maxFighting || 3);
    t.setState(full ? 'patrol' : 'approach');
    if (!full && !t.spotted) { t.spotted = true; if (this.g.banter) this.g.banter.say(t, 'spotted'); }   // plan 11
    t.cool = Math.max(t.cool, ENTER.noAttack);
    t.entered = true;
    t.c.play('guard', { fade: 0.15 });
    this.active.splice(this.active.indexOf(t), 1);
  }
  // hit while in view: he's out (the hit itself is handled by takeHit)
  interrupt(t) {
    const E = t.ent; if (!E) return;
    this.shadow(t, false);
    t.ent = null; this.hide(t, false);
    t.state = 'patrol'; t.cool = Math.max(t.cool, ENTER.noAttack); t.entered = true;   // (takeHit then sets his hit state)
    this.active.splice(this.active.indexOf(t), 1);
    this.log.push({ name: t.name, kind: E.kind, spare: E.spare, at: this.g.time, hit: true });
  }

  shadow(t, on) {
    const E = t.ent;
    if (on && E && !E.shadow) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.55, 12), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.45, depthWrite: false }));
      const o = this.origin(t); s.rotation.x = -Math.PI / 2; s.position.set(o.x, o.y + 0.03, o.z); s.scale.set(0.2, 0.2, 0.2);
      this.scene.add(s); E.shadow = s;
    } else if (!on && E && E.shadow) { this.scene.remove(E.shadow); E.shadow = null; }
  }

  // ---------- the van ----------
  van(e) {
    const id = e.vanId || 'van';
    if (this.vans.has(id)) return this.vans.get(id);
    const V = { e, id, state: 'idle', t: 0, waited: 0, kids: [], mesh: this.vanMesh(), dir: { x: Math.sign(e.to[0] - e.from[0]), z: -Math.sign(e.to[1] - e.from[1]) } };
    V.mesh.rotation.y = Math.atan2(V.dir.x, V.dir.z);
    V.mesh.visible = false;
    this.scene.add(V.mesh);
    V.pos = { x: e.from[0], z: -e.from[1] };
    this.vans.set(id, V);
    return V;
  }
  vanMesh() {
    const g = new THREE.Group(), L = ENTER.vanLen, W = ENTER.vanWide, H = ENTER.vanTall;
    const body = M(W, H - 0.35, L - 0.9, 0xd8d4c8); body.position.set(0, 0.35 + (H - 0.35) / 2, -0.45); g.add(body);
    const cab = M(W, H - 0.65, 0.9, 0xd8d4c8); cab.position.set(0, 0.35 + (H - 0.65) / 2, L / 2 - 0.45); g.add(cab);
    const win = M(W - 0.2, 0.5, 0.05, 0x223040); win.position.set(0, H - 0.6, L / 2 + 0.01); g.add(win);
    for (const [x, z] of [[-W / 2, L / 2 - 0.8], [W / 2, L / 2 - 0.8], [-W / 2, -L / 2 + 0.7], [W / 2, -L / 2 + 0.7]]) { const w = M(0.2, 0.6, 0.6, 0x141414); w.position.set(x, 0.3, z); g.add(w); }
    // the back doors (hinged at the sides)
    g.userData.doors = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(s * W / 2, 0.35, -L / 2); const d = M(W / 2, H - 0.4, 0.05, 0xc8c4b8); d.position.set(-s * W / 4, (H - 0.4) / 2, 0); h.add(d); g.add(h); return { h, s }; });
    // its side, the camera's side: ACTION UNIT in film mode
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32;
    const cx = cv.getContext('2d'); cx.fillStyle = '#d8d4c8'; cx.fillRect(0, 0, 128, 32);
    drawText(cx, T('GOLDEN DRAGON MOVERS', 'ACTION UNIT'), 64, 12, { align: 'center', color: '#c82020', outline: '#d8d4c8' });
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter;
    for (const s of [-1, 1]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(L - 1.2, 0.6), ps1Material({ map: tex, lit: true })); q.position.set(s * (W / 2 + 0.01), 1.3, -0.45); q.rotation.y = s * Math.PI / 2; g.add(q); }
    return g;
  }
  // a thug waiting in (or for) the van
  vanKid(t, dt) {
    const g = this.g, E = t.ent, e = E.e, V = this.van(e), P = g.player.b;
    const i = V.kids.indexOf(t);
    if (V.state === 'fallback') { E.kind = 'run'; E.phase = 'warn'; E.t = ENTER.warn; return; }   // Kai kept to its lane: they run in instead
    if (V.state !== 'parked' || V.t < ENTER.vanOpen + i * ENTER.vanStep) return;
    // out of the back doors, then round the van's south side to his spot (in view of the camera)
    const back = { x: V.pos.x - V.dir.x * (ENTER.vanLen / 2 + 0.5), z: V.pos.z - V.dir.z * (ENTER.vanLen / 2 + 0.5) };
    Object.assign(t.b, { x: back.x, y: e.y, z: back.z });
    const side = { x: back.x + (V.dir.z ? 0 : 0), z: back.z + (V.dir.x ? ENTER.vanWide / 2 + 0.8 : 0) };
    E.kind = 'vanOut'; E.phase = 'act'; E.t = 0; E.to = { x: t.def.x, y: t.def.y, z: t.def.z };
    E.path = [{ x: back.x, z: back.z }, { x: side.x, z: side.z }, { x: t.def.x, z: t.def.z }];
    this.reveal(t, 'run');
    void dt; void P;
  }
  // the van's own update: waits for Kai to come near and to be out of its lane, drives, opens, stays parked
  updateVan(V, dt) {
    const g = this.g, e = V.e, P = g.player.b, L = ENTER.vanLen, W = ENTER.vanWide;
    V.t += dt;
    const lane = { x0: Math.min(e.from[0], e.to[0]) - L, x1: Math.max(e.from[0], e.to[0]) + L, n0: Math.min(e.from[1], e.to[1]) - W, n1: Math.max(e.from[1], e.to[1]) + W };
    const inLane = P.x > lane.x0 && P.x < lane.x1 && -P.z > lane.n0 && -P.z < lane.n1 && Math.abs(P.y - e.y) < 2;
    if (V.state === 'idle') {
      if (!V.kids.length) return;
      const dK = Math.hypot(P.x - e.to[0], -P.z - e.to[1]);
      if (dK < (e.near || 14) && Math.abs(P.y - e.y) < ENTER.nearUp) { V.state = 'wait'; V.t = 0; }
      return;
    }
    if (V.state === 'wait') {
      if (inLane) { V.waited += dt; if (V.waited >= ENTER.wait) V.state = 'fallback'; return; }   // never drives through Kai's lane
      V.state = 'drive'; V.t = 0; V.mesh.visible = true;
      g.hud.popup('!', '#ff5a3a'); g.audio.play('taunt');
      V.collider = { minX: 0, maxX: 0, minY: e.y, maxY: e.y + ENTER.vanTall, minZ: 0, maxZ: 0, active: true, ledge: false, occluder: false, tag: 'van' };
      g.level.colliders.push(V.collider);
    }
    if (V.state === 'drive') {
      const tx = e.to[0], tz = -e.to[1], dx = tx - V.pos.x, dz = tz - V.pos.z, d = Math.hypot(dx, dz);
      const sp = Math.min(ENTER.vanSpeed, 0.6 + d * 1.6) * dt;   // slows down to stop
      const ox = V.pos.x, oz = V.pos.z;
      if (d <= sp) { V.pos.x = tx; V.pos.z = tz; V.state = 'parked'; V.t = 0; g.audio.play('clack'); }
      else { V.pos.x += dx / d * sp; V.pos.z += dz / d * sp; }
      // it pushes Kai along if he steps in front of it
      const mx = V.pos.x - ox, mz = V.pos.z - oz, c = V.collider, r = P.r || 0.34;
      if (P.x > c.minX - r && P.x < c.maxX + r && P.z > c.minZ - r && P.z < c.maxZ + r && P.y < c.maxY) { P.x += mx; P.z += mz; }
    }
    if (V.state === 'parked') {
      const u = Math.min(1, V.t / ENTER.vanOpen);
      for (const { h, s } of V.mesh.userData.doors) h.rotation.y = -s * u * 1.9;
    }
    if (V.collider) {
      const hx = (V.dir.x ? L : W) / 2, hz = (V.dir.x ? W : L) / 2, c = V.collider;
      c.minX = V.pos.x - hx; c.maxX = V.pos.x + hx; c.minZ = V.pos.z - hz; c.maxZ = V.pos.z + hz;
    }
    V.mesh.position.set(V.pos.x, e.y, V.pos.z);
    // the camera rule: it fades while Kai is just north of it (behind it from the camera)
    if (V.collider) { const c = V.collider; V.mesh.visible = !(P.x > c.minX - 0.6 && P.x < c.maxX + 0.6 && P.z < c.minZ && P.z > c.minZ - 3.2 && P.y < c.maxY + 0.3); }
  }

  // every frame: the van, and the panels, lids and tables on their way
  update(dt) {
    if (!this.on) return;
    for (const V of this.vans.values()) this.updateVan(V, dt);
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const f = this.flying[i]; f.t += dt;
      if (f.tip) {   // a table kicked over: it tips forward onto its top's edge and slides a little
        const u = Math.min(1, f.t / 0.3); f.m.rotation.x = u * (Math.PI / 2) * Math.cos(f.dir); f.m.rotation.z = -u * (Math.PI / 2) * Math.sin(f.dir);
        f.m.position.x += Math.sin(f.dir) * dt * 1.4 * (1 - u); f.m.position.z += Math.cos(f.dir) * dt * 1.4 * (1 - u);
        if (u >= 1) this.flying.splice(i, 1);
        continue;
      }
      f.vy -= G * dt; f.m.position.x += f.vx * dt; f.m.position.y += f.vy * dt; f.m.position.z += f.vz * dt; f.m.rotation.x += f.spin * dt;
      if (f.m.position.y <= f.floor && f.vy < 0) { f.m.position.y = f.floor; f.vx *= 0.3; f.vz *= 0.3; f.vy = 0; f.spin = 0; f.m.rotation.x = Math.PI / 2; if (f.t > 0.2) this.flying.splice(i, 1); }
    }
  }

  // a checkpoint restart: every entrance still under way starts over (pieces back home, the van back to its start)
  restart() {
    if (!this.on) return;
    for (const t of [...this.active]) {
      if (!t.alive || !t.ent) continue;
      const e = t.ent.e;
      this.shadow(t, false);
      if (e.home) { const m = e.panel || e.lid || e.table; if (m) { m.position.copy(e.home.pos); m.rotation.copy(e.home.rot); this.flying = this.flying.filter((f) => f.m !== m); } }
      t.ent = { e, kind: e.kind, phase: 'idle', t: 0, waited: 0, spare: false };
      t.setState('entering'); this.hide(t, true); this.park(t);
    }
    for (const V of this.vans.values()) {
      if (V.state === 'parked' && !V.kids.some((k) => k.ent)) continue;   // done: it stays parked
      V.state = 'idle'; V.t = 0; V.waited = 0; V.pos = { x: V.e.from[0], z: -V.e.from[1] }; V.mesh.visible = false;
      for (const { h } of V.mesh.userData.doors) h.rotation.y = 0;
      if (V.collider) { const i = this.g.level.colliders.indexOf(V.collider); if (i >= 0) this.g.level.colliders.splice(i, 1); V.collider = null; }
    }
  }
}
