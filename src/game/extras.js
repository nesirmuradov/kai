// More enemies along each main path (audit fix 4): 25 to 30 per area, in ones and twos, still never
// more than 3 fighting at once (the cap is in thug.js: a patrolling thug only joins in while fewer
// than 3 are fighting).
// - Each extra spawns when Kai comes within 14 m on the same level (within 1.6 m up or down) (a puff of dust), so far ones
//   cost nothing. `after: '<mission id>'` waits for that mission to be done.
// - They don't count for missions (main.js skips their K.O. in the area's onKO). They pay 3 coins.
// - ?noextras switches them off (the old route and flow checks use it: they test the map and the
//   missions, and were written before these thugs existed).
// Map numbers: E, N, H (x = E, z = -N, y = H). Every spot is on the old checked routes (trails.js).
import { groundBelow } from './physics.js';

const R = 'thugRed', S = 'thugSuit';   // plan 09 adds 'thugThrower', 'thugBatter', 'thugGrabber', 'thugAcrobat', 'thugChef'
export const EXTRAS = {
  // Area 1 had 11 (with the Iron Vest); 15 more makes 26 (plan 09: a thrower, two batters, an acrobat among them)
  '1': [
    [R, -12, -5, 0], [R, -4, -6.2, 0], [S, -1.5, -4.5, 0],
    ['thugThrower', 7.5, 8.2, 3.9, { span: 0.4 }], [R, 14, 10.8, 3.9, { axis: 'x', span: 1.2 }],
    [S, 23.5, 13, 0.15],
    ['thugBatter', 17, 29.4, 0, { after: 'market' }], ['thugBatter', 9, 29.8, 0, { after: 'market' }],
    [R, -18, 36, 6.4], [S, -28.5, 36.5, 6.4],
    ['thugAcrobat', -32, 48, 9.1], [R, -29.5, 45.5, 9.1],
    [S, -16, 47, 11.3, { axis: 'z', span: 1.0 }],
    [R, 3, 52, 0, { after: 'bruiser' }], [S, 1.5, 55, 0, { after: 'bruiser' }],
  ],
  // Area 2 had 14; 15 more makes 29 (plan 09: some of them are the new kinds)
  '2': [
    [R, -15, -2, 0.15, { after: 'dining' }], [R, 7.5, -2, 0.15, { after: 'dining' }],
    ['thugChef', 17, -7, 0.15, { after: 'dining' }], ['thugChef', 27, 2, 0.15, { after: 'kitchen' }],
    [R, 27, 24, 0.15, { after: 'bay' }],
    [R, 12, 21, 0.15, { after: 'fuse' }], [R, 8, 22, 0.15, { after: 'fuse' }],
    ['thugGrabber', -6, 30, 0.15, { after: 'hall' }], ['thugBatter', -1, 31, 0.15, { after: 'hall' }],
    ['thugBatter', -24, 10, 0.15, { after: 'hall' }], ['thugThrower', 9, 24, 2.8, { after: 'fuse', span: 0.5 }],
    [R, -8, 38, 0.15, { after: 'boss' }], [S, 0, 40.5, 0.15, { after: 'boss' }], [R, 6, 41, 0.15, { after: 'boss' }], [R, 14, 40, 0.15, { after: 'boss' }],
  ],
  // Area 3 had 9 (8 thugs and Leung; his two helpers come and go); 19 more makes 28 (plan 09: new kinds among them)
  '3': [
    [R, 2, 4, 3], [R, -3, 3, 3],
    ['thugAcrobat', 13, 10, 3], [R, 15, 11.5, 3],
    [S, 8, 13.5, 3],
    [R, 22, 10, 3, { axis: 'x', span: 1.0 }],
    [S, 14, 28, 6.8], ['thugThrower', 21.5, 19, 6.8, { axis: 'z', span: 1.0 }], ['thugGrabber', 2, 39, 12, { after: 'generators' }],
    [R, 15.5, 35.5, 12, { axis: 'x', span: 0.8 }],
    [R, 12, 38.6, 12], [S, 9, 39, 12],
    [R, 25, 38.6, 12, { axis: 'x', span: 1.2 }],
    ['thugAcrobat', -10, 38.8, 12, { axis: 'x', span: 1.2 }], [S, -14, 38.6, 12, { axis: 'x', span: 1.0 }],
    [R, 20, 39.5, 12, { axis: 'x', span: 1.0 }],
    [S, -19, 32, 12, { axis: 'z', span: 1.2 }],
    [R, -8, 11, 3], [R, -12, 14, 4.2, { axis: 'x', span: 1.0 }],
  ],
};

export const EXTRA_RANGE = 14;

export class ExtraEnemies {
  constructor(game, areaKey, enabled = true) {
    this.g = game;
    this.list = [];
    this.skipped = [];
    this.spawned = 0;
    if (!enabled) return;
    const cols = game.level.colliders;
    for (const [style, e, n, h, o = {}] of EXTRAS[areaKey] || []) {
      const z = -n;
      const gy = groundBelow(e, h + 0.7, z, cols, 0.2);
      if (!(Math.abs(gy - h) < 0.6)) { this.skipped.push([e, n, h, gy]); continue; }
      const span = o.span ?? 1.6, axis = o.axis || 'x';
      const c = axis === 'x' ? e : z;
      this.list.push({
        def: { style, x: e, y: gy, z, patrol: [c - span, c + span], axis, group: 'street', extra: true },
        after: o.after || null, thug: null,
      });
    }
  }

  get total() { return this.list.length; }

  update() {
    const g = this.g, b = g.player.b, a = g.area;
    for (const x of this.list) {
      if (x.thug) continue;
      if (x.after && a && a.isDone && !a.isDone(x.after)) continue;
      const d = x.def;
      if (Math.hypot(d.x - b.x, d.z - b.z) > EXTRA_RANGE || Math.abs(d.y - b.y) > 1.6) continue;
      x.thug = g.spawnThug(d);
      x.thug.cool = Math.max(x.thug.cool, 1.2);
      g.fx.dust(d.x, d.y + 0.3, d.z, 8);
      this.spawned++;
    }
  }
}
