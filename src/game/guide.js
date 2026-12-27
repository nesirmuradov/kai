// Goal guidance (audit fix 1): a screen-edge arrow to the current goal, and a short camera pan to it
// when a new mission starts. Each area runtime sets `goal` (a point) in its updateGuide(); the gold
// cone over the goal stays as it was. This file only reads it.
// - The arrow shows only while the goal is off screen, with the distance in metres.
// - The pan looks toward the goal (at most 12 m away from Kai) for 1.8 s, only when no thug is
//   fighting and the goal is more than 6 m away. Kai keeps control; it's camera only.
import { THREE } from '../setup.js';

export const GUIDE = { panSec: 1.8, panMax: 12, panMinDist: 6, margin: 0.86 };
const _v = new THREE.Vector3();

export class GoalGuide {
  constructor(game) {
    this.g = game;
    this.lastKey = null;
    this.pans = 0;          // pans played this visit (the checks read it)
    this.arrow = null;      // { nx, ny, dist } for the HUD, or null
  }

  // the mission key: the objective's title without its 1/3 counter, so progress doesn't re-trigger
  key() {
    const a = this.g.area;
    if (!a || !a.objectiveLine) return null;
    return String(a.objectiveLine() || '').replace(/\s\d+\/\d+$/, '');
  }

  update() {
    const g = this.g, a = g.area, p = g.player;
    if (!a || !p) { this.arrow = null; return; }
    const jt = g.jobs && g.jobs.cur ? g.jobs.target() : null;   // (17 Dec) a running side job's own target first
    const goal = (jt && Number.isFinite(jt.x) && Number.isFinite(jt.z) ? jt : null) || a.goal, b = p.b;
    const k = this.key();
    if (k !== this.lastKey) {
      const first = this.lastKey === null;
      this.lastKey = k;
      const fighting = g.thugs.some((t) => t.alive && t.engaged);
      if (goal && !fighting && Math.hypot(goal.x - b.x, goal.z - b.z) > GUIDE.panMinDist && !first) this.pan(goal);
    }
    this.arrow = goal ? this.edgeArrow(goal) : null;
  }

  pan(goal) {
    const b = this.g.player.b;
    let dx = goal.x - b.x, dz = goal.z - b.z;
    const d = Math.hypot(dx, dz), k = Math.min(1, GUIDE.panMax / (d || 1));
    this.g.cam.peek = { x: b.x + dx * k, y: Math.min(goal.y, b.y + 4), z: b.z + dz * k, t: 0, dur: GUIDE.panSec };
    this.pans++;
  }

  // where the goal sits on screen; null while it is on screen
  edgeArrow(goal) {
    const cam = this.g.cam.cam, b = this.g.player.b;
    _v.set(goal.x, goal.y + 0.8, goal.z).project(cam);
    let nx = _v.x, ny = _v.y;
    const behind = _v.z > 1;
    if (behind) { nx = -nx; ny = -ny; }
    if (!behind && Math.abs(nx) < GUIDE.margin && Math.abs(ny) < GUIDE.margin) return null;
    const dist = Math.hypot(goal.x - b.x, goal.z - b.z, (goal.y - b.y) * 0.5);
    if (dist < 2.5) return null;
    return { nx, ny, dist };
  }
}

// Levels pillar (14 Dec): a breadcrumb along the route. `lines` are TRAILS lines ([E, N, H] map points, see trails.js),
// walked in order as one path. Kai's spot is matched to the nearest stretch of it (a height difference counts double),
// and the goal becomes the next route point after it (`end` at the last). So the arrow and the
// gold cone lead along the way a player can really go (the ladders and roofs), not in a straight line through walls.
export function routeGoal(lines, b, end, near = 3) {
  const pts = [];
  for (const line of lines) for (const [e, n, h] of line) pts.push({ x: e, y: h, z: -n });
  if (end) pts.push({ x: end.x, y: end.y, z: end.z });
  if (pts.length < 2) return end || null;
  let best = Infinity, bi = 0, bu = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], c = pts[i + 1], dx = c.x - a.x, dz = c.z - a.z, L2 = dx * dx + dz * dz;
    const u = L2 > 1e-6 ? Math.max(0, Math.min(1, ((b.x - a.x) * dx + (b.z - a.z) * dz) / L2)) : 0;
    const px = a.x + dx * u, pz = a.z + dz * u, py = a.y + (c.y - a.y) * u;
    const d = Math.hypot(b.x - px, b.z - pz) + 2 * Math.abs(b.y - py);
    if (d < best - 1e-6) { best = d; bi = i; bu = u; }
  }
  // the next point of the route after the matched stretch (route points are spots Kai can stand on, so the cone
  // never floats mid-wall); once he's within `near` metres of it, the one after
  let j = bi + 1;
  while (j < pts.length - 1 && Math.hypot(pts[j].x - b.x, pts[j].z - b.z) + Math.abs(pts[j].y - b.y) < near) j++;
  const p = pts[j];
  return j === pts.length - 1 && end ? end : { x: p.x, y: p.y, z: p.z, way: true };
}
