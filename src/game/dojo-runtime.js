// Plan 28: the training dojo runtime (index.html?area=dojo). Two things to do:
// - PRACTICE: pick a move from the list (locked seal moves show their seal count); a dummy stands in
//   front of Kai and the keys show on screen. The dummy stands, blocks, swings every 3 s (to practise the
//   parry) or throws bottles. No health is lost and the dummy never falls for good. A counter shows hits
//   and the best combo.
// - SURVIVAL: waves one after another, never more than 3 enemies fighting at once (the rest come in as
//   others fall, through the doors, the skylight or a crate). 3 enemies in wave 1, one more each wave, 10
//   from wave 8. Waves 1-3 Red Fists and Suits; from 4 batters and throwers; from 6 acrobats and wok chefs;
//   from 8 grabbers and Bruisers. Every fifth wave is a named fight: 5 the Twins, 10 the Lion, 15 the Chef,
//   20 Leung (phases 1 and 3). 6 s of rest between waves; props and dummies come back every 5 waves; a bun
//   after every third. 5 coins a wave, 50 more at 5, 10, 15 and 20. A knockout ends the run (second wind
//   works once); the score (waves, then the best combo) is saved as dojoBest. After wave 20 the run goes
//   on with wave 20's mix, without Leung.
// The dojo never changes the story save except coins and dojoBest. ?mode=practice or ?mode=survival skip
// the dojo's own menu (tests).
import { THREE } from '../setup.js';
import { COMBAT } from '../config.js';
import { buildDojo, DOJO } from '../world/districts/dojo.js';
import { Leung, leungDef, bossBarFor, spawnTwinSuits } from './boss.js';
import { Lion } from './minibosses.js';
import { Thug } from './thug.js';
import { loadSave, writeSave, addCoins, MOVE_LADDER, hasMove } from './save.js';
import { STYLES } from '../anim/body.js';
import { Character } from '../anim/rig.js';

export function buildArea(scene, tex) { return buildDojo(scene, tex); }

export const DOJOCFG = { rest: 6, fight: 3, first: 3, cap: 10, pay: 5, bonus: 50, named: 5, refill: 5, bunEvery: 3, dummyEvery: 3, revive: 1.6 };
// the moves practice lists: the base ones, then the seal moves (their keys, or the seals they need)
export const BASE_MOVES = [
  { id: 'punch', name: 'PUNCH COMBO', keys: 'J, J, J' },
  { id: 'kick', name: 'KICK COMBO', keys: 'K, K, K' },
  { id: 'mix', name: 'MIXED COMBO', keys: 'J, K, J, K' },
  { id: 'jumpKick', name: 'JUMP KICK', keys: 'SPACE, THEN K' },
  { id: 'slide', name: 'SLIDE TRIP', keys: 'RUN, THEN SHIFT OR L' },
  { id: 'guard', name: 'GUARD AND PARRY', keys: 'Q AS HE SWINGS' },
  { id: 'prop', name: 'PROPS', keys: 'E BY ONE TO PICK UP' },
  { id: 'wallrun', name: 'WALL-RUN KICK', keys: 'BLUE WALL, K' },
];
export const DUMMY_MODES = ['STAND', 'BLOCK', 'SWING', 'BOTTLES'];

const RED = 'thugRed', SUIT = 'thugSuit';
// the styles a wave may use (a kind that isn't built falls back to Red Fists and Suits)
export function wavePool(w, kinds = null) {
  const has = (s) => !kinds || kinds.includes(s);
  const pool = [RED, SUIT];
  if (w >= 4) pool.push(...['thugBatter', 'thugThrower'].filter(has));
  if (w >= 6) pool.push(...['thugAcrobat', 'thugChef'].filter(has));
  if (w >= 8) pool.push(...['thugGrabber', 'thugBruiser'].filter(has));
  return pool;
}
export function waveSize(w) { return Math.min(DOJOCFG.cap, DOJOCFG.first + w - 1); }
export function namedFight(w) { return w > 20 ? null : ({ 5: 'twins', 10: 'lion', 15: 'chef', 20: 'leung' })[w] || null; }
// a wave's styles: the newest pair first (so each step up is seen at once), then round the pool; throwers at most 2
export function waveMix(w, kinds = null) {
  const n = waveSize(Math.min(w, 20)), pool = wavePool(Math.min(w, 20), kinds);
  const newest = pool.slice(-2), out = [];
  for (const s of newest) if (out.length < n) out.push(s);
  let i = 0;
  while (out.length < n) { const s = pool[i++ % pool.length]; if (s === 'thugThrower' && out.filter((x) => x === s).length >= 2) continue; out.push(s); }
  return out;
}

// the practice dummy: a padded stunt man who stands his ground and never falls for good
class Dummy extends Thug {
  constructor(game, char, def) {
    super(game, char, def);
    this.isDummy = true;
    this.mode = 'STAND';
    this.every = 0;
    this.home = { x: def.x, z: def.z };
    this.hitsTaken = 0;
  }
  takeHit(attacker, o) {
    const r = super.takeHit(attacker, o);
    if (r === true) this.hitsTaken++;
    return r;
  }
  update(dt, player) {
    const g = this.g, b = this.b, pb = player.b;
    this.blockChance = this.mode === 'BLOCK' ? 1 : 0;
    if (this.mode === 'BLOCK') this.recentT = 0;
    if (['patrol', 'approach', 'circle'].includes(this.state)) {
      // hold the mark, face Kai; the mode's timer
      b.x += (this.home.x - b.x) * Math.min(1, dt * 4); b.z += (this.home.z - b.z) * Math.min(1, dt * 4); b.vx = b.vz = 0;
      const want = Math.atan2(pb.x - b.x, pb.z - b.z);
      let d = want - this.yaw; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
      this.yaw += Math.max(-6 * dt, Math.min(6 * dt, d));
      this.state = 'circle';
      this.c.play(this.mode === 'BLOCK' ? 'guard' : 'idle', { fade: 0.2, restart: false });
      this.every += dt;
      const near = Math.hypot(pb.x - b.x, pb.z - b.z);
      if (this.mode === 'SWING' && this.every >= DOJOCFG.dummyEvery && near < 2.6 && this.c.moves.thugPunch) {
        this.every = 0; g.token = this; this.setState('attack'); this.struck = false; this.c.setProcedural(null, 0, 0.08); this.c.play('thugPunch', { fade: 0.08 });
      }
      if (this.mode === 'BOTTLES' && this.every >= DOJOCFG.dummyEvery && g.projectiles) {
        this.every = 0; g.projectiles.throwBottle(this, new THREE.Vector3(b.x, b.y + 1.6, b.z), new THREE.Vector3(pb.x, pb.y, pb.z));
      }
      this.c.root.position.set(b.x, b.y, b.z); this.c.root.rotation.y = this.yaw;
      return;
    }
    super.update(dt, player);
  }
}

export class AreaRuntime {
  constructor(game, level, scene) {
    this.g = game;
    this.L = level;
    this.scene = scene;
    this.msg = null;
    this.isDojo = true;
    this.mode = null;            // 'practice' | 'survival' | null (the dojo menu)
    this.dummy = null;
    this.move = null;
    this.hits = 0; this.bestCombo = 0;
    this.run = null;             // survival: { wave, state, t, queue, live, cleared, coins, best }
    this.props = [];
    this.dummies = [];
    game.respawnPoint = () => ({ x: DOJO.spawn.x, y: 0, z: DOJO.spawn.z });
    game.onPlayerDown = () => this.knockedOut();
    const q = new URLSearchParams(location.search);
    this.startMode = q.get('mode');
  }

  say(text, t = 3) { this.msg = { text, t }; }
  slowmoOK(t) {   // plan 05 in the dojo: only the last enemy of every fifth wave
    const r = this.run;
    return this.mode === 'survival' && r && r.wave % 5 === 0 && r.queue.length === 0 && this.liveFoes().filter((x) => x !== t).length === 0;
  }

  // the crew member with a clipboard in the north-east corner
  makeCrew() {
    const g = this.g; if (!g.lib || !g.restJoints || this.crew) return;
    const ch = new Character(g.lib, g.moves, g.restJoints, 'crew');
    ch.root.position.set(9.0, 0, -12.9); ch.root.rotation.y = -2.6; ch.play('idle', { fade: 0 });
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.34, 0.03), new THREE.MeshBasicMaterial({ color: 0xc8a060 }));
    board.position.set(0.2, 1.05, 0.25); board.rotation.x = -0.5; ch.root.add(board);
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 0.01), new THREE.MeshBasicMaterial({ color: 0xf4f4ec }));
    paper.position.set(0, 0, 0.02); board.add(paper);
    this.scene.add(ch.root);
    this.crew = ch;
  }

  start() {
    const g = this.g;
    g.music?.play('backstreets');
    this.makeCrew();
    this.placeProps();
    this.placeDummies();
    if (this.startMode === 'practice') this.startPractice(BASE_MOVES[0]);
    else if (this.startMode === 'survival') this.startSurvival();
    else if (g.menus) { g.paused = true; g.menus.open('dojo'); }   // (the hall waits behind the menu)
  }

  // ---------- the hall's pieces ----------
  placeProps() {
    const P = this.g.props; if (!P) return;
    for (const it of this.props) if (it.state === 'floor') { it.mesh.parent?.remove(it.mesh); it.state = 'broken'; }
    this.props = DOJO.rack.map(([type, e, n]) => P.spawn(type, e, 0, -n, { yaw: Math.PI / 2 }));
  }
  placeDummies() {
    const B = this.g.breakables; if (!B || !B.addRuntime) return;
    for (const d of this.dummies) if (!d.broken && d.collider) { d.collider.active = false; if (d.mesh) d.mesh.visible = false; d.broken = true; }
    this.dummies = DOJO.dummies.map(([e, n]) => B.addRuntime('dummy', e, 0, -n, { noCount: true, drop: 'none' }));
  }
  clearFoes() {
    for (const t of this.g.thugs) if (!t.isDummy) { t.alive = false; t.state = 'gone'; t.c.root.visible = false; }
    if (this.g.token && !this.g.token.isDummy) this.g.token = null;
    this.g.bossBar = null;
  }
  liveFoes() { return this.g.thugs.filter((t) => !t.isDummy && t.alive && t.state !== 'ko' && t.state !== 'gone'); }

  // ---------- practice ----------
  movesList() {
    return [...BASE_MOVES.map((m) => ({ ...m, open: true })), ...MOVE_LADDER.filter((m) => m.id !== 'gold' && m.id !== 'secondWind').map((m) => ({ ...m, open: hasMove(m.id) }))];
  }
  startPractice(move) {
    const g = this.g, p = g.player;
    this.clearFoes();
    this.run = null;
    this.mode = 'practice';
    if (g.music && g.music.track !== 'backstreets') g.music.play('backstreets');
    this.move = move || BASE_MOVES[0];
    this.hits = 0; this.bestCombo = 0;
    const [ke, kn] = DOJO.practice.kai, [de, dn] = DOJO.practice.dummy;
    Object.assign(p.b, { x: ke, y: 0, z: -kn, vx: 0, vy: 0, vz: 0 }); p.setState('ground'); p.yaw = Math.PI; p.hp = COMBAT.playerHp;
    if (!this.dummy) {
      this.dummy = g.spawnThug({ style: 'stuntDummy', name: 'DUMMY', x: de, y: 0, z: -dn, patrol: [de - 0.1, de + 0.1], axis: 'x', group: 'dummy', hp: 40, noCoins: true }, Dummy);
      this.dummy.cool = 1e9;
    }
    this.reviveDummy();
    this.setDummyMode(this.dummyMode || 'STAND');
    g.cam.snap(p.b.x, p.b.y, p.b.z);
    this.say(`${this.move.name}: ${this.move.keys}`, 3);
  }
  setDummyMode(m) { this.dummyMode = m; if (this.dummy) { this.dummy.mode = m; this.dummy.every = 0; } }
  reviveDummy() {
    const d = this.dummy; if (!d) return;
    const [de, dn] = DOJO.practice.dummy;
    Object.assign(d.b, { x: de, y: 0, z: -dn, vx: 0, vy: 0, vz: 0 });
    d.hp = d.maxHp; d.alive = true; d.c.root.visible = true; d.setState('circle'); d.reviveAt = null;
    d.c.setProcedural(null, 0, 0.01); d.c.play('idle', { fade: 0 });
  }

  // ---------- survival ----------
  startSurvival() {
    const g = this.g, p = g.player;
    if (this.dummy) { this.dummy.alive = false; this.dummy.state = 'gone'; this.dummy.c.root.visible = false; }
    this.clearFoes();
    this.mode = 'survival';
    g.music?.play('dojo-waves');   // (build step 31: survival has its own track)
    this.run = { wave: 0, state: 'rest', t: DOJOCFG.rest - 2, queue: [], cleared: 0, coins: 0, best: 0, spawned: 0, ended: false };
    g.windUsed = false;   // plan 08: second wind once per run
    Object.assign(p.b, { x: DOJO.spawn.x, y: 0, z: DOJO.spawn.z, vx: 0, vy: 0, vz: 0 }); p.setState('ground'); p.yaw = Math.PI; p.hp = COMBAT.playerHp; p.hpLag = p.hp;
    g.cam.snap(p.b.x, p.b.y, p.b.z);
    this.placeProps();
    this.say('SURVIVAL: HOW MANY WAVES?', 2.5);
  }
  nextWave() {
    const g = this.g, r = this.run;
    r.wave++;
    r.state = 'fight';
    r.spawned = 0;
    const kinds = ['thugBatter', 'thugThrower', 'thugAcrobat', 'thugChef', 'thugGrabber', 'thugBruiser'].filter((s) => s in STYLES);   // (a kind not built falls back)
    const named = namedFight(r.wave);
    r.queue = named ? [] : waveMix(r.wave, kinds).map((style, i) => ({ style, i }));
    if (r.wave > 1 && (r.wave - 1) % DOJOCFG.refill === 0) { this.placeProps(); this.placeDummies(); }
    g.hud.popup(named ? ({ twins: 'WAVE 5: THE TWINS', lion: 'WAVE 10: THE LION', chef: 'WAVE 15: THE CHEF', leung: 'WAVE 20: MASTER LEUNG' })[named] : `WAVE ${r.wave}`, '#ffd23f');
    g.audio.play('menuOk');
    if (named) this.startNamed(named);
  }
  // one enemy from the queue, with an entrance: doors, a drop through the skylight, or a crate (throwers drop onto a perch)
  spawnNext() {
    const g = this.g, r = this.run, q = r.queue.shift();
    const k = r.spawned++;
    let def;
    if (q.style === 'thugThrower') {
      const p = DOJO.perches[k % 2], e = (p.e[0] + p.e[1]) / 2, n = (p.n[0] + p.n[1]) / 2 + 0.2;
      def = { style: q.style, x: e, y: p.h, z: -n, patrol: [e - 0.8, e + 0.8], axis: 'x', perch: { y: p.h }, entrance: { kind: 'drop', x: e, y: p.h, n, near: 30, nearUp: 6, spare: { e: e + (k % 2 ? -0.8 : 0.8), n } } };
    } else {
      const way = k % 3, D = DOJO;
      if (way === 0) { const d = D.doors[k % 2]; const [oe, on] = d.out; def = { x: oe, y: 0, z: -on, entrance: { kind: 'door', x: d.e, y: 0, n: d.n, yaw: d.yaw, near: 30, spare: { e: oe, n: on - 1.5 } } }; }
      else if (way === 1) { const [de, dn] = D.drops[k % D.drops.length]; def = { x: de, y: 0, z: -dn, entrance: { kind: 'drop', x: de, y: 0, n: dn, near: 30, spare: { e: -de || 1.5, n: dn } } }; }
      else { const [ce, cn] = D.crates[k % 2]; def = { x: ce + (ce < 0 ? 1.2 : -1.2), y: 0, z: -cn, entrance: { kind: 'crate', x: ce + (ce < 0 ? 1.2 : -1.2), y: 0, n: cn, cx: ce, cn, near: 30, spare: { e: ce + (ce < 0 ? 2 : -2), n: cn + 1 } } }; }
      def = { style: q.style, patrol: [def.x - 1, def.x + 1], axis: 'x', ...def };
    }
    def.group = `wave${r.wave}`;
    def.dojo = true;
    def.noCoins = true;   // (the dojo pays per wave)
    const t = g.spawnThug(def);
    t.dojoWave = r.wave;
    return t;
  }
  startNamed(kind) {
    const g = this.g, C = this.L.court;
    if (kind === 'twins') { this.named = spawnTwinSuits(g, [{ x: -3, y: 0, z: -10 }, { x: 3, y: 0, z: -10 }], { group: 'wave5', noCoins: true }); return; }
    if (kind === 'lion') {
      // the Lion's own fight: its four fireworks crates come with it (they go when it's beaten)
      const spots = [[-5, 4], [5, 4], [-5, 10], [5, 10]];
      const crates = spots.map(([e, n]) => g.hazards?.place('fireworks', e, n, 0)?.crate || null);
      this.lionCrates = crates;
      const lion = g.spawnThug({ style: 'thugRed', x: 0, y: 0, z: -8, patrol: [-0.5, 0.5], axis: 'x', group: 'wave10', court: C, crates, noCoins: true }, Lion);
      lion.onDown = () => { lion.dead = true; g.bossBar = null; lion.alive = false; lion.state = 'ko'; };
      g.bossBar = () => (lion && !lion.dead ? bossBarFor([lion], 'THE LION') : null);
      this.named = [lion];
      return;
    }
    if (kind === 'chef') {
      // the Chef: a wok chef with the Head Chef's health (the kitchen's counter and steam stay in Area 2)
      const chef = g.spawnThug({ style: 'thugChef', name: 'THE CHEF', x: 0, y: 0, z: -9, patrol: [-1, 1], axis: 'x', group: 'wave15', hp: 12, boss: true, noCoins: true });
      g.bossBar = () => (chef && chef.alive && chef.state !== 'ko' ? bossBarFor([chef], 'THE CHEF') : null);
      this.named = [chef];
      return;
    }
    if (kind === 'leung') {
      const def = leungDef({ x: 0, y: 0, z: -9, court: C, helpers: [] });
      def.skipPhase2 = true;
      def.group = 'wave20';
      def.noCoins = true;
      const boss = g.spawnThug(def, Leung);
      g.bossBar = () => (boss && boss.state !== 'ko' ? bossBarFor([boss], 'MASTER LEUNG') : null);
      this.named = [boss];
    }
  }
  waveDone() {
    const g = this.g, r = this.run;
    r.cleared = r.wave;
    const pay = DOJOCFG.pay + (r.wave % 5 === 0 && r.wave <= 20 ? DOJOCFG.bonus : 0);
    addCoins(pay); r.coins += pay;
    g.hud.coinFlash(loadSave().coins);
    if (this.lionCrates) { for (const c of this.lionCrates) if (c && !c.broken && c.collider) { c.collider.active = false; if (c.mesh) c.mesh.visible = false; c.broken = true; } this.lionCrates = null; }
    this.named = null;
    g.bossBar = null;
    if (r.wave % DOJOCFG.bunEvery === 0 && g.breakables?.addItem) g.breakables.addItem('bun', 0, 0.2, -6);
    g.hud.popup(`WAVE ${r.wave} CLEARED  +${pay}`, '#6ef0a4');
    r.state = 'rest'; r.t = 0;
  }
  // a knockout: practice can't have one (health refills); in survival the run ends and the score is saved
  knockedOut() {
    const g = this.g, p = g.player;
    if (this.mode === 'survival' && this.run && !this.run.ended) { this.endRun('KO'); return; }
    p.hp = COMBAT.playerHp; p.hpLag = p.hp; g.token = null;
    p.respawn('BACK TO ONE');
    g.cam.snap(p.b.x, p.b.y, p.b.z);
  }
  endRun(why = 'KO') {
    const g = this.g, r = this.run, p = g.player;
    if (!r || r.ended) return;
    r.ended = true; r.why = why;
    const s = loadSave(), old = s.dojoBest || {};
    const better = (r.cleared > (old.waves || 0)) || (r.cleared === (old.waves || 0) && r.best > (old.combo || 0));
    if (better) { s.dojoBest = { waves: r.cleared, combo: r.best }; writeSave(s); }
    r.newBest = better;
    this.clearFoes();
    p.hp = COMBAT.playerHp; p.hpLag = p.hp;
    if (p.state === 'ko' || p.state === 'down') p.respawn('');
    if (g.menus) { g.paused = true; g.menus.dojoResult = { waves: r.cleared, combo: r.best, coins: r.coins, best: loadSave().dojoBest || {}, newBest: better, why }; g.menus.open('dojoResult'); }
  }

  // ---------- each step ----------
  update(dt) {
    const g = this.g, p = g.player;
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    if (this.crew) this.crew.update(dt);
    if (this.mode === 'practice') {
      p.hp = COMBAT.playerHp; p.hpLag = p.hp;   // no health is lost in practice
      const d = this.dummy;
      if (d) {
        this.hits = d.hitsTaken;
        if ((d.state === 'ko' || !d.alive) && d.reviveAt == null) d.reviveAt = g.time + DOJOCFG.revive;
        if (d.reviveAt != null && g.time >= d.reviveAt) this.reviveDummy();
      }
      this.bestCombo = Math.max(this.bestCombo, g.combo.n);
      return;
    }
    const r = this.run;
    if (this.mode !== 'survival' || !r || r.ended) return;
    r.best = Math.max(r.best, g.combo.n);
    if (r.state === 'rest') {
      r.t += dt;
      if (r.t >= DOJOCFG.rest) this.nextWave();
      return;
    }
    // never more than 3 fighting: the rest wait their turn and come in as others fall
    const live = this.liveFoes();
    while (r.queue.length && live.length < DOJOCFG.fight) live.push(this.spawnNext());
    if (!r.queue.length && !live.length && (!this.named || this.named.every((t) => !t.alive || t.state === 'ko' || t.dead))) this.waveDone();
  }
  onKO() {}
  onSeal() {}
  objectiveLine() {
    if (this.mode === 'practice') return `${this.move ? this.move.name : ''}  ${this.move ? this.move.keys : ''}   HITS ${this.hits}  BEST ${this.bestCombo}`;
    const r = this.run;
    if (this.mode === 'survival' && r) {
      if (r.ended) return `WAVES ${r.cleared}`;
      if (r.state === 'rest') return r.wave ? `WAVE ${r.wave} CLEARED  NEXT IN ${Math.max(1, Math.ceil(DOJOCFG.rest - r.t))}` : `GET READY  ${Math.max(1, Math.ceil(DOJOCFG.rest - r.t))}`;
      return `WAVE ${r.wave}  LEFT ${r.queue.length + this.liveFoes().length}`;
    }
    return 'THE DOJO';
  }
}
void THREE;
