// Kai: movement with weight, stunts, and mocap-timed attacks.
import { THREE } from '../setup.js';
import { MOVE, COMBAT, WALLRUN, SWING, ZIP, BOUNCE, SEALMOVES, JUGGLE, AIRMOVES } from '../config.js';
import { hasMove, impactScale } from './save.js';
import { moveBody, groundBelow, spaceClear } from './physics.js';
import { ladderClimb } from '../anim/pose.js';
import { moveRateToFit } from '../anim/rig.js';

const clamp = THREE.MathUtils.clamp;
const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
const _p = new THREE.Vector3();
// stage 2 combat numbers (plan 04 section 2)
const GUARD = { cut: 0.7, parryWindow: 0.18, stagger: 1.1, parryStop: 0.09 };
const PARRY_STATES = ['ground', 'guard', 'land'];
// least slide speed while there is no headroom (a low duct or gap): Kai crawls on instead of stopping under it
const SLIDE_CRAWL = 1.8;

const _hl = new THREE.Vector3(), _hr = new THREE.Vector3();   // (15 Dec) the swing clip's hands
// (18 Dec) Kai's combo moves: jab1 to jab3 (J), leg1 to leg3 (K), swing1 to swing3 (J with something in his hand)
const isPunch = (m) => m === 'punch' || m === 'punch2' || /^(jab|swing)\d$/.test(m);
const isKick = (m) => m === 'kick' || /^leg\d$/.test(m);
export class Player {
  constructor(game, char, spawn) {
    this.g = game;
    this.c = char;
    this.b = { x: spawn.x, y: spawn.y, z: spawn.z, vx: 0, vy: 0, vz: 0, r: MOVE.radius, h: MOVE.height, grounded: true };
    this.yaw = spawn.yaw;
    this.state = 'ground';
    this.t = 0;
    this.hp = COMBAT.playerHp;
    this.hpLag = this.hp;
    this.invuln = 0;
    this.coyote = 0;
    this.jumpBuf = 0;
    this.jumpCut = false;
    this.peakFall = 0;
    this.lastWall = null;
    this.lastSafe = { x: spawn.x, y: spawn.y, z: spawn.z };
    this.safeTimer = 0;
    this.queued = null;
    this.chain = 0;
    this.presses = []; this.resetCombo();   // (18 Dec) the three-stage combo
    this.hitSet = new Set();
    this.airAttackUsed = false;
    this.turnVel = 0;
    this.lean = 0;
    this.spawn = spawn;
    this.guardPressAt = -9;
    this.prop = null;
    this.runFast = 0;
  }

  setState(s) { if (this.state === 'swing' && s !== 'swing') this.leaveSwing(); if (this.state === 'zip' && s !== 'zip') this.leaveZip(); this.state = s; this.t = 0; }

  wish() {
    const I = this.g.input;
    const cy = this.g.cam.yaw;
    const fx = -Math.sin(cy), fz = -Math.cos(cy), rx = Math.cos(cy), rz = -Math.sin(cy);
    let x = rx * I.x + fx * I.y, z = rz * I.x + fz * I.y;
    const l = Math.hypot(x, z);
    if (l > 1) { x /= l; z /= l; }
    return { x, z, mag: Math.min(1, l) };
  }

  respawn(msg = 'TAKE 2!') {
    if (this.g.entrances) this.g.entrances.restart();   // plan 10: entrances still under way start over
    // an area can send Kai back to its last checkpoint instead of the last safe spot
    const s = (this.g.respawnPoint && this.g.respawnPoint()) || this.lastSafe;
    Object.assign(this.b, { x: s.x, y: s.y + 0.05, z: s.z, vx: 0, vy: 0, vz: 0, h: MOVE.height });
    this.setState('ground');
    this.c.setProcedural(null, 0, 0.05);
    this.c.play('loco', { fade: 0 });
    this.g.takes++;
    this.g.hud.popup(msg, '#f5a623');
    this.g.audio.play('fall');
    this.invuln = 1.2;
    if (this.g.onRespawn) this.g.onRespawn();
  }

  // Returns true (hurt), false (missed), 'parry' (timed guard deflected it) or 'guard' (blocked, 70% less).
  // plan 25: the thermos's health above the bar takes a hit first; returns what's left for the bar
  soak(d) { if (!(this.extra > 0)) return d; const a = Math.min(this.extra, d); this.extra -= a; return d - a; }
  takeHit(fromX, fromZ, dmg, heavy = false, src = null) {
    if (this.g.weather && this.g.weather.safe) return false;   // plan 24: after the final blow nothing can hurt Kai
    if (this.g.slowmo && this.g.slowmo.active) return false;   // plan 05: not during the slow-motion finish
    if (this.invuln > 0 || ['climbUp', 'ladderTop', 'hang', 'vault', 'moment'].includes(this.state)) return false;
    const toward = Math.atan2(fromX - this.b.x, fromZ - this.b.z);
    const facing = Math.abs(angDiff(this.yaw, toward)) < 1.9;
    if (src && src.stagger && PARRY_STATES.includes(this.state) && facing && this.g.time - this.guardPressAt <= GUARD.parryWindow) return this.parry(src, toward);
    if (this.state === 'guard' && facing && this.prop && this.prop.K?.wokGuard && this.g.props && this.g.props.wokBlock(this)) {
      // plan 06: the wok stops a guarded hit completely (it wears 1 instead)
      this.invuln = 0.3; this.c.flash = 0.04;
      this.b.vx = -Math.sin(toward) * 1.2; this.b.vz = -Math.cos(toward) * 1.2;
      return 'guard';
    }
    if (this.state === 'guard' && facing) {
      const cut = this.soak(Math.max(1, Math.round(dmg * (1 - GUARD.cut))));
      if (this.hp - cut > 0) {
        this.hp -= cut;
        this.b.vx = -Math.sin(toward) * 1.6; this.b.vz = -Math.cos(toward) * 1.6;
        this.yaw = toward;
        this.invuln = 0.3;
        this.c.play(this.c.moves.blockRaise ? 'blockRaise' : 'guard', { fade: 0.03 });
        this.c.flash = 0.04;
        this.t = 0;
        this.g.audio.play('block');
        this.c.boneWorld('Spine2', _p);
        this.g.fx.spark(_p.x + Math.sin(toward) * 0.35, _p.y, _p.z + Math.cos(toward) * 0.35, 5);
        this.g.hitStop = Math.max(this.g.hitStop, 0.04);
        return 'guard';
      }
    }
    this.hp = Math.max(0, this.hp - this.soak(dmg));
    if (heavy && this.prop && this.g.props) this.g.props.drop(this);   // plan 06: a heavy hit knocks the prop out of his hand
    let dx = this.b.x - fromX, dz = this.b.z - fromZ;
    const l = Math.hypot(dx, dz) || 1;
    dx /= l; dz /= l;
    this.b.vx = dx * (heavy ? 5.5 : 3.6);
    this.b.vz = dz * (heavy ? 5.5 : 3.6);
    this.yaw = Math.atan2(-dx, -dz);
    this.invuln = COMBAT.invuln;
    this.c.setProcedural(null, 0, 0.05);
    this.c.play(heavy ? 'hitHeavy' : 'hitLight', { fade: 0.04 });
    this.c.flash = 0.08;
    this.hurtFlash = 0.2 * (impactScale() > 0 ? 1 : 0);   // plan 04: the red edge
    if (this.g.jobs) this.g.jobs.onKaiHit();   // plan 27: a hit makes him drop what he carries
    this.setState('hit');
    this.g.combo.reset();
    // plan 08: second wind (20 seals): once per area a knockout becomes a stand-up with 30% health (not in the chase)
    if (this.hp <= 0 && !this.g.windUsed && !this.g.noSecondWind && hasMove('secondWind')) {
      this.g.windUsed = true;
      this.hp = Math.round(COMBAT.playerHp * SEALMOVES.windHp);
      this.invuln = Math.max(this.invuln, 1.0);
      this.g.hud.popup('SECOND WIND!', '#7ff4ff');
      this.g.audio.play('parry');
      return true;
    }
    if (this.hp <= 0 && this.g.onPlayerDown) { this.g.onPlayerDown(); return true; }
    if (this.hp <= 0) {
      this.hp = COMBAT.playerHp;
      this.g.hud.popup('CUT! BACK TO ONE', '#ff5a3a');
      this.g.takes++;
    }
    return true;
  }

  // Timed guard: no damage, the attacker staggers open (double damage on the next hit).
  parry(src, toward) {
    const g = this.g;
    this.yaw = toward;
    this.b.vx = this.b.vz = 0;
    this.setState('guard');
    this.c.setProcedural(null, 0, 0.05);
    this.c.play(this.c.moves.blockRaise ? 'blockRaise' : 'guard', { fade: 0.03 });
    this.invuln = 0.35;
    src.stagger(GUARD.stagger);
    g.hitStop = Math.max(g.hitStop, GUARD.parryStop);
    g.cam.shake = Math.max(g.cam.shake, 0.16);
    this.c.boneWorld('Spine2', _p);
    g.fx.parry(_p.x + Math.sin(toward) * 0.45, _p.y + 0.1, _p.z + Math.cos(toward) * 0.45, 16);
    g.audio.play('parry');
    g.hud.popup('STUNT PARRY!', '#7ff4ff');
    g.combo.add();
    g.enemyFocus = src; g.enemyFocusT = 3;
    if (g.onParry) g.onParry(src);
    g.lastParry = { t: src, at: g.time };   // plan 08: J now may be the counter throw
    if (g.banter) g.banter.say(src, 'blocked');   // plan 11: "HOW?!"
    return 'parry';
  }

  // combat pillar: the enemy now swinging at Kai within 3.2 m (the one holding the attack turn: his wind-up, swing or recovery), if any
  swinger() {
    const t = this.g.token;
    if (!t || !t.alive || t.down || !t.b || Math.hypot(t.b.x - this.b.x, t.b.z - this.b.z) > 3.2) return null;
    return t;
  }

  startGuard() {
    this.setState('guard');
    this.c.setProcedural(null, 0, 0.05);
    // turn to face the nearest thug at once, so a press can parry from any side
    // (combat pillar: the one who is swinging comes first, so a guard raised late still faces the punch)
    const t = this.swinger() || this.g.nearestThug(this.b.x, this.b.z, 3.2, this.yaw, Math.PI);
    if (t) this.yaw = Math.atan2(t.b.x - this.b.x, t.b.z - this.b.z);
    if (this.c.moves.blockRaise) this.c.play('blockRaise', { fade: 0.05 });
    else this.c.play('guard', { fade: 0.08 });
  }

  startRoll() {
    if (this.g.jobs) this.g.jobs.onKaiMove('roll');
    const b = this.b, m = this.c.moves.roll;
    this.setState('roll');
    this.yaw = Math.atan2(b.vx, b.vz);
    this.rollSpeed = clamp(Math.hypot(b.vx, b.vz), 3.2, 5.0);
    this.rollTime = (m.clip.duration - m.from) / m.rate;
    this.c.play('roll', { fade: 0.05, from: m.from });
    this.g.fx.dust(b.x, b.y + 0.05, b.z, 8);
    this.g.hud.popup('ROLL!', '#ffd23f');
  }

  // Vault One Hand: running into a low obstacle marked for it (collider tag 'vault', 0.8 - 1.2 m).
  tryVault(w) {
    const b = this.b, wl = b.wall;
    if (!wl || wl.col.tag !== 'vault' || this.runFast < 0.2) return false;
    if (w.x * -wl.nx + w.z * -wl.nz < 0.7 || Math.abs(wl.nx) + Math.abs(wl.nz) < 0.99) return false;
    const c = wl.col, top = c.maxY, rel = top - b.y;
    if (rel < 0.75 || rel > 1.25) return false;
    const dx = -wl.nx, dz = -wl.nz;
    const depth = Math.abs(dx) > 0.5 ? c.maxX - c.minX : c.maxZ - c.minZ;
    if (depth > 1.4) return false;
    const far = Math.abs(dx) > 0.5 ? (dx > 0 ? c.maxX : c.minX) : (dz > 0 ? c.maxZ : c.minZ);
    const lx = Math.abs(dx) > 0.5 ? far + dx * (b.r + 0.3) : b.x;
    const lz = Math.abs(dx) > 0.5 ? b.z : far + dz * (b.r + 0.3);
    const cols = this.g.level.colliders;
    const landY = groundBelow(lx, top - 0.25, lz, cols, 0.2);
    if (landY < b.y - 1.6 || landY > top - 0.3) return false;
    const mx = (b.x + lx) / 2, mz = (b.z + lz) / 2;
    if (!spaceClear(mx, top + 0.02, top + 1.2, mz, 0.25, cols, c)) return false;
    if (!spaceClear(lx, landY + 0.1, landY + MOVE.height, lz, b.r * 0.9, cols)) return false;
    this.vault = { x0: b.x, y0: b.y, z0: b.z, x1: lx, y1: landY, z1: lz, top, dx, dz, T: 0.62 };
    this.yaw = Math.atan2(dx, dz);
    this.setState('vault');
    const m = this.c.moves.vault;
    if (m) this.c.play('vault', { fade: 0.05, from: m.from, rate: m.span / this.vault.T });
    else this.c.play('jumpAir', { fade: 0.05 });
    this.g.audio.play('jump');
    this.g.fx.dust(b.x, b.y + 0.05, b.z, 4);
    return true;
  }

  // ---------- starts ----------
  startSquat() {
    this.setState('squat');
    const m = this.c.moves.jumpSquat;
    if (m) this.c.play('jumpSquat', { fade: 0.05, rate: moveRateToFit(m.clip.duration, MOVE.jumpSquat) });
    this.jumpBuf = 0;
  }
  launch(vy, anim = 'jumpAir') {
    const b = this.b;
    this.jumpAt = this.g.time;
    b.vy = vy;
    b.grounded = false;
    this.coyote = 0;
    this.jumpCut = false;
    this.peakFall = 0;
    this.setState('air');
    this.airAnim = anim;
    const up = vy / MOVE.gravityUp;
    const h = (vy * vy) / (2 * MOVE.gravityUp);
    const air = up + Math.sqrt((2 * h) / MOVE.gravityDown);
    const m = this.c.moves[anim];
    if (m) this.c.play(anim, { fade: 0.06, rate: moveRateToFit(m.clip.duration, air) });
    this.g.audio.play('jump');
    this.g.fx.dust(b.x, b.y + 0.05, b.z, 5);
  }
  // (18 Dec, the user: "One press J shows stage one punch. Two press on J, will show stage two and same on kick ... Players
  // could easily combine both") J or K from a free state: goes on with the combo if it's only just over, else starts one
  pressAttack(btn) {
    this.presses = [];
    if (!(this.comboAt != null && this.g.time - this.comboAt < COMBAT.comboKeep)) this.resetCombo();
    this.comboNext(btn);
  }
  resetCombo() { this.stageJ = this.stageK = 0; this.chain = 0; this.comboAt = null; }
  // the next stage of that button: its own count of three, whatever came between (J, K, J, K, J, K is all six)
  comboNext(btn) {
    if ((btn === 'punch' ? this.stageJ : this.stageK) >= 3) this.resetCombo();
    const n = btn === 'punch' ? ++this.stageJ : ++this.stageK;
    this.startAttack(btn, n);
    this.chain++;
  }
  startAttack(name, stage = 1) {
    if (name === 'kick') this.kUsed = true;
    this.atkBuf = null;   // combat pillar: the buffered press is used (or overtaken)
    if (name === 'punch' && this.chain === 0 && this.tryCounterThrow()) return;   // plan 08
    if (this.chain === 0) this.chainLanded = 0;                                     // plan 07: punches landed in this chain
    if (name === 'kick') this.kickHold = stage === 1 ? 0 : -99;                                         // plan 08: the spin kick's hold
    // a missing clip falls back to the next strike (kick -> cross -> jab); with none, nothing happens
    const own = name === 'kick' ? `leg${stage}` : name === 'punch' ? (this.prop && this.c.moves.swing1 ? `swing${stage}` : `jab${stage}`) : null;
    if (stage > 1 && !this.c.moves[own] && name === 'punch' && stage === 2) name = 'punch2';
    name = [own, name, ...(name === 'riseKick' ? ['kick'] : []), ...(name === 'kick' || name === 'riseKick' ? ['punch2', 'punch'] : name === 'punch2' ? ['punch'] : [])].find((n) => n && this.c.moves[n]);
    if (!name) return;
    this.lastBlow = -1;
    this.setState('attack');
    this.move = name;
    this.hitSet.clear();
    // assist: turn to a thug in front, else to the stick
    const w = this.wish();
    const m = this.c.moves[name];
    const kickLike = isKick(name) || name === 'riseKick';
    const ideal = kickLike ? 1.05 : this.prop ? 1.45 : 0.9;
    const target = this.g.nearestThug(this.b.x, this.b.z, 2.9, this.yaw, 1.5);
    let step = kickLike ? 2.0 : 1.4;
    if (target) {
      const dx = target.b.x - this.b.x, dz = target.b.z - this.b.z;
      this.yaw = Math.atan2(dx, dz);
      // lunge so the fist or foot arrives at the right distance on the strike frame
      const startup = Math.max(0.12, (m.strikes[0]?.t ?? 0.2) / m.rate);
      step = THREE.MathUtils.clamp((Math.hypot(dx, dz) - ideal) / startup, 0, 6.5);
    } else if (w.mag > 0.3) this.yaw = Math.atan2(w.x, w.z);
    this.lunge = step;
    this.b.vx = Math.sin(this.yaw) * step;
    this.b.vz = Math.cos(this.yaw) * step;
    // plan 06: a light prop swings faster (the wok, the tray), a long one a little slower
    this.c.play(name, this.prop && !kickLike ? { fade: 0.07, rate: (m.rate || 1) * (this.prop.K?.rate || 1) } : { fade: 0.07 });
    this.g.audio.play('swing');
    // plan 07: the rising kick's stand-in hops 0.4 m with the kick (its own clip would carry it)
    if (name === 'riseKick') { this.riseHitAt = null; if (!this.c.moves.riseKick?.own) this.b.vy = Math.sqrt(2 * MOVE.gravityDown * JUGGLE.hop); }
  }
  // (18 Dec) through a flurry he steps after the thug he's hitting, so the last blows reach too
  flurryStep(dt, m) {
    if (this.c.time > m.strikes[m.strikes.length - 1].t) return;
    const b = this.b, t = this.g.nearestThug(b.x, b.z, 1.9, this.yaw, 1.0); if (!t) return;
    const dx = t.b.x - b.x, dz = t.b.z - b.z, d = Math.hypot(dx, dz), v = THREE.MathUtils.clamp((d - 0.85) * 8, 0, 3.5);
    this.yaw = Math.atan2(dx, dz); b.vx = (dx / d) * v; b.vz = (dz / d) * v;
  }
  // plan 07: a launched thug within reach of an air punch (not one already spiked)
  juggleTarget() {
    const b = this.b;
    let best = null, bd = Infinity;
    for (const t of this.g.thugs) {
      if (!t.alive || t.state !== 'launched' || t.spiked || t.juggleEnded) continue;
      const d = Math.hypot(t.b.x - b.x, t.b.z - b.z);
      if (d < JUGGLE.reach && Math.abs(t.b.y - b.y) < JUGGLE.reachUp && d < bd) { best = t; bd = d; }
    }
    return best;
  }
  // plan 07: air punches on a launched thug: 1 each with a small lift for both; the third is the spike.
  // They don't use up the air attack, so K (the drop kick) can still end it.
  airPunch(t) {
    const g = this.g, b = this.b, n = (t.juggleHits || 0) + 1;
    this.yaw = Math.atan2(t.b.x - b.x, t.b.z - b.z);
    this.move = n % 2 ? 'punch' : 'punch2';
    if (this.c.moves[this.move]) this.c.play(this.move, { fade: 0.04 });
    this.hitSet.clear();
    _p.set(t.b.x, t.b.y + 1.0, t.b.z);
    const hit = g.strikeAt(_p, this, n >= 3 ? { punch: true, juggle: true, spike: true, dmg: 1, radius: 0.35 } : { punch: true, juggle: true, dmg: 1, radius: 0.35 });
    if (n >= 3) g.hitStop = Math.max(g.hitStop, COMBAT.hitStopHeavy);   // the spike: the kick's hit-stop
    b.vy = Math.max(b.vy, 0) + JUGGLE.lift;
    this.airAnim = 'punch';
    g.audio.play('swing');
    return hit;
  }
  // ---------- plan 08: moves the seals unlock ----------
  // Counter throw (16 seals): right after a perfect parry, J throws the staggered enemy 4 m the way Kai faces.
  // Not the Iron Vest, the grabber or a boss (the parry's stagger and K's double hit still work on them).
  tryCounterThrow() {
    const g = this.g, lp = g.lastParry;
    if (!lp || this.prop || !hasMove('counter')) return false;
    const t = lp.t;
    if (!t || !t.alive || t.state !== 'stagger' || !t.vulnerable || t.boss || t.armor || t.noThrow || !t.thrown) return false;
    const dx = t.b.x - this.b.x, dz = t.b.z - this.b.z;
    if (Math.hypot(dx, dz) > SEALMOVES.throwReach || Math.abs(t.b.y - this.b.y) > 0.8) return false;
    g.lastParry = null;
    this.setState('cthrow');
    this.move = 'throwEnemy';
    this.yaw = Math.atan2(dx, dz);
    this.b.vx = this.b.vz = 0;
    this.c.play(this.c.moves.throwEnemy ? 'throwEnemy' : 'punch', { fade: 0.05 });
    t.thrown(this.yaw, this);
    g.audio.play('swing');
    g.hud.popup('COUNTER THROW!', '#ffd23f');
    g.combo.add();
    g.hitStop = Math.max(g.hitStop, COMBAT.hitStopHeavy);
    return true;
  }
  // Ground pound (8 seals): the slide key in the air, from 1.5 m up or more
  canPound() {
    const b = this.b;
    if (this.t < SEALMOVES.poundAfter || !hasMove('pound')) return false;
    const floor = groundBelow(b.x, b.y + 0.05, b.z, this.g.level.colliders, 0.05);
    return b.y - floor >= SEALMOVES.poundMinFall;
  }
  startPound() {
    this.setState('pound');
    this.b.vx *= 0.2; this.b.vz *= 0.2;
    this.b.vy = Math.min(this.b.vy, 0) - SEALMOVES.poundSpeed;
    this.c.play(this.c.moves.pound ? 'pound' : 'airKick', { fade: 0.05 });
    this.g.audio.play('swing');
  }
  // the landing: a 2 m ring knocks enemies down for 1 and smashes the breakables in it (never planks,
  // nor a daredevil spot's own pieces); bosses and the Iron Vest take the hit standing
  poundLand() {
    const g = this.g, b = this.b, R = SEALMOVES.poundRadius;
    let hits = 0;
    for (const t of g.thugs) {
      if (!t.alive || t.state === 'gone' || Math.abs(t.b.y - b.y) > 1.2) continue;
      if (Math.hypot(t.b.x - b.x, t.b.z - b.z) > R) continue;
      const tough = t.boss || t.armor;
      if (t.takeHit({ b: { x: b.x, z: b.z } }, tough ? { dmg: SEALMOVES.poundDamage, knock: 2 } : { heavy: true, down: true, dmg: SEALMOVES.poundDamage, knock: 4 })) hits++;
    }
    for (const s of g.level.smashables) {
      if (s.broken || s.spot || s.plank || !s.collider) continue;
      const c = s.collider, cx = Math.max(c.minX, Math.min(b.x, c.maxX)), cz = Math.max(c.minZ, Math.min(b.z, c.maxZ));
      if (Math.hypot(cx - b.x, cz - b.z) > R || c.maxY < b.y - 0.3 || c.minY > b.y + 1.5) continue;
      if (g.smash) g.smash(s, { heavy: true });
    }
    if (hits) g.combo.add();
    g.fx.dust(b.x, b.y + 0.05, b.z, 26);
    g.fx.chips(b.x, b.y + 0.1, b.z, 10);
    g.cam.shake = Math.max(g.cam.shake, 0.32);
    g.hitStop = Math.max(g.hitStop, 0.06);
    g.audio.play('landHard'); g.audio.play('crash');
    this.poundLog = { at: g.time, hits };
    this.airAttackUsed = false; this.wallRunUsed = false;
    this.hardLand = true;
    this.setState('land');
    this.c.play(this.c.moves.landHard ? 'landHard' : 'jumpLand', { fade: 0.05 });
  }
  // Spin kick (12 seals): K kept held 0.4 s after a kick: a full turn that hits everyone within 1.6 m for 2
  // (bosses 1), then a long 0.5 s recovery. Not with a pole-length prop in hand.
  canSpin() { return hasMove('spinKick') && !(this.prop && this.prop.K && (this.prop.K.reach || 0) > 1.5); }
  startSpin() {
    this.setState('spin');
    this.move = 'spinKick';
    this.hitSet.clear();
    this.spinYaw0 = this.yaw;
    this.b.vx *= 0.3; this.b.vz *= 0.3;
    this.c.play(this.c.moves.spinKick ? 'spinKick' : 'kick', { fade: 0.05 });
    this.g.audio.play('swing');
  }

  // (18 Dec, the user: "different animation when jump punch and jump kick and jump kick hold") J in the air: the flying punch
  startFlyPunch() {
    this.setState('airKick'); this.move = 'flyPunch'; this.airAttackUsed = true; this.wrKick = false; this.lastBlow = -1; this.hitSet.clear();
    const b = this.b, w = this.wish(), A = AIRMOVES;
    if (w.mag > 0.3) this.yaw = Math.atan2(w.x, w.z);
    const t = this.g.nearestThug(b.x, b.z, 3.2, this.yaw, 0.9); if (t) this.yaw = Math.atan2(t.b.x - b.x, t.b.z - b.z);
    b.vx = Math.sin(this.yaw) * A.punchSpeed; b.vz = Math.cos(this.yaw) * A.punchSpeed; b.vy = Math.max(b.vy, A.punchUp);
    // with someone in front he comes down on him, so the fist meets the head and not the air above it; the lunge fits the distance
    if (t && Math.abs(t.b.y - b.y) < 2.6) {
      const ts = 0.19, d = Math.hypot(t.b.x - b.x, t.b.z - b.z);
      b.vy = clamp((t.b.y + 0.4 - b.y) / ts + 0.5 * MOVE.gravityDown * ts, -5.5, A.punchUp);
      const v = clamp((d - 0.95) / ts, 1.5, A.punchSpeed * 1.3); b.vx = Math.sin(this.yaw) * v; b.vz = Math.cos(this.yaw) * v;
    }
    this.c.play('flyPunch', { fade: 0.06, rate: A.punchRate });
    this.g.audio.play('swing');
  }
  // K still held a moment into the jump kick: the bicycle kick, for as long as he holds it
  startBicycle() {
    this.move = 'bicycleKick'; this.bikeT = 0; this.bikeN = 0; this.lastBlow = -1; this.hitSet.clear();
    this.c.play('bicycleKick', { fade: 0.12 });
    this.g.audio.play('swing');
  }
  bicycleStep(dt) {
    const A = AIRMOVES, b = this.b, w = this.wish();
    this.bikeT += dt; b.vy += (b.vy > 0 ? MOVE.gravityUp : MOVE.gravityDown) * dt;   // (the kicks hold him up: no fall while he flies)
    if (w.mag > 0.3) this.yaw += clamp(angDiff(this.yaw, Math.atan2(w.x, w.z)), -2.2 * dt, 2.2 * dt);
    // someone in front: he flies at chest height, and no closer than his own leg
    const t = this.g.nearestThug(b.x, b.z, 3.0, this.yaw, 1.0), near = t && Math.abs(t.b.y - b.y) < 2.6 ? t : null;
    let v = A.bikeSpeed, want = this.bikeT < A.bikeLiftT ? A.bikeLift : -A.bikeSink;   // (a small lift first, so a late press near the floor still flies)
    if (near) { const d = Math.hypot(near.b.x - b.x, near.b.z - b.z); this.yaw += clamp(angDiff(this.yaw, Math.atan2(near.b.x - b.x, near.b.z - b.z)), -6 * dt, 6 * dt); v = clamp((d - 0.8) * 10, 0, A.bikeSpeed); want = clamp((near.b.y + 0.45 - b.y) * 6, -4, 2.2); }
    b.vy += (want - b.vy) * Math.min(1, dt * (near ? 22 : 9));
    b.vx = Math.sin(this.yaw) * v; b.vz = Math.cos(this.yaw) * v;
    if (!this.g.input.kickHeld || this.bikeT >= A.bikeMax || this.bikeN >= A.bikeHits) this.endBicycle();
  }
  endBicycle() {
    const b = this.b, done = this.bikeN >= AIRMOVES.bikeHits;
    if (done) { b.vy = 4.2; b.vx *= -0.15; b.vz *= -0.15; } else { b.vx *= 0.6; b.vz *= 0.6; }   // off the last kick he springs back
    this.setState('air'); this.jumpCut = true; this.airAnim = 'fall'; this.c.play('fall', { fade: 0.18 });
  }

  startAirKick() {
    this.holdKick = !!this.g.input.kickHeld; this.wrKick = false;   // (18 Dec: held on, it becomes the bicycle kick)
    this.setState('airKick');
    this.move = 'airKick';
    this.airAttackUsed = true;
    this.hitSet.clear(); this.kUsed = true;
    const w = this.wish();
    if (w.mag > 0.3) this.yaw = Math.atan2(w.x, w.z);
    this.b.vx = Math.sin(this.yaw) * 5.2;
    this.b.vz = Math.cos(this.yaw) * 5.2;
    this.b.vy = Math.max(this.b.vy, 3.2);
    this.c.play('airKick', { fade: 0.05, rate: 1.0 });
    this.g.audio.play('swing');
  }
  startSlide() {
    if (this.g.jobs) this.g.jobs.onKaiMove('slide');   // plan 27: a slide spills the bowl
    this.setState('slide');
    const sp = Math.max(Math.hypot(this.b.vx, this.b.vz), MOVE.slideSpeed);
    this.b.vx = Math.sin(this.yaw) * sp;
    this.b.vz = Math.cos(this.yaw) * sp;
    this.b.h = MOVE.slideHeight;
    this.hitSet.clear();
    const m = this.c.moves.slide;
    if (m) this.c.play('slide', { fade: 0.07, rate: moveRateToFit(m.clip.duration, MOVE.slideTime) });
    this.g.audio.play('slide');
    this.g.fx.dust(this.b.x, this.b.y + 0.05, this.b.z, 8);
  }
  // plan 12: each bouncer has its own speed (an awning 12 if it says nothing). Holding jump at contact adds
  // 10%; holding guard cancels the bounce (returns false: he just lands). A mattress only throws him back up
  // from a real fall. The flip plays from 9 m/s up.
  bounce(col) {
    const I = this.g.input, kind = col.bounceKind || 'awning';
    if (I.guardHeld) return false;
    if (kind === 'mattress' && -this.peakFall < BOUNCE.mattressFrom) return false;
    let v = col.bounceSpeed ?? MOVE.bounce;
    if (I.jumpHeld) v *= BOUNCE.jumpBonus;
    this.b.y = col.maxY;
    const flip = v >= BOUNCE.flipFrom;
    this.launch(v, flip && this.c.moves.flip ? 'flip' : 'jumpAir');
    this.airAnim = flip ? 'flip' : 'jumpAir';
    this.jumpCut = true;   // the bounce's height doesn't depend on holding jump after it
    this.airAttackUsed = false;
    this.lastBounce = { kind, v, at: this.g.time, top: col.maxY };
    col.wobble = 1;
    this.g.audio.play('bounce');
    if (kind === 'awning') this.g.hud.popup('AWNING FLIP!', '#ffd23f');
    if (col.bouncer && this.g.bouncers) this.g.bouncers.onBounce(col.bouncer);
    return true;
  }

  // ---------- ledges and ladders ----------
  // ---------- plan 09: held by the grabber ----------
  grab(by) {
    this.grabbedBy = by;
    this.grabTaps = 0;
    if (this.prop && this.g.props) this.g.props.drop(this);
    this.setState('grabbed');
    this.b.vx = this.b.vz = 0;
    this.c.setProcedural(null, 0, 0.05);
    this.c.play(this.c.moves.hitLight ? 'hitLight' : 'guard', { fade: 0.06, rate: 0.4 });
  }
  release() {
    this.grabbedBy = null;
    if (this.state === 'grabbed') { this.setState('ground'); this.c.play('loco', { fade: 0.12 }); }
  }

  // ---------- plan 02: wall run ----------
  // which face of a box the contact normal belongs to ('pz' = the south face, toward the camera)
  static faceOf(w) { return w.nz > 0.7 ? 'pz' : w.nz < -0.7 ? 'nz' : w.nx > 0.7 ? 'px' : w.nx < -0.7 ? 'nx' : null; }

  // is a tagged face still beside him (normal n), at mid-body height?
  wallBeside(nx, nz) {
    const b = this.b, d = b.r + 0.12;
    const px = b.x - nx * d, pz = b.z - nz * d, py = b.y + 0.9;
    const want = Player.faceOf({ nx, nz });
    for (const c of this.g.level.colliders) {
      if (!c.active || !c.wallrun || !c.wallrun.includes(want)) continue;
      if (px >= c.minX && px <= c.maxX && pz >= c.minZ && pz <= c.maxZ && py >= c.minY && py <= c.maxY) return c;
    }
    return null;
  }

  // a tagged face within 0.5 m of his side, facing him (the "magnet", so a jump near the wall finds it)
  nearTagged() {
    const b = this.b, reach = b.r + WALLRUN.magnet;
    let best = null, bd = Infinity;
    for (const c of this.g.level.colliders) {
      if (!c.active || !c.wallrun || b.y + 0.9 < c.minY || b.y + 0.9 > c.maxY) continue;
      for (const f of c.wallrun) {
        let d, along;
        if (f === 'pz') { d = b.z - c.maxZ; along = b.x >= c.minX && b.x <= c.maxX; }
        else if (f === 'nz') { d = c.minZ - b.z; along = b.x >= c.minX && b.x <= c.maxX; }
        else if (f === 'px') { d = b.x - c.maxX; along = b.z >= c.minZ && b.z <= c.maxZ; }
        else { d = c.minX - b.x; along = b.z >= c.minZ && b.z <= c.maxZ; }
        if (!along || d < b.r - 0.05 || d > reach || d >= bd) continue;
        bd = d;
        best = { col: c, nx: f === 'px' ? 1 : f === 'nx' ? -1 : 0, nz: f === 'pz' ? 1 : f === 'nz' ? -1 : 0, d };
      }
    }
    return best;
  }

  tryWallRun(w) {
    const g = this.g, b = this.b;
    let wl = b.wall;
    if (!wl || !wl.col.wallrun) wl = this.nearTagged();
    if (!wl || !wl.col.wallrun) return false;
    const face = Player.faceOf(wl);
    if (!face || !wl.col.wallrun.includes(face) || w.mag < 0.3) return false;
    // (plan 31) one run per wall per time in the air: a jump off onto a different wall allows another (alley climbs)
    if (this.wallRunUsed && this.wrLastCol === wl.col && this.wrLastFace === face) return false;
    const nx = Math.round(wl.nx), nz = Math.round(wl.nz);
    let tx = -nz, tz = nx;                                   // along the wall
    // (15 Dec, the user: "as easy as jumping on the wall and moving along it with the controls, like Prince of Persia")
    // no run-up speed needed. Holding along the wall (even a little) runs that way at once; holding straight into it
    // runs UP it (plan 31: the vertical wall run; Space as he touches it is still the old wall kick); holding away does nothing
    if (-(w.x * nx + w.z * nz) < -0.3 * w.mag) return false;
    const wa = w.x * tx + w.z * tz;
    const along = Math.abs(wa) >= Math.sin(WALLRUN.grabCone * Math.PI / 180) * w.mag;
    if (!along && b.vy < -WALLRUN.upMaxFall) return false;   // falling fast past a wall: no climb
    const dir = along ? Math.sign(wa) : 0;
    if (dir < 0) { tx = -tx; tz = -tz; }
    if (b.y - groundBelow(b.x, b.y + 0.05, b.z, g.level.colliders, 0.1) < WALLRUN.minHeight) return false;
    // a ladder on this wall wins inside its own width
    for (const L of g.level.ladders) if (L.active !== false && L.x != null && Math.hypot(L.x - b.x, L.z - b.z) < 0.9) return false;
    // snap onto the wall (the magnet may have found it a little way off)
    if (wl.d != null) { b.x -= nx * (wl.d - b.r); b.z -= nz * (wl.d - b.r); }
    this.wr = { nx, nz, tx, tz, dir, y0: b.y, t: 0, dist: 0, max: face === 'pz' || face === 'nz' ? WALLRUN.speed * WALLRUN.time : WALLRUN.sideRun, col: wl.col, up: !dir };
    this.wallRunUsed = true; this.wrLastCol = wl.col; this.wrLastFace = face;
    if (this.prop && g.props) g.props.drop(this);   // plan 06
    this.setState('wallRun');
    this.c.setProcedural(null, 0, 0.05);
    g.audio.play('wallkick');
    g.fx.dust(b.x - nx * 0.3, b.y + 0.4, b.z - nz * 0.3, 5);
    this.wrGoing = false;
    if (dir) this.wallRunGo(dir);
    else {
      // plan 31: up the wall, facing it
      this.wr.lean = 0; this.yaw = Math.atan2(-nx, -nz);
      if (this.c.moves.wallClimb) this.c.play('wallClimb', { fade: 0.06 });
      else { this.c.play('loco', { fade: 0.06 }); this.c.setLocoSpeed(WALLRUN.upLoco); }
      g.hud.popup('WALL CLIMB!', '#ffd23f');
    }
    return true;
  }

  // plan 31: jump off the wall by the keys held: along it -> a side leap that way; away or nothing -> a back flip
  wallLeap(w) {
    const r = this.wr, b = this.b, g = this.g;
    const bx = -r.nz, bz = r.nx, wa = w.x * bx + w.z * bz;
    const side = w.mag > 0.3 && Math.abs(wa) >= Math.sin(WALLRUN.grabCone * Math.PI / 180) * w.mag ? Math.sign(wa) : 0;
    this.wr = null; this.wrGoing = false; this.wallRunEnd = null; this.jumpBuf = 0;
    if (side) {
      b.vx = r.nx * WALLRUN.leapAway + bx * side * WALLRUN.leapSide;
      b.vz = r.nz * WALLRUN.leapAway + bz * side * WALLRUN.leapSide;
      this.yaw = Math.atan2(b.vx, b.vz);
      this.launch(WALLRUN.leapUp, this.c.moves.wallSideLeap ? 'wallSideLeap' : 'jumpAir');
    } else {
      b.vx = r.nx * WALLRUN.flipAway; b.vz = r.nz * WALLRUN.flipAway;
      // (17 Dec, the user: "wall run backflip is broken") the Wall Back Flip clip turns him over backwards, so he faces the
      // wall as he leaves it (facing away, it flipped him back into the wall); the stand-in front flip still faces away
      this.yaw = this.c.moves.wallBackFlip ? Math.atan2(-r.nx, -r.nz) : Math.atan2(r.nx, r.nz);
      this.launch(WALLRUN.flipUp, this.c.moves.wallBackFlip ? 'wallBackFlip' : this.c.moves.flip ? 'flip' : 'jumpAir');
      this.fitFlip();
      g.hud.popup('WALL FLIP!', '#ffd23f');
    }
    g.fx.dust(b.x - r.nx * 0.3, b.y + 0.6, b.z - r.nz * 0.3, 6);
    g.audio.play('wallkick');
  }

  // (18 Dec) the back flip's spin lasts as long as the fall to the floor he'll come down on, so his feet come round just as
  // he lands (within 0.8 to 1.5 of the clip's own speed: from higher up he falls the rest of the way)
  fitFlip() {
    const b = this.b, M = this.c.moves.wallBackFlip; if (!M) return;
    let x = b.x, y = b.y, z = b.z, vy = b.vy, t = 0;
    while (t < 2) {
      t += 1 / 60; vy -= (vy > 0 ? MOVE.gravityUp : MOVE.gravityDown) / 60; y += vy / 60; x += b.vx / 60; z += b.vz / 60;
      if (vy < 0 && y <= groundBelow(x, y + 0.5, z, this.g.level.colliders)) break;
    }
    this.c.setRate(clamp(M.clip.duration / (t * 0.88), 0.8, 1.5));   // (round a moment early: he sees the floor coming)
  }

  // run (or turn round) along the wall: dir +1 / -1 along (-nz, nx)
  wallRunGo(dir) {
    const r = this.wr, first = !r.dir || !this.wrGoing;
    r.tx = -r.nz * dir; r.tz = r.nx * dir;
    if (!r.dir) { r.t = 0; r.y0 = this.b.y; }   // from a grab: the run's clock and height start now
    r.dir = dir;
    this.yaw = Math.atan2(r.tx, r.tz);
    // lean away from the wall: + rolls the head toward Kai's right (local -x)
    const rx = -Math.cos(this.yaw), rz = Math.sin(this.yaw);
    r.lean = this.c.moves.wallRun ? 0 : WALLRUN.lean * Math.sign(r.nx * rx + r.nz * rz || 1);   // (15 Dec: the Wall Run clip leans by itself; with ours too he lay flat)
    if (first) {
      this.wrGoing = true;
      if (this.c.moves.wallRun) this.c.play('wallRun', { fade: 0.08 });
      else { this.c.play('loco', { fade: 0.08 }); this.c.setLocoSpeed(WALLRUN.speed); }
      this.g.hud.popup('WALL RUN!', '#ffd23f');
    }
  }

  // jump off the wall (Space during the run, or within 0.1 s after it ends)
  wallJump(nx, nz, tx, tz) {
    const b = this.b;
    b.vx = nx * WALLRUN.jumpAway + tx * WALLRUN.jumpAlong;
    b.vz = nz * WALLRUN.jumpAway + tz * WALLRUN.jumpAlong;
    this.jumpBuf = 0;
    this.wallRunEnd = null;
    this.yaw = Math.atan2(b.vx, b.vz);
    this.launch(WALLRUN.jumpUp);
    this.g.fx.dust(b.x - nx * 0.3, b.y + 0.6, b.z - nz * 0.3, 6);
    this.g.audio.play('wallkick');
  }

  // K during the run: launch feet first at the nearest thug ahead (4 m, 60 degree cone), else out
  wallKick() {
    const g = this.g, b = this.b, r = this.wr;
    const ahead = r.dir ? Math.atan2(r.tx, r.tz) : Math.atan2(r.nx, r.nz);   // from a grab: out from the wall
    const t = g.nearestThug(b.x, b.z, WALLRUN.kickRange, ahead, WALLRUN.kickCone * Math.PI / 180);
    let dx, dz;
    if (t) { dx = t.b.x - b.x; dz = t.b.z - b.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
    else if (r.dir) { dx = r.tx * 0.8 + r.nx * 0.6; dz = r.tz * 0.8 + r.nz * 0.6; }
    else { dx = r.nx; dz = r.nz; }
    this.setState('airKick');
    this.move = 'airKick';
    this.wrKick = true;
    this.airAttackUsed = true; this.kUsed = true;
    this.hitSet.clear();
    this.yaw = Math.atan2(dx, dz);
    b.vx = dx * WALLRUN.kickSpeed; b.vz = dz * WALLRUN.kickSpeed;
    b.vy = 2.6;
    this.c.play('airKick', { fade: 0.05, rate: 1.0 });
    g.audio.play('swing');
    g.hud.popup('FLYING KICK!', '#ffd23f');
  }

  endWallRun() {
    const r = this.wr;
    this.wrGoing = false;
    this.wallRunEnd = { at: this.g.time, nx: r.nx, nz: r.nz, tx: r.tx, tz: r.tz };
    this.setState('air');
    this.airAnim = 'fall';
    this.jumpCut = true;
    this.peakFall = 0;
    this.c.play('fall', { fade: 0.18 });
  }

  // ---------- plan 13: poles and ropes ----------
  trySwing() {
    const S = this.g.swing;
    if (!S || this.state !== 'air') return false;
    const c = S.findCatch(this);
    if (!c) return false;
    const b = this.b, P = this.c.moves.climbUp?.place || { handY: 2.26, edgeZ: 0.1 };
    if (this.prop && this.g.props) this.g.props.drop(this);   // plan 06
    const sw = { kind: c.kind, t: 0, H: P.handY ?? P.ledgeTop - 0.2, E: P.edgeZ, th: 0, kicked: new Set() };
    if (c.kind === 'sign') {
      // plan 17: on a neon sign's rail: it carries him (src/game/signs.js); it decides when it falls
      Object.assign(sw, { S: c.S, u: c.u, dx: c.S.dir, dz: 0 });
      sw.maxT = Infinity;
      this.g.signs.grabbed(c.S);
    } else if (c.kind === 'pole') {
      // under the bar, swinging the way he came; he can't turn on it
      Object.assign(sw, { P: c.P, hx: c.x, hy: c.y, hz: c.z, dx: c.nx, dz: c.nz, A: SWING.poleAmp * Math.PI / 180, T: SWING.polePeriod });
      sw.maxT = SWING.poleSwings * SWING.polePeriod;
    } else {
      // the rope swings in the plane he came in, through 45 degrees each way, from where he caught it
      const R = c.R, sp = Math.hypot(b.vx, b.vz) || 1;
      R.dx = b.vx / sp; R.dz = b.vz / sp;
      const s = Math.max(R.len - SWING.ropeGrip, Math.min(R.len, c.s));
      const A = SWING.ropeAmp * Math.PI / 180, w = Math.sqrt(SWING.ropeG / s);
      const th0 = Math.atan2((c.x - R.x) * R.dx + (c.z - R.z) * R.dz, R.yTop - c.y);
      R.held = true;
      Object.assign(sw, { R, s, A, w, ph0: Math.asin(Math.max(-1, Math.min(1, th0 / A))), dx: R.dx, dz: R.dz });
      sw.maxT = SWING.ropeSwings * (2 * Math.PI / w);
    }
    this.sw = sw;
    this.yaw = Math.atan2(sw.dx, sw.dz);
    b.vx = b.vy = b.vz = 0;
    this.jumpBuf = 0; this.coyote = 0; this.lastWall = null; this.wallRunEnd = null;
    this.setState('swing');
    this.c.setProcedural(null, 0, 0.05);
    this.c.play(sw.R && this.c.moves.swingRope ? 'swingRope' : this.c.moves.swingBar ? 'swingBar' : 'hang', { fade: 0.18 });   // (15 Dec: ropes have their own clip)
    this.g.audio.play('grab'); this.g.audio.play('creak');
    S.log.catches++;
    this.swingPose();
    return true;
  }

  // where he is on the swing now: the hands on the bar (or the rope), the body hanging below them,
  // turned by the swing angle th (forward = feet ahead of the hands)
  swingPose() {
    const sw = this.sw, b = this.b;
    let hx, hy, hz;
    if (sw.kind === 'sign') {
      sw.th = sw.S.th;
      const p = this.g.signs.grip(sw.S, sw.u);
      hx = p.x; hy = p.y; hz = p.z;
    } else if (sw.kind === 'pole') {
      sw.th = sw.A * Math.sin(2 * Math.PI * sw.t / sw.T);
      hx = sw.hx; hy = sw.hy; hz = sw.hz;
    } else {
      const R = sw.R, ph = sw.ph0 + sw.w * sw.t;
      sw.th = sw.A * Math.sin(ph);
      R.th = sw.th; R.dx = sw.dx; R.dz = sw.dz;
      const p = this.g.swing.pointAt(R, sw.s);
      hx = p.x; hy = p.y; hz = p.z;
      this.g.swing.place(R);
    }
    const sn = Math.sin(sw.th), cs = Math.cos(sw.th);
    // body up u = (-sin, cos), body forward v = (cos, sin), in (along the swing, up)
    const uf = -sn, uy = cs, vf = cs, vy = sn;
    const f = -sw.H * uf - sw.E * vf, y = -sw.H * uy - sw.E * vy;
    b.x = hx + sw.dx * f; b.y = hy + y; b.z = hz + sw.dz * f;
    // (18 Dec) a real swing clip: the part of it where he swings from the back to the front (moves.js swingSpan), set by how
    // far forward he is (so it goes back the same way, easing at both ends); what's left of the angle turns the whole body.
    // afterAnim puts the hands on the grip once the pose is worked out
    sw.gx = hx; sw.gy = hy; sw.gz = hz; sw.tilt = -sw.th;
    const ck = this.c.current, M = this.c.moves[ck], a = this.c.actions[ck];
    sw.clip = !!(M && M.swing && a);
    if (sw.clip) {
      const W = M.swing, A = sw.A || SWING.poleAmp * Math.PI / 180;
      const p = clamp(0.5 + sw.th / (2 * A), 0, 1), x = p * (W.ang.length - 1), i = Math.min(W.ang.length - 2, Math.floor(x));
      a.timeScale = 0; a.time = W.t0 + p * (W.t1 - W.t0);
      sw.tilt = -(sw.th - (W.ang[i] + (W.ang[i + 1] - W.ang[i]) * (x - i)));
    }
  }

  // (18 Dec) after the pose is worked out (main.js, right after c.update): on a swing the drawn body is moved so the clip's
  // hands are exactly on the grip; catching and letting go ease from where he was drawn (0.2 s, 0.3 s) instead of
  // jumping. Only the drawing moves: the body, and so every jump and catch, stays on the swing's arc.
  afterAnim(dt) {
    const r = this.c.root.position, sw = this.state === 'swing' && this.sw && this.sw.clip ? this.sw : null, last = this.drawn;
    if (sw) {
      const L = this.c.boneWorld('LeftHand', _hl), R = this.c.boneWorld('RightHand', _hr);
      r.x += sw.gx - (L.x + R.x) / 2; r.y += sw.gy - (L.y + R.y) / 2; r.z += sw.gz - (L.z + R.z) / 2;
    }
    if (last && !!sw !== last.sw) {
      const dx = last.x + last.vx * dt - r.x, dy = last.y + last.vy * dt - r.y, dz = last.z + last.vz * dt - r.z;
      this.ease = Math.hypot(dx, dy, dz) < 2.5 ? { x: dx, y: dy, z: dz, t: 0, T: sw ? 0.2 : 0.3 } : null;   // (further: a respawn)
    }
    if (this.ease) {
      const e = this.ease, u = Math.min(1, e.t / e.T), k = 1 - u * u * (3 - 2 * u);
      r.x += e.x * k; r.y += e.y * k; r.z += e.z * k; e.t += dt;
      if (u >= 1 || this.b.grounded) this.ease = null;
    }
    const d = Math.max(dt, 1e-4);
    this.drawn = { sw: !!sw, x: r.x, y: r.y, z: r.z, vx: last ? (r.x - last.x) / d : 0, vy: last ? (r.y - last.y) / d : 0, vz: last ? (r.z - last.z) / d : 0 };
  }

  // the speed of the swing now (rope: the arc's speed; pole: set by how far forward he is)
  swingVelocity() {
    const sw = this.sw;
    if (sw.kind === 'sign') { const v = sw.S.vel; return { x: v.x, y: v.y + SWING.ropeUp, z: v.z }; }   // plan 17: the sign's own motion, plus a little hop
    if (sw.kind === 'pole') {
      const q = Math.max(0, Math.min(1, sw.th / sw.A));
      const out = SWING.poleOutMin + (SWING.poleOut - SWING.poleOutMin) * q, up = SWING.poleUpMin + (SWING.poleUp - SWING.poleUpMin) * q;
      return { x: sw.dx * out, y: up, z: sw.dz * out, q };
    }
    const ph = sw.ph0 + sw.w * sw.t, thd = sw.A * sw.w * Math.cos(ph), sp = sw.s * thd;
    const cs = Math.cos(sw.th), sn = Math.sin(sw.th);
    return { x: sw.dx * cs * sp, y: sn * sp + SWING.ropeUp, z: sw.dz * cs * sp, thd };
  }

  // Space: let go with the swing's speed
  swingRelease() {
    const b = this.b, v = this.swingVelocity(), sw = this.sw, ck = this.c.current, off = this.c.moves[ck + 'Off'];
    if (this.sw.kind === 'sign' && this.g.spotSys && this.g.spotSys.signRelease(this.sw.S, v)) return;   // plan 15: the lantern line
    this.setState('air');
    b.vx = v.x; b.vy = v.y; b.vz = v.z;
    this.flyOff();
    this.g.swing.log.releases++;
    this.g.audio.play('whoosh');
    // (18 Dec) let go well forward: the clip's own let-go, on from the very pose he's in; else the jump
    if (off && sw.clip && sw.th > 0.35) {
      const from = Math.max(0, this.c.time - this.c.moves[ck].swing.t0);
      this.airAnim = ck + 'Off'; this.c.play(this.airAnim, { fade: 0.05, from, rate: 1.1 });
      return;
    }
    this.c.play(this.c.moves.jumpAir ? 'jumpAir' : 'fall', { fade: 0.16 });
    this.airAnim = this.c.moves.jumpAir ? 'jumpAir' : 'fall';
  }
  // the slide key, or 3 full swings: straight down
  swingDrop() {
    const b = this.b;
    this.setState('air');
    b.vx = b.vz = 0; b.vy = 0;
    this.flyOff();
    this.noSteer = 0;
    this.g.swing.log.drops++;
    this.airAnim = 'fall';
    this.c.play('fall', { fade: 0.2 });
  }
  flyOff() {
    this.jumpCut = true; this.jumpBuf = 0; this.coyote = 0; this.lastWall = null; this.wallRunEnd = null;
    this.peakFall = 0; this.airAttackUsed = false;
    this.noSteer = SWING.noSteer;
    this.b.grounded = false;
  }
  // ---------- plan 14: zip lines ----------
  tryZip() {
    const S = this.g.swing;
    if (!S || this.state !== 'air' || !S.zips.length) return false;
    const c = S.findZip(this);
    if (!c) return false;
    if (this.prop && this.g.props) this.g.props.drop(this);   // plan 06
    const P = this.c.moves.climbUp?.place || { handY: 2.26, edgeZ: 0.1 };
    const Z = c.Z, hl = Math.hypot(Z.dx, Z.dz) || 1;
    this.zp = { Z, s: c.s, v: Math.max(ZIP.start, Math.min(ZIP.top, Math.hypot(this.b.vx, this.b.vz))), t: 0, H: P.handY ?? P.ledgeTop - 0.2, E: P.edgeZ, fx: Z.dx / hl, fz: Z.dz / hl, th: 0, buzz: 0 };
    this.yaw = Math.atan2(this.zp.fx, this.zp.fz);
    this.jumpBuf = 0; this.coyote = 0; this.lastWall = null; this.wallRunEnd = null;
    this.setState('zip');
    this.c.setProcedural(null, 0, 0.05);
    this.c.play(this.c.moves.zip ? 'zip' : 'hang', { fade: 0.08 });
    this.g.audio.play('grab');
    S.log.zips++;
    this.zipPose();
    return true;
  }
  // hands on the line, the body hanging below, legs swung back by speed (stand-in pose)
  zipPose() {
    const z = this.zp, Z = z.Z, b = this.b;
    const hx = Z.x0 + Z.dx * z.s, hy = Z.y0 + Z.dy * z.s, hz = Z.z0 + Z.dz * z.s;
    z.th = this.c.moves.zip ? 0 : -Math.min(0.45, z.v * ZIP.legs);
    const sn = Math.sin(z.th), cs = Math.cos(z.th);
    const f = -z.H * -sn - z.E * cs, y = -z.H * cs - z.E * sn;
    b.x = hx + z.fx * f; b.y = hy + y; b.z = hz + z.fz * f;
  }
  // would his body at distance s along the line be inside something solid?
  zipBlocked(s) {
    const z = this.zp, Z = z.Z, b = this.b;
    if (s >= Z.len) return false;
    const hx = Z.x0 + Z.dx * s, hy = Z.y0 + Z.dy * s, hz = Z.z0 + Z.dz * s, y0 = hy - z.H, r = b.r;
    for (const c of this.g.level.colliders) {
      if (c.active === false || c.tag === 'breakable') continue;
      if (hx + r > c.minX && hx - r < c.maxX && hz + r > c.minZ && hz - r < c.maxZ && hy > c.minY && y0 + 0.1 < c.maxY) return true;
    }
    return false;
  }
  zipLetGo(up) {
    const z = this.zp, b = this.b, v = z.v;
    this.setState('air');
    b.vx = z.Z.dx * v; b.vy = z.Z.dy * v + up; b.vz = z.Z.dz * v;
    this.flyOff();
    this.airAnim = 'fall';
    this.c.play('fall', { fade: 0.1 });
    if (up) this.g.audio.play('whoosh');
  }
  zipDrop() {
    const b = this.b;
    this.setState('air');
    b.vx = b.vz = 0; b.vy = 0;
    this.flyOff(); this.noSteer = 0;
    this.airAnim = 'fall';
    this.c.play('fall', { fade: 0.1 });
  }
  leaveZip() {
    if (!this.zp) return;
    this.lastZip = this.zp.Z; this.lastZipAt = this.g.time;
    this.c.tilt.rotation.x = 0;
    this.zp = null;
  }
  // arriving at a thug at 6 m/s or more: both feet, 2 damage, knocked down and back about 3 m; he drops off
  // there (a boss or armour takes 2 and Kai bounces off)
  zipKick() {
    const z = this.zp, b = this.b;
    if (z.v < ZIP.kickSpeed) return false;
    for (const t of this.g.thugs) {
      if (!t.alive || ['down', 'ko', 'gone'].includes(t.state)) continue;
      const ax = b.x + z.fx * 0.4, az = b.z + z.fz * 0.4;
      if (Math.hypot(t.b.x - ax, t.b.z - az) > 0.75 || b.y > t.b.y + 1.75 || b.y + 1.0 < t.b.y) continue;
      const hard = t.boss || t.armor;
      const r = t.takeHit({ b: { x: b.x - z.fx, z: b.z - z.fz } }, hard ? { dmg: ZIP.kickDamage, zipKick: true } : { heavy: true, dmg: ZIP.kickDamage, down: true, knock: ZIP.kickKnock, zipKick: true });
      this.g.swing.log.zipKicks++;
      this.g.hitStop = Math.max(this.g.hitStop, 0.08); this.g.audio.play('hitHeavy'); this.g.hud.popup(hard ? 'BOUNCED OFF!' : 'ZIP KICK!', '#ffd23f');
      if (hard) { this.setState('air'); b.vx = -z.fx * 3; b.vz = -z.fz * 3; b.vy = 3; this.flyOff(); this.noSteer = 0; this.airAnim = 'fall'; this.c.play('fall', { fade: 0.1 }); }
      else this.zipDrop();
      void r;
      return true;
    }
    return false;
  }

  // called by setState whenever he leaves the swing (let go, dropped, hit, respawned)
  leaveSwing() {
    const sw = this.sw;
    if (!sw) return;
    if (sw.kind === 'pole') { this.lastPole = sw.P; this.lastPoleAt = this.g.time; }
    else if (sw.kind === 'rope') { const R = sw.R; R.held = false; R.lockT = SWING.ropeRegrab; R.w = this.swingVelocity().thd || 0; }
    this.sw = null;
  }
  // his feet hit a thug at 5 m/s or more: knocked down (1 damage), once per swing each
  swingKicks() {
    const b = this.b, sw = this.sw, sp = Math.hypot(b.vx, b.vy, b.vz);
    if (sp < SWING.kickSpeed) return;
    for (const t of this.g.thugs) {
      if (!t.alive || sw.kicked.has(t) || ['down', 'ko', 'gone'].includes(t.state)) continue;
      if (Math.hypot(t.b.x - b.x, t.b.z - b.z) > 0.8 || b.y + 0.4 < t.b.y || b.y > t.b.y + 1.7) continue;
      sw.kicked.add(t);
      // (a boss is hit for 1 but never knocked down by it)
      const r = t.takeHit({ b: { x: b.x - b.vx * 0.1, z: b.z - b.vz * 0.1 } }, t.boss ? { dmg: 1, swingKick: true } : { heavy: true, dmg: 1, down: true, knock: 5, swingKick: true });
      if (r === true) { this.g.swing.log.kicks++; this.g.hitStop = Math.max(this.g.hitStop, 0.06); this.g.audio.play('hitHeavy'); this.g.hud.popup('SWING KICK!', '#ffd23f'); }
    }
  }

  tryLedge() {
    const b = this.b, w = b.wall;
    if (!w || !w.col.ledge || !this.c.moves.climbUp || b.vy > 2.5) return false;
    const c = w.col, top = c.maxY, rel = top - b.y;
    if (rel < MOVE.ledgeReachLow || rel > MOVE.ledgeReachHigh) return false;
    if (Math.abs(w.nx) + Math.abs(w.nz) < 0.99) return false;
    const fx = -w.nx, fz = -w.nz;
    const ex = clamp(b.x, c.minX, c.maxX), ez = clamp(b.z, c.minZ, c.maxZ);
    const sx = ex + fx * 0.45, sz = ez + fz * 0.45;
    if (sx < c.minX || sx > c.maxX || sz < c.minZ || sz > c.maxZ) return false;
    if (!spaceClear(sx, top + 0.05, top + 1.75, sz, 0.28, this.g.level.colliders, c)) return false;
    const P = this.c.moves.climbUp.place;
    this.ledge = { col: c, top, ex, ez, fx, fz, rootX: ex - fx * P.edgeZ, rootZ: ez - fz * P.edgeZ, rootY: top - P.ledgeTop };
    this.yaw = Math.atan2(fx, fz);
    b.vx = b.vy = b.vz = 0;
    if (this.prop && this.g.props) this.g.props.drop(this);   // plan 06
    this.setState('hang');
    this.c.play('hang', { fade: 0.08 });
    this.g.audio.play('grab');
    return true;
  }
  tryLadder(w) {
    const b = this.b;
    for (const L of this.g.level.ladders) {
      const cx = L.x + L.nx * 0.34, cz = L.z + L.nz * 0.34;
      if (Math.hypot(b.x - cx, b.z - cz) > 0.62) continue;
      if (b.y < L.y0 - 0.25 || b.y > L.y1 - 1.0) continue;
      if (w.x * -L.nx + w.z * -L.nz < 0.55) continue;
      this.ladder = L;
      this.climbY = Math.max(0, b.y - L.y0);
      b.x = cx; b.z = cz; b.vx = b.vy = b.vz = 0;
      this.yaw = Math.atan2(-L.nx, -L.nz);
      if (this.prop && this.g.props) this.g.props.drop(this);   // plan 06
      this.setState('ladder');
      this.c.play('idle', { fade: 0.1 });
      if (!this.c.moves.ladder) this.c.setProcedural((S) => ladderClimb(S, { climbed: this.climbY, rung: L.rung }), 1, 0.12);
      else this.c.play('ladder', { fade: 0.1 });
      this.g.audio.play('grab');
      return true;
    }
    return false;
  }

  // Drop from a ledge hang (S / back, or a moving platform carrying the hold down to the floor).
  // Never below the floor under the drop spot: a low ledge used to drop Kai through it.
  letGo(floor = null) {
    const b = this.b, L = this.ledge;
    b.x = L.ex - L.fx * (b.r + 0.06); b.z = L.ez - L.fz * (b.r + 0.06);
    const under = floor ?? groundBelow(b.x, L.top - 0.1, b.z, this.g.level.colliders, 0.05);
    b.y = Math.max(L.top - 2.0, under);
    b.vx = b.vy = b.vz = 0;
    this.setState('air');
    this.airAnim = 'fall';
    this.jumpCut = true;
    this.c.play('fall', { fade: 0.15 });
  }

  // ---------- strikes ----------
  checkStrikes() {
    const m = this.c.moves[this.move];
    if (!m || !m.strikes.length || this.c.current !== this.move) return;
    const t = this.c.time;
    for (const s of m.strikes) {
      if (t < s.t - 0.05 || t > s.t + 0.07) continue;
      this.c.boneWorld(s.effector, _p);
      const punch = isPunch(this.move), nth = m.strikes.indexOf(s), lastOne = nth === m.strikes.length - 1;
      if (nth !== this.lastBlow) { if (this.lastBlow >= 0) { this.hitSet.clear(); this.g.audio.play('swing'); } this.lastBlow = nth; }   // (a flurry: each blow hits anew)
      if ((punch || this.move === 'flyPunch') && this.prop) {
        // plan 06: swinging a prop: its own reach, damage and special (sweep, stun, knockdown)
        const o = this.g.props ? this.g.props.swing(this.prop) : { heavy: true, dmg: 2, radius: 0.95, prop: true, reachOffset: 0.55 };
        _p.x += Math.sin(this.yaw) * o.reachOffset; _p.z += Math.cos(this.yaw) * o.reachOffset;
        const n = this.g.strikeAt(_p, this, { ...o, key: s });
        if (n > 0 && this.g.props) this.g.props.onPropHit(this, n);
        continue;
      }
      if (this.move === 'flyPunch') { if (this.g.strikeAt(_p, this, { punch: true, dmg: AIRMOVES.punchDmg, key: s, keepUp: true, big: true, knock: AIRMOVES.punchKnock, radius: 0.75 }) > 0) { this.b.vx *= 0.25; this.b.vz *= 0.25; } continue; }
      if (this.move === 'bicycleKick') {   // quick kicks that carry him along, then one that puts him down
        const last = this.bikeN >= AIRMOVES.bikeHits - 1;
        if (this.g.strikeAt(_p, this, last ? { heavy: true, dmg: AIRMOVES.bikeLast, key: s, dropKick: true, radius: 0.8 } : { heavy: true, dmg: AIRMOVES.bikeDmg, key: s, keepUp: true, soft: true, knock: 5.2, radius: 0.8 }) > 0) this.bikeN++;
        continue;
      }
      const heavy = this.move === 'airKick' || isKick(this.move);
      if (this.move === 'airKick' && this.wrKick) { this.g.strikeAt(_p, this, { heavy: true, dmg: WALLRUN.kickDamage, key: s, wallKick: true, knock: WALLRUN.kickKnock, radius: 0.85 }); continue; }
      if (this.move === 'riseKick') { if (this.g.strikeAt(_p, this, { heavy: true, rise: true, dmg: 1, key: s }) > 0) this.riseHitAt = this.g.time; continue; }   // plan 07
      // (18 Dec, the user: "During the punch combo, enemies shouldn't fall to the ground. Only when we kick them at stage 3
      // kick") keepUp: it can't knock him down (beaten, he still goes down); soft: one of a flurry; big: the bigger flinch
      let o = { heavy, punch, dmg: this.move === 'airKick' ? 3 : this.move === 'kick' ? 2 : 1, key: s, dropKick: this.move === 'airKick' };
      if (this.move === 'leg1' || this.move === 'leg2') o = { heavy, dmg: 1, key: s, keepUp: true, knock: COMBAT.kickKnock, big: this.move === 'leg2' };
      else if (this.move === 'leg3') o = { heavy, dmg: 2, key: s, big: true };
      else if (punch) o = { punch, key: s, keepUp: true, dmg: m.strikes.length > 1 ? COMBAT.flurry : 1, soft: !lastOne, big: m.strikes.length > 1 && lastOne, knock: m.strikes.length > 1 && !lastOne ? 1.2 : COMBAT.jabKnock };
      const n = this.g.strikeAt(_p, this, o);
      if (punch && n > 0 && lastOne) this.chainLanded = (this.chainLanded || 0) + 1;   // plan 07: a punch that landed (not blocked)
    }
  }

  // ---------- main update ----------
  update(dt) {
    const g = this.g, b = this.b, I = g.input, cols = g.level.colliders;
    this.t += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.jumpBuf = Math.max(0, this.jumpBuf - dt);
    this.coyote = Math.max(0, this.coyote - dt);
    if (I.jumpPressed) this.jumpBuf = MOVE.buffer;
    this.hpLag += (this.hp - this.hpLag) * Math.min(1, dt * 2.5);
    const w = this.wish();
    const speed = Math.hypot(b.vx, b.vz);
    const st = this.state;
    const prevYaw = this.yaw;

    if (I.guardPressed) this.guardPressAt = g.time;
    this.punchHold = I.punchHeld ? (this.punchHold || 0) + dt : 0;
    // (18 Dec, the user: "Jump + K hold should be intuitive. Right now, it takes a few times") when K went down, and whether it has
    // been used: pressed in the crouch, or a moment before the jump, or simply held as he jumps, it still becomes the air kick
    if (I.kickPressed) { this.kAt = g.time; this.kUsed = false; }
    // combat pillar: a J or K pressed while Kai can't act yet (a hit reaction, a landing, early in a roll, a kick's
    // recovery) is kept for COMBAT.attackBuffer and fires as soon as he can (startAttack clears it)
    if (this.atkBuf && g.time - this.atkBuf.at > COMBAT.attackBuffer) this.atkBuf = null;   // (a time stamp, like guardPressAt)
    const atkKey = I.kickPressed ? 'kick' : I.punchPressed ? 'punch' : null;
    if (atkKey && (['hit', 'land', 'airKickLand', 'cthrow'].includes(st) || (st === 'roll' && !(this.t > 0.4 && b.grounded)) || (st === 'attack' && (this.move === 'leg3' || this.move === 'kick' || this.move === 'riseKick')))) this.atkBuf = { name: atkKey, at: g.time };

    if (st === 'grabbed') {
      // plan 09: held in a bear hug: tap guard three times to break free
      const G = this.grabbedBy;
      if (!G || !G.alive || G.state !== 'grab') { this.release(); return this.post(dt, prevYaw); }
      b.vx = b.vz = 0;
      this.yaw = Math.atan2(G.b.x - b.x, G.b.z - b.z);
      if (I.guardPressed) {
        this.grabTaps++;
        g.cam.shake = Math.max(g.cam.shake, 0.07);
        g.audio.play('grab');
        if (this.grabTaps >= 3) { this.release(); G.breakFree(); }
      }
      return this.post(dt, prevYaw);
    }

    if (st === 'guard') {
      if (I.punchPressed) { this.pressAttack('punch'); return this.post(dt, prevYaw); }
      if (I.kickPressed) { this.pressAttack('kick'); return this.post(dt, prevYaw); }
      if (this.jumpBuf > 0) { this.startSquat(); return this.post(dt, prevYaw); }
      if (!I.guardHeld && this.t > 0.12) { this.setState('ground'); this.c.play('loco', { fade: 0.15 }); return this.post(dt, prevYaw); }
      const k = Math.max(0, 1 - MOVE.decel * dt / Math.max(0.5, speed));
      b.vx *= k; b.vz *= k;
      const t = this.swinger() || g.nearestThug(b.x, b.z, 3.2, this.yaw, Math.PI);   // (combat pillar: the swinging one first)
      if (t) this.yaw += clamp(angDiff(this.yaw, Math.atan2(t.b.x - b.x, t.b.z - b.z)), -8 * dt, 8 * dt);
      b.vy -= MOVE.gravityDown * dt;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      if (this.c.current === 'blockRaise' && this.c.done && this.c.moves.blockHold) this.c.play('blockHold', { fade: 0.06 });
      if (!b.grounded) { this.setState('air'); this.airAnim = 'fall'; this.jumpCut = true; this.peakFall = 0; this.c.play('fall', { fade: 0.2 }); }
      return this.post(dt, prevYaw);
    }

    if (st === 'ground' || st === 'squat' || st === 'land') {
      if (st === 'ground') {
        if (this.atkBuf && !I.punchPressed && !I.kickPressed) { this.pressAttack(this.atkBuf.name); return this.post(dt, prevYaw); }   // combat pillar
        if (I.usePressed && !this.prop && g.props && g.props.tryPick(this)) return this.post(dt, prevYaw);   // (18 Dec, the user: E picks up; it was J)
        if (I.usePressed && this.prop && g.props && g.props.throw(this)) { this.setState('land'); this.hardLand = false; return this.post(dt, prevYaw); }   // plan 06
        if (I.punchPressed) { this.pressAttack('punch'); return this.post(dt, prevYaw); }
        if (I.kickPressed && !(this.jumpBuf > 0)) { this.pressAttack('kick'); return this.post(dt, prevYaw); }   // (with the jump in the same moment: the jump, then the air kick)
        if (I.guardHeld) { this.startGuard(); return this.post(dt, prevYaw); }
        if (I.slidePressed && speed > 2.5 && this.c.moves.slide) { this.startSlide(); return this.post(dt, prevYaw); }
        if (w.mag > 0.5 && this.tryLadder(w)) return this.post(dt, prevYaw);
        if (this.jumpBuf > 0) this.startSquat();
      }
      const k = st === 'land' ? (this.hardLand ? 0.15 : 0.6) : st === 'squat' ? 0.85 : 1;
      const rb = (g.area && g.area.runBoost) || 1;   // (18 Dec: the car chase is a sprint)
      const tx = w.x * MOVE.runSpeed * rb * k, tz = w.z * MOVE.runSpeed * rb * k;
      // plan 19: on ice or oil, speeding up and stopping take four times longer (he skids)
      const grip = g.hazards ? g.hazards.gripAt(b) : 1;
      const accel = (w.mag > 0.05 ? MOVE.accel : MOVE.decel) * grip;
      let dx = tx - b.vx, dz = tz - b.vz;
      const dl = Math.hypot(dx, dz), maxd = accel * dt;
      if (dl > maxd) { dx *= maxd / dl; dz *= maxd / dl; }
      b.vx += dx; b.vz += dz;
      if (speed > 0.4) this.yaw += clamp(angDiff(this.yaw, Math.atan2(b.vx, b.vz)), -MOVE.turnRate * dt, MOVE.turnRate * dt);
      b.vy -= MOVE.gravityDown * dt;
      this.runFast = st === 'ground' && Math.hypot(b.vx, b.vz) > 3.8 ? this.runFast + dt : 0;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      if (st === 'ground' && b.wall && this.tryVault(w)) return this.post(dt, prevYaw);
      if (b.grounded && b.ground && b.ground.bounce) { this.bounce(b.ground); return this.post(dt, prevYaw); }
      if (this.state === 'squat' && this.t >= MOVE.jumpSquat) { this.launch(MOVE.jumpSpeed); return this.post(dt, prevYaw); }
      if (this.state === 'land' && this.t >= (this.hardLand ? MOVE.landHardTime : MOVE.landSoftTime)) this.setState('ground');
      if (!b.grounded) {
        if (this.state === 'squat') { this.launch(MOVE.jumpSpeed * 0.8); return this.post(dt, prevYaw); }
        this.coyote = MOVE.coyote;
        this.setState('air');
        this.airAnim = 'fall';
        this.peakFall = 0;
        this.jumpCut = true;
        this.c.play('fall', { fade: 0.22 });
      } else if (this.state === 'ground') {
        this.c.play('loco', { fade: 0.14, restart: false });
        this.c.setLocoSpeed(Math.hypot(b.vx, b.vz));
        this.footsteps(dt);
        this.saveSafe(dt);
      }
      return this.post(dt, prevYaw);
    }

    if (st === 'air' || st === 'airKick') {
      if (b.vy > 0 && !I.jumpHeld && !this.jumpCut && st === 'air' && this.airAnim !== 'flip' && this.airAnim !== 'wallBackFlip') { b.vy *= MOVE.jumpCut; this.jumpCut = true; }
      b.vy -= (b.vy > 0 ? MOVE.gravityUp : MOVE.gravityDown) * dt;
      b.vy = Math.max(b.vy, -MOVE.maxFall);
      if (this.noSteer > 0) this.noSteer -= dt;   // plan 13: the swing's speed carries him
      else if (st === 'air') {
        const rb = (g.area && g.area.runBoost) || 1, tx = w.x * MOVE.runSpeed * rb, tz = w.z * MOVE.runSpeed * rb;
        if (w.mag > 0.05) {
          let dx = tx - b.vx, dz = tz - b.vz;
          const dl = Math.hypot(dx, dz), maxd = MOVE.airAccel * dt;
          if (dl > maxd) { dx *= maxd / dl; dz *= maxd / dl; }
          b.vx += dx; b.vz += dz;
          if (this.airAnim !== 'wallBackFlip') this.yaw += clamp(angDiff(this.yaw, Math.atan2(w.x, w.z)), -4 * dt, 4 * dt);   // (18 Dec: no turning round in the middle of the back flip)
        } else {
          b.vx *= 1 - MOVE.airDrag * dt; b.vz *= 1 - MOVE.airDrag * dt;
        }
      }
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      this.peakFall = Math.min(this.peakFall, b.vy);
      if (b.wall) this.lastWall = { ...b.wall, at: g.time };
      if (st === 'air') {
        if (this.coyote > 0 && this.jumpBuf > 0) { this.launch(MOVE.jumpSpeed); return this.post(dt, prevYaw); }
        if (this.tryLedge()) return this.post(dt, prevYaw);
        if (this.trySwing()) return this.post(dt, prevYaw);   // plan 13: poles and ropes
        if (this.tryZip()) return this.post(dt, prevYaw);     // plan 14: zip lines
        if (g.toys && g.toys.tryBoard(this)) return this.post(dt, prevYaw);   // plan 20: into the trolley
        const lw = this.lastWall;
        if (this.jumpBuf > 0 && lw && g.time - lw.at < MOVE.wallKickWindow && this.t > 0.12) {
          this.jumpBuf = 0;
          this.yaw = Math.atan2(lw.nx, lw.nz);
          b.vx = lw.nx * MOVE.wallKickPush;
          b.vz = lw.nz * MOVE.wallKickPush;
          this.launch(MOVE.wallKickUp);
          this.lastWall = null;
          g.fx.dust(b.x - lw.nx * 0.3, b.y + 1, b.z - lw.nz * 0.3, 6);
          g.hud.popup('WALL KICK!', '#ffd23f');
          g.audio.play('wallkick');
          return this.post(dt, prevYaw);
        }
        // plan 02: jump off within 0.1 s after a wall run ends (the wall-run numbers, not a full jump)
        const we = this.wallRunEnd;
        if (we && this.jumpBuf > 0 && g.time - we.at < WALLRUN.grace) { this.wallJump(we.nx, we.nz, we.tx, we.tz); return this.post(dt, prevYaw); }
        if (this.tryWallRun(w)) return this.post(dt, prevYaw);
        if (I.punchPressed && hasMove('riseKick')) {   // plan 07: J in the air on a launched thug is an air punch
          const jt = this.juggleTarget();
          if (jt) { this.airPunch(jt); return this.post(dt, prevYaw); }
        }
        const kEarly = !this.kUsed && this.kAt != null && this.airAnim === 'jumpAir' && this.t < 0.4 && this.kAt >= (this.jumpAt ?? 0) - 0.3 && !I.punchPressed;   // pressed in the crouch or the first moment up
        const kHeld = I.kickHeld && !I.punchPressed && this.t > 0.16 && b.vy < 4.2 && this.airAnim === 'jumpAir';      // held since before the jump: near its top
        if ((I.punchPressed || I.kickPressed || kEarly || kHeld) && !this.airAttackUsed && this.c.moves.airKick && this.t > 0.08) {
          if (I.punchPressed && !I.kickPressed && this.c.moves.flyPunch) this.startFlyPunch(); else this.startAirKick();
          return this.post(dt, prevYaw);
        }
        if (I.slidePressed && this.canPound()) { this.startPound(); return this.post(dt, prevYaw); }   // plan 08
        // (18 Dec: the back flip's last pose, legs down, is held for the last 1.6 m)
        const flipHeld = this.airAnim === 'wallBackFlip' && b.y - groundBelow(b.x, b.y + 0.05, b.z, cols) < 1.6;
        if (this.airAnim !== 'fall' && this.c.done && !flipHeld) { this.airAnim = 'fall'; this.c.play('fall', { fade: 0.2 }); }
      } else {
        if (this.move === 'bicycleKick') this.bicycleStep(dt);
        else if (this.move === 'airKick' && this.holdKick && !this.wrKick) {
          if (!I.kickHeld) this.holdKick = false;
          else if (Math.max(this.t, g.time - (this.kAt ?? g.time)) >= AIRMOVES.holdAt && this.c.moves.bicycleKick) this.startBicycle();
        }
        if (this.state === 'airKick' && !(this.move === 'airKick' && this.holdKick && !this.wrKick)) this.checkStrikes();   // (tap or hold isn't decided yet: the jump kick's blow waits)
      }
      if (b.grounded) {
        if (b.ground && b.ground.bounce && st === 'air' && this.bounce(b.ground) !== false) return this.post(dt, prevYaw);
        this.land(st === 'airKick' && this.state === 'airKick' ? this.move : false);
      }
      return this.post(dt, prevYaw);
    }

    if (st === 'swing') {
      // plan 13: on a pole or a rope (no collisions: poles and ropes hang over open space)
      const sw = this.sw;
      sw.t += dt;
      const x0 = b.x, y0 = b.y, z0 = b.z;
      this.swingPose();
      b.vx = (b.x - x0) / Math.max(dt, 1e-4); b.vy = (b.y - y0) / Math.max(dt, 1e-4); b.vz = (b.z - z0) / Math.max(dt, 1e-4);
      b.grounded = false;
      this.swingKicks();
      if (I.jumpPressed && sw.t > 0.1) { this.swingRelease(); return this.post(dt, prevYaw); }
      if (I.slidePressed) { this.swingDrop(); return this.post(dt, prevYaw); }
      if (sw.t >= sw.maxT) { this.swingDrop(); return this.post(dt, prevYaw); }   // after 3 full swings he drops by himself
      return this.post(dt, prevYaw);
    }

    if (st === 'zip') {
      // plan 14: sliding down a line; speeds up to the top speed, lets go by itself at the end
      const z = this.zp, Z = z.Z;
      z.v = Math.min(ZIP.top, z.v + ZIP.accel * dt);
      z.t += dt;
      if (I.jumpPressed && z.t > 0.08) { this.zipLetGo(ZIP.hop); return this.post(dt, prevYaw); }
      if (I.slidePressed) { this.zipDrop(); return this.post(dt, prevYaw); }
      // something solid ahead: let go 0.5 m before it
      if (this.zipBlocked(z.s + ZIP.stopAhead)) { g.swing.log.zipStops++; this.zipLetGo(0); return this.post(dt, prevYaw); }
      z.s = Math.min(Z.len, z.s + z.v * dt);
      const x0 = b.x, y0 = b.y, z0 = b.z;
      this.zipPose();
      b.vx = (b.x - x0) / Math.max(dt, 1e-4); b.vy = (b.y - y0) / Math.max(dt, 1e-4); b.vz = (b.z - z0) / Math.max(dt, 1e-4);
      b.grounded = false;
      // washing flies off as he passes
      for (const it of Z.items) if (!it.broken && Math.hypot(it.center.x - b.x, it.center.z - b.z) < 0.8 && Math.abs(it.center.y - (b.y + 1.8)) < 1.0) { g.breakables.hit(it, { full: true }); g.swing.log.washing++; }
      if (this.zipKick()) return this.post(dt, prevYaw);
      z.buzz -= dt;
      if (z.buzz <= 0) { g.audio.play('zip'); z.buzz = 2.4 / z.v; }
      if (z.s >= Z.len - 0.02) { g.swing.log.zipEnds++; this.zipLetGo(0); }   // the end: he lets go and lands running (or rolls from 2 m up)
      return this.post(dt, prevYaw);
    }

    if (st === 'wallRun') {
      // plan 08: all 24 seals: a gold trail on the wall run
      if (hasMove('gold') && (this.goldT = (this.goldT || 0) - dt) <= 0) { this.goldT = 0.05; g.fx.gold(b.x, b.y + 1.0, b.z, 2); }
      const r = this.wr;
      r.t += dt;
      // (plan 31: a direction pressed just before Space during a climb is still a side leap, not the sideways run's jump)
      if (this.jumpBuf > 0) { if (r.dir && !(r.fromUp && r.t < WALLRUN.leapWindow)) this.wallJump(r.nx, r.nz, r.tx, r.tz); else this.wallLeap(w); return this.post(dt, prevYaw); }
      if (I.kickPressed && this.c.moves.airKick) { this.wallKick(); return this.post(dt, prevYaw); }
      // (15 Dec) the keys steer: holding along the wall runs that way (from a grab, or turning round mid-run);
      // letting go keeps him running the way he's going
      const wa = w.x * -r.nz + w.z * r.nx;
      if (w.mag > 0.3 && Math.abs(wa) >= Math.sin(WALLRUN.grabCone * Math.PI / 180) * w.mag && Math.sign(wa) !== r.dir && !r.dir) { r.fromUp = true; r.up = false; this.wallRunGo(Math.sign(wa)); }   // (16 Dec, the user: a sideways run keeps its way; holding the other way doesn't turn him round)
      if (r.up) {
        // plan 31: running up the wall, quick at first and slowing to a stop 2.2 m up; a ledge in reach is grabbed
        const u = Math.min(1, r.t / WALLRUN.upTime);
        b.vx = -r.nx * 0.6; b.vz = -r.nz * 0.6; b.vy = (2 * WALLRUN.upRise / WALLRUN.upTime) * (1 - u);
        moveBody(b, dt, cols, { stepUp: 0.05 });
        const vy = b.vy; b.vy = 0;
        if (this.tryLedge()) { this.wr = null; return this.post(dt, prevYaw); }
        b.vy = vy;
        if (Math.floor((r.t - dt) * 8) !== Math.floor(r.t * 8)) { g.fx.dust(b.x - r.nx * 0.3, b.y + 0.2, b.z - r.nz * 0.3, 2); g.audio.play('step'); }
        if (!this.wallBeside(r.nx, r.nz)) {
          // over the top of the wall: a little hop onto it (or past it)
          this.endWallRun(); b.vy = WALLRUN.overTopUp; b.vx = -r.nx * WALLRUN.overTopIn; b.vz = -r.nz * WALLRUN.overTopIn;
          return this.post(dt, prevYaw);
        }
        if (u >= 1) { r.up = false; r.t = 0; this.c.play(this.c.moves.wallHold ? 'wallHold' : 'fall', { fade: 0.15 }); }   // then holds on, as from a grab (15 Dec: the Wall Hold clip)
        return this.post(dt, prevYaw);
      }
      if (!r.dir) {
        // holding on: slides down slowly, lets go after a moment
        b.vx = -r.nx * 0.6; b.vz = -r.nz * 0.6; b.vy = -WALLRUN.grabSlide;
        moveBody(b, dt, cols, { stepUp: 0.05 });
        if (b.grounded) { this.wr = null; this.land(false); return this.post(dt, prevYaw); }
        if (r.t >= WALLRUN.grabTime || !this.wallBeside(r.nx, r.nz)) this.endWallRun();
        return this.post(dt, prevYaw);
      }
      // along the wall, pressed lightly into it so the contact holds; the height sinks 0.3 m over the run
      const u = Math.min(1, r.t / WALLRUN.time);
      const yWant = r.y0 - WALLRUN.sink * u * u;
      b.vx = r.tx * WALLRUN.speed - r.nx * 0.6;
      b.vz = r.tz * WALLRUN.speed - r.nz * 0.6;
      b.vy = (yWant - b.y) / dt;
      moveBody(b, dt, cols, { stepUp: 0.05 });
      r.dist += WALLRUN.speed * dt;
      if (Math.floor((r.t - dt) * 7) !== Math.floor(r.t * 7)) { g.fx.dust(b.x - r.nx * 0.3, b.y + 0.15, b.z - r.nz * 0.3, 2); g.audio.play('step'); }
      if (b.grounded) { this.wr = null; this.land(false); return this.post(dt, prevYaw); }
      if (r.t >= WALLRUN.time || r.dist >= r.max || !this.wallBeside(r.nx, r.nz)) this.endWallRun();
      return this.post(dt, prevYaw);
    }

    // plan 20: riding the trolley (toys.js moves him); Space jumps out
    if (st === 'trolley') {
      if (!this.trolley) { this.setState('ground'); return this.post(dt, prevYaw); }
      if (I.jumpPressed) { g.toys.jumpOut(this); return this.post(dt, prevYaw); }
      return this.post(dt, prevYaw);
    }
    // ---------- plan 08 states ----------
    if (st === 'pound') {
      b.vy -= MOVE.gravityDown * dt;
      b.vy = Math.max(b.vy, -MOVE.maxFall * 1.4);
      b.vx *= Math.max(0, 1 - dt * 4); b.vz *= Math.max(0, 1 - dt * 4);
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      if (b.grounded) {
        // a pound onto a bouncer is just a big bounce (no ring)
        if (b.ground && b.ground.bounce) { this.setState('air'); if (this.bounce(b.ground) !== false) return this.post(dt, prevYaw); }
        this.poundLand();
      }
      return this.post(dt, prevYaw);
    }
    if (st === 'spin') {
      const T = SEALMOVES.spinTime;
      const own = this.c.moves.spinKick?.own;   // (18 Dec: the Hurricane Kick clip turns him itself; once round, then his guard)
      if (this.t < T && !own) this.yaw = this.spinYaw0 + (this.t / T) * Math.PI * 2;
      if (own && this.t >= T && this.c.current === 'spinKick') this.c.play('guard', { fade: 0.2 });
      if (this.t > 0.08 && this.t < T) {
        _p.set(b.x, b.y + 1.0, b.z);
        g.strikeAt(_p, this, { heavy: true, dmg: SEALMOVES.spinDamage, spin: true, radius: SEALMOVES.spinRadius - 0.17, noSmash: true });
      }
      // (18 Dec) he travels with the spin, up to the thug in front of him (the first kick has just pushed him back)
      const near = this.t < T * 0.8 ? g.nearestThug(b.x, b.z, 3.0, this.spinYaw0, 1.2) : null, nd = near ? Math.hypot(near.b.x - b.x, near.b.z - b.z) : 0;
      if (near && nd > 1.0) { const v = Math.min(5, (nd - 0.95) * 10); b.vx = (near.b.x - b.x) / nd * v; b.vz = (near.b.z - b.z) / nd * v; }
      else { b.vx *= Math.max(0, 1 - dt * 8); b.vz *= Math.max(0, 1 - dt * 8); }
      b.vy -= MOVE.gravityDown * dt;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      if (this.t >= T + SEALMOVES.spinRecover) { this.setState(b.grounded ? 'ground' : 'air'); this.c.play(b.grounded ? 'loco' : 'fall', { fade: 0.2 }); }
      return this.post(dt, prevYaw);
    }
    if (st === 'cthrow') {
      b.vx *= Math.max(0, 1 - dt * 9); b.vz *= Math.max(0, 1 - dt * 9);
      b.vy -= MOVE.gravityDown * dt;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      if (this.t >= 0.45) { this.setState(b.grounded ? 'ground' : 'air'); this.c.play(b.grounded ? 'loco' : 'fall', { fade: 0.2 }); }
      return this.post(dt, prevYaw);
    }

    if (st === 'attack') {
      const m = this.c.moves[this.move];
      // plan 08: K kept held 0.4 s after a kick turns it into the spin kick
      if (this.move === 'kick' || this.move === 'leg1') {
        this.kickHold = I.kickHeld ? (this.kickHold || 0) + dt : -99;
        if (this.kickHold >= SEALMOVES.spinHold && this.canSpin()) { this.startSpin(); return this.post(dt, prevYaw); }
        // (18 Dec) K a moment before the jump: the kick gives way to the jump, and K goes on as the air kick
        if (this.move === 'leg1' && this.t < (I.kickHeld ? SEALMOVES.spinHold : 0.2) && this.jumpBuf > 0 && b.grounded) { this.resetCombo(); this.kUsed = false; this.startSquat(); return this.post(dt, prevYaw); }
      }
      const s0 = m.strikes[0];
      // hold the lunge through the wind-up, then plant the feet
      if (!s0 || this.c.time > s0.t) { if (m.strikes.length > 1) this.flurryStep(dt, m); b.vx *= Math.max(0, 1 - dt * 9); b.vz *= Math.max(0, 1 - dt * 9); }
      b.vy -= MOVE.gravityDown * dt;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      this.checkStrikes();
      const t = this.c.time;
      const s = m.strikes[0];
      const cancel = m.cancel ?? (s ? s.t + 0.14 : m.clip.duration * 0.4);
      // (18 Dec) up to two presses wait their turn, so quick taps (J J K) all count
      if (this.presses.length < 2 && this.t > 0.03) { if (I.punchPressed) this.presses.push('punch'); else if (I.kickPressed) this.presses.push('kick'); }
      // (18 Dec, the user: holding attacks) J or the left button kept down: the next punch comes by itself
      if (!this.presses.length && this.punchHold > 0.3 && t >= cancel && /^(jab|swing)/.test(this.move)) this.presses.push('punch');
      // plan 07: jump within 0.3 s after the rising kick lands (cuts its recovery)
      if (this.move === 'riseKick' && this.riseHitAt != null && g.time - this.riseHitAt <= JUGGLE.jumpWindow && this.jumpBuf > 0) {
        this.jumpBuf = 0; this.launch(MOVE.jumpSpeed); return this.post(dt, prevYaw);
      }
      // (18 Dec) after the third punch K goes straight on, but J starts over only once he has recovered: mashing J leaves an opening
      const again = this.presses[0] === 'punch' && this.stageJ >= 3 && t < (m.end ?? 0);
      if (this.presses.length && !again && t >= cancel && this.move !== 'leg3' && this.move !== 'kick' && this.move !== 'riseKick') {
        const next = this.presses.shift();
        // plan 07 (2 seals): the rising kick. (18 Dec: was J, J, K; now J, J, J, K with all three landed, so punches and kicks mix freely)
        if (next === 'kick' && this.stageJ === 3 && this.stageK === 0 && (this.chainLanded || 0) >= 3 && hasMove('riseKick')) { this.startAttack('riseKick'); this.stageK = 3; this.chain++; } else this.comboNext(next);
        return this.post(dt, prevYaw);
      }
      const endAt = m.end ?? m.clip.duration - (this.move === 'kick' || this.move === 'riseKick' ? 0.12 : 0.3);
      if (t >= endAt || (!b.grounded && this.move !== 'riseKick')) {   // (the rising kick's hop leaves the ground)
        this.comboAt = ['leg3', 'kick', 'riseKick'].includes(this.move) ? null : g.time; this.presses = [];   // (18 Dec) a little late still goes on with the combo
        this.setState(b.grounded ? 'ground' : 'air');
        if (!b.grounded) { this.airAnim = 'fall'; this.c.play('fall', { fade: 0.2 }); }
        else this.c.play('loco', { fade: 0.22 });
      }
      return this.post(dt, prevYaw);
    }

    if (st === 'slide') {
      const k = Math.exp(-1.7 * dt * (g.hazards && g.hazards.gripAt(b) < 1 ? 1 / 1.3 : 1) / (g.weather ? g.weather.slideFactor(b) : 1));   // plan 19: 30% further on ice; plan 24: 15% on the wet deck
      b.vx *= k; b.vz *= k;
      let sp = Math.hypot(b.vx, b.vz);
      // only once the slide has slowed down, and only under a ceiling: open-floor slides are unchanged
      const low = sp < SLIDE_CRAWL && !spaceClear(b.x, b.y + MOVE.stepUp, b.y + MOVE.height, b.z, b.r * 0.9, cols);
      const turn = low ? 3.0 : 1.2;   // and steer faster, so a crawl that faces a wall can turn back out
      if (w.mag > 0.3) this.yaw += clamp(angDiff(this.yaw, Math.atan2(w.x, w.z)), -turn * dt, turn * dt);
      if (low) sp = SLIDE_CRAWL;
      b.vx = Math.sin(this.yaw) * sp; b.vz = Math.cos(this.yaw) * sp;
      b.vy -= MOVE.gravityDown * dt;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      if (this.t < MOVE.slideTime * 0.65) {
        this.c.boneWorld('LeftToeBase', _p);
        g.strikeAt(_p, this, { trip: true, dmg: 1, key: 'slide', radius: 0.7 });
      }
      if (this.t > 0.2 && this.t % 0.1 < dt) g.fx.dust(b.x, b.y + 0.05, b.z, 1);
      if (this.t >= MOVE.slideTime && spaceClear(b.x, b.y + MOVE.stepUp, b.y + MOVE.height, b.z, b.r * 0.9, cols)) {
        b.h = MOVE.height;
        this.setState('ground');
        this.c.play('loco', { fade: 0.2 });
      }
      if (!b.grounded && this.t > 0.15) { b.h = MOVE.height; this.setState('air'); this.airAnim = 'fall'; this.c.play('fall', { fade: 0.2 }); }
      return this.post(dt, prevYaw);
    }

    if (st === 'hang') {
      const L = this.ledge;
      b.x = L.rootX; b.z = L.rootZ; b.y = L.rootY;
      b.vx = b.vy = b.vz = 0;
      const toward = w.x * L.fx + w.z * L.fz;
      if (this.t > 0.18 && (I.jumpPressed || toward > 0.5)) {
        this.setState('climbUp');
        this.c.play('climbUp', { fade: 0.06, rate: MOVE.climbUpRate });
        g.audio.play('grab');
      } else if (this.t > 0.18 && toward < -0.5) {
        this.letGo();
      }
      return this.post(dt, prevYaw);
    }

    if (st === 'climbUp') {
      const L = this.ledge;
      b.x = L.rootX; b.z = L.rootZ; b.y = L.rootY;
      if (this.c.done) {
        const P = this.c.moves.climbUp.place;
        const cs = Math.cos(this.yaw), sn = Math.sin(this.yaw);
        b.x = L.rootX + cs * P.endX + sn * P.endZ;
        b.z = L.rootZ - sn * P.endX + cs * P.endZ;
        b.y = L.top;
        b.vx = b.vy = b.vz = 0;
        b.grounded = true;
        this.setState('ground');
        this.c.play('loco', { fade: 0.0 });
        this.c.setLocoSpeed(0);
        g.fx.dust(b.x, b.y + 0.05, b.z, 4);
      }
      return this.post(dt, prevYaw);
    }

    if (st === 'ladder') {
      const L = this.ladder;
      const dir = I.rawY;
      this.climbY += dir * MOVE.climbSpeed * dt;
      const maxClimb = L.y1 - L.y0 - 1.05;
      if (this.climbY >= maxClimb) {
        this.climbY = maxClimb;
        this.setState('ladderTop');
        this.topFrom = { x: b.x, y: L.y0 + this.climbY, z: b.z };
        this.c.setProcedural(null, 0, 0.45);
        this.c.play('loco', { fade: 0.4 });
        this.c.setLocoSpeed(0);
        g.audio.play('grab');
      } else if (this.climbY <= 0 && dir < 0) {
        this.climbY = 0;
        b.y = L.y0;
        this.c.setProcedural(null, 0, 0.15);
        this.setState('ground');
        this.c.play('loco', { fade: 0.2 });
      } else if (I.jumpPressed) {
        this.c.setProcedural(null, 0, 0.1);
        this.yaw = Math.atan2(L.nx, L.nz);
        b.vx = L.nx * 3.4; b.vz = L.nz * 3.4;
        this.launch(5.2);
      }
      b.y = L.y0 + this.climbY;
      if (this.c.moves.ladder) this.c.setRate((dir * MOVE.climbSpeed) / (this.c.moves.ladder.climbRate || 1));
      if (dir !== 0 && Math.floor(this.climbY / L.rung) !== Math.floor((this.climbY - dir * MOVE.climbSpeed * dt) / L.rung)) g.audio.play('rung');
      return this.post(dt, prevYaw);
    }

    if (st === 'ladderTop') {
      const L = this.ladder, f = this.topFrom;
      const u = Math.min(1, this.t / 0.55);
      const up = 1 - Math.pow(1 - Math.min(1, u * 1.6), 2);
      const fwd = u < 0.35 ? 0 : (u - 0.35) / 0.65;
      b.x = f.x + (L.exit.x - f.x) * fwd;
      b.z = f.z + (L.exit.z - f.z) * fwd;
      b.y = f.y + (L.exit.y - f.y) * up;
      if (u >= 1) { b.vx = b.vy = b.vz = 0; b.grounded = true; this.setState('ground'); }
      return this.post(dt, prevYaw);
    }

    if (st === 'roll') {
      // after 0.4 s the roll can be cut into a jump or an attack (the old heavy landing locked for 0.42 s)
      if (this.t > 0.4 && b.grounded) {
        if (this.atkBuf && !I.punchPressed && !I.kickPressed) { this.pressAttack(this.atkBuf.name); return this.post(dt, prevYaw); }   // combat pillar
        if (I.punchPressed) { this.pressAttack('punch'); return this.post(dt, prevYaw); }
        if (I.kickPressed) { this.pressAttack('kick'); return this.post(dt, prevYaw); }
        if (this.jumpBuf > 0) { this.startSquat(); return this.post(dt, prevYaw); }
      }
      const u = Math.min(1, this.t / this.rollTime);
      let sp = this.rollSpeed * (1 - u * 0.7);
      // never roll off an edge
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      if (groundBelow(b.x + fx * 0.45, b.y + 0.3, b.z + fz * 0.45, cols, 0.1) < b.y - 0.45) sp = 0;
      b.vx = fx * sp; b.vz = fz * sp;
      b.vy -= MOVE.gravityDown * dt;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      if (u >= 1) { this.setState('ground'); this.c.play('loco', { fade: 0.2 }); }
      else if (!b.grounded && this.t > 0.12) { this.setState('air'); this.airAnim = 'fall'; this.jumpCut = true; this.peakFall = 0; this.c.play('fall', { fade: 0.2 }); }
      return this.post(dt, prevYaw);
    }

    if (st === 'vault') {
      const V = this.vault, u = Math.min(1, this.t / V.T);
      b.x = V.x0 + (V.x1 - V.x0) * u;
      b.z = V.z0 + (V.z1 - V.z0) * u;
      // feet clear the top at the middle of the vault
      const base = V.y0 + (V.y1 - V.y0) * u;
      const lift = Math.max(0, V.top + 0.06 - (V.y0 + V.y1) / 2);
      b.y = base + lift * 4 * u * (1 - u) * 1.0;
      const vb = MOVE.runSpeed * 0.9 * ((g.area && g.area.runBoost) || 1); b.vx = V.dx * vb; b.vz = V.dz * vb; b.vy = 0;
      if (u >= 1) {
        b.y = V.y1;
        b.grounded = true;
        this.setState('ground');
        this.c.play('loco', { fade: 0.18 });
        g.fx.dust(b.x, b.y + 0.05, b.z, 4);
        g.audio.play('land');
      }
      return this.post(dt, prevYaw);
    }

    if (st === 'airKickLand' || st === 'hit') {
      b.vx *= Math.max(0, 1 - dt * 5); b.vz *= Math.max(0, 1 - dt * 5);
      b.vy -= MOVE.gravityDown * dt;
      moveBody(b, dt, cols, { stepUp: MOVE.stepUp });
      const limit = st === 'hit' ? 0.62 : this.c.duration / Math.max(0.1, this.c.actions[this.c.current]?.timeScale || 1) - 0.12;
      if (this.t >= limit || (st === 'airKickLand' && this.c.done)) {
        this.setState(b.grounded ? 'ground' : 'air');
        if (b.grounded) this.c.play('loco', { fade: 0.25 }); else { this.airAnim = 'fall'; this.c.play('fall', { fade: 0.2 }); }
      }
      return this.post(dt, prevYaw);
    }
    return this.post(dt, prevYaw);
  }

  land(fromAirKick) {
    const g = this.g, b = this.b;
    this.noSteer = 0;
    // plan 12: a mattress or the inside of a dumpster is always a soft landing (no roll, no heavy landing)
    const soft = b.ground && (b.ground.bounceKind === 'mattress' || b.ground.bounceKind === 'binSoft');
    const impact = soft ? Math.min(-this.peakFall, MOVE.landSoft - 0.01) : -this.peakFall;
    this.airAttackUsed = false;
    this.wallRunUsed = false;   // plan 02: one wall run per time in the air
    this.wrKick = false;
    this.wallRunEnd = null;
    if (this.airAnim === 'wallBackFlip' && this.c.moves.wallBackFlipLand && !this.stumble) {   // (18 Dec) the back flip's own landing, from any height
      const hard = impact > MOVE.landHard;
      g.fx.dust(b.x, b.y + 0.05, b.z, hard ? 10 : 5); g.audio.play(hard ? 'landHard' : 'land');
      if (hard) g.cam.shake = Math.max(g.cam.shake, 0.12);
      this.setState('land'); this.hardLand = hard; this.airAnim = 'fall';
      this.c.play('wallBackFlipLand', { fade: 0.06, rate: 1.25 });
      return;
    }
    if (this.stumble) {
      // a scripted moment with a late or early press ends in a heavy, clumsy landing (moments.js)
      this.stumble = false;
      g.fx.dust(b.x, b.y + 0.05, b.z, 10);
      g.audio.play('landHard');
      this.hardLand = true;
      this.setState('land');
      this.c.play(this.c.moves.landHard ? 'landHard' : 'jumpLand', { fade: 0.05 });
      g.cam.shake = Math.max(g.cam.shake, 0.2);
      return;
    }
    g.fx.dust(b.x, b.y + 0.05, b.z, impact > MOVE.landHard ? 10 : 4);
    g.audio.play(impact > MOVE.landHard ? 'landHard' : 'land');
    if (fromAirKick === 'flyPunch' && this.c.moves.flyPunchLand) {   // (18 Dec) onto the left foot, both fists back up
      this.setState('airKickLand');
      this.c.play('flyPunchLand', { fade: 0.05, rate: 1.5 });
      return;
    }
    if (fromAirKick === 'airKick' && this.c.moves.airKickLand) {
      this.setState('airKickLand');
      this.c.play('airKickLand', { fade: 0.06, rate: 1.35 });
      return;
    }
    if ((this.airAnim === 'flip' || this.airAnim === 'wallBackFlip') && this.c.moves.flipLand && impact < MOVE.landHard) {   // (15 Dec: the wall back flip has its own clip now, and still lands like a flip)
      this.setState('land');
      this.hardLand = false;
      this.c.play('flipLand', { fade: 0.08, rate: 1.4 });
      return;
    }
    if (impact > MOVE.landHard && this.c.moves.roll && Math.hypot(b.vx, b.vz) > 2.2 && this.wish().mag > 0.3) {
      this.startRoll();
      g.cam.shake = Math.max(g.cam.shake, 0.1);
      return;
    }
    if (impact > MOVE.landHard) {
      this.hardLand = true;
      this.setState('land');
      if (this.c.moves.landHard) this.c.play('landHard', { fade: 0.05 });
      else this.c.play('jumpLand', { fade: 0.05, rate: 0.85 });
      g.cam.shake = Math.max(g.cam.shake, 0.18);
    } else if (impact > MOVE.landSoft) {
      this.hardLand = false;
      this.setState('land');
      this.c.play('jumpLand', { fade: 0.06, rate: 1.5 });
    } else {
      this.setState('ground');
      this.c.play('loco', { fade: 0.12 });
    }
  }

  footsteps(dt) {
    const sp = Math.hypot(this.b.vx, this.b.vz);
    if (sp < 1.2) { this.stepT = 0; return; }
    this.stepT = (this.stepT || 0) + dt * (sp / 2.6);
    if (this.stepT > 1) { this.stepT -= 1; this.g.audio.play('step'); }
  }

  saveSafe(dt) {
    this.safeTimer += dt;
    if (this.safeTimer < 0.3) return;
    this.safeTimer = 0;
    const b = this.b, cols = this.g.level.colliders;
    if (!b.ground || !b.ground.occluder) return;
    for (const [ox, oz] of [[0.7, 0], [-0.7, 0], [0, 0.7], [0, -0.7]]) {
      if (Math.abs(groundBelow(b.x + ox, b.y + 0.1, b.z + oz, cols) - b.y) > 0.05) return;
    }
    this.lastSafe = { x: b.x, y: b.y, z: b.z };
  }

  post(dt, prevYaw) {
    const b = this.b, c = this.c;
    // plan 02: touching the ground in any state (a hit, a respawn, a slide) allows the next wall run
    if (b.grounded && this.state !== 'wallRun') { this.wallRunUsed = false; this.wrKick = false; this.wrLastCol = null; }
    if (b.y < this.g.level.fallY) this.respawn();
    c.root.position.set(b.x, b.y, b.z);   // (on a swing afterAnim moves it on, the hands to the grip)
    c.root.rotation.y = this.yaw;
    // (16 Dec) the Wall Run clip is one-sided, so for the other side he is drawn mirrored (left and right swapped).
    // (17 Dec, the user: "now both sides are broken": the clip is made for a wall on Kai's LEFT; 16 Dec had it the wrong
    // way round, which broke the good side too) mirrored when the wall is on his right
    const wrr = this.state === 'wallRun' && this.wr;
    const mirror = !!(wrr && wrr.dir && c.moves.wallRun && Math.cos(this.yaw) * wrr.nx - Math.sin(this.yaw) * wrr.nz > 0);
    c.root.scale.x = mirror ? -Math.abs(c.root.scale.x) : Math.abs(c.root.scale.x);
    this.wrMirror = mirror;
    // lean into turns while running
    const turn = angDiff(prevYaw, this.yaw) / Math.max(dt, 1e-4);
    const sp = Math.hypot(b.vx, b.vz);
    const want = this.state === 'ground' ? clamp(-turn * sp * 0.012, -0.2, 0.2) : this.state === 'wallRun' && this.wr ? this.wr.lean : 0;
    this.lean += (want - this.lean) * Math.min(1, dt * 8);
    c.tilt.rotation.z = this.lean;
    const onSw = this.state === 'swing' && !!this.sw, tilt = onSw ? this.sw.tilt : this.state === 'zip' && this.zp ? -this.zp.th : 0;
    if (onSw !== !!this.tiltSw) { this.tiltSw = onSw; this.tiltOff = c.tilt.rotation.x - tilt; this.tiltT = 0; }   // (18 Dec) the turn eases in and out
    if (this.tiltOff) { this.tiltT += dt; const u = Math.min(1, this.tiltT / (onSw ? 0.2 : 0.25)); this.tiltOff *= b.grounded || u >= 1 ? 0 : 1; c.tilt.rotation.x = tilt + (this.tiltOff || 0) * (1 - u * u * (3 - 2 * u)); } else c.tilt.rotation.x = tilt;   // plans 13/14 (the hand point is kept by swingPose / zipPose)
    // keep the ladder stand-in fed
    if (this.state === 'ladder' && !c.moves.ladder) c.setProcedural((S) => ladderClimb(S, { climbed: this.climbY, rung: this.ladder.rung }), 1, 0.12);
  }
}
