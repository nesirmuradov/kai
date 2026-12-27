// The title scene (18 Dec 2026, the user: "Menu items should follow the game design"): Kai outside the tea shop at night, behind the
// hanging signs of the menu (menus.js drawTitle). His own figure, so the game's Kai and the level aren't touched; gone once play starts.
import { THREE } from '../setup.js';
import { Character } from '../anim/rig.js';
import { act } from '../anim/acting.js';
import { currentStyle } from './costumes.js';

const MARK = { x: 7.4, y: 0.15, z: 3.5 };
const WAITS = [['cross', 6], ['neck', 2.2], ['stand', 3], ['palm', 2.4], ['hips', 5], ['dust', 1.7], ['cross', 5], ['nose', 1.6]];   // how he passes the time

export class TitleStage {
  constructor(game, scene, opts) {
    this.g = game; this.scene = scene; this.o = opts; this.t = 0; this.i = -1; this.left = 0;
    this.kai = new Character(opts.lib, opts.moves, opts.rest, currentStyle()); scene.add(this.kai.root);
    this.kai.root.position.set(MARK.x, MARK.y, MARK.z);
    this.light = { pos: new THREE.Vector3(MARK.x - 0.6, 2.5, MARK.z + 2.4), color: [1, 0.82, 0.6], power: 0.9, range: 6 }; game.level.lights.push(this.light);
    // nobody else on the street, and none of the game's signs
    this.hidden = [];
    scene.traverse((o) => { if (o.visible && o.userData && (o.userData.cutHide || (o.userData.character && o !== this.kai.root))) { o.visible = false; this.hidden.push(o); } });
    if (game.area && game.area.guide && game.area.guide.visible) { game.area.guide.visible = false; this.hidden.push(game.area.guide); }
  }
  update(dt) {
    const g = this.g, P = g.player, dressing = g.menus.screen === 'wardrobe'; this.t += dt;
    // the clothes page has its own close-up of the game's Kai
    P.c.root.visible = dressing; this.kai.root.visible = !dressing; if (this.kai.styleName !== currentStyle()) this.kai.setStyle(currentStyle());
    this.left -= dt;
    if (this.left <= 0) { this.i = (this.i + 1) % WAITS.length; const [n, sec] = WAITS[this.i]; this.left = sec; this.kai.learn('act_' + n, act(this.o.lib.template, n)); this.kai.play('act_' + n, { fade: 0.3 }); }
    this.kai.root.rotation.y = -0.28; this.kai.update(dt); this.kai.lightFrom(g.level.lights);
    if (!dressing) {
      const s = Math.sin(this.t * 0.22) * 0.22, wide = Math.min(1, (g.pipe.w / g.pipe.h) / (16 / 9));
      g.cam.override = { pos: [MARK.x - 1.75 * wide + s, 1.62 + Math.sin(this.t * 0.31) * 0.04, MARK.z + 5.2], look: [MARK.x - 1.55 * wide + s * 0.5, 1.5, MARK.z - 2], fov: 40 };
      const f = { x: MARK.x, y: MARK.y, z: MARK.z }; for (const c of g.level.cutaways || []) if (c.group) c.group.visible = !c.hide(f);
    }
    g.cam.apply(0);
    if (g.look) g.look.update(dt);
  }
  end() {
    this.scene.remove(this.kai.root); const i = this.g.level.lights.indexOf(this.light); if (i >= 0) this.g.level.lights.splice(i, 1);
    for (const o of this.hidden) o.visible = true; this.g.player.c.root.visible = true; this.g.cam.override = null;
  }
}
