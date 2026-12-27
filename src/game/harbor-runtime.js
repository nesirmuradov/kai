// Area 2 runtime (index.html?area=2): Dim Sum Kitchen & Harbor Warehouse, from
// plans/maps/02-harbor/answer.md. Loaded only for Area 2, so Area 1, the lab and the old street
// never touch this file. Same shape as area-runtime.js (buildArea + AreaRuntime).
// - encounter groups in table order (dining, kitchen, bay, hall): each one spawns when Kai is in its
//   room and the group before it is beaten, so only one group is ever active (3 thugs at most)
// - the kitchen pair opens the cold-store shutter K11; the bay trio arms the fuse box F
// - smashing F opens the freight shutter W7 and the service door W3, and saves CP2
// - CP3 saves on the first step into the warehouse after the fuse (floor or rafters)
// - the hall pair arms the cage lock Q; smashing it frees Wing, who kicks down ladder L1,
//   and the Twin Suits (one boss bar) and the Iron Vest Bruiser spawn on the floor
// - the last boss K.O. drops Film Reel #2 there and opens the pier gate W10
// - the freight lift Z needs the reel and shows the AREA 2 CLEAR screen
// - falling in the water (stage 2 dynamics) costs a take and goes back to the last checkpoint;
//   during the boss fight the living bosses go back to their marks with a short pause
import { THREE } from '../setup.js';
import { COMBAT } from '../config.js';
import { ps1Material, shared } from '../ps1/material.js';
import { WorldBuilder } from '../world/builder.js';
import { MissionTracker, directorGrade } from './missions.js';
import { loadSave, recordSeal, recordDistrictClear } from './save.js';
import { DISTRICT } from '../world/districts/harbor.js';
import { reelMesh, bunMesh } from './area-runtime.js';
import { HeadChef, fightZone, endFightZone } from './minibosses.js';
import { spawnTwinSuits, bossBarFor } from './boss.js';
import { STYLES } from '../anim/body.js';

export function buildArea(scene, tex) {
  const W = new WorldBuilder(tex);
  const level = DISTRICT.build(W, tex, scene);
  level.thugDefs = level.thugs;
  level.thugs = [];
  level.dragons = level.seals.map((s) => ({ x: s.x, y: s.y, z: s.z, id: s.id, label: s.label }));
  return level;
}

const N = (b) => -b.z;
const inRect = (b, r) => b.x >= r.e0 && b.x <= r.e1 && N(b) >= r.n0 && N(b) <= r.n1;
const ORDER = ['dining', 'kitchen', 'bay', 'hall'];
const BOSS_MARK_PAUSE = 1.6;

// Uncle Wing: the caged stunt coordinator. An actor, not a fighter: alive = false keeps him out of
// every strike, target, shadow and ring-out list in main.js, while his body still animates.
// Look: a cream vest, brown work trousers, grey slicked hair (added to STYLES at run time).
if (!STYLES.wing) {
  STYLES.wing = { ...STYLES.bossLeung, top: 0xd8cfb0, topBack: 0xc4bc9e, trim: 0x8a7a5a, sleeves: 'short', frog: false,
    pants: 0x5a4632, pantsDark: 0x3e3022, pantsLight: 0x6e5840, flare: 1.04, hair: 0xa8a49c, hairHex: '#a8a49c',
    hairStyle: 'slick', beard: undefined, sash: undefined, angry: false, build: 0.98 };
}
class WingActor {
  constructor(game, char, def) {
    this.g = game; this.c = char; this.def = def;
    this.name = 'WING'; this.hp = 1; this.maxHp = 1; this.alive = false; this.boss = false;
    this.b = { x: def.x, y: def.y, z: def.z, vx: 0, vy: 0, vz: 0, r: 0.3, h: 1.7, grounded: true };
    this.yaw = Math.PI / 2;
    this.state = 'caged';
    this.t = 0;
    this.path = [];
    this.c.play('idle', { fade: 0 });
  }
  get down() { return true; }
  get engaged() { return false; }
  takeHit() { return false; }
  free(path, onLadder) { this.path = path.slice(); this.onLadder = onLadder; this.state = 'walk'; this.t = 0; }
  update(dt) {
    this.t += dt;
    const b = this.b;
    if (this.state === 'caged') {
      // paces a little and looks out through the bars
      this.yaw = Math.PI / 2 + Math.sin(this.t * 0.7) * 0.6;
    } else if (this.state === 'walk') {
      const tgt = this.path[0];
      if (!tgt) { this.state = 'idle'; this.c.play('idle', { fade: 0.2 }); }
      else {
        const dx = tgt.x - b.x, dz = tgt.z - b.z, d = Math.hypot(dx, dz);
        if (d < 0.08) {
          this.path.shift();
          if (tgt.kick) { this.state = 'kick'; this.t = 0; this.c.play('kick', { fade: 0.08 }); }
        } else {
          const s = Math.min(d, 1.7 * dt);
          b.x += dx / d * s; b.z += dz / d * s;
          this.yaw = Math.atan2(dx, dz);
          this.c.play(this.c.moves.walk ? 'walk' : 'idle', { fade: 0.15, restart: false });
        }
      }
    } else if (this.state === 'kick') {
      if (this.t > 0.35 && this.onLadder) { this.onLadder(); this.onLadder = null; }
      if (this.t > 0.9) { this.state = 'walk'; this.t = 0; }
    } else if (this.state === 'idle') {
      this.yaw = Math.PI * 0.85;
    }
    this.c.root.position.set(b.x, b.y, b.z);
    this.c.root.rotation.y = this.yaw;
  }
}

function guideMesh() {
  const m = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), ps1Material({ color: 0xffd040, fog: false }));
  m.rotation.x = Math.PI;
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

    // the harbour's night: sea-green fog and clear colour (Area 2 only; the sky stays as built)
    if (level.mood) {
      shared.uFogColor.value.set(level.mood.fogColor);
      game.pipe?.renderer.setClearColor(level.mood.fogColor, 1);
    }

    // checkpoints: CP1 from the start; later ones only ever upgrade
    this.cps = level.checkpoints;
    this.cpIndex = 0;
    this.cps[0].reached = true;
    game.respawnPoint = () => { const c = this.cps[this.cpIndex]; return { x: c.x, y: c.y, z: c.z }; };
    game.onPlayerDown = () => {
      const p = game.player;
      p.hp = COMBAT.playerHp;
      p.hpLag = p.hp;
      game.token = null;
      // plan 23: knocked out during the Head Chef: back to the kitchen's door, the fight starts over
      const fight = this.resetHeadChef && this.resetHeadChef();
      const keep = game.respawnPoint;
      if (fight) game.respawnPoint = () => this.chefDoor;
      p.respawn('CUT! BACK TO ONE');
      game.respawnPoint = keep;
      game.cam.snap(p.b.x, p.b.y, p.b.z);
    };
    // keep stage 2's plank reset, then put living bosses back on their marks
    const prev = game.onRespawn;
    game.onRespawn = () => { if (prev) prev(); this.onRespawn(); };

    // buns (three inside breakables)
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

    // the fuse box: live once the bay trio is down
    const fuse = level.fuse;
    fuse.canSmash = () => this.isDone('bay');
    fuse.onBlocked = () => this.blocked('BEAT THE BAY TRIO FIRST');
    fuse.onSmash = () => this.fuseSmashed();
    // the cage lock: only once the hall floor is clear (the rafters route can reach it early)
    const lock = level.lock;
    lock.canSmash = () => this.isDone('hall');
    lock.onBlocked = () => this.blocked('CLEAR THE HALL FLOOR FIRST');
    lock.onSmash = () => this.lockSmashed();

    this.retracting = [];
    this.guide = guideMesh();
    scene.add(this.guide);
  }

  // ---------- missions ----------
  isDone(id) { return !!this.tracker.objectives.find((o) => o.id === id)?.done; }
  current() { return this.tracker.currentObjective(); }
  say(text, t = 4.2) { this.msg = { text, t }; }
  // stage 5: a radio line that waits for the one before it (shown in the radio strip)
  radio(who, text, t = 4.2) { this.tracker.queueRadio(who, text, t); }
  blocked(text) { if (this.blockT > 0) return; this.blockT = 1.5; this.g.hud.say(text); }

  start() {
    this.g.music?.play('harbor');
    this.say('DIRECTOR: THE GOLDEN DRAGON. TWO OF THEIR MEN ARE AT THE TABLES.');
    // Uncle Wing waits in the cage on the rescue deck
    this.wing = this.g.spawnThug({ style: 'wing', x: this.L.wingSpot.x, y: this.L.wingSpot.y, z: this.L.wingSpot.z }, WingActor);
  }

  spawnGroup(group) {
    if (this.groups[group]) return;
    this.groups[group] = this.L.thugDefs.filter((d) => d.group === group).map((def) => this.g.spawnThug(def));
  }

  // group k spawns once group k-1 is beaten and Kai is in its room (or already there)
  updateEncounters() {
    const b = this.g.player.b;
    for (let i = 0; i < ORDER.length; i++) {
      const id = ORDER[i];
      if (this.groups[id]) { if (!this.isDone(id)) return; continue; }
      if (i > 0 && !this.isDone(ORDER[i - 1])) return;
      if (id === 'bay' && !this.isDone('headchef')) return;   // plan 23
      if (id === 'hall' && !this.isDone('fuse')) return;
      if (!inRect(b, this.L.rooms[id])) return;
      this.spawnGroup(id);
      if (id === 'kitchen') this.say('DIRECTOR: KITCHEN. THE ONE IN THE SUIT BLOCKS, SO KICK HIM.');
      if (id === 'bay') this.say('DIRECTOR: LOADING BAY. THREE OF THEM. USE THE OIL DRUM.');
      if (id === 'hall') {
        if (b.y > 3) this.g.hud.say('CLEAR THE HALL FLOOR FIRST');
        this.say('DIRECTOR: TWO ON THE WAREHOUSE FLOOR. CLEAR THEM, THEN GO UP.');
      }
      return;
    }
    // the pier pair (optional, can be run past) once the pier gate is open
    if (this.isDone('boss') && !this.groups.pier && inRect(b, this.L.rooms.pier)) this.spawnGroup('pier');
  }

  onKO(t) {
    const grp = t.def.group;
    if (ORDER.includes(grp)) {
      this.tracker.advanceObjective(grp);
      if (this.isDone(grp)) this.missionDone(grp);
    } else if (grp === 'boss') {
      this.tracker.advanceObjective('boss');
      if (this.isDone('boss')) this.bossDone(t);
    }
  }

  missionDone(id) {
    const g = this.g;
    g.hud.popup('CUT! PRINT IT!', '#6ef0a4');
    if (id === 'kitchen') this.startHeadChef();   // plan 23: the cold store opens when the Head Chef falls
    else if (id === 'bay') g.hud.say('THE FUSE BOX IS LIVE');
    else if (id === 'hall') g.hud.say('THE CAGE LOCK IS CLEAR');
  }

  // ---------- plan 23: the Head Chef ----------
  startHeadChef() {
    const g = this.g;
    if (this.chef) return;
    const k = this.L.counter.collider;
    // (18 Dec: he opens the fight behind the counter, then jumps it; he never stays there or shoves Kai out)
    this.chef = g.spawnThug({ style: 'thugChef', x: 22, y: 0.15, z: -5.45, patrol: [21.5, 22.5], axis: 'x', group: 'headchef',
      room: { x0: 10.6, x1: 28.8, z0: -7.3, z1: 8.8 }, counter: k }, HeadChef);
    this.chef.onDown = () => this.headChefDown();
    this.chefDoor = { x: 11.2, y: 0.15, z: 0 };
    this.chefZone = fightZone(g.level, 10, -7.8, 30, 10, -1, 3, { dist: 9.8, pitch: 42 });
    g.bossBar = () => (this.chef && !this.chef.sitting ? { name: 'HEAD CHEF', hp: Math.max(0, this.chef.hp), max: this.chef.maxHp, phase: this.chef.part } : null);
    g.music?.play('boss');
    g.tell?.('chef', 0.6);
  }
  headChefDown() {
    const g = this.g, c = this.L.counter;
    g.bossBar = null;
    endFightZone(g.level, this.chefZone);
    g.music?.play('harbor');
    this.tracker.advanceObjective('headchef');
    // the counter goes down with him
    c.collider.active = false;
    if (c.mesh) c.mesh.visible = false;
    g.fx.chips((c.collider.minX + c.collider.maxX) / 2, 0.8, (c.collider.minZ + c.collider.maxZ) / 2, 16);
    g.hud.popup('CUT! PRINT IT!', '#6ef0a4');
    this.openGate('cold', 'COLD STORE OPEN');
    g.tell?.('chefEnd', 1.4);
  }
  // a knockout during the fight: back to the kitchen's door, the chef behind his counter again
  resetHeadChef() {
    const C = this.chef;
    if (!C || C.sitting) return false;
    Object.assign(C.b, { x: 22, y: 0.15, z: -5.45, vx: 0, vz: 0 });
    C.hp = C.maxHp; C.part = 1; C.fanT = 1.5; C.stockT = 8; C.out = false; C.threw = false; C.wantHop = false; C.side2 = null; C.vulnerable = false; C.setState('circle');
    if (this.g.token === C) this.g.token = null;
    return true;
  }

  fuseSmashed() {
    this.tracker.advanceObjective('fuse');
    if (this.L.fuseLamp) this.L.fuseLamp.visible = false;
    this.openGate('freight', 'SHUTTERS UP');
    this.openGate('service', null);
    this.reachCheckpoint(1);
    this.g.cam.shake = Math.max(this.g.cam.shake, 0.2);
    this.radio('DIRECTOR', 'SHUTTERS UP. UNCLE WING IS LOCKED IN THE WAREHOUSE CAGE.');
  }

  lockSmashed() {
    const g = this.g, L = this.L;
    this.tracker.advanceObjective('cage');
    if (L.lockLamp) L.lockLamp.visible = false;
    const door = L.gates.cage;
    door.unlocked = true; door.gone = true; door.collider.active = false; door.entry.mesh.visible = false;
    g.audio.play('smash');
    g.hud.popup('WING IS FREE!', '#ffd23f');
    this.radio('DIRECTOR', 'TWIN SUITS AND AN IRON VEST ON THE FLOOR. MAKE IT LOOK GOOD!', 4);
    // Wing walks out along the east strip and kicks the ladder down, then waits in the corner
    const P = (e, n) => ({ x: e, z: -n });
    if (this.wing) this.wing.free([P(-21.6, 29), P(-19.7, 29.6), P(-19.7, 26.5), { ...P(-20, 26.45), kick: true }, P(-19.6, 31.4)], () => this.dropLadder());
    else this.dropLadder();
    // V1-V3: Twin Suits (one boss bar) and the Iron Vest, waiting on the floor for Kai
    const tw = L.bosses.twins;
    this.twins = spawnTwinSuits(g, tw, { group: 'boss' });
    this.bruiser = g.spawnThug(L.bosses.bruiser);
    // enemies pillar: the Iron Vest waits on his mark, arms folded, while the twins fight; he steps in when one falls, after 30 s, or when hit
    const t0 = g.time; this.bruiser.holdBack = () => this.twins.every((t) => t.alive && t.state !== 'ko' && t.state !== 'gone') && g.time - t0 < 30;
    this.bosses = [...this.twins, this.bruiser];
    this.bossMarks = this.bosses.map((t) => ({ x: t.def.x, y: t.def.y, z: t.def.z }));
    this.groups.boss = this.bosses;
    const up = (t) => t.alive && t.state !== 'ko' && t.state !== 'gone';
    g.bossBar = () => {
      if (this.twins.some(up)) return bossBarFor(this.twins, 'TWIN SUITS');
      if (up(this.bruiser)) return bossBarFor([this.bruiser], 'IRON VEST');
      return null;
    };
    g.tell?.('twins', 0.7);
    g.music?.play('boss');
  }

  dropLadder() {
    const g = this.g, L = this.L, sc = L.wingLadder;
    if (sc.unlocked) return;
    sc.unlocked = true;
    sc.ladder.active = true;
    if (!L.ladders.includes(sc.ladder)) L.ladders.push(sc.ladder);
    const grp = L.groups[sc.groupName];
    if (grp) { grp.visible = true; grp.position.y = 4; this.ladderDrop = grp; }
    g.hud.popup('LADDER DOWN!', '#ffd23f');
    g.audio.play('shortcut');
    g.cam.shake = Math.max(g.cam.shake, 0.2);
    this.radio('WING', 'THANKS, KID! LADDER IS DOWN. WATCH THOSE SUITS!', 3.8);
  }

  bossDone(t) {
    const g = this.g;
    this.openGate('pier', 'THE PIER GATE IS OPEN');
    g.music?.play('harbor');
    const mesh = reelMesh();
    const y = Math.max(0.15, t.b.y) + 0.55;
    mesh.position.set(t.b.x, y, t.b.z);
    this.scene.add(mesh);
    const light = { pos: new THREE.Vector3(t.b.x, y + 0.5, t.b.z), color: [1, 0.85, 0.5], power: 1.0, range: 3.4 };
    this.L.lights.push(light);
    this.reel = { x: t.b.x, y, z: t.b.z, mesh, light, got: false };
    g.hud.popup('FILM REEL 2!', '#ffd23f');
    this.radio('WING', 'BEAUTIFUL! TAKE THE REEL TO THE FREIGHT LIFT, KID.');
    g.tell?.('twinsEnd', 1.4);
  }

  // CP3 respawn during the boss fight: living bosses back on their marks with a short pause
  onRespawn() {
    if (!this.bosses || this.isDone('boss')) return;
    const g = this.g;
    this.bosses.forEach((t, i) => {
      if (!t.alive || t.state === 'ko' || t.state === 'gone') return;
      const m = this.bossMarks[i];
      Object.assign(t.b, { x: m.x, y: m.y, z: m.z, vx: 0, vy: 0, vz: 0 });
      t.setState('patrol');
      t.vulnerable = false;
      t.cool = Math.max(t.cool, BOSS_MARK_PAUSE);
      t.c.setProcedural(null, 0, 0.01);
      t.c.play('idle', { fade: 0 });
    });
    g.token = null;
  }

  openGate(key, text) {
    const sc = this.L.gates[key];
    if (!sc || sc.unlocked) return;
    sc.unlocked = true;
    sc.collider.active = false;
    const depth = sc.collider.maxY - sc.collider.minY + 0.6;
    this.retracting.push({ sc, m: sc.entry.mesh, depth });
    this.g.audio.play('shortcut');
    if (text) this.g.hud.say(text);
  }

  reachCheckpoint(i) {
    if (i <= this.cpIndex) return;
    this.cpIndex = i;
    this.cps[i].reached = true;
    this.g.hud.say(`SLATE SAVED: ${this.cps[i].label}`);
  }

  onSeal(d) { recordSeal(this.save, DISTRICT.id, d.id); }

  // ---------- per step ----------
  update(dt) {
    if (this.done) return;
    const g = this.g, p = g.player, b = p.b, L = this.L;
    this.elapsed += dt;
    this.blockT = Math.max(0, this.blockT - dt);
    this.maxCombo = Math.max(this.maxCombo, g.combo.n);
    this.tracker.update(dt, null);
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }

    this.updateEncounters();
    // CP3: first step into the warehouse after the fuse (the floor or the rafters)
    if (this.isDone('fuse') && inRect(b, L.rooms.hall)) this.reachCheckpoint(2);

    // shutters slide down into the floor, then stay gone
    for (let i = this.retracting.length - 1; i >= 0; i--) {
      const r = this.retracting[i];
      r.m.position.y -= dt * 4.5;
      if (r.m.position.y < -r.depth) { r.m.visible = false; r.sc.gone = true; this.retracting.splice(i, 1); }
    }
    if (this.ladderDrop) {
      this.ladderDrop.position.y = Math.max(0, this.ladderDrop.position.y - dt * 14);
      if (this.ladderDrop.position.y === 0) this.ladderDrop = null;
    }
    // lamps: lock blinks until broken; fuse glows, and blinks once armed; crane docks lit while it holds
    const blink = Math.floor(g.time * 2.5) % 2 === 0;
    if (L.lockLamp && !L.lock.broken) L.lockLamp.visible = !this.isDone('hall') || blink;
    if (L.fuseLamp && !L.fuse.broken) L.fuseLamp.visible = !this.isDone('bay') || blink;
    if (g.dyn && L.crane) {
      const ph = g.dyn.phaseOf(L.crane);
      if (L.dockLamps.east) L.dockLamps.east.visible = ph === 'holdStart';
      if (L.dockLamps.west) L.dockLamps.west.visible = ph === 'holdEnd';
    }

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
        L.lights.splice(L.lights.indexOf(r.light), 1);
        g.fx.gold(r.x, r.y, r.z, 22);
        g.audio.play('reelPickup');
        this.tracker.advanceObjective('reel');
        g.hud.popup('GOT THE REEL!', '#ffd23f');
      }
    }
    // the freight lift Z
    if (inRect(b, L.exit) && b.y < 2) {
      if (this.isDone('reel')) this.finish();
      else this.blocked('GRAB THE FILM REEL FIRST');
    }
    this.updateGuide();
  }

  nearestOf(list) {
    const b = this.g.player.b;
    let best = null, bd = Infinity;
    for (const t of list || []) {
      if (!t.alive || t.state === 'ko' || t.state === 'gone') continue;
      const d = Math.hypot(t.b.x - b.x, t.b.z - b.z);
      if (d < bd) { bd = d; best = t; }
    }
    return best ? { x: best.b.x, y: best.b.y + 0.6, z: best.b.z } : null;
  }

  updateGuide() {
    const g = this.g, b = g.player.b, cur = this.current(), G = this.L.guide, R = this.L.rooms;
    const n = N(b);
    let t = null;
    if (cur) {
      const id = cur.id;
      if (id === 'dining') t = this.nearestOf(this.groups.dining) || G.dining;
      else if (id === 'kitchen') t = inRect(b, R.kitchen) ? this.nearestOf(this.groups.kitchen) || G.kitchen : { x: 10, y: 0.15, z: 0 };
      else if (id === 'headchef') t = this.chef && !this.chef.sitting ? { x: this.chef.b.x, y: this.chef.b.y + 0.8, z: this.chef.b.z } : G.cold;
      else if (id === 'bay') t = inRect(b, R.bay) ? this.nearestOf(this.groups.bay) || G.bay : n < 7.8 ? G.cold : { x: 23, y: 0.15, z: -19.6 };
      else if (id === 'fuse') t = G.fuse;
      else if (id === 'hall') t = inRect(b, R.hall) ? this.nearestOf(this.groups.hall) || G.hall : G.hallDoor;
      else if (id === 'cage') t = b.y > 4.5 && b.x < -18.5 ? G.cage : b.y > 4.5 ? G.crane : inRect(b, R.hall) ? G.tower : G.hallDoor;
      else if (id === 'boss') { const wl = this.L.wingLadder && this.L.wingLadder.ladder; t = b.y > 4.5 ? (wl ? { x: wl.x, y: wl.y1, z: wl.z } : null) : this.nearestOf(this.bosses); }   // (17 Dec, review 1: up in the rafters, the way down: Wing's ladder)
      else if (id === 'reel') t = this.reel ? { x: this.reel.x, y: this.reel.y, z: this.reel.z } : null;
      else if (id === 'exit') t = inRect(b, R.hall) ? G.pierGate : G.exit;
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
    const grade = directorGrade({ timeSec: this.elapsed, parSec: 900, takes: g.takes, seals, totalSeals: total });
    recordDistrictClear(this.save, DISTRICT.id, { grade, timeSec: this.elapsed, nextDistrictId: 'rooftops', takes: g.takes, seals });
    g.clear = { title: 'AREA 2 CLEAR', sub: 'DIM SUM KITCHEN AND HARBOR', time: this.elapsed, seals, total, takes: g.takes, grade, combo: this.maxCombo, reelLine: 'FILM REEL 2 IN THE CAN', next: 'train', nextLine: 'ENTER  ON TO THE TRAIN' };   // plan 22: the train top comes between Areas 2 and 3
    g.hud.popups.length = 0;
    g.hud.toast = null;
    this.msg = null;
    g.music?.play('wrap', { loop: false });
    g.audio.play('pickup');
  }

  objectiveLine() {
    const cur = this.current();
    if (!cur) return '';
    return cur.targetCount > 1 ? `${cur.title} ${cur.progress}/${cur.targetCount}` : cur.title;
  }
}
