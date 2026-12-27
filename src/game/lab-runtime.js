// Stage 2 test lab runtime (index.html?area=lab). Loaded only for the lab, so Area 1 and the old
// test street never touch this file.
// - checkpoints save on touch (the last one touched is where Kai comes back to)
// - zone signs say what each test spot is
// - the arena door opens when Kai walks up to it; stepping in starts the Master Leung duel
//   (&boss starts inside the arena). His defeat drops Film Reel #3.
import { THREE } from '../setup.js';
import { COMBAT } from '../config.js';
import { buildLab } from '../world/districts/lab.js';
import { Leung, leungDef, bossBarFor, spawnTwinSuits } from './boss.js';
import { reelMesh } from './area-runtime.js';
import { SpotTrigger } from './moments.js';

export function buildArea(scene, tex, opts) { return buildLab(scene, tex, opts); }

const N = (b) => -b.z;

export class AreaRuntime {
  constructor(game, level, scene) {
    this.g = game;
    this.L = level;
    this.scene = scene;
    this.msg = null;
    this.cps = level.checkpoints;
    this.cp = this.cps[0];
    this.boss = null;
    this.reel = null;
    this.done = false;
    this.signT = 0;
    this.lastSign = null;
    game.respawnPoint = () => ({ x: this.cp.x, y: this.cp.y, z: this.cp.z });
    game.onPlayerDown = () => {
      const p = game.player;
      p.hp = COMBAT.playerHp;
      p.hpLag = p.hp;
      game.token = null;
      p.respawn('CUT! BACK TO ONE');
      game.cam.snap(p.b.x, p.b.y, p.b.z);
    };
    game.onBossPhase = (b, phase) => {
      this.say(phase === 2 ? 'DIRECTOR: HE CALLED HIS STUNT TEAM. WATCH THE LEAP AND JUMP THE WAVE!' : 'DIRECTOR: FINAL TAKE. HE IS OPEN, GO GO GO!', 4.5);
    };
    if (level.bossMode) this.cp = { x: level.lab.bossSpawn.x, y: 0, z: level.lab.bossSpawn.z };
    // step 0: the scripted-moment test spot (see lab.js: moment)
    const MO = level.lab.moment;
    this.momentSpot = new SpotTrigger(game, {
      id: 'labVault',
      lane: { x0: MO.lane.e[0], x1: MO.lane.e[1], z0: -MO.lane.n[1], z1: -MO.lane.n[0] },
      strip: { x0: MO.strip.e[0], x1: MO.strip.e[1], z0: -MO.lane.n[1], z1: -MO.lane.n[0] },
      dir: { x: 1, z: 0 },
      script: (sp, at) => labVault(at, MO),
      onDone: (r) => this.say(r.bad ? 'LATE! A CLUMSY LANDING.' : 'DAREDEVIL!', 2),
    });
    game.spots = [this.momentSpot];
  }

  say(text, t = 3.5) { this.msg = { text, t }; }

  start() {
    this.g.music?.play('backstreets');
    if (this.L.bossMode) { this.openDoor(true); this.startDuel(); }
    else if (new URLSearchParams(location.search).has('twins')) {
      // &twins: the Area 2 boss pair in the yard, one shared boss bar
      this.twins = spawnTwinSuits(this.g, [{ x: -3, y: 0, z: -8 }, { x: 3, y: 0, z: -8 }]);
    }
    else this.say('TEST LAB: PLATFORMS EAST, PLANKS AND WATER WEST, ROOF NORTH-WEST, ARENA NORTH.', 5);
  }

  openDoor(silent) {
    const d = this.L.door;
    if (d.unlocked) return;
    d.unlocked = true;
    d.collider.active = false;
    d.entry.mesh.visible = false;
    if (!silent) { this.g.audio.play('smash'); this.g.hud.say('THE ARENA DOOR IS OPEN'); }
  }

  startDuel() {
    if (this.boss) return;
    const g = this.g, A = this.L.lab.arena, C = this.L.court;
    const def = leungDef({ x: 0, y: 0, z: -(A.n[0] + 8), court: C,
      helpers: [{ x: -7, y: 0, z: -(A.n[1] - 1.5) }, { x: 7, y: 0, z: -(A.n[1] - 1.5) }] });
    const short = +new URLSearchParams(location.search).get('bosshp') || g.labBossHp;
    if (short) def.hp = short;                 // tests can shorten the fight (&bosshp=9)
    this.boss = g.spawnThug(def, Leung);
    g.bossBar = () => (this.boss && this.boss.state !== 'ko' ? bossBarFor([this.boss], 'MASTER LEUNG') : null);
    g.music?.play('boss');
    this.say('DIRECTOR: MASTER LEUNG. THREE PHASES. PARRY HIS PUNCHES!', 4);
  }

  onKO(t) {
    if (t.isLeung) this.dropReel(t);
  }

  dropReel(t) {
    const g = this.g;
    const mesh = reelMesh();
    const y = t.b.y + 0.55;
    const x = t.b.x + Math.sin(t.yaw) * -0.9, z = t.b.z + Math.cos(t.yaw) * -0.9;
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    const light = { pos: new THREE.Vector3(x, y + 0.5, z), color: [1, 0.85, 0.5], power: 1.0, range: 3.4 };
    this.L.lights.push(light);
    this.reel = { x, y, z, mesh, light, got: false };
    g.music?.play('backstreets');
    this.say('DIRECTOR: CUT! PRINT IT! GRAB FILM REEL 3.', 4);
    setTimeout(() => g.hud.popup('FILM REEL 3!', '#ffd23f'), 600);
  }

  onSeal() {}

  update(dt) {
    const g = this.g, p = g.player, b = p.b, L = this.L;
    if (this.msg) { this.msg.t -= dt; if (this.msg.t <= 0) this.msg = null; }
    // checkpoints: touch to save
    for (const c of this.cps) {
      if (c === this.cp) continue;
      if (Math.hypot(b.x - c.x, b.z - c.z) < 1.5 && Math.abs(b.y - c.y) < 0.6 && b.grounded) {
        this.cp = c;
        c.reached = true;
        g.hud.say(`SLATE SAVED: ${c.label}`);
      }
    }
    // arena door and the duel
    const A = L.lab.arena;
    if (!L.door.unlocked && Math.abs(b.x) < 3 && N(b) > A.n[0] - 3 && N(b) < A.n[0]) this.openDoor(false);
    if (!this.boss && N(b) > A.n[0] + 1) this.startDuel();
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
        g.audio.play('pickup');
        g.hud.popup('GOT FILM REEL 3!', '#ffd23f');
        this.say('DIRECTOR: THAT IS A WRAP ON THE LAB.', 4);
      }
    }
    // zone signs
    this.signT -= dt;
    const sign = this.zoneSign(b);
    if (sign && sign !== this.lastSign && this.signT <= 0) { this.lastSign = sign; this.signT = 1.5; g.hud.say(sign); }
  }

  zoneSign(b) {
    const n = N(b), e = b.x, L = this.L.lab;
    if (e > 2 && e < 30 && n > 8 && n < 15) return 'CRANE: 12 M AT 2 M/S, 2 S HOLDS';
    if (e > 12 && e < 20 && n > 15 && n < 31) return 'LIFT: 4.5 M AT 1.5 M/S, 2 S HOLDS';
    if (e > -15 && e < -9 && n > 9 && n < 23) return 'COLLAPSING PLANKS';
    if (e > L.pier.e[0] && e < L.pier.e[1] && n > 23 && n < 35) return 'PIER: KNOCK HIM IN THE WATER';
    if (e > -13 && e < 2 && n > 38 && n < 48) return 'ROOF EDGE: RING OUT';
    if (e > -9 && e < -3 && n > 2 && n < 7) return 'VAULT BOX: RUN INTO IT';
    if (n > 49) return 'ARENA: MASTER LEUNG';
    return null;
  }

  objectiveLine() {
    if (this.boss && this.boss.state !== 'ko') return `BEAT MASTER LEUNG  ${this.boss.phaseLine}`;
    if (this.reel && !this.reel.got) return 'GRAB FILM REEL 3';
    return 'TEST LAB';
  }
}

// The lab's test moment: a vault over the 1.8 m wall with a flip, slow in the middle, seen from the side.
export function labVault(at, MO) {
  const z = at.z, x0 = at.x, top = MO.wall.top;
  const wallX = (MO.wall.e[0] + MO.wall.e[1]) / 2;
  return {
    id: 'labVault', duration: 1.25,
    path: [
      { t: 0, x: x0, y: at.y, z },
      { t: 0.3, x: x0 + (wallX - x0) * 0.55, y: top * 0.75, z },
      { t: 0.6, x: wallX, y: top + 0.55, z },
      { t: 0.95, x: wallX + (MO.land - wallX) * 0.6, y: top * 0.55, z },
      { t: 1.25, x: MO.land, y: 0, z },
    ],
    anim: [{ t: 0, move: 'jumpAir' }, { t: 0.18, move: 'flip', rate: 1.3 }],
    cam: [{ t: 0.12, pos: [wallX - 1.5, 2.4, z + 6.5], look: [wallX, top + 0.5, z], fov: 42 }],
    slow: [[0, 1], [0.35, 0.5], [0.85, 0.5], [1.05, 1]],
    sounds: [[0, 'jump'], [0.6, 'whoosh']],
    endSpeed: 5,
  };
}
