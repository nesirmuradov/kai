// Area 3 runtime (index.html?area=3): Neon Rooftops & Construction Tower, from
// plans/maps/03-rooftops/answer.md. Loaded only for Area 3. Same shape as harbor-runtime.js.
// - encounters by roof: a group spawns (after a clear warning) when Kai steps onto its roof; only the
//   roof Kai is on is active, the others are suspended (they patrol at home) until he returns, so no
//   more than 3 thugs ever fight at once. The terrace pair waits for both generators.
// - G1 (scaffold) and G2 (hotel) can be smashed once their guard pair is down. G1 drops ladder K1 (L1).
//   Each broken generator lights one half of the lift indicator.
// - K3 (L3) is kicked down by stepping onto its hatch on E15.
// - checkpoints C1-C8: last touched wins (on safe contact within 1.5 m, or on entering its approach
//   lane). C5 arms only once the gauntlet is beaten, and while Kai is on the lift or the deck, C5 is
//   always where he comes back.
// - the lift T3 is locked until both generators and the gauntlet are done; then its first hold starts
//   when Kai boards. On a C5 restart the empty lift goes back to its low stop.
// - Master Leung (stage 2 boss.js) waits at M; the duel starts when Kai steps into the court. On failure
//   (health or a fall) the duel, the four cases and their buns, the lift and Kai's pre-duel health are
//   all reset, and Kai is back at C5. Beating him drops Film Reel #3 at his feet; Kai takes it with an
//   explicit press (J), which ends the game on THE END screen.
import { THREE } from '../setup.js';
import { COMBAT } from '../config.js';
import { ps1Material, shared } from '../ps1/material.js';
import { WorldBuilder } from '../world/builder.js';
import { MissionTracker, directorGrade } from './missions.js';
import { loadSave, recordSeal, recordDistrictClear, campaignTotals } from './save.js';
import { DISTRICT } from '../world/districts/rooftops.js';
import { reelMesh, bunMesh } from './area-runtime.js';
import { HookCrane, HOOK, fightZone, endFightZone } from './minibosses.js';
import { routeGoal } from './guide.js';   // levels pillar: breadcrumbs along the route
import { TRAILS } from './trails.js';
import { Leung, leungDef, bossBarFor } from './boss.js';

export function buildArea(scene, tex) {
  const W = new WorldBuilder(tex);
  const level = DISTRICT.build(W, tex, scene);
  level.thugDefs = level.thugs;
  level.thugs = [];
  // airborne seals keep their pickup radius and centre height (main.js sweeps Kai's body against them)
  level.dragons = level.seals.map((s) => ({ x: s.x, y: s.y, z: s.z, id: s.id, label: s.label, radius: s.radius, cy: s.cy }));
  return level;
}

const N = (b) => -b.z;
const inRect = (b, r) => b.x >= r.e0 && b.x <= r.e1 && N(b) >= r.n0 && N(b) <= r.n1;
const GROUPS = ['tenement', 'balcony', 'scaffold', 'hotel', 'terrace'];
const LABEL = { tenement: 'TENEMENT PAIR', balcony: 'BALCONY GUARD', scaffold: 'SCAFFOLD GUARDS', hotel: 'HOTEL GUARDS', terrace: 'THE GAUNTLET' };
const WARNING = {
  tenement: 'DIRECTOR: HEADS UP. TWO OF THEM ON THE TENEMENT ROOF.',
  balcony: 'DIRECTOR: A GUARD ON THE BALCONY. KNOCK HIM OFF THE EDGE.',
  scaffold: 'DIRECTOR: TWO GUARDS ON THE SCAFFOLD. THEY WATCH GENERATOR ONE.',
  hotel: 'DIRECTOR: TWO ON THE HOTEL ROOF. THEY GUARD GENERATOR TWO.',
  terrace: 'DIRECTOR: THE GAUNTLET. AN IRON VEST AND A SUIT. HERE THEY COME.',
};
const WARN_TIME = 1.3;
// a far-away stand-in for Kai: a suspended thug sees nobody and patrols at home
const FAR = { b: { x: 1e4, y: -1e4, z: 1e4, vx: 0, vz: 0, grounded: true }, state: 'ground' };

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
    this.warn = null;
    this.done = false;
    this.msg = null;
    this.blockT = 0;
    this.duel = 'none';        // none | waiting (Leung on his mark) | fight | won
    this.leung = null;
    this.reel = null;
    this.tracker = new MissionTracker(DISTRICT, level, {
      onRadio: (r) => { this.msg = { text: `${r.speaker}: ${r.text}`, t: r.duration }; },
    });

    // night turning to dawn: plan 03 fog and sky, warming as Kai climbs (see updateDawn)
    this.mood = level.mood;
    this.fogNight = new THREE.Color(this.mood.fogColor);
    this.fogDawn = new THREE.Color(this.mood.dawnFog);
    this.fogNow = new THREE.Color();
    this.dawn = 0;
    this.skyDawn = -1;
    this.sky = scene.children.find((o) => o.isMesh && o.geometry?.parameters?.radius === 80) || null;
    this.updateDawn(0, true);

    // checkpoints: last touched wins; C5 arms after the gauntlet
    this.cps = level.checkpoints;
    this.cp = this.cps[0];
    this.cp.reached = true;
    this.c5 = this.cps.find((c) => c.id === 'C5');
    game.respawnPoint = () => { const c = this.lockC5() ? this.c5 : this.cp; return { x: c.x, y: c.y, z: c.z }; };
    game.onPlayerDown = () => {
      const p = game.player;
      p.hp = COMBAT.playerHp;
      p.hpLag = p.hp;
      game.token = null;
      if (this.crane) this.crane.reset();   // plan 23: the crane fight starts over (the clamps whole again)
      p.respawn('CUT! BACK TO ONE');
      game.cam.snap(p.b.x, p.b.y, p.b.z);
    };
    // keep stage 2's plank reset (boards E2-E4 back on retry), then the area's own reset
    const prev = game.onRespawn;
    game.onRespawn = () => { if (prev) prev(); this.onRespawn(); };
    game.onBossPhase = (b, phase) => {
      this.say(phase === 2 ? 'DIRECTOR: HE CALLED HIS STUNT TEAM. WATCH THE SQUARE AND JUMP THE WAVE!' : 'DIRECTOR: FINAL TAKE. HE IS OPEN, GO GO GO!', 4.5);
    };

    // buns (two inside the summit cases)
    this.buns = level.buns.map((b) => {
      const mesh = bunMesh();
      mesh.position.set(b.x, b.y, b.z);
      mesh.visible = !b.hidden;
      scene.add(mesh);
      const bun = { ...b, mesh, got: false };
      if (b.crate) b.crate.onSmash = () => { if (bun.got) return; bun.hidden = false; mesh.visible = true; game.hud.say('A DIM SUM BUN!'); };
      return bun;
    });

    // generators: live once their guard pair is beaten
    const G = level.generators;
    G.g1.canSmash = () => this.cleared('scaffold');
    G.g1.onBlocked = () => this.blocked('BEAT THE SCAFFOLD GUARDS FIRST');
    G.g1.onSmash = () => this.genSmashed('g1');
    // plan 23: generator two sits in a cage until Hook's crane drops its hook on it
    G.g2.canSmash = () => this.cleared('hotel') && !!this.crane && this.crane.done;
    G.g2.onBlocked = () => this.blocked(!this.cleared('hotel') ? 'BEAT THE HOTEL GUARDS FIRST' : 'STOP THE CRANE: HIT ITS THREE CLAMPS');
    G.g2.onSmash = () => this.genSmashed('g2');
    for (const k of ['g1', 'g2']) if (level.indicator[k]) level.indicator[k].visible = false;

    this.ladderDrops = [];
    this.guide = guideMesh();
    scene.add(this.guide);
    this.bossHp = +new URLSearchParams(location.search).get('bosshp') || 0;   // tests can shorten the duel
  }

  // ---------- small helpers ----------
  isDone(id) { return !!this.tracker.objectives.find((o) => o.id === id)?.done; }
  say(text, t = 4.2) { this.msg = { text, t }; }
  // stage 5: a radio line that waits for the one before it (shown in the radio strip)
  radio(who, text, t = 4.2) { this.tracker.queueRadio(who, text, t); }
  blocked(text) { if (this.blockT > 0) return; this.blockT = 1.5; this.g.hud.say(text); }
  gensDone() { return this.L.generators.g1.broken && this.L.generators.g2.broken; }
  live(t) { return t.alive && t.state !== 'ko' && t.state !== 'gone'; }
  cleared(group) { const list = this.groups[group]; return !!list && list.every((t) => !this.live(t)); }
  onLiftOrDeck() { const b = this.g.player.b; return N(b) > 40.2 && b.y > 11 && Math.abs(b.x) < 16; }
  lockC5() { return this.c5.reached && (this.onLiftOrDeck() || this.duel === 'fight'); }

  start() {
    this.g.music?.play('rooftops');
    this.say('DIRECTOR: LAST REEL, KAI. BOUNCE THE ALLEY CLOTH AND HEAD FOR THE CRANE.');
  }

  // ---------- encounters ----------
  roofOf(b) {
    for (const k of GROUPS) { const r = this.L.roofs[k]; if (inRect(b, r) && Math.abs(b.y - r.h) < 1.7) return k; }
    return null;
  }

  spawnGroup(group) {
    if (this.groups[group]) return;
    this.groups[group] = this.L.thugDefs.filter((d) => d.group === group).map((def) => {
      const t = this.g.spawnThug(def);
      const orig = t.update.bind(t);
      t.update = (dt, p) => orig(dt, t.suspended ? FAR : p);
      this.g.fx.dust(def.x, def.y + 0.3, def.z, 10);
      return t;
    });
  }

  updateEncounters(dt) {
    const g = this.g, b = g.player.b;
    const here = this.roofOf(b);
    // only the roof Kai is on is active; the rest patrol at home until he comes back
    for (const [k, list] of Object.entries(this.groups)) {
      for (const t of list) {
        t.suspended = k !== here;
        if (t.suspended && g.token === t) g.token = null;
      }
    }
    if (this.warn && this.warn.group !== here) this.warn = null;   // left before they came
    if (!here || this.groups[here]) return;
    if (here === 'terrace' && !this.gensDone()) return;           // even on a return visit
    if (!this.warn) {
      this.warn = { group: here, t: WARN_TIME };
      this.say(WARNING[here], 3.6);
      g.hud.popup('!', '#ff5a3a');
      g.audio.play('taunt');
      for (const d of this.L.thugDefs) if (d.group === here) g.fx.dust(d.x, d.y + 0.2, d.z, 6);
      return;
    }
    this.warn.t -= dt;
    if (this.warn.t <= 0) { this.warn = null; this.spawnGroup(here); if (here === 'hotel') this.startHook(); }
  }

  // ---------- plan 23: Hook, the crane driver ----------
  startHook() {
    const g = this.g, L = this.L;
    if (this.crane) return;
    const cage = L.g2cage;
    this.crane = new HookCrane(g, this.scene, { x0: -25.5, x1: -15.5, z: -20, roofY: 7, armY: 11, cage: { x: -14, z: -24, collider: cage.collider, mesh: cage.mesh }, clampXs: [-25.5, -20.5, -15.5], mast: { x: -27.4, z: -26.6 },
      onRoof: (b) => b.x > -27.6 && b.x < -11.4 && b.z > -26.6 && b.z < -15.4 && b.y > 6.5 && b.y < 13 });
    g.dyn.addMover(this.crane);
    // Hook in his cab: out of reach (and not fighting) until the hook falls
    const h = g.spawnThug({ style: 'thugSuit', name: 'HOOK', x: -27.4, y: 11.05, z: -26.6, patrol: [-27.4, -27.4], axis: 'x', group: 'hookman' });
    h.inCab = true;
    h.suspended = true;   // never one of the fighters: in his cab, then standing with his hands up
    const upd = h.update.bind(h), hit = h.takeHit.bind(h);
    h.update = (dt, p) => {
      if (h.inCab || h.handsUp) {
        if (h.handsUp) h.yaw = Math.atan2(p.b.x - h.b.x, p.b.z - h.b.z);
        h.c.root.position.set(h.b.x, h.b.y, h.b.z); h.c.root.rotation.y = h.inCab ? Math.PI : h.yaw;
        h.c.play(h.handsUp ? 'guard' : 'idle', { fade: 0.2, restart: false });
        return;
      }
      upd(dt, p);
    };
    // hands up, he doesn't guard: the first hit puts him down
    h.blocks = (a, o) => (h.handsUp ? false : Object.getPrototypeOf(h).blocks.call(h, a, o));
    h.takeHit = (a, o) => { if (h.inCab) return false; const up = h.handsUp; h.handsUp = false; return hit(a, up ? { ...o, dmg: Math.max(o.dmg || 1, 1), heavy: true } : o); };
    this.hookman = h;
    this.crane.onFall = () => {
      // the hook breaks the cage; Hook climbs down, hands up: one punch
      h.inCab = false; h.handsUp = true; Object.assign(h.b, { x: -25.5, y: 7, z: -21.5, vx: 0, vy: 0, vz: 0 }); h.hp = 1; h.maxHp = 1; h.cool = 99;
      g.hud.popup('THE CAGE IS OPEN!', '#ffd23f');
      g.bossBar = null;
      endFightZone(g.level, this.hookZone);
    };
    this.hookZone = fightZone(g.level, -27.5, -26.5, -11.5, -15.5, 6, 13, { dist: 10.4, pitch: 38 });
    // (16 Dec, the user: the Hook section wasn't clear) Mei says what to do, once
    g.tell?.('hook', 0.2);
    this.radio('DIRECTOR', 'HOOK RUNS THAT CRANE. WHEN THE RED LINE FLASHES, GET OUT OF THE WAY OF THE HOOK.', 4.4);
    this.radio('DIRECTOR', 'WHEN THE HOOK STOPS, JUMP ON IT AND RIDE IT UP. PUNCH THE THREE RED CLAMPS ON THE ARM.', 5);
    g.bossBar = () => (this.crane && !this.crane.done && this.crane.o.onRoof(g.player.b) ? { name: 'HOOK', hp: this.crane.clampsLeft, max: HOOK.clamps, phase: 0 } : null);
  }
  onStrike(p) { return !!(this.crane && !this.crane.done && this.crane.hitClamp(p)); }

  fighting() { return this.g.thugs.filter((t) => this.live(t) && !t.suspended).length; }

  onKO(t) {
    if (t.isLeung) { this.leungDown(t); return; }
    if (t.def.helper) return;
    const grp = t.def.group;
    if (grp === 'terrace') this.tracker.advanceObjective('gauntlet');
    if (!this.cleared(grp)) return;
    const g = this.g;
    g.hud.popup('CUT! PRINT IT!', '#6ef0a4');
    if (grp === 'scaffold') g.hud.say('GENERATOR ONE IS UNGUARDED');
    else if (grp === 'hotel') g.hud.say('GENERATOR TWO IS UNGUARDED');
    else if (grp === 'terrace') this.gauntletDone();
  }

  genSmashed(id) {
    const g = this.g, L = this.L;
    this.tracker.advanceObjective('generators');
    if (L.genLamps[id]) L.genLamps[id].visible = false;
    if (L.indicator[id]) L.indicator[id].visible = true;
    g.cam.shake = Math.max(g.cam.shake, 0.25);
    g.fx.spark(L.generators[id].center.x, L.generators[id].center.y + 0.4, L.generators[id].center.z, 14);
    if (id === 'g1') this.dropLadder(L.ladders2.K1, 'LADDER DOWN! L1 SKIPS THE BOARDS');
    if (this.gensDone()) g.hud.popup('LIFT POWER ON!', '#6ef0a4');
    else this.say(id === 'g1' ? 'DIRECTOR: HALF THE LIFT IS LIT. NOW THE HOTEL GENERATOR, WEST SIDE.' : 'DIRECTOR: HALF THE LIFT IS LIT. NOW THE SCAFFOLD GENERATOR, EAST SIDE.');
  }

  gauntletDone() {
    const g = this.g;
    this.c5.reached = true;
    this.setCheckpoint(this.c5);
    g.dyn.unlock(this.L.lift);
    g.hud.say('THE LIFT IS LIVE');
    g.audio.play('shortcut');
    this.radio('DIRECTOR', 'THE LIFT IS LIVE. RIDE IT UP TO THE TOP DECK.');
  }

  dropLadder(sc, text) {
    const g = this.g, L = this.L;
    if (sc.unlocked) return;
    sc.unlocked = true;
    sc.ladder.active = true;
    if (!L.ladders.includes(sc.ladder)) L.ladders.push(sc.ladder);
    const grp = L.groups[sc.groupName];
    if (grp) { grp.visible = true; grp.position.y = 4; this.ladderDrops.push(grp); }
    g.hud.popup(text || 'LADDER DOWN!', '#ffd23f');
    g.audio.play('shortcut');
    g.cam.shake = Math.max(g.cam.shake, 0.2);
  }

  // ---------- checkpoints ----------
  setCheckpoint(c) {
    if (this.cp === c) return;
    this.cp = c;
    c.reached = true;
    this.g.hud.say(c.main ? `SLATE SAVED: ${c.label}` : `RETRY POINT: ${c.label}`);
  }

  updateCheckpoints() {
    const p = this.g.player, b = p.b;
    if (!b.grounded || ['ladder', 'ladderTop', 'hang', 'climbUp'].includes(p.state)) return;
    for (const c of this.cps) {
      if (c === this.cp) continue;
      if (c === this.c5 && !this.isDone('gauntlet')) continue;
      const touch = Math.hypot(b.x - c.x, b.z - c.z) < 1.5 && Math.abs(b.y - c.y) < 0.6;
      const lane = c.lane && inRect(b, c.lane) && Math.abs(b.y - c.lane.h) < 0.6;
      if (touch || lane) { this.setCheckpoint(c); return; }
    }
  }

  onSeal(d) { recordSeal(this.save, DISTRICT.id, d.id); }

  // ---------- the lift and the duel ----------
  spawnLeung() {
    const L = this.L, def = leungDef({ ...L.leung });
    if (this.bossHp) def.hp = this.bossHp;
    this.leung = this.g.spawnThug(def, Leung);
    this.duel = 'waiting';
    if (!this.taunted) { this.taunted = true; this.radio('LEUNG', 'SO THE KID WANTS A REAL FIGHT. COME UP AND EARN IT.'); }   // (17 Dec, review 2: 'STUNTMAN' gave the twist away)
  }

  startFight() {
    const g = this.g;
    this.duel = 'fight';
    this.preDuelHp = g.player.hp;
    this.bunsBefore = this.buns.map((b) => b.got);
    this.L.notch.active = true;
    g.music?.play('leung');   // (build step 31: Leung's duel has its own track)
    g.bossBar = () => (this.leung && this.duel === 'fight' ? bossBarFor([this.leung], 'MASTER LEUNG') : null);
    this.say('DIRECTOR: MASTER LEUNG. THREE PHASES. PARRY HIS PUNCHES!', 4);
    if (g.weather) g.weather.fightStarts();   // plan 24: full rain by the time his name shows
    g.tell?.('leung');
  }

  resetDuel() {
    const g = this.g, L = this.L;
    this.leung.reset(L.leung);
    this.duel = 'waiting';
    L.notch.active = false;
    g.bossBar = null;
    for (const s of L.cases) { s.broken = false; s.collider.active = true; if (s.mesh) s.mesh.visible = true; }
    this.buns.forEach((bun, i) => {
      if (!bun.crate) return;
      bun.got = this.bunsBefore ? this.bunsBefore[i] : bun.got;
      bun.hidden = true;
      bun.mesh.visible = false;
    });
    g.player.hp = Math.max(1, this.preDuelHp ?? COMBAT.playerHp);
    g.player.hpLag = g.player.hp;
    g.music?.play('rooftops');
    this.say('DIRECTOR: CUT! RESET THE DECK. RIDE BACK UP WHEN YOU ARE READY.', 4);
  }

  leungDown(t) {
    const g = this.g;
    this.duel = 'won';
    if (g.weather) g.weather.finalBlow();   // plan 24: the rain stops, the sun comes up
    this.L.notch.active = false;
    this.tracker.advanceObjective('leung');
    g.music?.play('rooftops');
    const mesh = reelMesh();
    const x = THREE.MathUtils.clamp(t.b.x, -12.5, 12.5), z = THREE.MathUtils.clamp(t.b.z, -63.5, -48.5);
    const y = 16.5 + 0.55;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    const light = { pos: new THREE.Vector3(x, y + 0.5, z), color: [1, 0.85, 0.5], power: 1.0, range: 3.4 };
    this.L.lights.push(light);
    this.reel = { x, y, z, mesh, light, got: false };
    setTimeout(() => g.hud.popup('FILM REEL 3!', '#ffd23f'), 600);
    if (g.story) g.tell('leungEnd', 1.8); else this.radio('LEUNG', 'HMPH. A GOOD TAKE, BOY. THE REEL IS YOURS.', 3.6);
  }

  // every respawn (a fall, or health gone): the duel resets on failure; the empty lift goes low again
  onRespawn() {
    const g = this.g;
    if (this.duel === 'fight') { this.resetDuel(); if (g.weather) g.weather.restart(); }   // (plan 24: the rain back at full)
    // back at C5 (a lift or boss attempt failed): the empty lift returns to its low stop
    const b = g.player.b, lift = this.L.lift;
    if (Math.hypot(b.x - this.c5.x, b.z - this.c5.z) < 0.5 && Math.abs(b.y - this.c5.y) < 0.5) g.dyn.resetPlatform(lift);
    for (const list of Object.values(this.groups)) for (const t of list) if (g.token === t) g.token = null;
  }

  // ---------- per step ----------
  update(dt) {
    if (this.done) return;
    const g = this.g, p = g.player, b = p.b, L = this.L;
    this.elapsed += dt;
    this.blockT = Math.max(0, this.blockT - dt);
    this.maxCombo = Math.max(this.maxCombo, g.combo.n);
    this.tracker.update(dt, null);
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }

    this.updateEncounters(dt);
    this.updateCheckpoints();

    // K3: kicked down from its hatch on E15
    const k3 = L.k3Spot;
    if (!L.ladders2.K3.unlocked && b.grounded && Math.abs(b.x - k3.e) < 1.0 && Math.abs(N(b) - k3.n) < 0.7 && Math.abs(b.y - k3.h) < 0.3) {
      this.dropLadder(L.ladders2.K3, 'LADDER DOWN! L3 TO THE SCAFFOLD');
    }
    for (let i = this.ladderDrops.length - 1; i >= 0; i--) {
      const grp = this.ladderDrops[i];
      grp.position.y = Math.max(0, grp.position.y - dt * 14);
      if (grp.position.y === 0) this.ladderDrops.splice(i, 1);
    }

    // lamps: generator lamps blink once their guards are down
    const blink = Math.floor(g.time * 2.5) % 2 === 0;
    for (const [id, grp] of [['g1', 'scaffold'], ['g2', 'hotel']]) {
      const lampG = L.genLamps[id];
      if (lampG && !L.generators[id].broken) lampG.visible = !this.cleared(grp) || blink;
    }

    // the lift: unlocked by the gauntlet; riding it to the top stop is the lift mission; Leung is
    // on his mark as soon as Kai boards
    const lift = L.lift;
    const rising = lift.rider && this.liftY != null && lift.collider.maxY > this.liftY + 1e-4;
    if (lift.rider && !lift.motion.locked) {
      if (!this.leung) this.spawnLeung();
      if (lift.collider.maxY > 16.4) this.tracker.advanceObjective('lift');
      if (rising && g.weather) g.weather.liftRising();   // plan 24: the first drops as the lift starts to rise
    }
    g.cam.pitchAdd = rising && lift.collider.maxY > 12.5 && lift.collider.maxY < 16.2 ? 8 : 0;   // plan 24: a look down on the ride up
    this.liftY = lift.collider.maxY;
    // plan 24: lightning at each of Leung's phase changes (and only then)
    if (this.leung) { if (this.duel === 'fight' && this.leung.phase > (this.lastPhase || 1) && g.weather) g.weather.lightning(); this.lastPhase = this.leung.phase; }
    if (this.leung && this.duel === 'waiting' && this.leung.state !== 'intro') this.startFight();
    if (this.duel === 'fight' && this.leung && this.leung.state !== 'ko') {
      // keep him inside the court (boss.js does too), and the notch shut behind Kai
      L.notch.active = true;
    }

    this.updateBuns();
    this.updateReel();
    this.updateDawn(dt);
    this.updateGuide();
  }

  updateBuns() {
    const g = this.g, p = g.player, b = p.b;
    for (const bun of this.buns) {
      if (bun.got || bun.hidden) continue;
      bun.mesh.visible = true;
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
  }

  // the reel: an explicit press (J) takes it, so Kai can walk past it to the cab first (seal 8)
  updateReel() {
    const g = this.g, b = g.player.b, r = this.reel;
    if (!r || r.got) return;
    r.mesh.rotation.y = g.time * 2.2;
    r.mesh.position.y = r.y + Math.sin(g.time * 3) * 0.06;
    const near = Math.hypot(b.x - r.x, b.z - r.z) < 1.3 && Math.abs(b.y + 0.55 - r.y) < 1.2;
    if (!near || (g.telling && g.telling('leungEnd'))) return;   // (18 Dec: Leung has his say before the tin can be taken)
    this.msg = { text: 'PRESS E TO TAKE FILM REEL 3', t: 0.15 };
    if (g.input.usePressed) {
      r.got = true;
      r.mesh.visible = false;
      this.L.lights.splice(this.L.lights.indexOf(r.light), 1);
      g.fx.gold(r.x, r.y, r.z, 26);
      g.audio.play('reelPickup');
      this.tracker.advanceObjective('reel');
      if (g.endingSys && g.endingSys.shouldPlay()) g.endingSys.start();   // plan 01 part 2: the reveal, then finish()
      else this.finish();
    }
  }

  // fog and sky warm towards dawn as Kai climbs (night on the low roofs, dawn on the summit)
  updateDawn(dt, force = false) {
    const g = this.g, b = g.player?.b;
    const want = b ? THREE.MathUtils.clamp((b.y - 3) / 13.5, 0, 1) : 0;
    this.dawn = force ? want : this.dawn + (want - this.dawn) * Math.min(1, dt * 0.8);
    this.fogNow.copy(this.fogNight).lerp(this.fogDawn, this.dawn);
    shared.uFogColor.value.copy(this.fogNow);
    g.pipe?.renderer.setClearColor(this.fogNow, 1);
    if (this.sky && (force || Math.abs(this.dawn - this.skyDawn) > 0.03)) { this.skyDawn = this.dawn; this.paintSky(this.dawn); }
  }

  paintSky(t) {
    const geo = this.sky.geometry, pos = geo.attributes.position, colA = geo.attributes.color;
    const top = new THREE.Color(this.mood.skyTop), hor = new THREE.Color(this.mood.skyHorizon).lerp(new THREE.Color(0x6a4858), t * 0.6);
    const glow = new THREE.Color(this.mood.skyGlow).lerp(new THREE.Color(0xe08a4a), t * 0.5);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const y = pos.getY(i) / 80, z = pos.getZ(i) / 80;
      c.copy(hor).lerp(top, Math.pow(Math.max(0, y), 0.55 + t * 0.25));
      if (y < 0) c.copy(hor).multiplyScalar(0.7);
      // the first light is behind the summit (north, -z)
      const gl = Math.max(0, 1 - Math.abs(y - 0.06) * (5 - t * 2)) * Math.max(0, -z * 0.8 + 0.3);
      c.lerp(glow, Math.min(0.55 + t * 0.3, gl * (1 + t)));
      colA.setXYZ(i, c.r, c.g, c.b);
    }
    colA.needsUpdate = true;
  }

  nearestOf(list) {
    const b = this.g.player.b;
    let best = null, bd = Infinity;
    for (const t of list || []) {
      if (!this.live(t)) continue;
      const d = Math.hypot(t.b.x - b.x, t.b.z - b.z);
      if (d < bd) { bd = d; best = t; }
    }
    return best ? { x: best.b.x, y: best.b.y + 0.6, z: best.b.z } : null;
  }

  updateGuide() {
    const g = this.g, b = g.player.b, G = this.L.guide, gen = this.L.generators;
    let t = null;
    const here = this.roofOf(b);
    if (here && this.groups[here] && !this.cleared(here)) t = this.nearestOf(this.groups[here]);
    else if (!this.gensDone()) {
      const cands = [['g1', G.g1], ['g2', G.g2]].filter(([id]) => !gen[id].broken);
      cands.sort((a, c) => Math.hypot(a[1].x - b.x, a[1].z - b.z) - Math.hypot(c[1].x - b.x, c[1].z - b.z));
      // levels pillar: along the route (the tenement, the boards, the scaffold, up to the roofs), not in a straight line
      t = routeGoal(cands[0][0] === 'g1' ? [...TRAILS['3'].slice(0, 3), TRAILS['3'][3].slice(0, 3)] : TRAILS['3'].slice(0, 6), b, cands[0][1]);   // (generator one stands by the third point of the 6.8 m roof)
    } else if (!this.isDone('gauntlet')) t = G.terrace;
    else if (!this.isDone('lift')) t = G.lift;
    else if (this.duel !== 'won') t = this.duel === 'fight' ? null : G.leung;
    else if (this.reel && !this.reel.got) t = { x: this.reel.x, y: this.reel.y, z: this.reel.z };
    this.goal = t;   // step 0: the screen-edge arrow and the camera pan read it (guide.js)
    const m = this.guide;
    m.visible = !!t && Math.hypot(b.x - t.x, b.z - t.z) > 2.5;
    if (t) m.position.set(t.x, t.y + 2.6 + Math.sin(g.time * 4) * 0.15, t.z);
    m.rotation.y = g.time * 2;
  }

  // THE END: total time, seals and takes across all three areas when Areas 1 and 2 are saved as
  // cleared; otherwise this area's own numbers
  finish() {
    const g = this.g;
    this.done = true;
    g.frozen = true;
    const seals = g.collected, total = g.dragons.length;
    // stage 5: the shared grade rule (missions.js), the takes are saved, and the final credits
    // (menus.js) show the campaign totals from the save (campaignTotals)
    const grade = directorGrade({ timeSec: this.elapsed, parSec: 1080, takes: g.takes, seals, totalSeals: total });
    recordDistrictClear(this.save, DISTRICT.id, { grade, timeSec: this.elapsed, nextDistrictId: null, takes: g.takes, seals });
    const camp = campaignTotals(this.save);
    g.clear = camp.allCleared
      ? { title: 'THE END', sub: 'GAME COMPLETE  ·  ALL 3 AREAS', time: camp.time, seals: camp.seals, total: 24, takes: camp.takes, grade,
        combo: this.maxCombo, areaTime: this.elapsed, areaTakes: g.takes, areaSeals: seals, credits: true,
        reelLine: 'ALL 3 FILM REELS IN THE CAN', nextLine: 'THANKS FOR PLAYING' }
      : { title: 'THE END', sub: 'GAME COMPLETE', time: this.elapsed, seals, total, takes: g.takes, grade, combo: this.maxCombo, credits: true,
        reelLine: 'FILM REEL 3 IN THE CAN', nextLine: 'THANKS FOR PLAYING' };
    g.hud.popups.length = 0;
    g.hud.toast = null;
    this.msg = null;
    g.bossBar = null;
    g.music?.play('wrap', { loop: false });
    g.audio.play('pickup');
  }

  objectiveLine() {
    const here = this.roofOf(this.g.player.b);
    if (here && this.groups[here] && !this.cleared(here)) {
      const list = this.groups[here];
      return `BEAT ${LABEL[here]} ${list.filter((t) => !this.live(t)).length}/${list.length}`;
    }
    const gens = (this.L.generators.g1.broken ? 1 : 0) + (this.L.generators.g2.broken ? 1 : 0);
    if (gens < 2) return `SMASH THE GENERATORS ${gens}/2`;
    if (!this.isDone('gauntlet')) return 'BEAT THE GAUNTLET ON THE TERRACE';
    if (!this.isDone('lift')) return 'RIDE THE CRANE LIFT';
    if (this.duel !== 'won') return this.leung && this.duel === 'fight' ? `BEAT MASTER LEUNG  ${this.leung.phaseLine}` : 'BEAT MASTER LEUNG';
    if (this.reel && !this.reel.got) return 'TAKE FILM REEL 3';
    return '';
  }
}
