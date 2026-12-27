// Plan 27: small side jobs. People in the street ask Kai for a quick favour (two per area, six in all).
// - A giver stands with a "!" over their head and calls "PSST! KID!" when Kai is within 6 m.
// - Q or I next to them: a two-line request in a bubble; Q or I again accepts; walking away declines.
// - The objective line switches to the job (with its timer); the mission line comes back when it ends.
// - Success: coins and a thank-you. Failure: "MAYBE LATER." (retry at once). Done jobs are saved; their
//   giver stays and says thanks. All six done: plan 26's pyjamas are half price.
// - Never needed; never during a fight (an enemy within 8 m), a boss or another job; a mission fight that
//   starts during a job ends it quietly. A job whose place isn't open yet doesn't offer itself.
// - Carrying (the cat, the bowl, a lantern): Kai runs, jumps and climbs at full speed (the thing goes onto
//   his back to climb) but can't punch, kick, guard or hold a prop. A hit makes him drop it (the cat jumps
//   back to the roof; the bowl spills, as does a slide or a roll).
// - Givers can't be hit or pushed, enemies ignore them, and they stand on the north side, off the path.
// Specs: W.giver(id, e, h, n, { look, yaw }) in the area's build, and the job table below.
import { THREE } from '../setup.js';
import { ps1Material } from '../ps1/material.js';
import { Character } from '../anim/rig.js';
import { drawText } from './font.js';
import { filmMode } from './strings.js';
import { loadSave, markDone, addCoins } from './save.js';
import { objectAtlas, lookMeshes, box, cyl, tube, ball } from './looks.js';
// build step 28: the job items' new look (a real cat, a noodle bowl, paper lanterns, crates of ice)
let OLD_LOOK = false;
try { OLD_LOOK = new URLSearchParams(location.search).has('oldlook'); } catch { /* node */ }
const LMAT = {};
const lookMat = (which) => LMAT[which] || (LMAT[which] = ps1Material({ map: objectAtlas(), baked: true, lit: which !== 'glow' }));
const JOB_LOOKS = {
  cat: [
    ball(0, 0.13, 0, 0.13, 'fur', 0xf0a858, { sx: 1.35, sy: 0.75, sz: 0.75, w: 7, h: 4 }),
    ball(0.2, 0.25, 0, 0.085, 'fur', 0xf0a858, { w: 6, h: 4 }),
    box(0.19, 0.31, -0.065, 0.24, 0.37, -0.03, 'noise', 0xe08840), box(0.19, 0.31, 0.03, 0.24, 0.37, 0.065, 'noise', 0xe08840),
    box(0.27, 0.25, -0.04, 0.29, 0.27, -0.02, 'dark'), box(0.27, 0.25, 0.02, 0.29, 0.27, 0.04, 'dark'),
    tube([-0.16, 0.12, 0], [-0.24, 0.32, 0.04], 0.022, 'fur', 0xe09848, { caps: 'top' }),
    ...[[0.1, -0.06], [0.1, 0.06], [-0.1, -0.06], [-0.1, 0.06]].map(([x, z]) => cyl(x, z, 0, 0.06, 0.025, 'fur', 0xf8f0e8, { seg: 5 })),
  ],
  bowl: [cyl(0, 0, -0.06, 0.12, 0.1, 'porcelain', 0xffffff, { r2: 0.16, cap: 'noodles', seg: 10 }), box(0.04, 0.06, -0.12, 0.06, 0.08, 0.12, 'woodDark'), box(0.08, 0.06, -0.12, 0.1, 0.08, 0.12, 'woodDark')],
  lantern: [
    cyl(0, 0, -0.17, 0.06, 0.1, 'lantern', 0xffffff, { r2: 0.16, seg: 10, caps: false, glow: true }),
    cyl(0, 0, -0.11, 0.22, 0.16, 'lantern', 0xffffff, { seg: 10, caps: false, glow: true }),
    cyl(0, 0, 0.11, 0.06, 0.16, 'lantern', 0xffffff, { r2: 0.1, seg: 10, caps: false, glow: true }),
    cyl(0, 0, -0.2, 0.03, 0.09, 'gold', 0xffffff, { caps: 'both' }), cyl(0, 0, 0.17, 0.03, 0.09, 'gold', 0xffffff, { caps: 'both' }),
    tube([0, -0.2, 0], [0, -0.3, 0], 0.015, 'knot', 0xffffff),
  ],
  ice: [box(-0.25, -0.225, -0.25, 0.25, 0.225, 0.25, 'crate', 0xc8e8ff, { top: 'glass' }), box(-0.2, 0.225, -0.2, 0.2, 0.26, 0.2, 'glass', 0xffffff, { glow: true })],
};
const jobLook = (k) => lookMeshes(JOB_LOOKS[k], 0, lookMat, false);

export const JOB = { call: 6, talk: 1.6, leave: 4, busy: 8 };
const M = (w, h, d, color, lit = true) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), ps1Material({ color, lit }));

// the six jobs: [giver id, title, two request lines, coins, time limit (s, 0 = none)]
export const JOBS = {
  cat: { area: '1', giver: 'fong', title: 'BRING THE CAT DOWN', ask: ["MY CAT IS ON THE TEA", 'SHOP ROOF! BRING HER?'], coins: 40, time: 60 },
  noodles: { area: '1', giver: 'noodle', title: 'NOODLES, HOT', ask: ['TAKE THIS BOWL UP TO', 'THE MAN ON THE ROOF.'], coins: 45, time: 45 },
  thief: { area: '2', giver: 'cook', title: 'STOP, THIEF!', ask: ['HE TOOK MY WALLET!', 'CATCH HIM, QUICK!'], coins: 40, time: 40 },
  ice: { area: '2', giver: 'boatman', title: 'ICE FOR THE BOAT', ask: ['KICK FIVE ICE CRATES', 'ONTO MY SAMPAN, KID.'], coins: 50, time: 0 },
  lanterns: { area: '3', giver: 'lantern', title: 'LANTERNS UP', ask: ['THE WIND TOOK FOUR', 'LANTERNS. HANG THEM?'], coins: 50, time: 0 },
  gongs: { area: '3', giver: 'gong', title: 'RING THE THREE GONGS', ask: ['RING ALL THREE GONGS', 'IN 30 SECONDS!'], coins: 60, time: 30 },
};
const THANKS = ['THANK YOU, KAI!', 'YOU ARE A GOOD BOY.', 'COME BACK FOR TEA.'];

export class JobSystem {
  constructor(game, level, scene, area, opts) {
    this.g = game; this.L = level; this.scene = scene; this.area = area; this.opts = opts;   // opts: { lib, moves, rest }
    this.cur = null; this.carry = null; this.talk = null; this.log = [];
    this.givers = (level.W.givers || []).map((s) => this.makeGiver(s));
    this.jobs = Object.entries(JOBS).filter(([, j]) => j.area === area).map(([id, j]) => ({ id, ...j, done: (loadSave().jobs || []).includes(id) }));
    for (const j of this.jobs) j.g = this.givers.find((x) => x.id === j.giver);
    // a job whose place isn't open yet doesn't offer itself
    const A = () => game.area;
    for (const j of this.jobs) {
      if (j.id === 'thief') j.gate = () => !!(A() && A().isDone && A().isDone('kitchen'));
      if (j.id === 'ice') j.gate = () => !!(A() && A().L && A().L.gates && A().L.gates.pier && A().L.gates.pier.unlocked);
    }
    this.build();
  }

  // ---------- pieces ----------
  makeGiver(s) {
    const o = this.opts, ch = new Character(o.lib, o.moves, o.rest, s.look);
    ch.root.position.set(s.e, s.h, -s.n); ch.root.rotation.y = s.yaw || 0; ch.play('idle', { fade: 0 }); this.scene.add(ch.root);
    const bang = new THREE.Group(); const b1 = M(0.1, 0.32, 0.1, 0xffd23f, false); b1.position.y = 0.2; bang.add(b1); const b2 = M(0.1, 0.1, 0.1, 0xffd23f, false); bang.add(b2);
    bang.position.set(0, 2.15, 0); ch.root.add(bang);
    if (filmMode() && loadSave().finished) { const badge = M(0.22, 0.08, 0.02, 0xf0e040, false); badge.position.set(0.12, 1.3, 0.16); ch.root.add(badge); }   // the EXTRA badge
    return { ...s, ch, bang, x: s.e, y: s.h, z: -s.n, called: false };
  }
  build() {
    const sc = this.scene, W = this.L.W;
    const spot = (id) => (W.jobSpots || {})[id];
    for (const j of this.jobs) {
      if (j.id === 'cat') { const c = spot('cat'); j.home = { x: c[0], y: c[1], z: -c[2] }; j.item = this.catMesh(); j.item.position.set(j.home.x, j.home.y, j.home.z); sc.add(j.item); j.item.visible = !j.done; }
      if (j.id === 'noodles') { const r = spot('customer'); j.to = this.makeGiver({ id: 'customer', e: r[0], h: r[1], n: r[2], look: 'customer', yaw: 0 }); j.to.bang.visible = false; }
      if (j.id === 'thief') {
        j.path = spot('thiefPath').map(([e, n, vault]) => ({ x: e, z: -n, vault: !!vault }));
        const o = this.opts; j.runner = new Character(o.lib, o.moves, o.rest, 'thugAcrobat'); j.runner.root.visible = false; sc.add(j.runner.root);
      }
      if (j.id === 'ice') {
        j.spots = spot('ice').map(([e, n]) => ({ x: e, y: 0.15, z: -n }));
        j.crates = j.spots.map((p) => { const m = OLD_LOOK ? M(0.5, 0.45, 0.5, 0xd8eef8) : jobLook('ice'); m.visible = false; sc.add(m); return { m, home: p, x: p.x, y: p.y, z: p.z, vx: 0, vz: 0, state: 'home' }; });
        j.boat = (this.L.platforms || []).find((p) => p.motion && p.motion.axis === 'z' && p.collider.minX >= 8.9 && p.collider.maxX <= 12.1);
      }
      if (j.id === 'lanterns') {
        j.lanterns = spot('lanterns').map(([e, n, h]) => { const m = this.lanternMesh(); m.position.set(e, h + 0.16, -n); m.rotation.z = Math.PI / 2; sc.add(m); m.visible = false; return { m, home: { x: e, y: h + 0.16, z: -n }, state: 'home' }; });
        j.hooks = spot('hooks').map(([e, n, h]) => { const p = M(0.08, 2.2, 0.08, 0x5a4a3a); p.position.set(e, h + 1.1, -n); sc.add(p); const arm = M(0.5, 0.06, 0.06, 0x5a4a3a); arm.position.set(e + 0.2, h + 2.15, -n); sc.add(arm); return { x: e + 0.4, y: h, z: -n, full: false }; });
      }
      if (j.id === 'gongs') j.gongs = (this.g.toys ? this.g.toys.toys : []).filter((t) => t.kind === 'gong' && t.jobGong);
    }
  }
  catMesh() { if (!OLD_LOOK) return jobLook('cat'); const g = new THREE.Group(); const b = M(0.34, 0.2, 0.18, 0xe8a050); b.position.y = 0.12; g.add(b); const h = M(0.16, 0.15, 0.15, 0xe8a050); h.position.set(0.2, 0.25, 0); g.add(h); const t = M(0.04, 0.22, 0.04, 0xe8a050); t.position.set(-0.18, 0.25, 0); g.add(t); return g; }
  bowlMesh() { if (!OLD_LOOK) return jobLook('bowl'); const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.1, 0.12, 10), ps1Material({ color: 0xe8e4d8, lit: true })); g.add(b); const s = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 10), ps1Material({ color: 0xd88a3a, lit: true })); s.position.y = 0.06; g.add(s); return g; }
  lanternMesh() { if (!OLD_LOOK) return jobLook('lantern'); const g = new THREE.Group(); const b = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 8), ps1Material({ color: 0xe03020, lit: false })); g.add(b); return g; }

  // ---------- the state ----------
  fighting() { const g = this.g, b = g.player.b; return g.thugs.some((t) => t.alive && !t.hidden && t.state !== 'ko' && t.state !== 'gone' && Math.hypot(t.b.x - b.x, t.b.z - b.z) < JOB.busy && Math.abs(t.b.y - b.y) < 2) || !!(g.bossBar && g.bossBar()); }
  open(j) { return !j.gate || j.gate(this.g); }
  // what the objective line shows while a job runs
  line() { const c = this.cur; if (!c) return null; const t = c.job.time ? `  ${Math.max(0, Math.ceil(c.left))}` : ''; return `${c.job.title}${c.extra ? '  ' + c.extra : ''}${t}`; }
  say(who, lines, t = JOB.talk) { const b = this.g.banter; if (b) { b.cur = { who: who.ch ? { b: { x: who.x, y: who.y, z: who.z }, alive: true, name: who.id } : who, line: lines[0], lines, t, event: 'job' }; b.lastAt = this.g.time; } this.talk = { who, lines, at: this.g.time }; }

  // E and the carry rules, before Kai's own update (they never reach the props)
  filterInput(I) {
    const g = this.g, P = g.player, b = P.b;
    if (I.usePressed) {
      if (this.use(P)) I.usePressed = false;
    }
    if (this.carry) { I.punchPressed = false; I.kickPressed = false; I.guardPressed = false; I.guardHeld = false; I.usePressed = false; }
  }
  // (17 Dec, review 1: during a job the arrow still pointed at the main mission) where the running job wants Kai next
  target() {
    const c = this.cur; if (!c) return null;
    const j = c.job, P = (o) => (o ? { x: o.x, y: o.y, z: o.z } : null), V = (m) => (m ? { x: m.position.x, y: m.position.y, z: m.position.z } : null);
    if (j.id === 'cat') return this.carry ? P(j.g) : V(j.item);
    if (j.id === 'noodles') return P(j.to);
    if (j.id === 'thief') return j.pos ? P(j.pos) : null;
    if (j.id === 'ice') return P((j.crates || []).find((cr) => cr.state !== 'loaded')) || null;
    if (j.id === 'lanterns') return this.carry ? P((j.hooks || []).find((h) => !h.lantern && !h.used) || (j.hooks || [])[0]) : V(((j.lanterns || []).find((l) => l.state === 'home') || {}).m);
    if (j.id === 'gongs') { const t = (j.gongs || []).find((x) => !(j.rung && j.rung.has(x))); return t ? { x: t.x ?? t.e, y: t.y ?? t.h, z: t.z ?? -t.n } : null; }
    return null;
  }
  near(a, b, r = 1.5) { return Math.hypot(a.x - b.x, a.z - b.z) < r && Math.abs(a.y - b.y) < 1.5; }
  // (18 Dec) where the E is drawn: the thing use() would act on now, or null
  reach(P) {
    const b = P.b, K = { x: b.x, y: b.y, z: b.z }, c = this.cur, at = (o, up) => ({ x: o.x, y: o.y + up, z: o.z });
    if (c) {
      const j = c.job;
      if (j.id === 'cat' && !this.carry && this.near(K, j.item.position, 1.3)) return at(j.item.position, 0.8);
      if (j.id === 'cat' && this.carry && this.near(K, j.g)) return at(j.g, 2.2);
      if (j.id === 'noodles' && this.carry && this.near(K, j.to)) return at(j.to, 2.2);
      if (j.id === 'lanterns' && !this.carry) { const l = j.lanterns.find((x) => x.state === 'home' && this.near(K, x.m.position, 1.3)); if (l) return at(l.m.position, 0.8); }
      if (j.id === 'lanterns' && this.carry) { const h = j.hooks.find((x) => !x.full && this.near(K, x, 1.4)); if (h) return at(h, 2.3); }
      return null;
    }
    if (this.fighting()) return null;
    const j = this.jobs.find((x) => x.g && !x.done && this.open(x) && this.near(K, x.g));
    return j ? at(j.g, 2.2) : null;
  }
  use(P) {
    const g = this.g, b = P.b, K = { x: b.x, y: b.y, z: b.z };
    // the running job's own actions first (a hook may stand near another giver)
    const c = this.cur;
    if (c) {
    const j = c.job;
    if (j.id === 'cat' && !this.carry && this.near(K, { x: j.item.position.x, y: j.item.position.y, z: j.item.position.z }, 1.3)) { this.hold('cat', j.item); return true; }
    if (j.id === 'cat' && this.carry && this.near(K, j.g)) { this.win(); return true; }
    if (j.id === 'noodles' && this.carry && this.near(K, j.to)) { this.win(); return true; }
    if (j.id === 'lanterns') {
      if (!this.carry) { const l = j.lanterns.find((x) => x.state === 'home' && this.near(K, x.m.position, 1.3)); if (l) { l.state = 'held'; this.hold('lantern', l.m, l); return true; } }
      else { const h = j.hooks.find((x) => !x.full && this.near(K, x, 1.4)); if (h) { const l = this.carry.ref; h.full = true; l.state = 'hung'; l.m.rotation.z = 0; l.m.position.set(h.x, h.y + 1.85, h.z); this.carry = null; this.g.audio.play('clack'); c.extra = `${j.hooks.filter((x) => x.full).length}/4`; if (j.hooks.every((x) => x.full)) this.win(); return true; } }
    }
    }
    // a giver: ask, then accept
    for (const j of this.jobs) {
      const G = j.g; if (!G || !this.near(K, G)) continue;
      if (j.done) { this.say(G, [THANKS[Math.floor(Math.random() * THANKS.length)]]); return true; }
      if (this.cur && this.cur.job === j) continue;   // (its own handing-over was checked above)
      if (this.cur || !this.open(j) || this.fighting()) { this.say(G, ['NOT NOW, KID.']); return true; }
      if (this.asking === j) { this.start(j); return true; }
      this.asking = j; this.askAt = g.time; this.say(G, j.ask, 6); return true;
    }
    return false;
  }
  hold(kind, mesh, ref) { if (this.g.props && this.g.player.prop) this.g.props.drop(this.g.player); this.carry = { kind, mesh, ref }; mesh.visible = true; this.g.audio.play('grab'); }

  start(j) {
    const g = this.g;
    this.asking = null;
    this.cur = { job: j, left: j.time || 0, t: 0, extra: '' };
    this.log.push({ id: j.id, ev: 'start', at: +g.time.toFixed(2) });
    g.audio.play('menuOk');
    if (j.id === 'noodles') { const m = this.bowlMesh(); this.scene.add(m); this.hold('bowl', m); }
    if (j.id === 'thief') { j.at = 0; j.u = 0; const p = j.path[0]; j.pos = { x: p.x, y: j.g.y, z: p.z }; j.runner.root.visible = true; j.runner.play('run', { fade: 0 }); }
    if (j.id === 'ice') { j.loaded = 0; for (const c of j.crates) Object.assign(c, { x: c.home.x, y: c.home.y, z: c.home.z, vx: 0, vz: 0, state: 'home' }), (c.m.visible = true); this.cur.extra = '0/5'; }
    if (j.id === 'lanterns') { for (const l of j.lanterns) { l.state = 'home'; l.m.visible = true; l.m.rotation.z = Math.PI / 2; l.m.position.set(l.home.x, l.home.y, l.home.z); } for (const h of j.hooks) h.full = false; this.cur.extra = '0/4'; }
    if (j.id === 'gongs') { j.rung = new Set(); this.cur.extra = '0/3'; }
  }
  win() {
    const g = this.g, c = this.cur, j = c.job;
    this.drop(false);
    this.endPieces(j);
    j.done = true; markDone('jobs', j.id);
    const total = addCoins(j.coins); if (g.hud.coinFlash) g.hud.coinFlash(total);
    g.hud.popup(`+${j.coins} COINS`, '#ffd23f');
    this.say(j.g, [THANKS[0]]);
    this.log.push({ id: j.id, ev: 'win', at: +g.time.toFixed(2), coins: j.coins });
    this.cur = null;
    if ((loadSave().jobs || []).length >= 6) g.hud.say('ALL SIX FAVOURS DONE: PYJAMAS HALF PRICE');
  }
  fail(quiet = false) {
    const g = this.g, c = this.cur; if (!c) return;
    const j = c.job;
    this.drop(false);
    this.endPieces(j);
    if (!quiet) { g.hud.popup('MAYBE LATER.', '#ffb0a0'); }
    this.log.push({ id: j.id, ev: quiet ? 'quiet' : 'fail', at: +g.time.toFixed(2) });
    this.cur = null;
  }
  endPieces(j) {
    if (j.id === 'cat') { j.item.position.set(j.home.x, j.home.y, j.home.z); j.item.rotation.set(0, 0, 0); j.item.visible = !j.done || false; if (j.done) j.item.visible = false; }
    if (j.id === 'thief') j.runner.root.visible = false;
    if (j.id === 'ice') for (const cr of j.crates) cr.m.visible = false;
    if (j.id === 'lanterns' && !j.done) for (const l of j.lanterns) l.m.visible = false;
  }
  // he lets go of what he carries (a hit; the bowl also on a slide or roll)
  drop(byHit) {
    const C = this.carry; if (!C) return;
    this.carry = null;
    const c = this.cur, P = this.g.player.b;
    if (C.kind === 'bowl') { this.scene.remove(C.mesh); if (byHit && c) { this.g.audio.play('brk_clay'); this.fail(); } return; }
    if (C.kind === 'cat' && c) { const j = c.job; C.mesh.position.set(j.home.x, j.home.y, j.home.z); C.mesh.rotation.set(0, 0, 0); if (byHit) { this.g.audio.play('pop'); this.g.hud.popup('MEOW!', '#ffd0a0'); } return; }
    if (C.kind === 'lantern') { C.ref.state = 'home'; C.mesh.rotation.z = Math.PI / 2; C.mesh.position.set(P.x, P.y + 0.16, P.z); C.ref.home = { x: P.x, y: P.y + 0.16, z: P.z }; }
  }
  onKaiHit() { if (this.carry) this.drop(true); }
  onKaiMove(kind) { if (this.carry && this.carry.kind === 'bowl' && (kind === 'slide' || kind === 'roll')) { this.drop(true); } }
  // the thief and the ice crates are hit like anything else (from strikeAt)
  strike(p, attacker) {
    const c = this.cur; if (!c || attacker !== this.g.player) return 0;
    const j = c.job;
    if (j.id === 'thief' && j.pos && Math.hypot(p.x - j.pos.x, p.z - j.pos.z) < 0.9 && p.y > j.pos.y && p.y < j.pos.y + 2) { this.g.hud.popup('GOT YOU!', '#ffd23f'); this.win(); return 1; }
    if (j.id === 'ice') {
      for (const cr of j.crates) {
        if (cr.state !== 'home' || Math.hypot(p.x - cr.x, p.z - cr.z) > 0.8 || p.y > cr.y + 1.6) continue;
        const P = this.g.player; cr.vx = Math.sin(P.yaw) * 6; cr.vz = Math.cos(P.yaw) * 6; cr.state = 'slide'; this.g.audio.play('clack'); return 1;
      }
    }
    return 0;
  }
  onToyHit(T) {
    const c = this.cur; if (!c || c.job.id !== 'gongs' || !T.jobGong) return;
    c.job.rung.add(T); c.extra = `${c.job.rung.size}/3`;
    if (c.job.rung.size >= 3) this.win();
  }

  // ---------- every frame ----------
  update(dt) {
    const g = this.g, P = g.player, b = P.b;
    // the givers: "!" while a job waits, the call when Kai comes near, a wave once it's done
    for (const j of this.jobs) {
      const G = j.g; if (!G) continue;
      G.ch.update(dt);
      const d = Math.hypot(b.x - G.x, b.z - G.z);
      G.bang.visible = !j.done && !(this.cur && this.cur.job === j) && this.open(j);
      G.bang.rotation.y += dt * 2;
      if (!j.done && !this.cur && this.open(j) && d < JOB.call && Math.abs(b.y - G.y) < 2 && !G.called) { G.called = true; if (g.banter) g.banter.say({ b: { x: G.x, y: G.y, z: G.z }, alive: true, name: G.id, def: {} }, 'job'); }
      if (d > JOB.call + 3) G.called = false;
      if (this.asking === j && d > JOB.leave) this.asking = null;   // walking away declines
    }
    for (const j of this.jobs) if (j.to) j.to.ch.update(dt);
    // what Kai carries: in his hands, or on his back to climb
    if (this.carry) {
      const climb = ['ladder', 'ladderTop', 'hang', 'climbUp'].includes(P.state), f = { x: Math.sin(P.yaw), z: Math.cos(P.yaw) };
      const off = climb ? -0.28 : 0.38;
      this.carry.mesh.position.set(b.x + f.x * off, b.y + (climb ? 1.25 : 1.0), b.z + f.z * off);
      this.carry.mesh.rotation.set(0, P.yaw, 0);
    }
    const c = this.cur;
    if (!c) return;
    const j = c.job;
    c.t += dt;
    if (j.time) { c.left -= dt; if (c.left <= 0) { this.fail(); return; } }
    // a mission fight that starts during a job ends it quietly
    if (g.thugs.some((t) => t.alive && !t.hidden && !t.def.extra && t.engaged && Math.hypot(t.b.x - b.x, t.b.z - b.z) < 10)) { this.fail(true); return; }
    if (j.id === 'thief') this.runThief(j, dt);
    if (j.id === 'ice') this.slideIce(j, dt);
  }
  runThief(j, dt) {
    const SP = 4.4;   // a little slower than Kai's run
    let step = SP * dt;
    while (step > 0) {
      const a = j.path[j.at], b = j.path[(j.at + 1) % j.path.length], len = Math.hypot(b.x - a.x, b.z - a.z), rest = len * (1 - j.u);
      if (step < rest) { j.u += step / len; step = 0; } else { step -= rest; j.at = (j.at + 1) % j.path.length; j.u = 0; }
    }
    const a = j.path[j.at], b = j.path[(j.at + 1) % j.path.length];
    j.pos.x = a.x + (b.x - a.x) * j.u; j.pos.z = a.z + (b.z - a.z) * j.u;
    const hop = b.vault ? Math.sin(j.u * Math.PI) * 1.3 : 0;   // he vaults the table
    const R = j.runner.root; R.position.set(j.pos.x, j.g.y + hop, j.pos.z); R.rotation.y = Math.atan2(b.x - a.x, b.z - a.z); j.runner.update(dt);
  }
  slideIce(j, dt) {
    const boat = j.boat, cols = this.g.level.colliders;
    for (const cr of j.crates) {
      if (cr.state === 'slide') {
        cr.vx *= Math.max(0, 1 - dt * 1.6); cr.vz *= Math.max(0, 1 - dt * 1.6); cr.x += cr.vx * dt; cr.z += cr.vz * dt;
        const bc = boat && boat.collider, m = 0.35;   // (a little leeway: the boat lies just off the pier's edge)
        if (bc && cr.x > bc.minX - m && cr.x < bc.maxX + m && cr.z > bc.minZ - m && cr.z < bc.maxZ + m && Math.abs(bc.maxY - cr.y) < 0.6) {   // onto the sampan
          cr.state = 'loaded'; cr.off = { x: cr.x - bc.minX, z: cr.z - bc.minZ }; j.loaded++; this.cur.extra = `${j.loaded}/5`; this.g.audio.play('land');
          if (j.loaded >= 5) { this.win(); return; }
        } else {
          let floor = -99; for (const c of cols) if (c.active && c.tag !== 'platform' && cr.x > c.minX && cr.x < c.maxX && cr.z > c.minZ && cr.z < c.maxZ && c.maxY <= cr.y + 0.05) floor = Math.max(floor, c.maxY);
          if (floor < cr.y - 0.3) { cr.state = 'sink'; cr.t = 1.2; this.g.audio.play('splash'); }
          else if (Math.hypot(cr.vx, cr.vz) < 0.2) cr.state = 'home';   // stopped on the pier: kick it again
        }
      } else if (cr.state === 'sink') { cr.y -= dt * 2; cr.t -= dt; if (cr.t <= 0) Object.assign(cr, { x: cr.home.x, y: cr.home.y, z: cr.home.z, vx: 0, vz: 0, state: 'home' }); }
      else if (cr.state === 'loaded' && boat) { const bc = boat.collider; cr.x = bc.minX + cr.off.x; cr.z = bc.minZ + cr.off.z; cr.y = bc.maxY; }
      cr.m.position.set(cr.x, cr.y + 0.225, cr.z);
    }
  }

  // the request bubble's second line (the banter bubble draws the first)
  drawLines(ctx, W, H) { void ctx; void W; void H; void drawText; }
}
