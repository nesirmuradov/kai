import { THREE } from './setup.js';
import { RENDER, COMBAT } from './config.js';
import { Pipeline } from './ps1/pipeline.js';
import { makeTextures } from './ps1/textures.js';
import { ps1Material, shared } from './ps1/material.js';
import { buildLevel } from './world/level.js';
import { loadMocapLibrary, restJoints } from './anim/mocap.js';
import { buildMoves, coverage } from './anim/moves.js';
import { Character } from './anim/rig.js';
import { Player } from './game/player.js';
import { Thug } from './game/thug.js';
import { StuntCam } from './game/camera.js';
import { FX, makeDragon } from './game/fx.js';
import { Hud } from './game/hud.js';
import { textLog } from './game/font.js';
import { Sfx } from './game/audio.js';
import { Music } from './game/music.js';
import { WorldDynamics } from './game/dynamics.js';
import { groundBelow } from './game/physics.js';
import { PropSystem } from './game/props.js';
import { CoinSystem } from './game/coins.js';
import { GoalGuide } from './game/guide.js';
import { ExtraEnemies } from './game/extras.js';
import { Moments } from './game/moments.js';
import { BreakableSystem } from './game/breakables.js';
import { KIND_CLASSES } from './game/kinds.js';
import { Projectiles } from './game/projectiles.js';
import { Hazards } from './game/hazards.js';
import { SwingSystem } from './game/swing.js';
import { BouncerSystem } from './game/bouncers.js';
import { SignSystem } from './game/signs.js';
import { SpotSystem } from './game/spots.js';
import { EntranceSystem } from './game/entrances.js';
import { Weather } from './game/weather.js';
import { AreaLook } from './game/area-look.js';
import { Ending } from './game/ending.js';
import { ToySystem } from './game/toys.js';
import { SlowMo } from './game/slowmo.js';
import { Banter } from './game/banter.js';
import { JobSystem } from './game/jobs.js';
import { applyShop, comboBonus, thermosHp } from './game/shop.js';
import { currentStyle } from './game/costumes.js';
import { spotDefs } from './game/spots/defs.js';
import { Menus } from './game/menus.js';
import { Studio } from './game/studio.js';
import { TitleStage } from './game/title.js';
import { BURST, PLATE } from './game/comic.js';
import { Cutscene } from './game/cutscene.js';
import { storyScene } from './game/story.js';
import { noteLevel, loadSave, saveSettings, unlockMoves, sealGoal, hasMove, impactScale } from './game/save.js';
import { initFilmMode } from './game/strings.js';

const params = new URLSearchParams(location.search);
const TEST = params.has('test');
// ?area=1 loads Area 1 (Backstreets & Tea Market); ?area=2 Area 2 (Dim Sum Kitchen & Harbor); ?area=3 Area 3 (Neon Rooftops);
// ?area=lab the stage 2 test lab (&boss: straight
// into the Leung arena); without it the old test street loads as before
// (18 Dec) the plain address opens the title over Area 1 (it used to open over the old test street: ?dev)
const AREA = params.get('area') ?? (TEST || params.has('dev') ? null : '1');
// stage 5: the title menu shows unless ?test or ?play (the menus add &play when they load an area)
const PLAY = params.has('play');
const SEE = !params.has('nosee');   // (15 Dec) the see-through round Kai
const SAVE = loadSave();
initFilmMode(SAVE.filmMode);   // plan 01: cover words or film words (?film=0/1 overrides)

const canvas = document.getElementById('game');
const pipe = new Pipeline(canvas);
pipe.renderer.setClearColor(RENDER.fogColor, 1);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(RENDER.fov, 16 / 9, RENDER.near, RENDER.far);
const tex = makeTextures();
const hud = new Hud();
const audio = new Sfx(TEST || params.has('mute') || !!SAVE.settings.muted);
// build step 31: the floor under Kai picks the footstep file: the top face's material each floor box remembers
// (a grate top is metal, planks and decks are wood), wet in the rain, concrete otherwise
const floorKind = (c) => {
  const m = (c && ((c.faces && typeof c.faces.py === 'string' && c.faces.py) || c.mat || c.tag)) || '';
  if (/grate|metal|tin|steel|container|iron/i.test(m)) return 'metal';
  if (/wood|plank|redwood|scaffold|deck|crate|bamboo/i.test(m)) return 'wood';
  return 'concrete';
};
audio.floorOf = () => {
  const p = game.player, L = game.level;
  if (!p || !L) return 'concrete';
  if (game.weather && game.weather.rain > 0.2) return 'wet';
  const b = p.b;
  for (const c of L.colliders) if (c.active !== false && b.x >= c.minX && b.x <= c.maxX && b.z >= c.minZ && b.z <= c.maxZ && Math.abs(c.maxY - b.y) < 0.12) return floorKind(c);
  return 'concrete';
};
window.__floorKind = floorKind;   // (for the checks; `game` isn't made yet here)
const music = new Music(audio);
// volumes from the save (the defaults give the stage 1-4 mix)
audio.vol = SAVE.settings.sfxVol;
music.vol = SAVE.settings.musicVol;
const cam = new StuntCam(camera);
const fx = new FX(scene, tex);

// ---------- sky ----------
function makeSky() {
  const geo = new THREE.SphereGeometry(80, 18, 12);
  const pos = geo.attributes.position;
  const top = new THREE.Color(RENDER.skyTop), hor = new THREE.Color(RENDER.skyHorizon), glow = new THREE.Color(RENDER.skyGlow);
  const cols = [];
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / 80, z = pos.getZ(i) / 80;
    c.copy(hor).lerp(top, Math.pow(Math.max(0, y), 0.55));
    if (y < 0) c.copy(hor).multiplyScalar(0.7);
    const g = Math.max(0, 1 - Math.abs(y - 0.04) * 5) * Math.max(0, -z * 0.8 + 0.3);
    c.lerp(glow, Math.min(0.6, g));
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  const mat = ps1Material({ baked: true, fog: false, side: THREE.BackSide, depthWrite: false });
  const sky = new THREE.Mesh(geo, mat);
  sky.renderOrder = -10;
  sky.frustumCulled = false;
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.6, 10), ps1Material({ color: 0xd8dcc8, fog: false, depthWrite: false }));
  moon.position.set(-34, 46, -52);
  moon.lookAt(0, 0, 0);
  moon.renderOrder = -9;
  sky.add(moon);
  return sky;
}
const sky = makeSky();
scene.add(sky);

// ---------- game state ----------
const game = {
  time: 0, ready: false, started: false, paused: false, loading: 'LOADING', timeScale: 1,
  input: { x: 0, y: 0, rawY: 0, jumpPressed: false, jumpHeld: false, punchPressed: false, punchHeld: false, kickPressed: false, slidePressed: false, slideHeld: false, usePressed: false, guardPressed: false, guardHeld: false },
  cam, hud, audio, music, fx, level: null, player: null, thugs: [], dragons: [], token: null,
  takes: 1, collected: 0, hitStop: 0, enemyFocus: null, enemyFocusT: 0, moves: null, mocapLine: '',
  combo: { n: 0, t: 0, extra: 0, add() { this.n++; this.t = 1.7 + this.extra; }, reset() { this.n = 0; this.t = 0; } },
};
window.__kai = game;

game.nearestThug = (x, z, range, yaw, cone) => {
  let best = null, bd = range;
  for (const t of game.thugs) {
    if (!t.alive || t.down) continue;
    const dx = t.b.x - x, dz = t.b.z - z, d = Math.hypot(dx, dz);
    if (d > bd) continue;
    let a = Math.atan2(dx, dz) - yaw;
    a = Math.atan2(Math.sin(a), Math.cos(a));
    if (Math.abs(a) > cone) continue;
    best = t; bd = d;
  }
  return best;
};

function smash(s, o = {}) {
  if (s.broken) return;
  if (s.bkind) { game.breakables.hit(s, o); return; }   // plan 03: breakables have their own hits, sounds and drops
  if (s.canSmash && !s.canSmash()) { if (s.onBlocked) s.onBlocked(); return; }
  s.broken = true;
  s.collider.active = false;
  s.mesh.visible = false;
  const c = s.center;
  fx.chips(c.x, c.y, c.z, s.kind === 'barrel' ? 12 : 16);
  fx.dust(c.x, c.y, c.z, 4);
  audio.play('smash');
  // anything stacked on top falls apart too
  for (const o of game.level.smashables) {
    if (o.broken || o === s) continue;
    const a = o.collider, b = s.collider;
    if (Math.abs(a.minY - b.maxY) < 0.06 && a.maxX > b.minX && a.minX < b.maxX && a.maxZ > b.minZ && a.minZ < b.maxZ) smash(o);
  }
  if (s.onSmash) s.onSmash(s);
}

game.smash = (s) => smash(s);   // scripted moments break things on cue

// Plan 04: every hit feels heavy (feel only, no rule changes). The shake by strength (punch 0.05, kick 0.10,
// a prop or the wall-run kick 0.16, the finisher 0.22; capped at 0.25, halved in slow motion), the enemy white
// for 1 frame (2 for heavy hits), and on heavy hits the lens punch, the tape jolt and a comic word. Scaled by
// IMPACT (full 1, low 0.5 with no lens or jolt, off 0).
const IMPACT_WORDS = ['BAM!', 'WHAK!', 'KRAK!', 'THUD!', 'KAPOW!', 'DONK!'];
game.bursts = [];
const plateAt = (t, word, big) => { game.lastWordAt = game.time; game.impacts.push({ word, big, x: t.b.x, y: t.b.y + 1.75, z: t.b.z, t: PLATE.life, shape: Math.floor(Math.random() * 3) }); if (game.impacts.length > 4) game.impacts.shift(); };
game.impacts = [];
function impact(t, p, o) {
  const k = impactScale(), finisher = t.hp <= 0, kind = finisher ? 'finish' : (o.prop || o.wallKick) ? 'prop' : o.heavy ? 'kick' : 'punch';
  const base = { punch: 0.05, kick: 0.10, prop: 0.16, finish: 0.22 }[kind];
  cam.shake = Math.min(0.25, Math.max(cam.shake, base * k * (game.slowmo && game.slowmo.active ? 0.5 : 1)));
  t.c.flash = k > 0 ? (o.heavy || finisher ? 2 : 1) / 60 : 0;
  fx.dust(t.b.x, t.b.y + 0.05, t.b.z, 4);
  audio.play({ punch: 'hit', kick: 'hitHeavy', prop: 'hitProp', finish: 'hitFinish' }[kind]);
  if ((o.heavy || finisher) && k > 0) {
    if (k >= 1) { cam.lens = 1; cam.lensT = 0; pipe.jolt = 0.12; }
  }
  // (18 Dec, the user) a burst at every blow, thrown the way it went (comic.js); the words only when he goes down, on their star
  if (k > 0) {
    const P = game.player.b, dx = t.b.x - P.x, dz = t.b.z - P.z, l = Math.hypot(dx, dz) || 1;
    game.bursts.push({ kind: finisher ? 'finish' : kind === 'punch' ? 'punch' : 'kick', x: p.x, y: p.y, z: p.z, dx: dx / l, dy: o.rise ? 0.9 : o.trip ? 0.1 : 0.18, dz: dz / l, t: BURST.life, shape: Math.floor(Math.random() * 3) });
    if (game.bursts.length > 8) game.bursts.shift();
    if (!finisher && ['down', 'launched'].includes(t.state) && game.time - (game.lastWordAt ?? -9) >= 0.25) plateAt(t, IMPACT_WORDS[Math.floor(Math.random() * IMPACT_WORDS.length)], false);
  }
  game.lastImpact = { kind, shake: cam.shake, flash: t.c.flash, at: game.time };
}

// returns how many thugs were hit (props wear down per hit)
game.strikeAt = (p, attacker, o) => {
  const r = o.radius ?? 0.7;
  let hits = 0;
  if (game.area && game.area.onStrike && attacker === game.player && game.area.onStrike(p, attacker, o)) hits++;   // plan 23: Hook's clamps
  for (const t of game.thugs) {
    if (!t.alive || attacker.hitSet.has(t)) continue;
    const dx = p.x - t.b.x, dz = p.z - t.b.z;
    const yy = THREE.MathUtils.clamp(p.y, t.b.y + (o.trip ? 0 : 0.35), t.b.y + 1.8);
    if (Math.hypot(Math.hypot(dx, dz), p.y - yy) > r + 0.17) continue;
    const res = t.takeHit(attacker, o);
    if (!res) continue;
    attacker.hitSet.add(t);
    if (res === 'dodged') {   // (16 Dec) a dodge thug slipped it
      attacker.hitSet.add(t);
      hud.popup('MISSED!', '#c8c8d8');
      game.enemyFocus = t; game.enemyFocusT = 3;
      continue;
    }
    if (res === 'blocked') {
      // Suit guard (or Leung): one roll per punch, a metallic spark and no damage
      game.hitStop = Math.max(game.hitStop, 0.05);
      cam.shake = Math.max(cam.shake, 0.08);
      fx.spark(p.x, p.y, p.z, 5);
      audio.play('block');
      hud.popup(t.blockWord || 'BLOCKED!', '#a8e0ff');   // plan 09: the wok chef says CLANG!
      if (game.banter) game.banter.say(t, 'blocked');   // plan 11
      game.enemyFocus = t; game.enemyFocusT = 3;
      continue;
    }
    hits++;
    game.combo.add();
    game.enemyFocus = t;
    game.enemyFocusT = 3;
    game.hitStop = o.soft ? 0.025 : o.heavy && !o.keepUp ? COMBAT.hitStopHeavy : COMBAT.hitStopLight;   // (18 Dec: short in a flurry, longest on the third kick)
    impact(t, p, o);   // plan 04: the shake, flash, lens, tape, dust, word and sound of this hit
    game.shiverOn = t;   // combat pillar
    fx.spark(p.x, p.y, p.z, o.heavy ? 12 : 7);
    if (o.trip) hud.popup('SWEEP!', '#ffd23f');
  }
  if (game.toys) hits += game.toys.strike(p, attacker, o);   // plan 20: the toys answer Kai's hits
  if (game.jobs) hits += game.jobs.strike(p, attacker, o);   // plan 27: the thief, the ice crates
  for (const s of game.level.smashables) {
    if (s.broken || attacker.hitSet.has(s)) continue;
    const c = s.collider, pad = o.trip ? 0.35 : 0.22;
    const top = s.bkind ? c.maxY + 1.25 : c.maxY + Math.max(pad, o.punch ? 0.55 : 0.3);   // (18 Dec: 1.25, the new first punch is higher) plan 03: a punch reaches down to low things (a bucket, a plate stack)
    if (p.x > c.minX - pad && p.x < c.maxX + pad && p.y > c.minY - pad && p.y < top && p.z > c.minZ - pad && p.z < c.maxZ + pad) {
      attacker.hitSet.add(s);
      smash(s, o);
      game.hitStop = Math.max(game.hitStop, 0.04);
      cam.shake = Math.max(cam.shake, 0.1);
    }
  }
  return hits;
};
// how: undefined for a normal K.O., 'ringout' for a thug knocked into a ring-out box or the water
game.onKO = (t, how) => {
  if (how === 'ringout') {
    hud.popup('RING OUT!', '#ffd23f');
    game.combo.add(); game.combo.add();
    cam.shake = Math.max(cam.shake, 0.2);
  } else plateAt(t, 'K.O.!', true);   // (18 Dec: on its star at the man, not across the screen)
  audio.play('ko');
  if (game.coins && !t.def.noCoins) game.coins.drop(t.b.x, Math.max(t.b.y, 0) + 0.6, t.b.z, t.boss ? 10 : 3);   // plan 25: 3 coins a thug
  if (game.token === t) game.token = null;
  if (t.def.missionId && game.missions) game.missions.advanceObjective(t.def.missionId, 1);
  if (game.area && !t.def.extra) game.area.onKO(t, how);   // step 0: the extra thugs count for no mission
  if (game.slowmo) game.slowmo.consider(t, how);           // plan 05: the finish of a fight
  // plan 11: a friend down, or the last one left; Kai, after the fight
  if (game.banter && t.def.group) {
    const mates = game.thugs.filter((x) => x !== t && x.def.group === t.def.group && x.alive && x.state !== 'ko' && x.state !== 'gone' && !x.hidden);
    if (mates.length === 1) game.banter.say(mates[0], 'lastOne');
    else if (mates.length > 1) game.banter.say(mates.find((x) => Math.hypot(x.b.x - t.b.x, x.b.z - t.b.z) < 12) || mates[0], 'friendDown');
    else if (!t.def.extra) game.banter.later(game.player, 'kaiAfter', 1.2);
  }
};
// step 0: how many thugs are fighting Kai now (thug.js lets a patrolling thug join only below 3)
game.maxFighting = 3;
// combat pillar: one at a time made mashing safe (the swinging thug is always the one being hit). While Kai is
// busy attacking someone else, a thug behind him may swing at his back without waiting for the turn, at most
// once every COMBAT.flankEvery seconds. Only plain thugs (Red Fists, Suits, Iron Vests): bosses, mini-bosses and
// the kinds with their own attacks (beginAttack: batter, grabber, acrobat, chef) keep the turn rule as it was.
game.mayFlank = (t) => {
  const p = game.player;
  if (!COMBAT.flankEvery || t.boss || t.beginAttack || !t.c.moves.thugPunch || p.state !== 'attack' || game.time - (game.flankAt ?? -99) < COMBAT.flankEvery) return false;
  const a = Math.atan2(t.b.x - p.b.x, t.b.z - p.b.z) - p.yaw;
  if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < COMBAT.flankAngle * Math.PI / 180) return false;
  game.flankAt = game.time;
  return true;
};
// (merge fix, 14 Dec: a thug who is hurt, staggered, down, getting up or being thrown is still in the fight; counting him
// keeps the cap at 3. Before, a 4th could join while one was knocked down, and then the first got back up)
const IN_FIGHT_BREAK = ['hit', 'stagger', 'down', 'getup', 'stunned', 'thrown', 'launched'];
game.engagedCount = () => { let n = 0; for (const t of game.thugs) if (t.alive && !t.suspended && (t.engaged || IN_FIGHT_BREAK.includes(t.state))) n++; return n; };
game.onPlayerHurt = () => { game.hitStop = 0.06; cam.shake = 0.08 * impactScale();   // plan 04: 0.08 (was 0.18)
   audio.play('hurt'); fx.spark(game.player.b.x, game.player.b.y + 1.3, game.player.b.z, 6); };

// ---------- input ----------
const keys = new Set();
const pressed = new Set();
const PREVENT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
window.addEventListener('keydown', (e) => {
  if (PREVENT.has(e.code)) e.preventDefault();
  if (!keys.has(e.code)) { pressed.add(e.code); onKey(e.code); }
  keys.add(e.code);
});
window.addEventListener('keyup', (e) => keys.delete(e.code));
window.addEventListener('blur', () => keys.clear());
// the left button is J and the right one K, tapped or held
canvas.addEventListener('mousedown', (e) => { if (e.button === 1) return; const c = e.button === 2 ? 'MouseR' : 'MouseL'; pressed.add(c); keys.add(c); onKey('Click'); });
window.addEventListener('mouseup', (e) => keys.delete(e.button === 2 ? 'MouseR' : 'MouseL'));
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// (18 Dec) what E would do something with right now: a person, a job's thing, or something to pick up
function useSpot() {
  const P = game.player;
  if (!P || !game.started || game.paused || game.clear || game.cut || P.state !== 'ground' || (game.ending && game.ending.active)) return null;
  const j = game.jobs && game.jobs.reach && game.jobs.reach(P);
  if (j) return j;
  if (P.prop || !game.props || (game.jobs && game.jobs.carry)) return null;
  const it = game.props.nearest(P.b);
  return it ? { x: it.x, y: it.y + 0.95, z: it.z } : null;
}

function readInput() {
  const k = (c) => keys.has(c);
  const I = game.input;
  I.x = (k('KeyD') || k('ArrowRight') ? 1 : 0) - (k('KeyA') || k('ArrowLeft') ? 1 : 0);
  I.y = (k('KeyW') || k('ArrowUp') ? 1 : 0) - (k('KeyS') || k('ArrowDown') ? 1 : 0);
  I.rawY = I.y;
  I.jumpPressed = pressed.has('Space');
  I.jumpHeld = k('Space');
  I.punchPressed = pressed.has('KeyJ') || pressed.has('MouseL');
  I.punchHeld = k('KeyJ') || k('MouseL');                                       // (18 Dec) held: the punches keep coming
  I.kickPressed = pressed.has('KeyK') || pressed.has('MouseR');
  I.kickHeld = k('KeyK') || k('MouseR');                                                       // plan 08: the spin kick
  I.slidePressed = pressed.has('KeyL') || pressed.has('ShiftLeft') || pressed.has('ShiftRight');
  I.slideHeld = k('KeyL') || k('ShiftLeft') || k('ShiftRight');   // plan 06: hold to put a prop down
  I.usePressed = pressed.has('KeyE');                                           // (18 Dec, the user's keys) talk, use, pick up, throw
  I.guardPressed = pressed.has('KeyQ');
  I.guardHeld = k('KeyQ');
  pressed.clear();
}

function onKey(code) {
  // M first, on the title screen too: unlock() and sync() would otherwise start the music it is meant to mute
  if (code === 'KeyM') {
    const on = audio.toggle();
    if (game.started) hud.say(on ? 'SOUND ON' : 'SOUND OFF');
    if (!TEST && !params.has('mute')) saveSettings({ muted: !on });
    music.sync();
    return;
  }
  audio.unlock();
  music.sync();
  const L = pipe.look;
  // stage 5: an open menu (title, pause, clear card, credits) takes every key, so play never sees it
  if (menus.isOpen()) { menus.key(code); pressed.clear(); return; }
  if (game.cut) { if (['Space', 'Enter', 'Escape'].includes(code) && game.cut.t > 1) game.cut.skipAsked = true;   // (not J or the mouse: he may still be punching as a scene begins)
    return; }   // (18 Dec) a story scene: skip, nothing else
  if (!game.started) {
    if (game.ready && (code === 'Enter' || code === 'Space' || code === 'Click')) start();
    return;
  }
  switch (code) {
    // stage 5: P pauses (with Esc); the PS1 look switch is in the pause menu
    case 'KeyP': openPause(); break;
    case 'KeyH': L.hud = !L.hud; pipe.applyLook(); break;
    case 'Escape': openPause(); break;
    default: break;
  }
}

// ---------- stage 5: menus ----------
function openPause() {
  if (!game.started || game.clear || game.frozen || menus.isOpen()) return;
  game.paused = true;
  pressed.clear();
  music.duck(true);
  audio.play('menuOk');
  menus.open('pause');
}
function resume() {
  menus.close();
  game.paused = false;
  pressed.clear();
  music.duck(false);
}
// load an area page (?area=N&play skips its title); the same area before play starts in place
function goArea(n) {
  n = String(n);
  if (n === AREA && !game.started) { menus.close(); start(); return; }
  const q = new URLSearchParams(location.search);
  q.set('area', n);
  q.delete('play');
  location.search = q.toString() + '&play';
}
// RESTART CHECKPOINT: the same path as losing all health (one take, back to the area's checkpoint;
// Area 2's bosses go back to their marks and Area 3's duel resets); the old street goes to the last safe spot
function restartCheckpoint() {
  resume();
  const p = game.player;
  if (game.onPlayerDown) game.onPlayerDown();
  else { p.respawn('CUT! BACK TO ONE'); cam.snap(p.b.x, p.b.y, p.b.z); }
  game.combo.reset();
}
function setLook(key, on) {
  const L = pipe.look;
  if (key === 'ps1') { L.hd = !on; pipe.resize(); }
  if (key === 'vcr') L.vcr = on;
  pipe.applyLook();
  if (!TEST) saveSettings({ [key]: on });
}
// the campaign areas, and the scenes between them (plan 22: the train top, between 2 and 3)
const CAMPAIGN = ['1', '2', '3', 'train', 'chase'].includes(AREA);   // plan 21: the car chase, between 1 and 2
const menus = new Menus(game, {
  here: AREA,
  // (15 Dec: the dev test street and lab lines show only on the local server, or with ?dev; never online)
  freePlay: !(/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || params.has('dev')) ? null : AREA === 'lab' ? 'TEST LAB (DEV)' : !CAMPAIGN ? 'TEST STREET (DEV)' : null,
  unlockAll: params.has('unlock'),
  startHere: () => { menus.close(); start(); },
  goArea, resume, restartCheckpoint, setLook,
  goEnding: () => { const q = new URLSearchParams(location.search); q.set('area', '3'); q.delete('play'); location.search = q.toString() + '&ending&play'; },   // plan 01
  getLook: () => ({ ps1: !pipe.look.hd, vcr: pipe.look.vcr }),
  setVolume: (kind, v) => { if (kind === 'music') music.setVolume(v); else audio.setVolume(v); },
  sound: (name) => audio.play(name),
});
game.menus = menus;
hud.menus = menus;
hud.onRadio = () => audio.play('radioBeep');
if (!TEST && !PLAY) menus.open('title');
// the clear card (or Area 3's credits) opens as soon as an area sets game.clear
// (18 Dec) a boss's scene in the middle of a level: asked for with game.tell, played once, as soon as Kai stands on the floor and
// nothing else is going on (the slow-motion finish, a scripted moment)
const told = new Set(), toTell = [];
game.tell = (when, delay = 0) => { if (!game.story || told.has(when)) return; told.add(when); toTell.push({ when, at: game.time + delay }); };
game.telling = (when) => toTell.some((q) => q.when === when) || (!!game.cut && game.cut.def.id.endsWith(':' + when));   // still to come, or playing
function tellNext() {
  const q = toTell[0], p = game.player;
  if (!q || game.cut || game.time < q.at || game.clear || p.hp <= 0 || !p.b.grounded || !['ground', 'land', 'attack', 'guard'].includes(p.state)) return;
  if (game.moments.active || (game.slowmo && game.slowmo.active) || (game.ending && game.ending.active)) return;
  toTell.shift();
  const sc = storyScene(game, AREA, q.when); if (sc) { pressed.clear(); game.story.play(sc, () => pressed.clear()); }
}
function checkClear() {
  if (game.clear && game.breakables) game.breakables.stampClear(game.clear, AREA);   // plan 03: WRECKAGE n% (best kept)
  // (18 Dec) the area's closing scene first, then the card (Area 3 has the ending)
  if (game.cut) return;
  if (game.clear && game.story && !game.storyDone && !game.clear.credits) {
    game.storyDone = true;
    const sc = storyScene(game, AREA, 'end');
    if (sc) { game.frozen = false; pressed.clear(); game.story.play(sc, () => { game.frozen = true; pressed.clear(); }); return; }
  }
  if (game.clear && menus.clearData !== game.clear) { if (CAMPAIGN && !TEST && game.clear.next) noteLevel(game.clear.next); game.paused = false; music.duck(false); menus.openClear(game.clear); if (game.area && game.area.guide) game.area.guide.visible = false; }   // (17 Dec, review 2: the goal marker peeked under the card)
}

// ---------- boot ----------
async function boot() {
  // ?baked skips the local drop folder and uses the packed clips, as the online build does
  const lib = await loadMocapLibrary(params.has('baked') ? null : '../mocaps/', 'assets/mocap/', (d, n) => { game.loading = `LOADING ${'.'.repeat(1 + (d % 3))}`; });   // (17 Dec: no developer words)
  game.lib = lib;
  // ?drop=knockdown,block,... removes those clips (a test switch: every move must fall back cleanly)
  if (params.get('drop')) for (const k of params.get('drop').split(',')) delete lib.clips[k];
  const moves = buildMoves(lib);
  game.moves = moves;
  const cov = coverage(moves);
  const stand = cov.filter((c) => !c.mocap).map((c) => c.move);
  game.mocapCount = `MOCAP: ${Object.keys(lib.clips).length} CLIPS, STAND-INS: ${stand.length ? stand.join(' ').toUpperCase() : 'NONE'}`;
  game.mocapLine = `MOCAP CLIPS: ${Object.keys(lib.clips).length}`;
  game.loading = 'BUILDING THE STREET';
  await new Promise((r) => setTimeout(r, 10));
  let level;
  if (AREA === '1') {
    game.areaMod = await import('./game/area-runtime.js');
    level = game.areaMod.buildArea(scene, tex);
  } else if (AREA === '2') {
    game.areaMod = await import('./game/harbor-runtime.js');
    level = game.areaMod.buildArea(scene, tex);
  } else if (AREA === '3') {
    game.areaMod = await import('./game/rooftops-runtime.js');
    level = game.areaMod.buildArea(scene, tex);
  } else if (AREA === 'chase') {
    game.areaMod = await import('./game/chase-runtime.js');   // plan 21
    level = game.areaMod.buildArea(scene, tex);
  } else if (AREA === 'train') {
    game.areaMod = await import('./game/train-runtime.js');   // plan 22
    level = game.areaMod.buildArea(scene, tex);
  } else if (AREA === 'dojo') {
    game.areaMod = await import('./game/dojo-runtime.js');   // plan 28: after the ending
    level = game.areaMod.buildArea(scene, tex);
  } else if (AREA === 'lab') {
    game.areaMod = await import('./game/lab-runtime.js');
    level = game.areaMod.buildArea(scene, tex, { boss: params.has('boss') });
  } else level = buildLevel(scene, tex);
  game.level = level;
  // stage 2: moving platforms, collapsing planks, water, ring-outs, fall zones, props (all optional)
  game.dyn = new WorldDynamics(game, level, scene);
  game.props = new PropSystem(game, level, scene);
  game.onRespawn = () => game.dyn.resetPlanks();
  if (CAMPAIGN) game.props.placeArea(AREA);   // plan 06: this area's props
  // step 0: coins (plan 25) and the coin trail along the main path (audit fix 2)
  game.coins = new CoinSystem(game, scene);
  if (CAMPAIGN) game.coins.layTrail(AREA);
  const rest = restJoints(lib.template);
  game.restJoints = rest;   // (plan 28: the dojo makes its crew member)

  const kai = new Character(lib, moves, rest, currentStyle());   // plan 26: the outfit he wears
  scene.add(kai.root);
  applyShop();   // plan 25: the bigger health bar, before Kai is made
  game.player = new Player(game, kai, level.spawn);
  // (18 Dec) the story scenes: on in the campaign's levels, off in the automatic checks (?test) unless &story; ?nostory
  if (CAMPAIGN && !params.has('nostory') && (!TEST || params.has('story'))) game.story = new Cutscene(game, scene, { lib, moves, rest });
  game.studio = new Studio(game, scene, { lib, moves, rest });
  game.titleOpts = { lib, moves, rest };   // (18 Dec) the MOVES page and the tutorial
  game.player.extra = thermosHp();   // plan 25: the thermos, 20 health above the bar from the area's start
  game.combo.extra = comboBonus();   // plan 25: the long combo
  kai.root.position.set(level.spawn.x, level.spawn.y, level.spawn.z);
  fx.addShadow(() => ({ x: game.player.b.x, y: game.player.b.y, z: game.player.b.z }));

  game.projectiles = new Projectiles(game, scene, tex);   // plan 09: the thrower's bottles
  // (16 Dec, the user: thugs need variation) in Areas 1 to 3 the plain thugs get a trait (thug.js TRAITS): every suit
  // holds his guard; every second red thug dodges (and dresses in yellow). Area 1's first pair stay plain, to learn on.
  // ?notraits turns it off. Only the map's own thugs (level.thugs / level.thugDefs), never scripted actors (the thief,
  // Wing, Hook). Off in the automatic checks' ?test mode unless &traits (the old route and fight checks script their
  // fights for plain thugs; tools/checks/ftraits tests the traits).
  const TRAITS_ON = ['1', '2', '3'].includes(AREA) && !params.has('notraits') && (!TEST || params.has('traits'));
  const mapThug = (d) => (level.thugs || []).includes(d) || (level.thugDefs || []).includes(d);
  game.plainSpawned = 0; game.redSpawned = 0;
  const giveTrait = (def, Kind) => {
    if (!TRAITS_ON || Kind !== Thug || !mapThug(def) || def.trait || def.name || def.boss || !['thugRed', 'thugSuit'].includes(def.style)) return def;
    game.plainSpawned++;
    if (AREA === '1' && game.plainSpawned <= 2) return def;
    if (def.style === 'thugSuit') return { ...def, trait: 'guard' };
    return ++game.redSpawned % 2 === 0 ? { ...def, style: 'thugQuick', trait: 'dodge' } : def;
  };
  game.spawnThug = (def0, Kind = KIND_CLASSES[def0.style] || Thug) => {   // plan 09: a new kind's style spawns its class
    const def = giveTrait(def0, Kind);
    const ch = new Character(lib, moves, rest, def.style);
    scene.add(ch.root);
    const t = new Kind(game, ch, def);
    game.thugs.push(t);
    fx.addShadow(() => (t.alive && !t.hidden ? { x: t.b.x, y: t.b.y, z: t.b.z } : null));
    t.spawnedAt = game.time;   // (plan 05: no slow motion when a new group arrives in the same second)
    if (def.entrance && game.entrances && game.entrances.on) game.entrances.begin(t);   // plan 10
    return t;
  };
  for (const def of level.thugs) game.spawnThug(def);
  for (const d of level.dragons) {
    const m = makeDragon();
    m.position.set(d.x, d.y, d.z);
    scene.add(m);
    const light = { pos: new THREE.Vector3(d.x, d.y + 0.5, d.z), color: [1, 0.8, 0.3], power: 0.9, range: 3.2 };
    level.lights.push(light);
    game.dragons.push({ ...d, mesh: m, light, got: false });
  }
  game.counts = { verts: level.W.stats.verts, bake: level.W.stats.bakeMs };
  if (['1', '2', '3'].includes(AREA)) game.look = new AreaLook(game, level, scene, sky, AREA);   // plan 32: each area its own look (before the runtime: it reads the mood)
  if (game.areaMod) game.area = new game.areaMod.AreaRuntime(game, level, scene);
  game.breakables = new BreakableSystem(game, level, scene);   // plan 03
  if (params.has('broken')) game.breakables.breakAll();         // test switch: every breakable starts broken
  // plan 10: enemies arrive with style (?noentrances: off; the old route and flow checks use it)
  game.entrances = new EntranceSystem(game, scene, (CAMPAIGN || AREA === 'lab' || AREA === 'dojo') && !params.has('noentrances'));
  game.entrances.prepare(level.thugDefs || []);
  game.toys = new ToySystem(game, level, scene);   // plan 20: toys to play with
  game.slowmo = new SlowMo(game);                  // plan 05: the slow-motion finish
  game.banter = new Banter(game);                  // plan 11: banter in speech bubbles
  game.weather = new Weather(game, level, scene, AREA === '3');   // plan 24: rain on the last fight, then sunrise
  if (AREA === '3') game.endingSys = new Ending(game, scene, { lib, moves, rest, off: params.has('noending') });   // plan 01 part 2: the reveal
  if (['1', '2', '3'].includes(AREA)) game.jobs = new JobSystem(game, level, scene, AREA, { lib, moves, rest });   // plan 27: side jobs
  game.hazards = new Hazards(game, level, scene, CAMPAIGN || AREA === 'lab' ? AREA : null);   // plan 19 (?nohazards: off)
  if (params.has('nohazards')) game.hazards.list.length = 0;
  game.swing = new SwingSystem(game, level, scene);   // plan 13: poles and ropes
  game.bouncers = new BouncerSystem(game, level, scene);   // plan 12: umbrellas fold, lids open, car alarms
  game.signs = new SignSystem(game, level, scene);         // plan 17: neon signs that break loose
  game.spotSys = new SpotSystem(game, level, scene, CAMPAIGN ? spotDefs(AREA, level.spotRefs) : []);   // plan 15: daredevil spots
  unlockMoves();                 // plan 08: a save from before the ladder gets the moves its seals have earned (no banner)
  game.sealGoal = sealGoal();
  game.moments = new Moments(game);   // step 0: scripted moments (plan 15's tool)
  game.spots = game.spots || [];       // marked run-ups that start a moment (SpotTrigger)
  game.guide = new GoalGuide(game);   // step 0: screen-edge arrow and the pan to each new goal
  // step 0: more enemies along the main path, spawned as Kai comes near (?noextras: off)
  game.extras = new ExtraEnemies(game, AREA, CAMPAIGN && !params.has('noextras'));
  if (AREA === '1' && !TEST && !PLAY) game.title = new TitleStage(game, scene, game.titleOpts);   // (18 Dec) Kai outside the tea shop
  music.play('title');
  cam.snap(level.spawn.x, level.spawn.y, level.spawn.z);
  game.ready = true;
  game.loading = null;
  if (TEST || PLAY) start();
}

function start() {
  menus.close();
  if (game.title) { game.title.end(); game.title = null; }
  if (CAMPAIGN && !TEST && !params.has('ending')) noteLevel(AREA);   // (18 Dec) for CONTINUE
  game.started = true;
  hud.mode = 'play';
  // (18 Dec) the area's opening scene, then the first time in Area 1 the lessons, then play
  const go = () => {
    game.paused = false; pressed.clear();
    hud.hint = 1;
    hud.popup('ACTION!', '#ffd23f');
    if (game.area) game.area.start();
    else music.play('backstreets');
    if (game.endingSys && params.has('ending')) stageEnding();
  };
  const lessons = () => {
    if (AREA !== '1' || !game.story || loadSave().settings.learned) { go(); return; }
    game.paused = true; pressed.clear();
    menus.openTutorial(() => { saveSettings({ learned: true }); go(); });
  };
  const open = game.story && !params.has('ending') ? storyScene(game, AREA, 'start') : null;
  if (open) game.story.play(open, lessons); else lessons();
}
// plan 01: the title menu's ENDING: Kai on the summit deck in the morning, Leung down, then the reveal
function stageEnding() {
  const A = game.area, P = game.player, W = game.weather;
  for (const t of game.thugs) { t.alive = false; t.state = 'gone'; t.c.root.visible = false; }
  if (A.spawnLeung && !A.leung) A.spawnLeung();
  if (A.leung) { Object.assign(A.leung.b, { x: -1.2, y: 16.5, z: -55 }); A.leung.state = 'ko'; A.leung.hp = 0; A.duel = 'won'; }
  Object.assign(P.b, { x: 0.2, y: 16.5, z: -55.6, vx: 0, vy: 0, vz: 0 });
  if (W) { W.finalBlow(); W.sunAt = game.time - 12.5; W.rain = 0; }
  game.endingSys.start(true);
}


// ---------- simulation ----------
// Kai's body (feet to head) swept from a to b, against a point seal of radius d.radius at height d.cy
function sweptNear(a, b, d) {
  if (Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) > 2) a = b;   // a respawn jump is not a sweep
  for (let i = 0; i <= 4; i++) {
    const u = i / 4, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u;
    const dv = d.cy < y ? y - d.cy : d.cy > y + 1.72 ? d.cy - y - 1.72 : 0;
    if (Math.hypot(x - d.x, z - d.z, dv) < d.radius) return true;
  }
  return false;
}
const STEP = 1 / 60;
// combat pillar: the struck enemy shakes side to side (on screen) during the hit-stop, then is put back
function shiver() {
  const v = game.shiverOn;
  if (!v) return;
  const k = game.hitStop > 0 ? COMBAT.shiver * Math.min(1, impactScale() * 2) * (Math.round(game.time * 60) % 2 ? 1 : -1) : 0;
  v.c.root.position.set(v.b.x + k * Math.cos(cam.yaw), v.b.y, v.b.z - k * Math.sin(cam.yaw));
  if (!k) game.shiverOn = null;
}
function step(dt) {
  game.time += dt;
  // during hit-stop nothing moves, and key presses wait for the next real step (combo presses aren't lost)
  for (let i = game.bursts.length - 1; i >= 0; i--) if ((game.bursts[i].t -= dt) <= 0) game.bursts.splice(i, 1);   // (18 Dec: the hit marks run on through the freeze)
  for (let i = game.impacts.length - 1; i >= 0; i--) if ((game.impacts[i].t -= dt) <= 0) game.impacts.splice(i, 1);   // plan 04
  if (game.hitStop > 0) { game.hitStop -= dt; shiver(); cam.apply(dt); return; }
  if (game.slowmo) game.slowmo.update(dt);   // plan 05 (it sets the time scale while it runs)
  if (game.banter) game.banter.update(dt);   // plan 11 (real time)
  dt *= game.timeScale;   // step 0: slow motion (scripted moments) slows the whole world
  readInput();
  if (game.cut) { game.cut.update(dt); return; }   // (18 Dec) a story scene
  if (game.ending && game.ending.active) { game.ending.update(dt); return; }   // plan 01: the reveal has the stage
  if (game.area && game.area.filterInput) game.area.filterInput(game.input);   // plan 21: the chase's auto-run
  if (game.jobs) game.jobs.filterInput(game.input);   // plan 27: Q / I for the jobs, and the carry rules
  const p = game.player;
  game.dyn.prePlayer(dt);
  game.signs.update(dt);   // plan 17 (before Kai: he hangs from the sign's rail)
  const kaiWas = { x: p.b.x, y: p.b.y, z: p.b.z };
  for (const sp of game.spots) if (sp.check()) break;
  if (game.moments.active) game.moments.update(dt);
  else p.update(dt);
  if (game.area) game.area.update(dt);
  game.weather.update(dt);       // plan 24 (after the area's own dawn fog)
  if (game.look) game.look.update(dt);   // plan 32
  game.extras.update(dt);
  for (const t of game.thugs) if (!game.moments.holds(t)) t.update(dt, p);   // thugs near a moment wait
  // keep bodies apart
  for (const t of game.thugs) {
    if (!t.alive || t.down) continue;
    const dx = t.b.x - p.b.x, dz = t.b.z - p.b.z, d = Math.hypot(dx, dz), min = t.b.r + p.b.r;
    if (d < min && d > 1e-4 && Math.abs(t.b.y - p.b.y) < 1.2) {
      const push = (min - d) / d;
      // never shove a thug off an edge just by walking into him (only hits ring thugs out):
      // at an edge Kai takes the whole push instead
      const nx = t.b.x + dx * push * 0.6, nz = t.b.z + dz * push * 0.6;
      const edge = groundBelow(nx + dx / d * t.b.r, t.b.y + 0.4, nz + dz / d * t.b.r, game.level.colliders, 0.1, 'platform') < t.b.y - 0.45;
      if (!edge) { t.b.x = nx; t.b.z = nz; }
      const share = edge ? 1 : 0.4;
      if (edge || ['ground', 'attack', 'land'].includes(p.state)) { p.b.x -= dx * push * share; p.b.z -= dz * push * share; }
    }
  }
  game.dyn.post(dt);
  game.props.update(dt);   // plan 06: thrown props, put-down, the last-hit flash
  game.projectiles.update(dt);   // plan 09: bottles in flight
  game.hazards.update(dt);       // plan 19
  game.swing.update(dt);         // plan 13: ropes nobody holds keep swinging
  game.bouncers.update(dt);      // plan 12
  game.spotSys.update(dt);       // plan 15: markers
  game.entrances.update(dt);     // plan 10: vans and flying doors
  game.toys.update(dt);          // plan 20
  if (game.jobs) game.jobs.update(dt);   // plan 27
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  game.breakables.update(dt);
  game.coins.update(dt);
  // dragons
  for (const d of game.dragons) {
    if (d.got) continue;
    d.mesh.rotation.y = game.time * 2.0;
    d.mesh.position.y = d.y + Math.sin(game.time * 3 + d.x) * 0.08;
    const dx = p.b.x - d.x, dz = p.b.z - d.z, dy = p.b.y + 0.9 - (d.y + 0.45);
    // an airborne seal (Area 3's S1 and S3) has its own radius round its centre d.cy, tested against
    // Kai's body swept from last step's position to this one, so a fast arc can't skip past it
    if (d.radius ? sweptNear(kaiWas, p.b, d) : Math.hypot(dx, dz) < 0.95 && Math.abs(dy) < 1.25) {
      d.got = true;
      d.mesh.visible = false;
      game.collected++;
      game.level.lights.splice(game.level.lights.indexOf(d.light), 1);
      fx.gold(d.x, d.y + 0.5, d.z, 18);
      audio.play('pickup');
      if (game.area) {
        game.area.onSeal(d);
        hud.popup(`SEAL ${game.collected}/${game.dragons.length}`, '#ffd23f');
        // plan 08: a seal that crosses a line on the ladder teaches a move (the game doesn't pause)
        for (const m of unlockMoves()) hud.banner(m.id === 'gold' ? `NEW: ${m.name} ${m.keys}` : `NEW MOVE: ${m.name} - ${m.keys}`, 3);
        game.sealGoal = sealGoal();
        if (game.collected === game.dragons.length) setTimeout(() => hud.popup('ALL SEALS!', '#ffd23f'), 900);
      } else {
        hud.popup(`DRAGON ${game.collected}/${game.dragons.length}`, '#ffd23f');
        if (game.collected === game.dragons.length) setTimeout(() => hud.popup("THAT'S A WRAP!", '#ffd23f'), 900);
      }
    }
  }
  if (game.combo.t > 0) { game.combo.t -= dt; if (game.combo.t <= 0) game.combo.n = 0; }
  if (game.enemyFocusT > 0) game.enemyFocusT -= dt;
  p.c.update(dt);
  p.afterAnim(dt);   // (18 Dec) the hands on the bar or rope, after the pose
  p.c.lightFrom(game.level.lights);
  for (const t of game.thugs) { if (t.state !== 'gone') { t.c.update(dt); t.c.lightFrom(game.level.lights); } }
  fx.update(dt, game.level.colliders);
  for (const c of game.level.cutaways) if (c.group) c.group.visible = !c.hide(p.b);
  tellNext();
  if (game.cut) return;
  game.guide.update(dt);
  cam.update(dt, { x: p.b.x, y: p.b.y, z: p.b.z, vx: p.b.vx, vz: p.b.vz, grounded: p.b.grounded, state: p.state }, game.level.zones);
  checkClear();
}

function hudState() {
  const p = game.player;
  const e = game.enemyFocus && game.enemyFocusT > 0 ? { name: game.enemyFocus.name, hp: Math.max(0, game.enemyFocus.hp), max: game.enemyFocus.maxHp } : null;
  return {
    time: performance.now() / 1000, loading: game.loading, mocapLine: game.mocapLine, mocapCount: game.mocapCount,
    hp: p ? p.hp : 100, hpLag: p ? p.hpLag : 100, hpMax: COMBAT.playerHp, extra: p ? p.extra || 0 : 0,
    // plan 22: noSeals hides the seal box (the train has none)
    dragons: game.collected, dragonsMax: game.dragons.length || 4, noSeals: !!game.area && !game.dragons.length, enemy: e, combo: game.combo.n, takes: game.takes,
    cut: game.cut || null,
    ending: game.ending && game.ending.active ? game.ending : null,   // plan 01: the reveal draws its own marks
    impacts: game.impacts.map((w) => { const v = new THREE.Vector3(w.x, w.y, w.z).project(camera); return { word: w.word, big: w.big, shape: w.shape || 0, nx: (v.x + 1) / 2, ny: (1 - v.y) / 2, t: w.t, front: v.z < 1 }; }),
    bursts: game.bursts.map((w) => { const v = new THREE.Vector3(w.x, w.y, w.z), d = v.distanceTo(camera.position), q = new THREE.Vector3(w.x + w.dx * 0.4, w.y + w.dy * 0.4, w.z + w.dz * 0.4).project(camera); v.project(camera); return { kind: w.kind, shape: w.shape, t: w.t, nx: (v.x + 1) / 2, ny: (1 - v.y) / 2, dir: Math.atan2(v.y - q.y, (q.x - v.x) * camera.aspect), k: 8 / Math.max(2, d) * (48 / camera.fov), front: v.z < 1 }; }),   // plan 04
    hurt: game.player ? game.player.hurtFlash || 0 : 0,   // plan 04: the red edge when Kai is hit
    camB: game.slowmo && game.slowmo.active && game.slowmo.shot && game.slowmo.shot.kind !== 'near',   // plan 05
    useAt: (() => { const u = useSpot(); if (!u) return null; const v = new THREE.Vector3(u.x, u.y, u.z).project(camera); return v.z < 1 ? { nx: (v.x + 1) / 2, ny: (1 - v.y) / 2 } : null; })(),   // (18 Dec) the E over what he can reach
    bubble: (() => { const c = game.banter && game.banter.cur; if (!c) return null; const b = c.who.b, v = new THREE.Vector3(b.x, b.y + 2.1, b.z).project(camera); return { line: c.line, lines: c.lines, nx: (v.x + 1) / 2, ny: (1 - v.y) / 2, t: c.t }; })(),   // plan 11 (plan 27: two lines for a request)
    sealGoal: game.area ? game.sealGoal : null,                                // plan 08: seals saved / the next move's count
    wind: !!game.area && !game.windUsed && !game.noSecondWind && hasMove('secondWind'),   // plan 08: the heart while second wind is unused
    paused: game.paused, look: pipe.look, muted: audio.muted, hudOn: pipe.look.hud, area: !!game.area,
    objective: game.area ? (game.jobs && game.jobs.line()) || game.area.objectiveLine() : null,   // (plan 27: a job's line while it runs)
    msg: game.area && game.area.msg ? game.area.msg.text : null,
    clear: game.clear || null,
    boss: game.bossBar ? game.bossBar() : null,
    goal: game.guide && game.started && !game.clear ? game.guide.arrow : null,
    warn: !!(game.area && game.area.warnT > 0),                 // plan 22: a hazard is coming (the red light)
    dark: game.area && game.area.dark ? Math.min(1, game.area.dark / 0.4) : 0,   // plan 22: the tunnel
  };
}

let last = performance.now();
let acc = 0;
let frames = 0, fpsT = 0;
game.fps = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  frames++; fpsT += dt;
  if (fpsT > 1) { game.fps = frames / fpsT; frames = 0; fpsT = 0; }
  if (game.studio && game.studio.on) game.studio.update(dt);   // (18 Dec) the moves page: its own little room
  else if (game.ready && game.started && !game.paused && !game.manual && !game.frozen) {
    acc += dt;
    let n = 0;
    while (acc >= STEP && n < 6) { step(STEP); acc -= STEP; n++; }
    if (n === 6) acc = 0;
  } else if (game.ready && !game.started && game.title) game.title.update(dt);
  else if (game.ready && !game.started) {
    // title: the street breathes behind the logo
    const s = game.level.spawn;
    cam.focus.set(s.x + Math.sin(now / 4000) * 1.2, s.y + 1.4, s.z - 3.5);
    cam.apply(dt);
    for (const t of game.thugs) t.c.update(dt);
    game.player.c.update(dt);
    game.player.c.lightFrom(game.level.lights);
  } else if (game.ready && game.player && menus.screen === 'wardrobe') {
    // (17 Dec, review 1) the clothes from the clear card's stall: the game is frozen there, so the wardrobe's close-up
    // camera and the turning Kai are run here
    cam.apply(dt);
    game.player.c.update(dt);
    game.player.c.lightFrom(game.level.lights);
  }
  checkClear();
  // (15 Dec) the see-through round Kai (src/ps1/material.js); ?nosee switches it off to compare
  // (16 Dec, the user: "fade is not working on some parts of the map") things made outside the map builder (toys such as
  // vending machines, neon signs, weapon props, hazards, entrances, ropes) join the see-through too: a sweep about once
  // a second turns uSee on for every material in the scene except the characters' and the sky's (fog off)
  if (SEE && game.ready && (game.seeSweepT = (game.seeSweepT ?? 0) - dt) <= 0) {
    game.seeSweepT = 1;
    const skip = new Set();
    scene.traverse((o) => { if (o.userData.character) o.traverse((q) => { if (q.material) skip.add(q.material); }); });
    scene.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || skip.has(o.material)) return;
      const u = o.material && o.material.uniforms;
      if (u && u.uSee && u.uSee.value === 0 && u.uFogOn && u.uFogOn.value === 1) u.uSee.value = 1;
    });
  }
  if (SEE && game.ready && game.player) {
    const pb = game.player.b;
    // (18 Dec: off while he hangs from a bar, rope or line: it dissolved the very bar in his hands)
    shared.uSeeOn.value = game.cut || ['swing', 'zip'].includes(game.player.state) ? 0 : 1; shared.uSeeCam.value.copy(camera.position);
    shared.uSeeKai.value.set(pb.x, pb.y + 1.0, pb.z); shared.uSeeFeet.value = pb.y;
  }
  sky.position.copy(camera.position);
  hud.draw(pipe.hudCtx, pipe.w, pipe.h, hudState(), dt);
  pipe.render(scene, camera, now / 1000);
}

// test hooks: drive the game by hand from the console
game.manualStep = (seconds = 1 / 60) => { const n = Math.round(seconds / STEP); for (let i = 0; i < n; i++) step(STEP); };
game.press = (code) => { pressed.add(code); onKey(code); };
game.hold = (code, on = true) => { if (on) keys.add(code); else keys.delete(code); };
game.pipe = pipe;
game.hudState = hudState;   // test hook: what the HUD would show now (the plot-twist word test reads it)
game.textLog = textLog;     // test hook: textLog.lines collects every drawn line

// stage 5: the saved PS1 and VCR choices (not under ?test, so the checks always see the default look)
if (!TEST) {
  pipe.look.vcr = !!SAVE.settings.vcr;
  if (!SAVE.settings.ps1) { pipe.look.hd = true; pipe.resize(); }
}
pipe.applyLook();
requestAnimationFrame(frame);
boot().catch((err) => { console.error(err); game.loading = 'ERROR: ' + String(err.message || err).toUpperCase().slice(0, 60); });
