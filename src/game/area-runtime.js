// Area runtime: runs a hub district in play. Loaded only with ?area=1, so the old test street
// never touches this file.
// - builds the district (Area 1: Backstreets & Tea Market)
// - runs the mission chain in order, spawning each thug group only when its mission starts
//   (so encounters stay in order and no more than 3 thugs ever fight at once)
// - opens shutters, kicks down the L5 ladder, saves checkpoints, heals with buns,
//   drops Film Reel #1 and ends at the harbor gate with an "AREA 1 CLEAR" screen.
import { THREE } from '../setup.js';
import { COMBAT } from '../config.js';
import { ps1Material } from '../ps1/material.js';
import { WorldBuilder } from '../world/builder.js';
import { MissionTracker, directorGrade } from './missions.js';
import { loadSave, writeSave, recordSeal, recordDistrictClear } from './save.js';
import { DISTRICT } from '../world/districts/backstreets.js';
import { filmMode } from './strings.js';
import { Lion, fightZone, endFightZone } from './minibosses.js';
import { bossBarFor } from './boss.js';
import { routeGoal } from './guide.js';   // levels pillar: breadcrumbs along the route
import { TRAILS } from './trails.js';

export function buildArea(scene, tex) {
  const W = new WorldBuilder(tex);
  const level = DISTRICT.build(W, tex, scene);
  // thugs are spawned by the runtime, group by group, not all at load
  level.thugDefs = level.thugs;
  level.thugs = [];
  level.dragons = level.seals.map((s) => ({ x: s.x, y: s.y, z: s.z, id: s.id, label: s.label }));
  return level;
}

const N = (b) => -b.z;
const inRect = (b, r) => b.x >= r.e0 && b.x <= r.e1 && N(b) >= r.n0 && N(b) <= r.n1;

import { bunMesh } from './bun.js';   // plan 03: moved so the breakables can drop buns in any area
export { bunMesh };

// plan 01: with film mode off the reel is Uncle Wing's red tea tin (same size and spin). At the
// ending its label turns out to read REEL n: a 35 mm film can looks just like it.
export function tinMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.14, 12), ps1Material({ color: 0xb8281e }));
  body.rotation.x = Math.PI / 2;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.05, 12), ps1Material({ color: 0xd8a830 }));
  lid.rotation.x = Math.PI / 2;
  lid.position.z = 0.07;
  const mark = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.06, 8), ps1Material({ color: 0xf0d878 }));
  mark.rotation.x = Math.PI / 2;
  mark.position.z = 0.09;
  g.add(body, lid, mark);
  return g;
}

export function reelMesh() {
  if (!filmMode()) return tinMesh();
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 12), ps1Material({ color: 0xb8c0c8 }));
  disc.rotation.x = Math.PI / 2;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.12, 6), ps1Material({ color: 0x2a2c30 }));
  hub.rotation.x = Math.PI / 2;
  g.add(disc, hub);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const hole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 5), ps1Material({ color: 0x2a2c30 }));
    hole.rotation.x = Math.PI / 2;
    hole.position.set(Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0);
    g.add(hole);
  }
  return g;
}

function guideMesh() {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), ps1Material({ color: 0xffd040, fog: false }));
  m.rotation.x = Math.PI;   // points down at the goal
  return m;
}

export class AreaRuntime {
  constructor(game, level, scene) {
    this.g = game;
    this.L = level;
    this.scene = scene;
    this.save = loadSave();
    this.elapsed = 0;
    this.maxCombo = 0;
    this.groups = {};
    this.done = false;
    this.msg = null;
    this.blockT = 0;
    this.tracker = new MissionTracker(DISTRICT, level, {
      onRadio: (r) => { this.msg = { text: `${r.speaker}: ${r.text}`, t: r.duration }; },
    });

    // checkpoints: C1 is live from the start; later ones only ever upgrade
    this.cps = level.checkpoints;
    this.cpIndex = 0;
    game.respawnPoint = () => { const c = this.cps[this.cpIndex]; return { x: c.x, y: c.y, z: c.z }; };
    game.onPlayerDown = () => {
      const p = game.player;
      p.hp = COMBAT.playerHp;
      p.hpLag = p.hp;
      game.token = null;
      // plan 23: knocked out during the Lion fight: back to the market's door, the fight starts over
      const fight = this.resetLion && this.resetLion();
      const keep = game.respawnPoint;
      if (fight) game.respawnPoint = () => this.lionDoor;
      p.respawn('CUT! BACK TO ONE');
      game.respawnPoint = keep;
      game.cam.snap(p.b.x, p.b.y, p.b.z);
    };

    // pickups: buns (two hidden inside crates), the reel (dropped by the Bruiser)
    this.buns = level.buns.map((b) => {
      const mesh = bunMesh();
      mesh.position.set(b.x, b.y, b.z);
      mesh.visible = !b.hidden;
      scene.add(mesh);
      const bun = { ...b, mesh, got: false };
      if (b.crate) b.crate.onSmash = () => { bun.hidden = false; mesh.visible = true; game.hud.say('A DIM SUM BUN!'); };
      return bun;
    });
    this.reel = null;

    // the relay: armed only once the yard sentries are down
    const relay = level.relay;
    relay.canSmash = () => this.isDone('sentries');
    relay.onBlocked = () => {
      if (this.blockT > 0) return;
      this.blockT = 1.5;
      game.hud.say('CLEAR THE YARD SENTRIES FIRST');
    };
    relay.onSmash = () => this.relaySmashed();

    // shutters retract below the floor when opened
    this.retracting = [];
    this.guide = guideMesh();
    scene.add(this.guide);
  }

  // ---------- missions ----------
  isDone(id) { return !!this.tracker.objectives.find((o) => o.id === id)?.done; }
  current() { return this.tracker.currentObjective(); }

  start() {
    this.spawnGroup('plaza');
    this.say('DIRECTOR: ROLLING! TWO OF THEM ON THE PLAZA, RIGHT AHEAD.');
    this.g.music?.play('backstreets');
  }

  say(text, t = 4.2) { this.msg = { text, t }; }
  // stage 5: a radio line that waits for the one before it (shown in the radio strip)
  radio(who, text, t = 4.2) { this.tracker.queueRadio(who, text, t); }

  spawnGroup(group) {
    if (this.groups[group]) return;
    this.groups[group] = [];
    const defs = this.L.thugDefs.filter((d) => d.group === group);
    if (group === 'bruiser' && this.L.boss) defs.push(this.L.boss);
    for (const def of defs) this.groups[group].push(this.g.spawnThug(def));
  }

  onKO(t) {
    const grp = t.def.group;
    const cur = this.current();
    if (!cur) return;
    if (grp === 'bruiser') {
      if (t.def.boss && cur.id === 'bruiser') this.bruiserDown(t);
      return;
    }
    if (grp === cur.id) {
      this.tracker.advanceObjective(grp);
      if (this.isDone(grp)) this.missionDone(grp);
    }
  }

  missionDone(id) {
    const g = this.g;
    g.hud.popup('CUT! PRINT IT!', '#6ef0a4');
    if (id === 'plaza') {
      this.spawnGroup('market');
    } else if (id === 'market') {
      // plan 23: the Lion comes into the market; the gates and C2 now open when it falls
      this.startLion();
    } else if (id === 'sentries') {
      g.hud.say('THE RELAY IS ARMED');
      this.radio('DIRECTOR', 'THE RELAY ON THE ROOFS IS LIVE. SMASH IT!');
    }
  }

  // ---------- plan 23: the Lion ----------
  startLion() {
    const g = this.g;
    if (this.lion) return;
    // four fireworks crates around the court (lure its charge into one)
    this.lionSpots = [[22.6, 17.8], [28.4, 17.8], [22.6, 22.8], [28.4, 22.8]];   // (the north row keeps 1.6 m off the market gate)
    const crates = this.lionSpots.map(([e, n]) => g.hazards.place('fireworks', e, n, 0.15)?.crate || null);
    const court = { x0: 21.6, x1: 29.4, z0: -25.0, z1: -17.0 };
    this.lion = g.spawnThug({ style: 'thugRed', x: 25.5, y: 0.15, z: -22, patrol: [25, 26], axis: 'x', group: 'lion', court, crates }, Lion);
    this.lion.onDown = () => this.lionDown();
    this.lionHurt = false;   // plan 26: beaten without being hurt earns the lion trousers
    this.lionDoor = { x: 23.5, y: 0.15, z: -12.5 };
    g.bossBar = () => (this.lion && !this.lion.dead ? bossBarFor([this.lion], 'THE LION') : null);
    this.lionZone = fightZone(g.level, 20.5, -26, 30.5, -14.5, -1, 3, { dist: 9.8, pitch: 40 });
    g.music?.play('boss');
    g.fx.dust(25.5, 0.5, -22, 14);
    g.tell?.('lion');
  }
  lionDown() {
    const g = this.g;
    this.lion.dead = true;
    if (!this.lionHurt) { const s = loadSave(); s.shop = s.shop || {}; if (!s.shop.lionTrousers) { s.shop.lionTrousers = 1; writeSave(s); g.hud.banner && g.hud.banner('NEW CLOTHES: LION TROUSERS', 3); } }   // plan 26
    g.bossBar = null;
    endFightZone(g.level, this.lionZone);
    g.music?.play('backstreets');
    this.tracker.advanceObjective('lion');
    g.hud.popup('CUT! PRINT IT!', '#6ef0a4');
    this.openGate('market');
    this.openGate('ret');
    this.reachCheckpoint(1);
    this.spawnGroup('sentries');
    this.radio('DIRECTOR', 'GATES ARE UP. THREE SENTRIES IN THE YARD, WEST OF THE SHUTTER.');
  }
  // a knockout during the Lion: back to the market's south door, the Lion and its crates whole again
  resetLion() {
    const L = this.lion, g = this.g;
    if (!L || L.dead) return false;
    this.lionHurt = false;   // (plan 26: a new try at it unhurt)
    Object.assign(L.b, { x: 25.5, y: 0.15, z: -22, vx: 0, vz: 0 });
    L.hp = L.maxHp; L.popped = 0; L.vulnerable = false; L.headOn(); L.fireT = 4; L.setState('circle'); L.cool = 1.5;
    // a new crate only where one was broken (its old hazard entry goes)
    L.crates = L.crates.map((k, i) => {
      if (k && !k.broken) return k;
      if (k && k.haz) { const j = g.hazards.list.indexOf(k.haz); if (j >= 0) g.hazards.list.splice(j, 1); }
      const [e, n] = this.lionSpots[i];
      return g.hazards.place('fireworks', e, n, 0.15)?.crate || null;
    });
    if (g.token === L) g.token = null;
    return true;
  }

  relaySmashed() {
    const g = this.g, L = this.L;
    this.tracker.advanceObjective('relay');
    if (L.relayLamp) L.relayLamp.visible = false;
    // kick-down ladder L5: drops into place and becomes climbable
    const sc = L.relayLadder;
    sc.unlocked = true;
    sc.ladder.active = true;
    if (!L.ladders.includes(sc.ladder)) L.ladders.push(sc.ladder);
    const grp = L.groups[sc.groupName];
    if (grp) { grp.visible = true; grp.position.y = 4; this.ladderDrop = grp; }
    g.hud.popup('LADDER DOWN!', '#ffd23f');
    g.audio.play('shortcut');
    g.cam.shake = Math.max(g.cam.shake, 0.2);
    this.spawnGroup('bruiser');
    g.hud.banner('IRON VEST: HE SHRUGS OFF A JAB', 3);   // (enemies pillar: each named fight opens with a title)
    g.music?.play('boss');
    this.radio('DIRECTOR', 'HERE COMES THE IRON VEST. HE SHRUGS OFF A JAB, SO KICK HIM!');
    g.tell?.('vest', 0.5);
  }

  bruiserDown(t) {
    const g = this.g;
    this.tracker.advanceObjective('bruiser');
    this.openGate('harbor');
    g.music?.play('backstreets');
    // Film Reel #1 drops where he fell
    const mesh = reelMesh();
    const y = Math.max(0, t.b.y) + 0.55;
    mesh.position.set(t.b.x, y, t.b.z);
    this.scene.add(mesh);
    const light = { pos: new THREE.Vector3(t.b.x, y + 0.5, t.b.z), color: [1, 0.85, 0.5], power: 1.0, range: 3.4 };
    this.L.lights.push(light);
    this.reel = { x: t.b.x, y, z: t.b.z, mesh, light, got: false };
    g.hud.popup('FILM REEL 1!', '#ffd23f');
    this.radio('KAI', "THAT'S REEL ONE. HARBOR GATE, HERE I COME.");
    g.tell?.('vestEnd', 1.4);
  }

  openGate(key) {
    const sc = this.L.gates[key];
    if (!sc || sc.unlocked) return;
    sc.unlocked = true;
    sc.collider.active = false;
    this.retracting.push(sc.entry.mesh);
    this.g.audio.play('shortcut');
    this.g.hud.say(key === 'harbor' ? 'THE HARBOR GATE IS OPEN' : 'MARKET AND ALLEY GATES OPEN');
  }

  reachCheckpoint(i) {
    if (i <= this.cpIndex) return;   // never downgrade
    this.cpIndex = i;
    this.cps[i].reached = true;
    this.g.hud.say(`SLATE SAVED: ${this.cps[i].label}`);
  }

  onSeal(d) { recordSeal(this.save, DISTRICT.id, d.id); }

  // ---------- per step ----------
  update(dt) {
    if (this.lion && !this.lion.dead && this.g.player && this.g.player.hurtFlash > 0) this.lionHurt = true;   // plan 26: hurt during the Lion fight
    if (this.done) return;
    const g = this.g, p = g.player, b = p.b;
    this.elapsed += dt;
    this.blockT = Math.max(0, this.blockT - dt);
    this.maxCombo = Math.max(this.maxCombo, g.combo.n);
    this.tracker.update(dt, null);
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }

    // C3: first crossing into the yard after the market
    if (this.isDone('market') && N(b) > 27.5) this.reachCheckpoint(2);

    // shutters sliding down
    for (let i = this.retracting.length - 1; i >= 0; i--) {
      const m = this.retracting[i];
      m.position.y -= dt * 4.5;
      if (m.position.y < -6.5) { m.visible = false; this.retracting.splice(i, 1); }
    }
    if (this.ladderDrop) {
      this.ladderDrop.position.y = Math.max(0, this.ladderDrop.position.y - dt * 14);
      if (this.ladderDrop.position.y === 0) this.ladderDrop = null;
    }
    // relay lamp blinks until smashed
    if (this.L.relayLamp && !this.L.relay.broken) this.L.relayLamp.visible = Math.floor(g.time * 2.5) % 2 === 0;

    // buns
    for (const bun of this.buns) {
      if (bun.got || bun.hidden) continue;
      bun.mesh.rotation.y = g.time * 1.5;
      bun.mesh.position.y = bun.y + 0.05 + Math.sin(g.time * 3 + bun.x) * 0.05;
      if (Math.hypot(b.x - bun.x, b.z - bun.z) < 0.9 && Math.abs(b.y - bun.y) < 1.2) {
        bun.got = true;
        bun.mesh.visible = false;
        const heal = Math.min(40, COMBAT.playerHp - p.hp);
        p.hp = Math.min(COMBAT.playerHp, p.hp + 40);
        g.fx.gold(bun.x, bun.y + 0.4, bun.z, 10);
        g.audio.play('bunEat');
        g.hud.popup(heal > 0 ? `DIM SUM +${Math.round(heal)}` : 'DIM SUM!', '#fff2a0');
      }
    }
    // the reel
    const r = this.reel;
    if (r && !r.got) {
      r.mesh.rotation.y = g.time * 2.2;
      r.mesh.position.y = r.y + Math.sin(g.time * 3) * 0.06;
      if (Math.hypot(b.x - r.x, b.z - r.z) < 1.0 && Math.abs(b.y + 0.9 - r.y) < 1.4) {
        r.got = true;
        r.mesh.visible = false;
        this.L.lights.splice(this.L.lights.indexOf(r.light), 1);
        g.fx.gold(r.x, r.y, r.z, 22);
        g.audio.play('reelPickup');
        this.tracker.advanceObjective('reel');
        g.hud.popup('GOT THE REEL!', '#ffd23f');
      }
    }
    // the exit
    if (this.L.gates.harbor.unlocked && inRect(b, this.L.exit) && b.y < 2) {
      if (this.isDone('reel')) this.finish();
      else if (this.blockT <= 0) { this.blockT = 2; g.hud.say('GRAB THE FILM REEL FIRST'); }
    }
    this.updateGuide(dt);
  }

  updateGuide() {
    const g = this.g, b = g.player.b, cur = this.current(), G = this.L.guide;
    let t = null;
    if (cur) {
      if (cur.id === 'plaza') t = G.plaza;
      else if (cur.id === 'market') t = N(b) < 1 && b.x < 15 ? { x: 5.5, y: 2.4, z: 0 } : G.market;
      else if (cur.id === 'lion') t = this.lion && !this.lion.dead ? { x: this.lion.b.x, y: this.lion.b.y + 0.6, z: this.lion.b.z } : G.market;
      else if (cur.id === 'sentries') {
        if (N(b) < 26.5) t = { x: 24.5, y: 0.15, z: -26.5 };
        else { const s = (this.groups.sentries || []).find((h) => h.alive && !h.down); t = s ? { x: s.b.x, y: s.b.y + 0.6, z: s.b.z } : G.sentries; }
      } else if (cur.id === 'relay') t = N(b) < 26.5 ? { x: 24.5, y: 0.15, z: -26.5 } : routeGoal(TRAILS['1'].slice(3, 9), b, G.relay);   // levels pillar: along the roofs, not through them
      // levels pillar: after the relay he's on the roof, 10 m up: the dropped ladder first, then the Bruiser
      else if (cur.id === 'bruiser') { const bz = (this.groups.bruiser || []).find((h) => h.def.boss && h.alive && !h.down); t = b.y > 3 ? { x: -12.7, y: 10.4, z: -42 } : bz ? { x: bz.b.x, y: bz.b.y + 0.6, z: bz.b.z } : G.bruiser; }
      else if (cur.id === 'reel') t = this.reel ? { x: this.reel.x, y: this.reel.y, z: this.reel.z } : null;
      else if (cur.id === 'exit') t = G.exit;
    }
    this.goal = t;   // step 0: the screen-edge arrow and the camera pan read it (guide.js)
    const m = this.guide;
    m.visible = !!t && Math.hypot(b.x - t.x, b.z - t.z) > 2.5;
    if (t) m.position.set(t.x, t.y + 2.6 + Math.sin(g.time * 4) * 0.15, t.z);
    m.rotation.y = g.time * 2;
  }

  finish() {
    const g = this.g;
    this.tracker.advanceObjective('exit');
    this.done = true;
    g.frozen = true;
    const seals = g.collected, total = g.dragons.length;
    // stage 5: the shared grade rule (missions.js), and the takes are saved too
    const grade = directorGrade({ timeSec: this.elapsed, parSec: 840, takes: g.takes, seals, totalSeals: total });
    recordDistrictClear(this.save, DISTRICT.id, { grade, timeSec: this.elapsed, nextDistrictId: 'harbor', takes: g.takes, seals });
    g.clear = { title: 'AREA 1 CLEAR', sub: DISTRICT.title, time: this.elapsed, seals, total, takes: g.takes, grade, combo: this.maxCombo, reelLine: 'FILM REEL 1 IN THE CAN', next: 'chase', nextLine: 'ENTER  ON TO THE CHASE' };   // plan 21: the car chase comes between Areas 1 and 2
    g.hud.popups.length = 0;
    g.hud.toast = null;
    this.msg = null;
    g.music?.play('wrap', { loop: false });
    g.audio.play('pickup');
  }

  // ---------- HUD ----------
  objectiveLine() {
    const cur = this.current();
    if (!cur) return '';
    return cur.targetCount > 1 ? `${cur.title} ${cur.progress}/${cur.targetCount}` : cur.title;
  }
}
