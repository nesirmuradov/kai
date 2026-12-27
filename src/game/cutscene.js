// Story scenes (18 Dec 2026, the user: "I want game to have some kind of cutscenes. When area 1 starts and ends, same with car
// chase and other areas. It should be consistent and make sense for the whole story"). This file plays one; story.js has them.
// One look for all: the real level, close cameras, black bars, the speaker's name and the line typed out below, SPACE to skip.
//
// scene = {
//   len,                                    seconds (it also ends when the last line and beat are over)
//   cast(S) -> void                         puts people in place: S.actor(id, style, x, y, z, yaw, move) ; 'kai' is already there
//   shots: [{ t, pos, look, to: {pos, look}, fov }]      each runs to the next one's start, gliding to `to` if given
//   lines: [{ t, who, text, sec }]          who 'MEI' comes over the radio
//   beats: [{ t, do(S) }]                   anything else: S.walk(id, [[x, z], ...], speed), S.act(id, move), S.face(id, yaw), S.sound(name)
//   card:  { text, sub, t, sec }            a title over the picture
// }
// Places are game numbers: x = east, y = up, z = south (the maps' N is -z).
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { drawText, textWidth } from './font.js';
import { Character } from '../anim/rig.js';
import { tinMesh } from './area-runtime.js';
import { portrait } from './hud.js';
import { filmMode } from './strings.js';
import { act, ACTS } from '../anim/acting.js';

const V = (a) => new THREE.Vector3(...a);
export class Cutscene {
  constructor(game, scene, opts) { this.g = game; this.scene = scene; this.o = opts; this.active = false; this.log = []; }

  play(def, onDone) {
    const g = this.g, P = g.player;
    this.def = def; this.onDone = onDone; this.active = true; this.t = 0; this.bi = 0; this.li = -1; this.line = null; this.skipAsked = false; this.shake = 0; this.people = {}; this.extra = []; this.lights = [];
    g.cut = this;
    this.was = { x: P.b.x, y: P.b.y, z: P.b.z, yaw: P.yaw };
    P.b.vx = P.b.vy = P.b.vz = 0;
    this.people.kai = { c: P.c, x: P.b.x, y: P.b.y, z: P.b.z, yaw: P.yaw, path: null, own: false };
    P.c.setProcedural(null, 0, 0.01);
    const K = this.people.kai; K.rest = 'stand'; this.pose(K, 'stand', 0);
    // nothing of the game's own signs in the picture: coins, arrows, markers, the level's thugs
    this.hidden = [];
    const hide = (o) => { if (o && o.visible) { o.visible = false; this.hidden.push(o); } };
    this.scene.traverse((o) => { if (o.userData && (o.userData.cutHide || (o.userData.character && o !== P.c.root && !(def.keep && def.keep(o))))) hide(o); });   // (anyone not in the scene too: nobody moves them now)
    if (g.area) { hide(g.area.guide); if (g.area.msg) g.area.msg = null; }
    for (const d of g.dragons) hide(d.mesh);
    g.hud.popups.length = 0; g.hud.toast = null;
    if (def.cast) def.cast(this);
    this.shot(0); this.update(0);
    this.log.push(def.id);
  }

  // ---------- for the scenes ----------
  actor(id, style, x, y, z, yaw = 0, move = 'stand', scale = 1) {
    const c = new Character(this.o.lib, this.o.moves, this.o.rest, style);
    this.scene.add(c.root); if (scale !== 1) c.root.scale.setScalar(scale);
    const a = this.people[id] = { c, x, y, z, yaw, path: null, own: true, rest: move };
    this.pose(a, move, 0);
    return a;
  }
  kai(x, y, z, yaw) { const a = this.people.kai; Object.assign(a, { x, y: y ?? a.y, z, yaw: yaw ?? a.yaw }); return a; }
  // (18 Dec, the user: no idle clip, it only looks around) an act (acting.js), or one of the game's own moves
  pose(a, move, fade = 0.2, o = {}) {
    if (move === 'idle' || move === 'loco') move = 'stand';
    if (ACTS[move]) { const k = 'act_' + move; a.c.learn(k, act(this.o.lib.template, move)); a.c.play(k, { fade, ...o }); } else a.c.play(move, { fade, ...o });
    a.now = move;
  }
  // what someone goes back to when he has had his say
  rest(id, move, fade = 0.25) { const a = this.people[id]; if (!a) return; a.rest = move; if (!a.path) this.pose(a, move, fade); }
  // one of the level's own people (the Lion in his costume): he stays in sight, and `world` moves him
  prop(holder, m, hand = 'RightHand') { this.scene.add(m); this.extra.push({ m, holder, hand }); return m; }
  ball(r, color) { return new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), ps1Material({ color, lit: true })); }
  pot(r, h, color) { return new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.8, h, 10), ps1Material({ color, lit: true })); }
  act(id, move, o = {}) { const a = this.people[id]; if (a) this.pose(a, move, o.fade ?? 0.12, o); }
  face(id, yaw) { const a = this.people[id]; if (a) a.want = yaw; }
  walk(id, pts, speed = 1.6, then = 'stand') { const a = this.people[id]; if (!a) return; a.path = pts.map((p) => [...p]); a.speed = speed; a.then = a.rest = then; a.c.setLocoSpeed(speed); a.c.play('loco', { fade: 0.15 }); }
  sound(n) { this.g.audio.play(n); }
  // (the tin in someone's hands follows his right hand)
  tin(holder, at) {
    const m = tinMesh(); m.scale.setScalar(0.55); const it = { m, holder, at, spin: !holder }; this.scene.add(m); this.extra.push(it); return it;
  }
  mesh(o) { this.scene.add(o); this.extra.push({ m: o }); return o; }
  light(x, y, z, color, power, range) { const l = { pos: new THREE.Vector3(x, y, z), color, power, range }; this.g.level.lights.push(l); this.lights.push(l); return l; }
  // a lit sign with a dark frame
  sign(w, h, color) { const G = new THREE.Group(), q = (ww, hh, c, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(ww, hh), ps1Material({ color: c, lit: false, fog: false })); m.position.z = z; G.add(m); }; q(w + 0.3, h + 0.3, 0x14101c, 0); q(w, h, color, 0.02); for (let i = 0; i < Math.floor(h); i++) q(w * 0.62, 0.5, 0x1c1020, 0.04), G.children[G.children.length - 1].position.y = -h / 2 + 0.6 + i; return this.mesh(G); }
  // two headlights and the dark shape of the black car behind them
  car(x, y, z, yaw) {
    const G = new THREE.Group(), M = (w, h, d, c, px, py, pz, lit = true) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ps1Material({ color: c, lit })); m.position.set(px, py, pz); G.add(m); };
    M(2.1, 0.6, 4.3, 0x1a1c22, 0, 0.6, 0); M(1.9, 0.55, 2.0, 0x24262e, 0, 1.15, -0.4); M(1.75, 0.4, 0.05, 0x40506a, 0, 1.15, 0.62, false);
    for (const s of [-0.7, 0.7]) { M(0.36, 0.22, 0.05, 0xfff2c0, s, 0.7, 2.17, false); for (const w of [-1.4, 1.35]) M(0.22, 0.6, 0.6, 0x0c0c10, s * 1.4, 0.3, w); }
    G.position.set(x, y, z); G.rotation.y = yaw; return this.mesh(G);
  }

  // ---------- running ----------
  shot(t) { let s = this.def.shots[0], i = 0; for (let k = 0; k < this.def.shots.length; k++) if (this.def.shots[k].t <= t) { s = this.def.shots[k]; i = k; } const next = this.def.shots[i + 1]; return { s, u: Math.min(1, (t - s.t) / Math.max(0.01, (next ? next.t : this.def.len) - s.t)) }; }
  camera() {
    const { s, u } = this.shot(this.t), e = u * u * (3 - 2 * u), p = V(s.pos), l = V(s.look);
    if (s.to) { p.lerp(V(s.to.pos || s.pos), e); l.lerp(V(s.to.look || s.look), e); }
    if (s.on) { const a = this.people[s.on]; if (a) { const d = V([a.x, a.y, a.z]); p.add(d); l.add(d); } }   // a shot that goes along with someone
    if (this.shake > 0.005) { p.x += (Math.random() - 0.5) * this.shake; p.y += (Math.random() - 0.5) * this.shake; this.shake *= 0.93; }
    this.g.cam.override = { pos: p.toArray(), look: l.toArray(), fov: s.fov || 42 }; this.g.cam.apply(0);
    this.focus = l;
  }
  update(dt) {
    if (!this.active) return;
    const g = this.g, D = this.def; this.t += dt;
    if (dt > 0 && this.skipAsked) { this.skipped = true; this.end(); return; }
    while (this.bi < (D.beats || []).length && D.beats[this.bi].t <= this.t) D.beats[this.bi++].do(this);
    const hush = () => { const l = this.line, a = l && l.id && this.people[l.id]; if (a && l.acted && !a.path) this.pose(a, a.rest || 'stand', 0.3); this.line = null; };
    while (this.li + 1 < D.lines.length && D.lines[this.li + 1].t <= this.t) {
      if (this.line) hush();
      const l = this.line = D.lines[++this.li];
      if (l.who === 'MEI') g.audio.play('radioBeep');
      // the one who speaks acts it (Kai holds the radio to his ear while Mei talks)
      const a = l.id && this.people[l.id];
      if (a && !a.path && l.act !== null) { l.acted = true; this.pose(a, l.act || (l.who === 'MEI' ? 'radio' : 'talk'), 0.18); }
    }
    if (this.line && this.t > this.line.t + (this.line.sec || 3)) hush();
    for (const a of Object.values(this.people)) {
      if (a.path && a.path.length) {
        const [tx, tz, ty] = a.path[0], dx = tx - a.x, dz = tz - a.z, d = Math.hypot(dx, dz), st = a.speed * dt;
        if (d > 0.02) a.want = Math.atan2(dx, dz);
        if (d <= st) { a.x = tx; a.z = tz; if (ty != null) a.y = ty; a.path.shift(); if (!a.path.length) { a.path = null; this.pose(a, a.then, 0.2); } }
        else { a.x += (dx / d) * st; a.z += (dz / d) * st; }
      }
      if (a.vy != null) { a.vy -= 20 * dt; a.y += a.vy * dt; if (a.y <= a.floor) { a.y = a.floor; a.vy = null; if (a.onLand) a.onLand(); } }
      if (a.want != null) { let d = a.want - a.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); a.yaw += Math.max(-9 * dt, Math.min(9 * dt, d)); if (Math.abs(d) < 0.01) a.want = null; }
      a.c.root.position.set(a.x, a.y, a.z); a.c.root.rotation.y = a.yaw; a.c.update(dt); a.c.lightFrom(g.level.lights);
    }
    for (const e of this.extra) if (e.holder) { const h = this.people[e.holder]; if (h) { h.c.boneWorld(e.hand || 'RightHand', e.m.position); e.m.position.y += 0.02; e.m.rotation.set(0, h.yaw, 0); } } else if (e.spin) { e.m.position.set(...e.at); e.m.rotation.y = this.t * 2; }
    this.camera();
    if (g.look) g.look.update(dt);
    if (g.weather) g.weather.update(dt);
    if (D.world) D.world(this, dt);
    g.fx.update(dt, g.level.colliders);
    // roofs and walls cut away for the place the camera looks at
    for (const c of g.level.cutaways || []) if (c.group) c.group.visible = !c.hide(this.focus);
    if (this.t >= D.len) this.end();
  }
  end() {
    if (!this.active) return;
    const g = this.g, P = g.player, W = this.was;
    this.active = false; g.cut = null;
    for (const a of Object.values(this.people)) if (a.own) this.scene.remove(a.c.root);
    for (const e of this.extra) this.scene.remove(e.m);
    for (const l of this.lights) { const i = g.level.lights.indexOf(l); if (i >= 0) g.level.lights.splice(i, 1); }
    for (const o of this.hidden) o.visible = true;
    if (this.def.stay) { const a = this.people.kai; Object.assign(P.b, { x: a.x, y: a.y, z: a.z }); P.yaw = a.yaw; }
    else { Object.assign(P.b, { x: W.x, y: W.y, z: W.z }); P.yaw = W.yaw; }
    P.setState('ground'); P.c.setProcedural(null, 0, 0.01); P.c.play('loco', { fade: 0 }); P.c.setLocoSpeed(0); P.c.root.position.set(P.b.x, P.b.y, P.b.z); P.c.root.rotation.y = P.yaw; P.c.update(0);
    g.cam.override = null; g.cam.snap(P.b.x, P.b.y, P.b.z);
    if (this.def.after) this.def.after(this);
    const f = this.onDone; this.onDone = null; if (f) f();
  }

  // ---------- the picture's frame ----------
  draw(ctx, W, H) {
    const t = this.t, D = this.def, bar = Math.round(Math.min(1, t / 0.35) * 22), low = Math.round(Math.min(1, t / 0.35) * 42);
    // in from black, out to black
    const a = Math.max(1 - t / 0.45, 1 - (D.len - t) / 0.4); if (a > 0) { ctx.fillStyle = `rgba(0,0,0,${Math.min(1, a).toFixed(2)})`; ctx.fillRect(0, 0, W, H); }
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - low, W, low);
    const K = D.card;
    if (K && t > K.t && t < K.t + K.sec) {
      drawText(ctx, K.text, W / 2, Math.round(H * 0.36), { scale: 3, align: 'center', color: '#ffd848', color2: '#e0601a' });
      if (K.sub) drawText(ctx, K.sub, W / 2, Math.round(H * 0.36) + 30, { align: 'center', color: '#e8e4d8' });
    }
    const L = this.line;
    if (L) {
      const chars = Math.floor((W - 80) / 7), rows = ['']; for (const w of L.text.split(' ')) { const r = rows[rows.length - 1]; if (r && r.length + 1 + w.length > chars) rows.push(w); else rows[rows.length - 1] = r ? `${r} ${w}` : w; }
      const name = L.who === 'MEI' ? 'MEI (RADIO)' : L.who, typing = (t - L.t) * 42 < L.text.length;
      if (['MEI', 'KAI', 'UNCLE WING', 'LEUNG'].includes(L.who)) portrait(ctx, 12, H - 34, L.who === 'MEI' && filmMode() ? 'DIRECTOR' : L.who, typing ? t : 0);
      drawText(ctx, name, W / 2, H - 37, { align: 'center', color: L.who === 'KAI' ? '#8ec8ff' : L.who === 'MEI' ? '#6ef0a4' : L.who === 'UNCLE WING' ? '#ffd848' : '#ff7a5a' });
      let left = Math.floor((t - L.t) * 42);
      rows.slice(0, 2).forEach((r, i) => { if (left > 0) drawText(ctx, r, Math.round(W / 2 - textWidth(r) / 2), H - 25 + i * 11, { color: '#ffffff', reveal: left }); left -= r.length; });
    }
    if (t > 0.6) drawText(ctx, 'SPACE: SKIP', W - 8, 8, { align: 'right', color: '#8a96a8' });
  }
}
