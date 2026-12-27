// Plan 01, part 2: the reveal. After the third tin in Area 3 (once per save by itself; later from the title
// menu's ENDING; skippable once it has been seen). About 70 seconds:
//    0  Kai holds the tin up; the music swells; a title card: THE END
//  3.5  Mei, loud and not on the radio: "CUT! ... THAT'S A WRAP, EVERYBODY!" Applause. Film mode comes on,
//       and the marquee's letters flip to the real title.
//  4.5  The making-of picture: the VCR wobble stops, a red REC dot and a date stamp, a hand-held sway.
//    5  Leung sits up laughing; Kai helps him up and they bow; the knocked-out students get up and stretch.
//   12  The camera pulls back and up, from 8.4 m to about 30 m: the camera crane, the moon balloon, the rain
//       towers dripping, crash mats under the roof edges, a catering table of dim sum buns, crew with
//       clipboards, and Mei in a director's chair with a megaphone (its own group, hidden until now).
//   22  The tin turns to the camera: REEL 3. Mei: "KAI, THAT WALL RUN. NO WIRES. YOU ARE CRAZY."
//   30  The credits over a slow fly-round of the set in the morning (crew sweeping, the students at tea).
//   70  `finished` saved, film mode on, then the totals (menus.js credits).
// Nothing can hurt Kai from the final blow on (weather.js). ?noending skips it (the old flow checks).
import { THREE } from '../setup.js';
import { ps1Material, shared } from '../ps1/material.js';
import { drawText } from './font.js';
import { setFilmMode, TITLE } from './strings.js';
import { loadSave, writeSave } from './save.js';
import { Character } from '../anim/rig.js';
import { bowPose } from '../anim/pose.js';
import { act } from '../anim/acting.js';
import { CREDITS } from './menus.js';
import { currentStyle } from './costumes.js';

// (18 Dec) talk: the actors' own words, close up, between the CUT and the bow; then the bow, the pull-back and the credits
export const REVEAL = { card: [0.4, 3.4], cut: 3.5, look: 4.5, upAt: 5, talk: 7.6, bow: [21.4, 23.4], pull: [24, 32], dist0: 8.4, dist1: 24, reel: 33.5, credits: 41, end: 81 };
const DECK = { e: 0, n: 56, h: 16.5 };
const M = (w, h, d, color, lit = true) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ps1Material({ color, lit }));

export class Ending {
  constructor(game, scene, opts) {
    this.g = game; this.scene = scene; this.opts = opts;   // opts: { lib, moves, rest }
    this.active = false; this.t = 0; this.log = [];
    this.canSkip = false;
  }
  // the first time, by itself (never under ?noending)
  // (18 Dec, the user: "game ends abruptly after defeating the final boss") every time, not once per save; seen before, SPACE skips it
  shouldPlay() { return !this.opts.off; }

  start(staged = false) {
    const g = this.g, P = g.player;
    if (this.active) return;
    this.staged = staged;
    this.active = true; this.t = 0; this.canSkip = !!loadSave().finished; this.skipped = false;
    this.lines = [];
    g.ending = this;
    g.hud.popups.length = 0; g.hud.toast = null; g.bossBar = null;
    if (g.area) g.area.msg = null;
    // Kai on the deck, facing the camera, the tin held up
    this.kai = { x: P.b.x, z: P.b.z, y: P.b.y };
    // (16 Dec, the user: "use still position for idle after the game finishes and then they can bow") everyone stands still
    // (the idle clip's first frame, held), and the bow bends at the waist (bowPose)
    P.setState('moment'); P.b.vx = P.b.vz = 0; P.yaw = 0; this.pose(P.c, 'cheer', 0.2);
    this.tin = this.tinMesh(); this.scene.add(this.tin);
    g.music?.play('credits', { loop: false });   // (build step 31: 90 s, covers the 70 s reveal and credits)
    // Leung lies where he fell (or on his mark), the students where the duel left them
    const L = g.area && g.area.leung;
    this.leung = L || null;
    if (L) { L.c.root.visible = true; L.c.play('knockdown', { fade: 0, from: (L.c.moves.knockdown?.clip.duration || 1) - 0.02 }); L.c.setProcedural(null, 0, 0); }
    this.students = this.spawnStudents();
    // Leung's own two helpers, if they're lying on the deck, get up with the others
    this.helpers = (L && L.helpers ? L.helpers : []).filter((h) => h && h.c && h.c.root.visible).map((h) => h.c);
    this.set = this.buildSet(); this.set.visible = false; this.scene.add(this.set);
    const k = this.kai, lamp = (x, y, z, power) => ({ pos: new THREE.Vector3(x, y, z), color: [1, 0.88, 0.7], power, range: 12 });
    this.lit = [lamp(k.x, k.y + 3.2, k.z + 4.5, 1.7), lamp(DECK.e - 5, DECK.h + 3, -DECK.n + 8, 1.5), lamp(DECK.e + 5, DECK.h + 3, -DECK.n + 8, 1.5)];
    this.log.push(['start', g.time]);
  }

  // (18 Dec, the user: no idle clip in the scenes) an acting move for one of them
  pose(c, name, fade = 0.25) { if (!c) return; c.learn('act_' + name, act(this.opts.lib.template, name)); c.setProcedural(null, 0, 0.1); c.play('act_' + name, { fade }); }
  // (16 Dec) everyone who bows: Kai, Leung, and the students and helpers who got up
  bowers() { return [this.g.player.c, this.leung && this.leung.c, ...this.students, ...this.helpers].filter(Boolean); }

  // ---------- the pieces ----------
  tinMesh() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 14), ps1Material({ color: 0xb01c14, lit: true })); body.rotation.x = Math.PI / 2; g.add(body);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.04, 14), ps1Material({ color: 0xd8a830, lit: true })); band.rotation.x = Math.PI / 2; band.position.z = 0.05; g.add(band);
    // the label, on the side that turns to the camera at the end: REEL 3
    const cv = document.createElement('canvas'); cv.width = 32; cv.height = 32; const c = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv);
    // (drawn again at the CUT: until then the words are the cover story's, and it would stay TIN 3)
    this.drawLabel = () => { c.fillStyle = '#f0e0b0'; c.beginPath(); c.arc(16, 16, 15, 0, Math.PI * 2); c.fill(); drawText(c, 'REEL', 16, 7, { align: 'center', color: '#a01810', outline: '#f0e0b0' }); drawText(c, '3', 16, 17, { align: 'center', color: '#a01810', outline: '#f0e0b0' }); tex.needsUpdate = true; };
    this.drawLabel(); tex.magFilter = tex.minFilter = THREE.NearestFilter;
    const label = new THREE.Mesh(new THREE.CircleGeometry(0.26, 14), ps1Material({ map: tex, lit: false })); label.position.z = 0.075; g.add(label);
    g.userData.label = label;
    return g;
  }
  figure(style, x, y, z, yaw = 0) {
    const o = this.opts;
    const ch = new Character(o.lib, o.moves, o.rest, style);
    ch.root.position.set(x, y, z); ch.root.rotation.y = yaw; this.scene.add(ch.root);
    ch.play('idle', { fade: 0, rate: 0 });   // (16 Dec) still
    return ch;
  }
  // three of Leung's students lie on the deck; they get up and stretch
  spawnStudents() {
    const S = [['thugRed', -5, 52], ['thugAcrobat', 5.5, 53], ['thugSuit', -3, 60]];
    return S.map(([st, e, n]) => { const ch = this.figure(st, e, DECK.h, -n, 0); if (ch.moves.knockdown) ch.play('knockdown', { fade: 0, from: ch.moves.knockdown.clip.duration - 0.02 }); return ch; });
  }
  // the film set, seen only from 30 m up: its own group, hidden until the pull-back (vertices: Area 3's budget)
  buildSet() {
    const S = new THREE.Group();
    const add = (m, x, y, z) => { m.position.set(x, y, z); S.add(m); return m; };
    // the camera crane on the south-west corner of the deck: a base, a boom and the camera
    add(M(1.2, 0.6, 1.2, 0x2a2a30), -12.5, DECK.h + 0.3, -48.5);
    const boom = add(M(0.25, 0.25, 7, 0x3a3a42), -12.5, DECK.h + 3.2, -51.5); boom.rotation.x = 0.45;
    add(M(0.7, 0.6, 0.9, 0x1a1a1e), -12.5, DECK.h + 4.7, -54.6);
    // the moon balloon (Area 3's too-round moon) on its tether, above the north-west roofs
    add(new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), ps1Material({ color: 0xe8ecd8, fog: false })), -22, 27, -70);
    add(M(0.05, 14, 0.05, 0x8a8a8a), -22, 18.5, -70);
    // crash mats and air bags under the roof edges (blue, at the street)
    for (const [e, n, w, d] of [[-14, 30, 10, 3], [16, 22, 8, 3], [-24, 12, 6, 3], [30, 2, 6, 3], [6, 44, 12, 2.5], [-30, 30, 3, 8]]) add(M(w, 0.8, d, 0x2a5ad0), e, -6.6, -n);
    // the catering table on the terrace: a cloth, trays of buns
    add(M(3, 0.75, 1, 0xe8e0d0), 4, 12.38, -38);
    for (let i = 0; i < 6; i++) add(M(0.22, 0.12, 0.22, 0xf0e8c8), 2.9 + i * 0.44, 12.81, -38);
    // Mei's director's chair and megaphone, south of the deck on the terrace edge
    add(M(0.7, 0.08, 0.6, 0x1a1a1a), -3, 12.6, -40); add(M(0.7, 0.6, 0.06, 0x1a1a1a), -3, 13.0, -40.3);
    for (const [dx, dz] of [[-0.3, -0.25], [0.3, -0.25], [-0.3, 0.25], [0.3, 0.25]]) add(M(0.05, 0.6, 0.05, 0x8a6a3a), -3 + dx, 12.3, -40 + dz);
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 8, 1, true), ps1Material({ color: 0xe0e0e0, lit: true })); cone.rotation.z = -Math.PI / 2; add(cone, -2.6, 13.4, -39.8);
    // crew with clipboards (still figures: one idle pose each), Mei in her chair
    this.crew = [['thugSuit', -1, 12, -38.4], ['thugBatter', 8, 12, -39.5], ['thugThrower', -8, 12, -37.5], ['thugChef', 5.5, 12, -37.4], ['thugSuit', -3, 12.2, -40.1]].map(([st, x, y, z]) => this.figure(st, x, y, z, 0));
    for (const ch of this.crew) { ch.root.visible = false; const cb = M(0.25, 0.32, 0.03, 0xd8c890); cb.position.set(0.25, 1.1, 0.25); ch.root.add(cb); }
    return S;
  }

  // ---------- the timeline ----------
  say(text, from, to, who = 'MEI') { this.lines.push({ text, from, to, who }); }
  // (18 Dec) what they say once it's over: two close shots, and who ate the oranges
  talk(t) {
    const L = this.leung, P = this.g.player, b = { x: this.kai.x, y: this.kai.y, z: this.kai.z }, lx = L ? L.b.x : b.x - 1.1, S = this.students[0], sp = S && S.root.position;
    const two = { pos: [lx + 0.55, b.y + 1.75, b.z + 3.3], look: [lx + 0.55, b.y + 1.25, b.z] };
    const one = sp ? { pos: [sp.x + 1.0, sp.y + 1.6, sp.z + 2.6], look: [sp.x, sp.y + 1.25, sp.z] } : two;
    this.cues = [
      [t, 3.0, 'LEUNG', 'YOU REALLY KICKED ME.', L && L.c, 'talk', two],
      [t + 3.1, 2.9, 'KAI', 'YOU SAID: MAKE IT LOOK GOOD.', P.c, 'shrug', two],
      [t + 6.1, 3.2, 'MEI', 'LOVELY. ONE QUESTION. WHO ATE THE PROP ORANGES?', null, null, two],
      [t + 9.5, 2.6, 'RED FIST', '...SORRY.', S, 'bow', one],
    ].map(([at, len, who, text, c, move, cam]) => ({ at, len, who, text, c, move, cam }));
    for (const q of this.cues) this.say(q.text, q.at, q.at + q.len - 0.1, q.who);
  }
  update(dt) {
    const g = this.g, P = g.player, R = REVEAL, I = g.input;
    const t0 = this.t; this.t += dt; const t = this.t, past = (x) => t0 < x && t >= x;
    if (this.canSkip && t > 1.5 && I.jumpPressed) { this.skipped = true; this.finish(); return; }   // (18 Dec: not J: he has just been punching, and took the tin with it)
    // Kai and the tin held up over his head
    P.b.x = this.kai.x; P.b.z = this.kai.z; P.b.y = this.kai.y;
    this.tin.position.set(P.b.x + 0.15, P.b.y + 2.25 + Math.sin(t * 2) * 0.03, P.b.z);
    this.tin.rotation.y = t >= R.reel ? 0 : t * 1.8;   // at the end its label turns to the camera
    // (18 Dec) while they talk and bow he has it in his hand
    const inHand = t > R.upAt + 2.2 && t < R.pull[0] + 1; this.tin.scale.setScalar(inHand ? 0.5 : 1);
    if (inHand) { P.c.boneWorld('RightHand', this.tin.position); this.tin.rotation.y = this.kaiYaw || 0; }
    if (past(R.cut)) {
      this.say("CUT! ... THAT'S A WRAP, EVERYBODY!", R.cut, R.cut + 4);
      setFilmMode(true); this.flipMarquee(); this.drawLabel();
      P.c.setStyle('kaiStunt');   // plan 26: the gag: for a moment he's in what he was really wearing
      this.applause(3.5);
      this.log.push(['cut', g.time]);
    }
    if (past(R.look)) { g.pipe.makingOf = true; this.log.push(['look', g.time]); }
    if (past(R.upAt)) {
      if (this.leung) { const L = this.leung; L.c.setProcedural(null, 0, 0.1); if (L.c.moves.getUp) L.c.play('getUp', { fade: 0.1 }); g.audio.play('taunt'); }
      [...this.students, ...this.helpers].forEach((s, i) => { s.setProcedural && s.setProcedural(null, 0, 0.1); if (s.moves.getUp) s.play('getUp', { fade: 0.1, rate: 0.9 + i * 0.1 }); });
    }
    if (past(R.upAt + 2.2)) {
      // Kai goes to Leung's side; they turn to the camera
      if (this.leung) { const L = this.leung; this.kai.x = L.b.x + 1.1; this.kai.z = L.b.z; L.yaw = 0.5; L.c.root.rotation.y = 0.5; this.pose(L.c, 'laugh'); }
      this.pose(P.c, 'stand'); this.kaiYaw = -0.5;
      for (const s of [...this.students, ...this.helpers]) this.pose(s, 'stand');
      this.talk(R.talk);
    }
    for (const q of this.cues || []) if (past(q.at) && q.c) { this.pose(q.c, q.move); if (q.c === (this.leung && this.leung.c)) this.leung.c.root.rotation.y = 0.6; }
    if (past(R.bow[0] - 0.6)) { this.kaiYaw = 0; if (this.leung) this.leung.c.root.rotation.y = 0; for (const c of this.bowers()) this.pose(c, 'stand'); }
    // the bow (16 Dec: from the waist, by everyone standing on the deck: down, a held moment, back up)
    const u = (t - R.bow[0]) / (R.bow[1] - R.bow[0]);
    this.bowAmt = u > 0 && u < 1 ? THREE.MathUtils.smoothstep(u, 0, 0.3) * (1 - THREE.MathUtils.smoothstep(u, 0.7, 1)) : 0;
    if (u > 0 && !this.bowOn) { this.bowOn = true; for (const c of this.bowers()) c.setProcedural((S) => bowPose(S, this.bowAmt), 1, 0.05); }
    if (u >= 1 && this.bowOn !== 'done') { this.bowOn = 'done'; for (const c of this.bowers()) c.setProcedural(null, 0, 0.2); }
    P.c.root.rotation.x = 0; if (this.leung) this.leung.c.root.rotation.x = 0;
    if (past(R.pull[0])) P.c.setStyle(currentStyle());   // plan 26: and back
    if (past(R.pull[0])) { this.set.visible = true; for (const c of this.crew) c.root.visible = true; if (g.weather && g.weather.towers) g.weather.towers.visible = true; this.log.push(['set', g.time]); }
    if (past(R.reel)) this.say('KAI, THAT WALL RUN. NO WIRES. YOU ARE CRAZY.', R.reel, R.reel + 5);
    if (past(R.credits)) this.log.push(['credits', g.time]);
    // the camera: close on Kai, then back and up to about 30 m, then a slow fly-round under the credits
    this.camera(t, dt);
    // everyone's animation (the world itself is still)
    P.c.root.position.set(P.b.x, P.b.y, P.b.z); P.c.root.rotation.y = this.kaiYaw || 0; P.c.update(dt);
    if (this.leung) { this.leung.c.root.position.set(this.leung.b.x, this.leung.b.y, this.leung.b.z); this.leung.c.update(dt); }
    for (const s of [...this.students, ...this.helpers]) s.update(dt);
    for (const c of this.bowers()) c.lightFrom(this.lit);   // (18 Dec: a warm light on their faces, the sun is behind them)
    for (const c of this.crew || []) if (c.root.visible) c.update(dt);
    if (g.weather) { g.weather.update(dt); }
    g.fx.update(dt, g.level.colliders);
    if (t >= R.end) this.finish();
  }
  camera(t, dt) {
    const g = this.g, R = REVEAL, P = g.player.b;
    const look = [DECK.e, DECK.h - 1, -47];   // (the deck's south edge: from 30 m up the terrace below it is in the frame too)
    let dist, pitch = 39, yaw = 0;
    // (18 Dec) it used to back straight out through the lift's steelwork: up and over the corner instead, clear of it
    const cue = (this.cues || []).find((q) => t >= q.at && t < q.at + q.len + 0.15);
    if (cue) { const k = (t - cue.at) / cue.len; g.cam.override = { pos: [cue.cam.pos[0] + Math.sin(t * 1.3) * 0.03, cue.cam.pos[1], cue.cam.pos[2] - k * 0.25], look: cue.cam.look, fov: 40 }; g.cam.apply(dt); this.camDist = 3.3; return; }
    const CORNER = 0.95;
    if (t < R.pull[0]) dist = R.dist0;
    else if (t < R.credits) { const u = Math.min(1, (t - R.pull[0]) / (R.pull[1] - R.pull[0])), e = u * u * (3 - 2 * u); dist = R.dist0 + (R.dist1 - R.dist0) * e; pitch = 39 + 9 * Math.min(1, u * 2.2); yaw = CORNER * Math.min(1, e * 2.4); }
    else { dist = R.dist1; pitch = 48; yaw = CORNER + Math.sin((t - R.credits) * 0.05) * 0.35; }   // the slow fly-round
    // (17 Dec, review 2: the wide shots showed bare grey shapes past the city) the fog closes in as the camera pulls back,
    // so the far edges melt into the morning haze
    const far = THREE.MathUtils.clamp((dist - R.dist0) / (R.dist1 - R.dist0), 0, 1);
    shared.uFogNear.value = 26 - 10 * far; shared.uFogFar.value = 78 - 34 * far;
    const pr = pitch * Math.PI / 180, fx = t < R.pull[0] ? P.x : look[0], fz = t < R.pull[0] ? P.z : look[2], fy = (t < R.pull[0] ? P.y + 1.1 : look[1]);
    const pos = [fx + Math.sin(yaw) * Math.cos(pr) * dist, fy + Math.sin(pr) * dist, fz + Math.cos(yaw) * Math.cos(pr) * dist];
    // the hand-held sway once the making-of picture is on
    if (t > R.look) { pos[0] += Math.sin(t * 1.3) * 0.12 + Math.sin(t * 3.1) * 0.04; pos[1] += Math.sin(t * 1.7) * 0.08; }
    g.cam.override = { pos, look: [fx, fy, fz], fov: 60 };
    g.cam.apply(dt);
    this.camDist = dist;
  }
  applause(sec) {
    const a = this.g.audio;
    if (a.playFile && a.playFile('applause')) return;   // build step 31: the recorded applause, else the pops
    for (let i = 0; i < 26; i++) setTimeout(() => a.play('pop'), Math.random() * sec * 1000);
  }
  flipMarquee() {
    const mat = this.g.level.W.mats.marquee;
    if (!mat || !mat.material) return;
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 32; const c = cv.getContext('2d');
    c.fillStyle = '#1a0e08'; c.fillRect(0, 0, 128, 32); c.fillStyle = '#f0e0b0'; c.fillRect(4, 5, 120, 22);
    for (let x = 3; x < 126; x += 5) { c.fillStyle = '#ffe070'; c.fillRect(x, 1, 2, 2); c.fillRect(x, 29, 2, 2); }
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#a01810'; c.font = 'bold 13px monospace'; c.fillText('KAI · ' + TITLE.film, 64, 13);
    c.fillStyle = '#2a2018'; c.font = 'bold 7px monospace'; c.fillText('LAST TAKE TONIGHT', 64, 23);
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = tex.minFilter = THREE.NearestFilter;
    mat.material.uniforms.map.value = tex; mat.material.uniforms.uHasMap.value = 1;
    this.marqueeFlipped = true;
  }

  // the HUD while it plays: the card, the lines, REC and the date, the credits
  draw(ctx, W, H) {
    const t = this.t, R = REVEAL;
    if (t > R.card[0] && t < R.card[1]) drawText(ctx, 'THE END', W / 2, Math.round(H * 0.3), { scale: 3, align: 'center', color: '#ffd23f', color2: '#e0601a' });
    for (const l of this.lines) if (t >= l.from && t < l.to) {
      ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(0, H - 46, W, 18);
      drawText(ctx, `${l.who || 'MEI'}: ${l.text}`, W / 2, H - 41, { align: 'center', color: '#ffffff' });
    }
    if (t > R.look) {   // the camcorder's own marks
      if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = '#e02020'; ctx.fillRect(12, 12, 7, 7); }
      drawText(ctx, 'REC', 23, 12, { color: '#ffffff' });
      drawText(ctx, 'DEC 13 1999  06:12', W - 12, H - 16, { align: 'right', color: '#ffffff' });
    }
    if (t > R.credits) {   // the credits roll up
      const lineH = 11, y0 = H + 10 - (t - R.credits) * 14;
      // (17 Dec, review 1: the credits sat on busy roofs) a soft dark band behind them
      const bw = Math.min(W - 40, 220); ctx.fillStyle = 'rgba(6,8,14,0.6)'; ctx.fillRect(Math.round(W / 2 - bw / 2), 18, bw, H - 40);
      CREDITS.forEach(([l, col], i) => { const y = Math.round(y0 + i * lineH); if (y > 20 && y < H - 24) drawText(ctx, l, W / 2, y, { align: 'center', color: col || '#ffffff' }); });
    }
    if (this.canSkip && t > 1.5) drawText(ctx, 'SPACE: SKIP', W - 12, 12, { align: 'right', color: '#bbbbbb' });
  }

  // the end (or a skip): saved as seen, film mode on, the area's own finish (the totals)
  finish() {
    if (!this.active) return;
    const g = this.g;
    this.active = false;
    const s = loadSave(); s.finished = true; s.last = null; writeSave(s);   // (18 Dec: film mode is only for the ending and its credits; SETTINGS has it from now on)
    setFilmMode(true);
    if (!this.marqueeFlipped) this.flipMarquee();
    g.pipe.makingOf = false;
    g.cam.override = null;
    g.player.c.root.rotation.x = 0;
    this.scene.remove(this.tin);
    this.log.push(['end', g.time, this.skipped]);
    g.ending = null;
    if (this.staged) { g.frozen = true; g.clear = { title: 'THE END', sub: 'THE ENDING', credits: true }; }
    else if (g.area && g.area.finish) g.area.finish();
  }
}
void shared;
