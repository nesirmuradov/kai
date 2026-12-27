// The car chase (?area=chase), between Area 1 and Area 2: "Under the bridge, then over it".
// (18 Dec 2026, the user: "change car chase scene map from current to alternative car chase map. Narrower, well designed
// enviroment (nothing that visually incorrect like car moving inside the building)": this takes the place of plan 21's
// straight street. The layout is the alternative map's (pictures: plans/chase-18dec), its streets narrowed from 12 m to about 8 m
// by solid, dressed strips along both sides. Round two, the same day, the user: "car chase needs more danger, right now it
// moves really slow ... Roads are too wide": the streets are under 5 m now, and something is in his way every 2 to 3 s.)
// Map numbers: x = E, z = -N, y = H. One course, about 360 m, four corners:
//   A  east  along Market Street: crates to jump, a fallen awning to slide under, a sign that falls, UNDER the bridge with
//      the car lunging at him, a car across the painted crossing (E 98) out of one garage and into another
//   B  north up Fruit Street: three stalls to weave, spilt fruit to slip on, a fruit cart to hop
//   C  west along Lantern Row: a crate row splits it, the inside lane, or the coins on the outside line
//   D  south over the BRIDGE: slide under the pipe, up the steps, along the deck (H 6) right over Market Street with the
//      car lunging twice, down the steps, slide again
//   E  east along Harbour Road: three barrel waves, a lunge, crates, then up and over the truck to the restaurant
// BARRIERS lists what he has to get past and where (s along the course); src/game/chase-runtime.js plays them.
// The course line (COURSE) is the progress, the car's road and the checkpoints' order. carPose() is the one place that
// says where the hunting car is: the game draws it from there and the checks test its outline from there.
// The camera looks north from the south, so nothing over 1.1 m stands on the south side of where he runs.
import { THREE } from '../../setup.js';
import { WorldBuilder } from '../builder.js';
import { outskirts } from '../outskirts.js';
import { KINDS, ensureMats } from '../../game/breakables.js';
import { TRAILS } from '../../game/trails.js';
import { LOOKS, BOUNCER_LOOKS, TOY_LOOKS, box, cyl, tube, ball } from '../../game/looks.js';

// the course's middle line [E, N, H] (s = metres along it)
export const COURSE = [[6, 56, 0], [112, 56, 0], [120, 64, 0], [120, 97, 0], [113, 104, 0], [82, 104, 0], [75, 97, 0], [75, 95, 0], [75, 82, 6], [75, 30, 6], [75, 18, 0], [75, 13, 0], [81, 6, 0], [147, 6, 0]];
export const COURSE_S = COURSE.reduce((a, p, i) => { a.push(i ? a[i - 1] + Math.hypot(p[0] - COURSE[i - 1][0], p[1] - COURSE[i - 1][1]) : 0); return a; }, []);
export const CHASE = {
  len: COURSE_S[COURSE_S.length - 1],
  cps: [[0, 'MARKET STREET'], [84, 'THE CROSSING'], [113, 'FRUIT STREET'], [160, 'LANTERN ROW'], [217, 'THE BRIDGE DECK'], [296, 'HARBOUR ROAD']],
  deck: { e0: 70, e1: 80, n0: 30, n1: 82, h: 6 },
  truck: { e0: 136, ledge: 137.6, e1: 140.8, n0: 1.8, n1: 8.4 }, finishE: 144.2,
  // the crossing car: from its garage in the south side street (from), over the crossing, into the open garage (to)
  crossing: { e: 98, from: 45, to: 64.8, door: 60.75 },
  front: { A: 60.4, B: [115.6, 124.4], C: 113.4, E: 10.4 },   // the house fronts along each street
  // where he can run, leg by leg (map numbers): the strips' inside edges
  run: { A: [53.6, 58.4], B: [117.6, 122.4], C: [101.6, 106.4], outside: [107.4, 111.4], D: [72.6, 77.4], steps: [72, 78], E: [3.6, 8.4] },
  // where the car may lunge down one side of the street (s: its warning starts), and how far over it goes
  lunges: [61, 230, 250, 322], lungeLen: 14, lungeOff: 1.0,
  car: { front: 0.76, wheelbase: 2.6, halfL: 2.08, halfW: 0.9, h: 1.42 },   // front: bumper to front axle
};
// the point at s along the course: { x, y, z, tx, tz } (tx, tz: the way it runs there). Before 0 it runs straight on back.
export function courseAt(s) {
  const S = COURSE_S, C = COURSE;
  if (s < 0) return { x: C[0][0] + s, y: 0, z: -C[0][1], tx: 1, tz: 0, i: 0 };
  s = Math.min(S[S.length - 1], s);
  let i = 0; while (i < S.length - 2 && S[i + 1] < s) i++;
  const a = C[i], b = C[i + 1], L = S[i + 1] - S[i] || 1, u = (s - S[i]) / L;
  const tx = (b[0] - a[0]) / L, tn = (b[1] - a[1]) / L;
  return { x: a[0] + (b[0] - a[0]) * u, y: a[2] + (b[2] - a[2]) * u, z: -(a[1] + (b[1] - a[1]) * u), tx, tz: -tn, i };
}
// the same line with its corners rounded (the mean over 2 m either way): the wheels' line
function wheelAt(s) {
  let x = 0, y = 0, z = 0; const n = 9;
  for (let k = 0; k < n; k++) { const p = courseAt(s - 2 + (4 * k) / (n - 1)); x += p.x; y += p.y; z += p.z; }
  return { x: x / n, y: y / n, z: z / n };
}
// where the hunting car stands with its front bumper at s: both axles on the rounded line, so it turns into a corner
// as a real car does, never snapping. { x, y, z } is its middle on the ground; lift keeps the wheels on the steps' edges.
export function carPose(s, off = 0) {   // off: metres to the right of the line (a lunge down one side)
  const K = CHASE.car, f = wheelAt(s - K.front), r = wheelAt(s - K.front - K.wheelbase);
  const dx = f.x - r.x, dz = f.z - r.z, dy = f.y - r.y, d = Math.hypot(dx, dz) || 1;
  return { x: (f.x + r.x) / 2 - (dz / d) * off, y: (f.y + r.y) / 2 + 0.2 * Math.min(1, (Math.abs(dy) / d) * 3), z: (f.z + r.z) / 2 + (dx / d) * off, yaw: Math.atan2(dx, dz), pitch: -Math.atan2(dy, d) };
}
// the four corners of a car's outline, seen from above
export function carCorners(p, hl = CHASE.car.halfL, hw = CHASE.car.halfW) {
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw);
  return [[hw, hl], [-hw, hl], [-hw, -hl], [hw, -hl]].map(([a, b]) => [p.x + a * c + b * s, p.z - a * s + b * c]);
}
// where Kai is along the course: the nearest point within a window round his last s, at about his height
// (so under the bridge and over it never mix up)
export function courseFind(x, y, z, sPrev, back = 6, ahead = 14) {
  const S = COURSE_S, C = COURSE;
  let best = null;
  for (let i = 0; i < C.length - 1; i++) {
    const a = C[i], b = C[i + 1], ax = a[0], az = -a[1], dx = b[0] - ax, dz = -b[1] - az, l2 = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0));
    const s = S[i] + (S[i + 1] - S[i]) * u, h = a[2] + (b[2] - a[2]) * u;
    if (s < sPrev - back || s > sPrev + ahead || Math.abs(h - y) > 2.6) continue;
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (!best || d < best.d) best = { s, d };
  }
  return best;
}
// the coins (they also tell the wall dresser where the main path runs)
TRAILS.chase = [
  [[26, 56, 0], [33, 56, 0]], [[40, 56, 0], [48, 55, 0]], [[60, 57.2, 0], [66, 56, 0]], [[88, 56, 0], [95, 56, 0]], [[103, 56, 0], [112, 56, 0], [120, 64, 0]],
  [[121.6, 69, 0], [118.4, 78, 0], [121.6, 87, 0]], [[112, 109.4, 0], [84, 109.4, 0]], [[75, 81, 6], [75, 73, 6]], [[75, 48, 6], [75, 34, 6]], [[86, 6, 0], [92, 6, 0]], [[124, 6, 0], [132, 6, 0]],
];

// ---------------------------------------------------------------- the things along the sides
// Local metres: x along the street, +z toward where he runs, y up from the pavement; depth -0.88..0.88.
// Each: { w: its length, look, light: [y, z, color, power, range] }. `low` things (1.1 m at most) may stand on the south side.
// many of these stand along 600 m of kerb, so each is thinned: fewer sides on round things, no slivers, and no north
// faces (the play camera looks north and never sees them)
const thin = (look) => look.filter((p) => p.k !== 'b' || [p.p[3] - p.p[0], p.p[4] - p.p[1], p.p[5] - p.p[2]].filter((d) => d < 0.065).length < 2)
  .map((p) => (p.k === 'b' ? { ...p, skip: [...(p.skip || []), 'nz'] } : p.k === 't' ? { ...p, seg: Math.min(p.seg, p.r > 0.25 ? 8 : 6) } : { ...p, w: Math.min(p.w, p.r > 0.25 ? 6 : 5), h: p.r > 0.2 ? 3 : 2 }));
const WARM = [1.0, 0.72, 0.42], RED = [1.0, 0.42, 0.24], COOL = [0.6, 0.85, 1.0];
const at = (look, x, z, y = 0) => look.map((p) => (p.k === 'b' ? { ...p, p: [p.p[0] + x, p.p[1] + y, p.p[2] + z, p.p[3] + x, p.p[4] + y, p.p[5] + z] }
  : p.k === 't' ? { ...p, a: [p.a[0] + x, p.a[1] + y, p.a[2] + z], b: [p.b[0] + x, p.b[1] + y, p.b[2] + z] } : { ...p, c: [p.c[0] + x, p.c[1] + y, p.c[2] + z] }));
const wood = (x0, y0, z0, x1, y1, z1, tint, o) => box(x0, y0, z0, x1, y1, z1, 'crate', tint ?? 0xffffff, { top: 'crateTop', ...o });
const wheels = (xs, hw, r = 0.3) => xs.flatMap((x) => [-1, 1].map((s) => tube([x, r, s * (hw - 0.12)], [x, r, s * hw], r, 'tire', 0xffffff, { seg: 8, caps: s > 0 ? 'top' : 'both', cap: 'wheel' })));
const tray = (x, z, top, tint = 0xffffff, w = 0.36, d = 0.36, y = 0.72) => box(x - w, y, z - d, x + w, y + 0.16, z + d, 'wood', 0xa07040, { top, topTint: tint });
const CRATE = [wood(-0.32, 0, -0.32, 0.32, 0.64, 0.32)];
const LAMP = [cyl(0, 0, 0, 0.56, 0.14, 'dark', 0xffffff, { r2: 0.05, seg: 5, caps: false }), cyl(0, 0, 0.56, 0.2, 0.13, 'lantern', 0xffffff, { r2: 0.23, seg: 7, caps: false, glow: true }), cyl(0, 0, 0.76, 0.2, 0.23, 'lantern', 0xffffff, { r2: 0.13, seg: 7, caps: false, glow: true }), cyl(0, 0, 0.96, 0.05, 0.13, 'gold', 0xffffff, { seg: 6, cap: 'gold' })];
const THINGS = {
  // --- low: up to 1.1 m ---
  fruitTable: () => ({ w: 2.6, look: [box(-1.25, 0, -0.8, 1.25, 0.72, 0.8, 'woodV', 0xb88a58), ...['fruit', 'orange', 'melon'].flatMap((t, i) => [tray(-0.82 + i * 0.82, 0.4, t), tray(-0.82 + i * 0.82, -0.4, ['orange', 'melon', 'fruit'][i])]),
    ball(-0.82, 0.92, 0.4, 0.13, 'orange', 0xff9080, { w: 5, h: 3 }), ball(0, 0.92, 0.42, 0.11, 'orange'), ball(0.82, 0.94, 0.36, 0.15, 'melon', 0xffffff, { w: 5, h: 3 })] }),
  greens: () => ({ w: 2.2, look: [wood(-1.05, 0, -0.8, -0.02, 0.5, 0.8, 0xe0c8a0), wood(0.02, 0, -0.8, 1.05, 0.5, 0.8), ...[[-0.75, 0.4], [-0.3, 0.35], [-0.7, -0.35], [-0.28, -0.3]].map(([x, z]) => ball(x, 0.52, z, 0.2, 'leaf', 0xd8ffb0, { w: 5, h: 3 })),
    ...[[0.3, 0.4], [0.75, 0.35], [0.35, -0.3], [0.78, -0.36]].map(([x, z]) => ball(x, 0.52, z, 0.17, 'noise', 0xd84028, { w: 5, h: 3 }))] }),
  crates: () => ({ w: 1.9, look: [wood(-0.92, 0, -0.1, -0.02, 0.72, 0.8), wood(0.02, 0, -0.4, 0.9, 0.62, 0.5, 0xe8d0a8), wood(-0.8, 0, -0.86, 0.1, 0.72, -0.14, 0xd8c098), wood(-0.75, 0.72, 0.0, -0.1, 1.08, 0.65, 0xf0dcb8)] }),
  boxes: () => ({ w: 1.9, look: [box(-0.9, 0, -0.7, 0, 0.62, 0.2, 'card', 0xffffff, { top: 'cardTop' }), box(0.05, 0, -0.5, 0.85, 0.5, 0.3, 'card', 0xe8dcc4, { top: 'cardTop' }), box(-0.75, 0.62, -0.6, -0.1, 1.05, 0.05, 'card', 0xf4eadc, { top: 'cardTop' }), box(-0.6, 0, 0.3, 0.2, 0.4, 0.82, 'card', 0xdccfb0, { top: 'cardTop' })] }),
  barrels: () => ({ w: 1.5, look: [...at(LOOKS.barrel, -0.38, 0.45), ...at(LOOKS.barrel, 0.36, 0.2), ...at(LOOKS.barrel, -0.2, -0.4)] }),
  scooters: (k) => ({ w: 1.8, look: [0, 1, 2].flatMap((i) => at(turned(scooter([0xd04020, 0x3a9a6a, 0xd8d0c0][(i + (k || 0)) % 3])), -0.6 + i * 0.6, 0)) }),
  bikes: () => ({ w: 1.7, look: [...at(LOOKS.bicycle, 0, 0.5), ...at(LOOKS.plantPot, -0.5, -0.3), ...at(CRATE, 0.35, -0.35)] }),
  tubs: () => ({ w: 2.0, look: [...[[-0.62, 0.4, 0xffffff], [0.1, 0.45, 0xc0ffe8], [-0.3, -0.35, 0xffe0c0], [0.5, -0.3, 0xffffff]].flatMap(([x, z, c]) => [cyl(x, z, 0, 0.42, 0.33, 'noise', [0xc03a30, 0x2a6ab0, 0x2a8a5a][Math.abs(Math.round(x * 7)) % 3], { r2: 0.37, seg: 9, caps: false }), cyl(x, z, 0.36, 0.02, 0.35, 'water', c, { seg: 9, cap: 'water', glow: true })]), wood(0.62, 0, 0.2, 0.98, 0.5, 0.8)], light: [0.9, 0.5, COOL, 0.45, 3.2] }),
  diner: () => ({ w: 2.3, look: [...[-0.52, 0.6].flatMap((x, i) => [box(x - 0.46, 0.62, -0.32, x + 0.46, 0.7, 0.62, 'woodDark', 0xffffff, { top: i ? 'tableCloth' : 'felt' }), box(x - 0.08, 0, 0.05, x + 0.08, 0.62, 0.25, 'woodDark'), cyl(x - 0.18, 0.3, 0.7, 0.1, 0.1, 'porcelain', 0xffffff, { r2: 0.14, cap: 'noodles', seg: 6 })]), ...stool(-1.0, 0.6, 0xc03028), ...stool(-0.5, -0.65, 0xc03028), ...stool(0.35, 0.72, 0x2a7ab0), ...stool(0.85, -0.6, 0x2a7ab0)] }),
  planter: () => ({ w: 2.2, look: [box(-1.05, 0, -0.5, 1.05, 0.5, 0.75, 'noise', 0x9a6a50, { topTint: 0x4a3626 }), ...[-0.75, -0.25, 0.25, 0.75].map((x, i) => ball(x, 0.66, 0.1 + (i % 2) * 0.1, 0.36, 'leaf', [0xffffff, 0xd8ffc0, 0xb8e8b0][i % 3], { w: 6, h: 4 }))] }),
  barrier: () => ({ w: 2.4, look: [box(-1.15, 0, 0.35, 1.15, 0.32, 0.8, 'noise', 0xb0aca0), box(-1.15, 0.32, 0.5, 1.15, 0.85, 0.65, 'noise', 0xd8d4c8), ...[-0.85, -0.3, 0.25, 0.8].map((x) => box(x - 0.16, 0.45, 0.65, x + 0.16, 0.75, 0.66, 'noise', 0xd83020)), ...[-1, 1].map((s) => box(s * 1.0 - 0.07, 0.85, 0.5, s * 1.0 + 0.07, 1.02, 0.64, 'noise', 0xffa030, { glow: true })), box(-0.9, 0, -0.6, 0.0, 0.45, 0.1, 'sack', 0xffffff), box(0.1, 0, -0.5, 0.9, 0.35, 0.15, 'sack', 0xe8dcc0)], light: [1.1, 0.9, [1, 0.6, 0.2], 0.5, 3.2] }),
  lantern: () => ({ w: 0.7, look: at(LAMP, 0, 0.45), light: [1.0, 0.9, RED, 0.95, 5.5] }),
  bin: () => ({ w: 2.3, look: [...at(BOUNCER_LOOKS.dumpsterBody(1.0, 0.6), 0, 0.2), ...at(BOUNCER_LOOKS.dumpsterLid(1.0, 0.6), 0, 0.2), ...at(LOOKS.bags, 0.75, -0.6)] }),
  bags: () => ({ w: 1.3, look: [...at(LOOKS.bags, -0.2, 0.45), ...at(LOOKS.bags, 0.25, -0.2), ...at(LOOKS.boxes, -0.2, -0.5)] }),
  sacks: () => ({ w: 1.7, look: [box(-0.8, 0, -0.5, 0.0, 0.4, 0.6, 'sack'), box(0.05, 0, -0.4, 0.8, 0.36, 0.7, 'sack', 0xf0e4c8), box(-0.5, 0.4, -0.35, 0.4, 0.76, 0.5, 'sack', 0xe0d4b4)] }),
  tank: () => ({ w: 2.3, look: [...at(LOOKS.fishTank, -0.55, 0.45), ...at(LOOKS.fishTank, 0.52, 0.45), ...at(CRATE, -0.4, -0.45), ...at(LOOKS.bucket, 0.4, -0.35)], light: [0.9, 0.95, COOL, 0.8, 4] }),
  steamers: () => ({ w: 1.5, look: [box(-0.7, 0, -0.5, 0.7, 0.35, 0.75, 'woodDark', 0xc09070), ...at(LOOKS.steamers, -0.35, 0.4, 0.35), ...at(LOOKS.steamers, 0.3, 0.35, 0.35), ...at(LOOKS.steamers, 0, -0.15, 0.35)] }),
  // (narrow: for the 1.1 m sides of the bridge's ends)
  slim: () => ({ w: 1.4, slim: true, look: [...at(LOOKS.barrel, -0.35, 0), ...at(LOOKS.barrel, 0.35, 0)] }),
  slimBox: () => ({ w: 1.5, slim: true, look: [wood(-0.72, 0, -0.42, 0, 0.7, 0.42), wood(0.02, 0, -0.4, 0.7, 0.6, 0.4, 0xe0c8a0)] }),
  slimLamp: () => ({ w: 0.8, slim: true, look: at(LAMP, 0, 0), light: [1.0, 0.8, RED, 1.0, 6] }),
  board: () => ({ w: 0.9, look: [...at(LOOKS.signboard, 0, 0.6), ...at(LOOKS.plantPot, 0, -0.1)] }),
  bollards: () => ({ w: 1.6, look: [-0.5, 0.3].flatMap((x) => [cyl(x, 0.6, 0, 0.8, 0.1, 'noise', 0x3a3e48, { seg: 7 }), cyl(x, 0.6, 0.55, 0.12, 0.105, 'noise', 0xf0c040, { seg: 7, caps: false })]).concat([box(-0.75, 0, -0.6, 0.75, 0.34, 0.2, 'woodDark', 0xa08060), tube([-0.6, 0.45, -0.2], [0.6, 0.45, -0.2], 0.12, 'rope', 0xffffff, { seg: 7, caps: 'both' })]) }),
  // --- tall: north sides and the sides of the streets that run north or south only ---
  stall: (k = 0) => ({ w: 2.8, tall: true, look: [box(-1.3, 0, -0.1, 1.3, 0.7, 0.8, 'woodV', [0xc08a58, 0x8aa070, 0xa87888][k % 3]), ...[0, 1, 2].map((i) => tray(-0.85 + i * 0.85, 0.4, [['fruit', 'orange', 'melon'], ['goods', 'plates', 'goods'], ['cloth2', 'fruit', 'cloth2']][k % 3][i], 0xffffff, 0.4, 0.36, 0.7)),
    box(-1.3, 0.75, -0.82, 1.3, 1.95, -0.72, 'goods', 0xffffff, { glow: true }), ...[-1.3, 1.22].flatMap((x) => [box(x, 0, -0.8, x + 0.08, 2.3, -0.72, 'woodDark'), box(x, 0.7, 0.3, x + 0.08, 2.05, 0.38, 'woodDark')]),
    box(-1.4, 2.25, -0.86, 1.4, 2.33, -0.25, ['awning', 'cloth2', 'ribs'][k % 3], 0xffffff), box(-1.4, 2.08, -0.25, 1.4, 2.16, 0.42, ['awning', 'cloth2', 'ribs'][k % 3], 0xffffff), box(-1.4, 1.9, 0.38, 1.4, 2.12, 0.42, ['awning', 'cloth2', 'ribs'][k % 3], 0xffffff),
    ball(-0.7, 1.78, 0.2, 0.11, 'noise', 0xffe8a8, { glow: true }), ball(0.7, 1.78, 0.2, 0.11, 'noise', 0xffe8a8, { glow: true })], light: [1.7, 1.0, WARM, 1.15, 6] }),
  van: (k = 0) => ({ w: 4.6, tall: true, look: van([0xd8d4c4, 0x3a6a8a, 0x8a3a30][k % 3]) }),
  taxi: () => ({ w: 4.4, tall: true, look: [...saloon(0xd83028), box(-0.98, 1.4, -0.74, 0.98, 1.43, 0.74, 'noise', 0xe8e4dc), box(-0.2, 1.43, -0.28, 0.1, 1.58, 0.28, 'noise', 0xfff0b0, { glow: true })] }),
  car: (k = 0) => ({ w: 4.4, tall: true, look: saloon([0x4a7a9a, 0xc8b890, 0x5a8a68][k % 3]) }),
  minibus: () => ({ w: 5.4, tall: true, look: minibus() }),
  phone: () => ({ w: 1.1, tall: true, look: [box(-0.45, 0, -0.4, 0.45, 0.15, 0.5, 'noise', 0x8a2a24), box(-0.42, 0.15, -0.36, 0.42, 2.0, 0.46, 'glass', 0xb8e8ff, { glow: true, top: 'noise' }), ...[[-0.45, -0.4], [0.37, -0.4], [-0.45, 0.42], [0.37, 0.42]].map(([x, z]) => box(x, 0.15, z, x + 0.08, 2.0, z + 0.08, 'noise', 0xc03028)), box(-0.48, 2.0, -0.43, 0.48, 2.25, 0.53, 'noise', 0xc03028), box(-0.35, 2.04, 0.53, 0.35, 2.2, 0.545, 'noise', 0xfff0c0, { glow: true }), box(-0.18, 0.95, 0.46, 0.18, 1.5, 0.475, 'phoneFront')], light: [1.5, 0.9, COOL, 0.8, 4.5] }),
  vending: () => ({ w: 2.1, tall: true, look: [-0.5, 0.5].flatMap((x, i) => [box(x - 0.45, 0, -0.5, x + 0.45, 1.9, 0.3, 'metal', i ? 0x2a6ab0 : 0xc02a24), box(x - 0.39, 0.75, 0.3, x + 0.39, 1.8, 0.315, 'vendFront', 0xffffff, { glow: true }), box(x - 0.36, 0.1, 0.3, x + 0.36, 0.28, 0.32, 'dark')]), light: [1.3, 1.0, [0.8, 0.92, 1.0], 1.0, 5] }),
  stack: () => ({ w: 2.2, tall: true, look: [wood(-1.05, 0, -0.6, -0.05, 0.8, 0.5), wood(0.0, 0, -0.5, 0.95, 0.8, 0.6, 0xe0c8a0), wood(-0.9, 0.8, -0.5, 0.0, 1.5, 0.35, 0xf0dcb8), wood(0.1, 0.8, -0.4, 0.8, 1.3, 0.35), box(-0.6, 0, 0.55, 0.1, 0.4, 0.85, 'card', 0xffffff, { top: 'cardTop' })] }),
  lamp: () => ({ w: 0.6, tall: true, look: [cyl(0, 0, 0, 0.4, 0.14, 'metal', 0x4a4e58, { seg: 7 }), cyl(0, 0, 0.4, 4.0, 0.07, 'metal', 0x5a5e68, { seg: 6 }), tube([0, 4.35, 0], [0, 4.5, 1.5], 0.05, 'metal', 0x5a5e68), box(-0.16, 4.36, 1.1, 0.16, 4.5, 1.75, 'metal', 0x5a5e68), box(-0.13, 4.3, 1.14, 0.13, 4.36, 1.7, 'noise', 0xffd890, { glow: true })], light: [4.1, 1.7, [1.0, 0.7, 0.4], 1.35, 11] }),
  post: () => ({ w: 0.6, tall: true, look: [cyl(0, 0.3, 0, 2.5, 0.05, 'woodDark', 0xffffff, { seg: 5 }), box(-0.45, 2.42, 0.27, 0.45, 2.48, 0.33, 'woodDark'), ...[-0.36, 0.36].flatMap((x) => [ball(x, 2.12, 0.3, 0.22, 'lantern', 0xffffff, { w: 7, h: 4, glow: true }), box(x - 0.015, 2.3, 0.29, x + 0.015, 2.44, 0.31, 'dark')])], light: [2.1, 0.8, RED, 1.1, 6.5] }),
};
function saloon(c) { return [box(-1.98, 0.28, -0.86, 1.98, 0.78, 0.86, 'carSide', c, { top: 'noise', side: 'carFront' }), box(-1.0, 0.78, -0.76, 0.95, 1.36, 0.76, 'glass', 0x6a8098, { top: 'noise', topTint: c }), box(-0.98, 1.34, -0.78, 0.93, 1.4, 0.78, 'noise', c), box(-0.06, 0.78, 0.76, 0.02, 1.34, 0.775, 'noise', c),
  box(1.98, 0.26, -0.86, 2.05, 0.4, 0.86, 'chrome'), box(-2.05, 0.26, -0.86, -1.98, 0.4, 0.86, 'chrome'), ...wheels([-1.3, 1.3], 0.87, 0.28)]; }
function stool(x, z, c) { return [cyl(x, z, 0, 0.42, 0.16, 'noise', c, { r2: 0.13, seg: 7 })]; }
function scooter(c) { return [box(-0.67, 0, -0.07, -0.23, 0.44, 0.07, 'tire', 0xffffff, { front: 'wheel' }), box(0.28, 0, -0.07, 0.72, 0.44, 0.07, 'tire', 0xffffff, { front: 'wheel' }),
  box(-0.6, 0.3, -0.15, 0.05, 0.62, 0.15, 'noise', c), box(0.0, 0.2, -0.16, 0.36, 0.3, 0.16, 'dark'), box(0.34, 0.25, -0.15, 0.46, 0.86, 0.15, 'noise', c), box(-0.6, 0.62, -0.13, 0.0, 0.72, 0.13, 'dark'), tube([0.42, 0.95, -0.27], [0.42, 0.95, 0.27], 0.022, 'chrome', 0xffffff, { caps: 'both' })]; }
// a look turned a quarter (its long side across the street: parked scooters stand nose out)
function turned(look) { const t = (x, z) => [-z, x]; return look.map((p) => { if (p.k === 'b') { const [a, b] = t(p.p[0], p.p[2]), [c, d] = t(p.p[3], p.p[5]); return { ...p, p: [Math.min(a, c), p.p[1], Math.min(b, d), Math.max(a, c), p.p[4], Math.max(b, d)] }; } const [a, b] = t(p.a[0], p.a[2]), [c, d] = t(p.b[0], p.b[2]); return { ...p, a: [a, p.a[1], b], b: [c, p.b[1], d] }; }); }
function van(c) { return [box(-2.15, 0.3, -0.84, 1.35, 1.95, 0.84, 'noise', c, { front: 'noise' }), box(1.35, 0.3, -0.84, 2.1, 1.1, 0.84, 'noise', c), box(1.35, 1.1, -0.78, 1.85, 1.85, 0.78, 'glass', 0x6a8098, { top: 'noise', topTint: c }), box(0.5, 1.15, 0.84, 1.25, 1.72, 0.855, 'glass', 0x6a8098), box(-2.15, 0.85, 0.84, 1.35, 1.0, 0.85, 'noise', 0xc03028), box(-1.8, 1.1, 0.84, 0.2, 1.7, 0.852, 'sign', 0xffffff),
  box(2.1, 0.5, -0.7, 2.13, 0.75, -0.4, 'noise', 0xfff0c0), box(2.1, 0.5, 0.4, 2.13, 0.75, 0.7, 'noise', 0xfff0c0), box(2.08, 0.28, -0.84, 2.18, 0.42, 0.84, 'dark'), box(-2.2, 0.28, -0.84, -2.12, 0.42, 0.84, 'dark'), ...wheels([-1.4, 1.35], 0.87)]; }
function minibus() { return [box(-2.6, 0.32, -0.86, 2.6, 1.15, 0.86, 'noise', 0xe8dcb4), box(-2.55, 1.15, -0.8, 2.5, 1.75, 0.8, 'glass', 0x8aa0b0), ...[-2.6, -1.6, -0.6, 0.4, 1.4, 2.42].map((x) => box(x, 1.15, -0.86, x + 0.14, 1.75, 0.86, 'noise', 0xe8dcb4)), box(-2.6, 1.75, -0.86, 2.6, 2.1, 0.86, 'noise', 0xc83028), box(-2.6, 0.7, 0.86, 2.6, 0.86, 0.872, 'noise', 0xc83028), box(-1.2, 1.8, 0.86, 1.2, 2.05, 0.875, 'sign'), ...wheels([-1.6, 1.6], 0.9), box(2.6, 0.5, -0.7, 2.63, 0.75, -0.4, 'noise', 0xfff0c0), box(2.6, 0.5, 0.4, 2.63, 0.75, 0.7, 'noise', 0xfff0c0)]; }

// the hunting car (its nose along +x): long, black, its lamps lit; and the car on the crossing
export const HUNTER_LOOK = [...BOUNCER_LOOKS.car(0x2e3038), box(-0.94, 1.4, -0.72, 0.94, 1.42, 0.72, 'noise', 0x1c1e24), box(1.1, 0.78, -0.6, 1.7, 0.84, 0.6, 'noise', 0x202228),
  ...[-0.66, 0.66].flatMap((z) => [box(2.0, 0.46, z - 0.17, 2.045, 0.64, z + 0.17, 'noise', 0xfff4c8, { glow: true }), box(-2.045, 0.48, z - 0.17, -2.0, 0.62, z + 0.17, 'noise', 0xff3020, { glow: true })])];
export const CROSSER_LOOK = [...BOUNCER_LOOKS.car(0x3a8ac0), ...[-0.66, 0.66].flatMap((z) => [box(2.0, 0.46, z - 0.17, 2.045, 0.64, z + 0.17, 'noise', 0xfff4c8, { glow: true }), box(-2.045, 0.48, z - 0.17, -2.0, 0.62, z + 0.17, 'noise', 0xff3020, { glow: true })])];
export const CART_LOOK = [...[-0.38, 0.38].map((z) => tube([0, 0.3, z - 0.035], [0, 0.3, z + 0.035], 0.3, 'tire', 0xffffff, { seg: 9, caps: 'both', cap: 'wheel' })),
  box(-0.7, 0.42, -0.34, 0.7, 0.52, 0.34, 'wood', 0xc8a878), wood(-0.64, 0.52, -0.31, -0.02, 0.74, 0.31, 0xffffff, { top: 'orange' }), wood(0.02, 0.52, -0.31, 0.64, 0.74, 0.31, 0xffffff, { top: 'fruit' }), ball(-0.35, 0.76, 0.05, 0.1, 'orange'), ball(0.3, 0.76, -0.05, 0.1, 'melon'),
  tube([0.68, 0.48, -0.28], [0.98, 0.66, -0.28], 0.025, 'woodDark'), tube([0.68, 0.48, 0.28], [0.98, 0.66, 0.28], 0.025, 'woodDark')];

// painted shop signs (our own names): one small sheet, a row each
const SIGNS = [['GOLDEN DRAGON', '#8a1410', '#ffd860'], ['LUCKY FRUIT', '#0c5a30', '#fff0a0'], ['JADE TEA', '#e8d8a8', '#a02018'], ['FRESH FISH', '#103a78', '#e8f8ff'], ['NIGHT NOODLES', '#c82820', '#fff4d0'], ['RADIO & TV', '#20202c', '#58f0ff'], ['HAPPY TAILOR', '#5a1848', '#ffb0e0'], ['HERBS', '#f0e8d0', '#206038'], ['GARAGE', '#e0b020', '#201c18'], ['PEARL DENTIST', '#f4f4f0', '#c02060'], ['LOW BRIDGE 5M', '#f0c030', '#201c18']];
function signSheet() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 16 * SIGNS.length;
  const x = c.getContext('2d'); x.textAlign = 'center'; x.textBaseline = 'middle';
  SIGNS.forEach(([t, bg, fg], i) => { x.fillStyle = fg; x.fillRect(0, i * 16, 128, 16); x.fillStyle = bg; x.fillRect(1, i * 16 + 1, 126, 14); x.fillStyle = fg; x.font = `bold ${t.length > 11 ? 13 : 14}px monospace`; x.fillText(t, 64, i * 16 + 8.5, 120); });
  const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; t.userData = { canvas: c };
  return t;
}

export function buildChase(scene, tex) {
  const W = new WorldBuilder(tex);
  W.tex = { ...W.tex, chaseSigns: signSheet() };
  for (const [k, o] of Object.entries({
    asphalt: { map: 'asphalt', scale: 4 }, flag: { map: 'flag', scale: 1.6 }, concrete: { map: 'concrete', scale: 3 }, brick: { map: 'brick', scale: 2.2 }, brickRed: { map: 'brickRed', scale: 2.2 },
    plaster: { map: 'plaster', scale: 2.5 }, tin: { map: 'tin', scale: 1.0 }, metal: { map: 'metal', scale: 1.0 }, redwood: { map: 'redwood', scale: 1.0 }, tiles: { map: 'tiles', scale: 0.8 }, awning: { map: 'awning', scale: 1.6 },
    paint: { color: 0xd8b040 }, white: { color: 0xd8d8d0 }, dark: { color: 0x262a30 }, plain: { color: 0xffffff }, hazard: { map: 'hazard', scale: 1 }, glow: { color: 0xffd890, emissive: true }, skyline: { map: 'skyline', scale: 6, emissive: true, color: 0x9aa4b8 },
    signs: { map: 'chaseSigns', emissive: true }, seaOut: { color: 0x1c3040 },
  })) W.defineMat(k, o);
  ensureMats(W);
  W.setLighting({ sky: [0.25, 0.22, 0.27], ground: [0.1, 0.075, 0.07], moon: [0.2, 0.2, 0.3], lampBoost: 1.9, falloff: 1.4 });   // Area 1's warm night, a little lighter: it's read at a run
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const flatTop = { px: false, nx: false, pz: false, nz: false };
  // a box in map numbers; its north face is left out (this camera never sees it)
  const B = (e0, e1, n0, n1, h0, h1, mat, o = {}) => W.box(e0, h0, -n1, e1, h1, -n0, mat, { ledge: false, ...o, faces: { nz: false, ...(o.faces || {}) } });
  const stop = (e0, e1, n0, n1, h0, h1) => W.collider(e0, h0, -n1, e1, h1, -n0, { ledge: false, occluder: false });   // unseen
  const put = (look, e, n, h = 0, q = 0, cheap = true) => W.addLook(W.parts, thin(look), e, h, -n, q, cheap);
  const glowLight = (e, n, h, c, p, r) => W.light(e, h, -n, c, p, r, false);
  const K = 0.12;   // the pavement's height
  const R0 = CHASE.run.D, smashers = [], D = CHASE.deck, strips = [], parked = [];

  // ---------------------------------------------------------------- the ground
  const street = (e0, e1, n0, n1, mat = 'asphalt') => B(e0, e1, n0, n1, -0.6, 0, mat, { faces: flatTop });
  street(-14, 126, 50, 62); street(114, 126, 62, 114); street(70, 114, 100, 114); street(80, 84, 94, 100); street(111.5, 114, 93, 100); street(111, 114, 60, 67.2); street(70, 80, 94, 100); street(70, 80, 12, 18); street(60, 152, 0, 12); street(60, 70, 12, 14); street(95, 101, 42, 50);
  street(95.4, 100.6, 60.4, 70.6, 'concrete');
  // the middle lines, and a yellow line by each kerb
  const line = (e0, e1, n0, n1, mat = 'paint', tint) => B(e0, e1, n0, n1, 0.002, 0.014, mat, { collide: false, faces: flatTop, tint });
  for (let e = -12; e < 110; e += 3.2) if (!(e > 93 && e < 102) && !(e > 25 && e < 28)) line(e, e + 1.6, 55.94, 56.06);
  for (let n = 66; n < 96; n += 3.2) if (![69, 78, 87].some((r) => Math.abs(r - n - 0.8) < 1.6)) line(119.94, 120.06, n, n + 1.6);
  for (let e = 84; e < 112; e += 3.2) line(e, e + 1.6, 103.94, 104.06);
  for (let e = 84; e < 134; e += 3.2) line(e, e + 1.6, 5.94, 6.06);
  const kerbs = [[-12, 95, 53.75, 53.83], [101, 122, 53.75, 53.83], [-12, 95.2, 58.17, 58.25], [100.8, 107, 58.17, 58.25], [122.17, 122.25, 55, 92], [117.75, 117.83, 68, 92], [84, 121, 111.2, 111.28], [84, 134, 8.17, 8.25], [84, 134, 3.75, 3.83]];
  for (const [a, b, c, d] of kerbs) line(a, b, c, d, 'paint', 0xa89060);
  // the painted crossing
  for (let n = 53.9; n < 58.3; n += 0.95) line(95.6, 100.4, n, n + 0.55, 'white');
  for (const e of [94.7, 101.1]) line(e, e + 0.22, 53.7, 58.3, 'white');
  // yellow box junctions on the corners (criss-cross lines, as in Hong Kong), and arrows before each turn
  const stripe = (e0, n0, e1, n1, w = 0.09, mat = 'paint', tint = 0xb09860) => { const L = Math.hypot(e1 - e0, n1 - n0), pe = (-(n1 - n0) / L) * w, pn = ((e1 - e0) / L) * w; const k = Math.max(1, Math.round(L / 0.9)), de = (e1 - e0) / k, dn = (n1 - n0) / k; for (let i = 0; i < k; i++) W.quad(V(e0 + de * i - pe, 0.035, -(n0 + dn * i - pn)), V(de, 0, -dn), V(pe * 2, 0, -pn * 2), mat, tint); };   // (short pieces, a little up: the wobble would sink long ones into the road)
  for (const [a, b, c, d] of [[113.4, 122.2, 53.8, 60.2], [113.6, 122.2, 101.8, 107.4], [72.8, 80.8, 99.4, 106.4], [72.8, 80.2, 4, 10]]) {
    for (const [x0, y0, x1, y1] of [[a, c, b, c], [a, d, b, d], [a, c, a, d], [b, c, b, d]]) stripe(x0, y0, x1, y1, 0.11);
    for (const s of [1, -1]) for (let k = -12; k < 24; k += 1.9) {   // n = s * (e - a) + c0, cut to the box
      const c0 = s > 0 ? c + k : d - k, at = (e) => s * (e - a) + c0, ea = s > 0 ? Math.max(a, a + c - c0) : Math.max(a, a + c0 - d), eb = s > 0 ? Math.min(b, a + d - c0) : Math.min(b, a + c0 - c);
      if (eb - ea > 0.4) stripe(ea, at(ea), eb, at(eb), 0.07);
    }
  }
  const arrow = (e, n, de, dn, te, tn) => { const x = e + de * 1.8, y = n + dn * 1.8, hx = x + te * 0.9, hy = y + tn * 0.9; stripe(e, n, x, y, 0.12, 'white', 0xc0c0b8); stripe(x - te * 0.1, y - tn * 0.1, hx, hy, 0.12, 'white', 0xc0c0b8); for (const q of [-1, 1]) stripe(hx - te * 0.55 + de * 0.5 * q, hy - tn * 0.55 + dn * 0.5 * q, hx + te * 0.18, hy + tn * 0.18, 0.12, 'white', 0xc0c0b8); };
  arrow(105.5, 55, 1, 0, 0, 1); arrow(121.2, 95.6, 0, 1, -1, 0); arrow(88, 103, -1, 0, 0, -1); arrow(73.2, 17.2, 0, -1, 1, 0);
  // manholes and drains
  for (const [e, n] of [[14, 57.4], [34, 54.6], [58, 57.3], [88, 54.6], [105, 57.3], [118.6, 66], [121.2, 90], [106, 102.6], [92, 109.6], [92, 4.6], [112, 7.4], [126, 5]]) put([cyl(0, 0, 0, 0.04, 0.42, 'hatch', 0xb0b0b0, { seg: 10, cap: 'hatch' })], e, n);

  // ---------------------------------------------------------------- the buildings
  // each one: a shop floor (to 3.25 m, dressed here) and the floors above it (windows, roof things: src/world/dress.js)
  const SPLIT = 3.25;
  const slot = (k, w) => {   // one shop front, local metres, its face at z 0
    const h = w / 2 - 0.12, kind = k % 6;
    const sh = (t, tint, glow) => box(-h, 0.45, 0, h, 2.15, 0.05, t, tint, { glow });
    const parts = kind === 0 ? [box(-h, 0, 0, h, 0.45, 0.07, 'woodDark', 0xa06a48), sh('goods', 0xffffff, true)]
      : kind === 1 ? [box(-h, 0, 0, h, 2.2, 0.05, 'shutter', 0xc8ccd0), box(-0.35, 0.8, 0.05, 0.35, 1.7, 0.06, 'poster1')]
        : kind === 2 ? [box(-h, 0, 0, h, 0.45, 0.07, 'tiles', 0x8ac0b0), box(-h, 0.45, 0, 0.25, 2.15, 0.05, 'winLit2', 0xffffff, { glow: true }), box(0.35, 0, 0, h, 2.15, 0.06, 'cabinet', 0xd0a080)]
          : kind === 3 ? [box(-h, 0, 0, h, 0.45, 0.07, 'noise', 0x8a3a30), sh('winLit', 0xffffff, true)]
            : kind === 4 ? [box(-0.65, 0, 0, 0.65, 2.25, 0.06, 'cabinet', 0xc89070), box(-h, 0.7, 0, -0.75, 1.75, 0.03, 'poster2'), box(0.75, 0.7, 0, h, 1.75, 0.03, 'poster3')]
              : [box(-h, 0, 0, h, 0.45, 0.07, 'woodDark', 0x80a090), box(-h, 0.45, 0, -0.05, 2.15, 0.05, 'fruit', 0xffffff, { glow: true }), box(0.05, 0.45, 0, h, 2.15, 0.05, 'goods', 0xffffff, { glow: true })];
    if ([0, 3, 5].includes(kind)) parts.push(box(-h - 0.05, 2.2, 0, h + 0.05, 2.3, 0.5, ['awning', 'awning', 'awning', 'cloth2', 'ribs', 'ribs'][kind], 0xffffff));
    else parts.push(box(-h - 0.05, 2.2, 0, h + 0.05, 2.32, 0.16, 'metal', 0x6a6e76));
    return { parts, lit: kind !== 1 && kind !== 4 };
  };
  const signQuad = (row, e, n, w, h, y, q) => {   // a lit sign board flat on a face
    const t = 1 / SIGNS.length, half = w / 2;
    put([box(-half - 0.06, -0.05, 0, half + 0.06, h + 0.05, 0.1, 'woodDark', 0x604030)], e, n, y, q);
    const o = 0.115, P0 = q === 0 ? V(e - half, y, -n + o) : q === 1 ? V(e + o, y, -n + half) : V(e - o, y, -n - half), U = q === 0 ? V(w, 0, 0) : q === 1 ? V(0, 0, -w) : V(0, 0, w);
    W.quad(P0, U, V(0, h, 0), 'signs');
    const P = W.parts.signs; for (let i = P.n - 4; i < P.n; i++) P.uv[i * 2 + 1] = 1 - (row + 1 - P.uv[i * 2 + 1]) * t;
  };
  // a row of shop fronts on a face: q 0 a south face at N = c (a..b along E), 1 an east face at E = c, 3 a west face
  const shops = (a, b, c, q, seed) => {
    const L = b - a, n = Math.max(1, Math.round(L / 3)), w = L / n;
    for (let i = 0; i < n; i++) {
      const u = a + w * (i + 0.5), [e, nn] = q === 0 ? [u, c] : [c, u], k = seed + i * 5 + ((i * i) % 3), S = slot(k, w);
      put(S.parts, e, nn, 0, q);
      const [ox, on] = q === 0 ? [0, -1] : q === 1 ? [1, 0] : [-1, 0];
      if (S.lit) glowLight(e + ox * 1.1, nn + on * 1.1, 1.7, k % 6 === 2 ? [0.85, 0.9, 0.8] : WARM, 0.75, 4.6);
      if (k % 3 !== 1) signQuad((k * 3 + 1) % 8 || 1, e, nn, w - 0.5, 0.52, 2.48, q);
      else put([box(-0.07, 0, 0.05, 0.07, 1.5, 0.75, 'metal', 0xffffff, { front: k % 2 ? 'signV1' : 'signV2', side: k % 2 ? 'signV1' : 'signV2', glow: true })], e + (q === 0 ? w * 0.4 : 0), nn + (q === 0 ? 0 : w * 0.4), 2.4, q);
    }
  };
  const LOOK = [['plaster', 0xc8a890], ['brickRed', 0xffffff], ['plaster', 0xa8b0a0], ['brick', 0xc0a898], ['plaster', 0xd0b878], ['brickRed', 0xd0c0c0], ['brick', 0xffffff]];
  let bk = 0;
  const bld = (e0, e1, n0, n1, H, o = {}) => {   // o.s / o.w / o.e: shops on its south / west / east face
    const [mat, tint] = LOOK[(o.k ?? bk) % LOOK.length], i = bk++, f = { px: o.px ?? true, nx: o.nx ?? true, pz: o.pz ?? true };
    B(e0, e1, n0, n1, 0, SPLIT, mat, { tint, tag: 'wall', faces: { ...f, py: false } });
    W.seg = 2.2; B(e0, e1, n0, n1, SPLIT, H, mat, { tint, faces: { ...f, py: 'concrete' } }); W.seg = 1.25;
    if (f.pz) B(e0, e1, n0 - 0.1, n0, SPLIT - 0.1, SPLIT + 0.08, 'concrete', { collide: false, tint: 0x9a9088 });
    if (o.s) shops(e0 + 0.15, e1 - 0.15, n0, 0, i * 7 + 3);
    if (o.e) shops(n0 + 0.15, n1 - 0.15, e1, 1, i * 7 + 1);
    if (o.w) shops(n0 + 0.15, n1 - 0.15, e0, 3, i * 7 + 2);
  };
  // Market Street, the north side
  for (const [a, b, h] of [[-14, -5, 8], [-5, 5, 7.6], [5, 16, 9.4], [16, 26, 8], [26, 37, 10.2], [37, 47, 7.8], [47, 56, 9]]) bld(a, b, 60.4, 76, h, { s: true, px: false, nx: false });
  bld(56, 70, 60.4, 78, 9.6, { s: true, nx: false }); bld(56, 70, 78, 94, 8.4, { nx: false }); bld(56, 70, 94, 113.4, 9.4, { e: true, nx: false });
  bld(-20, -14, 36, 76, 9, { nx: false });   // the west end
  // the fruit market, between the bridge and Fruit Street, with an open garage in its south face
  bld(80, 95.4, 60.4, 78, 7.6, { s: true }); bld(100.6, 112.2, 60.4, 78, 8.2, { s: true });   // (its corner is cut back, so the car has room to turn)
  bld(112.2, 115.6, 67, 93, 7.4, { s: true, nx: false });
  bld(80, 97, 78, 93, 6); bld(97, 112.2, 78, 93, 6.5);   // (low: the camera over Lantern Row looks across their roofs)
  shops(67.2, 92.8, 115.6, 1, 4);
  // the garage the crossing car drives into: 4 m wide, 3 m high, 8 m deep; its shutter comes down behind it
  const G = { e0: 96, e1: 100, n0: 60.4, n1: 70.6, h: 3.0 };
  B(95.4, G.e0, 60.4, 70.6, 0, G.h, 'concrete', { tint: 0xc8c0b0, tag: 'wall' }); B(G.e1, 100.6, 60.4, 70.6, 0, G.h, 'concrete', { tint: 0xc8c0b0, tag: 'wall' });
  B(95.4, 100.6, 60.4, 70.6, G.h, 7.4, 'concrete', { tint: 0xc0b4a0, faces: { py: 'concrete', ny: 'metal' } }); B(95.4, 100.6, 70.6, 78, 0, 7.4, 'concrete', { tint: 0xc8bca8, faces: { py: 'concrete' } });
  put([box(-1.9, 0, 0, -0.9, 1.9, 0.3, 'drawer', 0xc0c8d0), box(-0.6, 0.8, 0, 1.6, 0.9, 0.3, 'metal', 0x8a8e96), box(-0.4, 1.2, 0, 1.4, 1.9, 0.03, 'grid', 0xd0c8b0)], 98, 70.58);
  glowLight(98, 66, 2.6, [1.0, 0.9, 0.66], 1.5, 7); glowLight(98, 59.6, 2.2, [1.0, 0.85, 0.55], 1.0, 6);
  put([box(-0.6, 2.9, -0.15, 0.6, 2.96, 0.15, 'noise', 0xfff4d0, { glow: true })], 98, 66);
  for (const e of [95.7, 100.3]) B(e - 0.3, e + 0.3, 60.37, 60.4, 0, 1.1, 'hazard', { collide: false });
  signQuad(8, 98, 60.4, 3.6, 0.6, 3.2, 0);
  stop(G.e0, G.e1, 60.4, 60.7, 0, 6);
  const shutter = W.box(G.e0, 0, -60.8, G.e1, G.h + 0.1, -60.7, 'metal', { dynamic: true, kind: 'decor', collide: false, tint: 0x9aa0a8 });
  // the side street the crossing car waits in (south), its garage door behind it, low yards either side
  B(95, 101, 41, 42, 0, 4.5, 'brick', { faces: { pz: false }, tint: 0xb0a090 }); stop(95, 101, 52.6, 53.2, 0, 12);
  // Fruit Street, the east side; Lantern Row, the north side
  for (const [a, b, h] of [[42, 56, 8.4], [56, 68, 9.6], [68, 80, 8], [80, 92, 10], [92, 102, 8.6], [102, 114, 9.4]]) bld(124.4, 136, a, b, h, { w: a >= 50 && a !== 92 });
  bld(124.4, 136, 113.4, 124, 9);
  for (const [a, b, h] of [[56, 70, 9], [70, 81, 8.4], [81, 92, 9.8], [92, 103, 8], [103, 114, 10], [114, 124.4, 8.8]]) bld(a, b, 113.4, 124, h, { s: a >= 70, px: false, nx: false });
  // the blocks south of Market Street (seen from the bridge and from Harbour Road)
  bld(56, 70, 14, 25, 7.4, { s: true, nx: false }); bld(56, 70, 25, 36, 8.2, { nx: false });
  for (const [a, b, h] of [[80, 92, 7.2], [92, 104, 8.4], [104, 116, 7], [116, 128, 8.6], [128, 141.4, 7.6]]) { bld(a, b, 10.4, 27, h, { s: true, px: b > 141, nx: a === 80 }); if (b < 126) bld(a, b, 27, 41, h - 0.6, { px: false, nx: a === 80 }); }
  bld(52, 60, -2, 14, 7.4, { nx: false });
  // low yards (1 m): the camera looks over them, and the bridge looks down on them
  const yard = (e0, e1, n0, n1) => {
    W.seg = 2.6; B(e0, e1, n0, n1, 0, 0.9, 'concrete', { tint: 0x9a9080, faces: { py: 'tin' }, faceTint: { py: 0x8a6a50 } }); stop(e0, e1, n0, n1, 0.9, 12); W.seg = 1.25; };
  yard(-14, 56, 40, 51.6); yard(56, 70, 36, 51.6); yard(80, 95, 41, 51.6); yard(101, 124.4, 41, 51.6);
  for (const [e, n, k] of [[58.6, 47.6, 0], [62.2, 46, 1], [66.6, 48, 2], [60, 41.4, 1], [65.6, 40.6, 0], [82.6, 47.4, 1], [86.8, 46, 0], [91.6, 48, 2], [84, 43, 2], [90, 42.8, 1]]) {
    put(k === 2 ? [...THINGS.crates().look] : [cyl(0, 0, 0, 1.25, 0.05, 'metal', 0x8a8e96, { seg: 5 }), cyl(0, 0, 1.0, 0.45, 1.3, 'cloth', k ? 0xd84a3a : 0x4a9a6a, { r2: 0.08, seg: 9 }), box(-0.7, 0, -0.5, 0.7, 0.55, 0.5, 'woodV', 0xc09060, { top: 'fruit' })], e, n, 0.9);
    glowLight(e, n, 2.6, WARM, 0.7, 4.5);
  }

  // ---------------------------------------------------------------- the bridge (E 70..80)
  B(70, 80, 60.4, 82, 0, 5.4, 'brick', { tint: 0xb8a090, tag: 'wall', faces: { px: false, py: false, nx: false } });
  B(70, 80, 30, 51.6, 0, 5.4, 'brick', { tint: 0xb8a090, tag: 'deck', faces: { py: false } });
  B(D.e0, D.e1, D.n0, D.n1, 5.4, D.h, 'concrete', { tint: 0xc0b4a4, tag: 'deck', faces: { py: 'flag', ny: true } });
  // its beams hang low enough to see from under it, on iron posts against the north wall; the two edge beams are painted
  for (const e of [70.02, 72.5, 75, 77.5, 79.98]) {
    const x = Math.max(70.2, Math.min(79.8, e));
    B(x - 0.18, x + 0.18, 51.6, 60.4, 4.45, 5.4, 'metal', { collide: false, tint: 0xa05a44, faces: { ny: true, py: false } });
    put([box(-0.16, 0, -0.16, 0.16, 4.45, 0.16, 'metal', 0xa05a44), box(-0.28, 0, -0.2, 0.28, 0.3, 0.24, 'noise', 0x8a8278), box(-0.3, 4.2, -0.2, 0.3, 4.45, 0.3, 'metal', 0x8a4a38)], x, 60.15);
  }
  signQuad(10, 73.75, 60.4, 1.9, 0.42, 3.55, 0);
  glowLight(75, 54, 4.2, [1.0, 0.76, 0.5], 1.0, 7);
  for (const e of [70, 80]) for (let n = 50.2; n < 61.6; n += 2.4) put([box(-1.1, 0, -0.03, 1.1, 0.42, 0.03, 'noise', Math.round(n * 2) % 2 ? 0xe0b030 : 0x2a2624)], e, n + 1, 5.48, 1);   // its painted edges
  // under it: lamps on the north wall, posters, a drain pipe, iron posts (all on the north side)
  for (const e of [72, 75, 78]) { put([box(-0.25, 3.0, 0, 0.25, 3.18, 0.3, 'metal', 0x5a5e66), box(-0.2, 2.94, 0.04, 0.2, 3.0, 0.26, 'noise', 0xfff0c0, { glow: true })], e, 60.4); glowLight(e, 59, 2.9, [1.0, 0.8, 0.5], 1.15, 7); }
  put([box(-1.4, 0.9, 0, -0.6, 1.95, 0.02, 'poster1'), box(-0.5, 0.95, 0, 0.3, 1.95, 0.02, 'poster3'), box(0.5, 0.85, 0, 1.3, 1.9, 0.02, 'poster2'), tube([2.6, 0, 0.1], [2.6, 5.3, 0.1], 0.07, 'metal', 0x7a8088)], 75, 60.4);
  // the steps up (N 94 -> 82) and down (N 30 -> 18): 0.2 m each, their edges painted light so they read at a run
  const stairs = (nLow, nHigh) => {
    W.seg = 2.6;
    for (let i = 0; i < 30; i++) {
      const a = nLow + ((nHigh - nLow) * i) / 30, b = nLow + ((nHigh - nLow) * (i + 1)) / 30, top = 0.2 * (i + 1), n0 = Math.min(a, b), n1 = Math.max(a, b);
      B(70, 80, n0, n1, top - 0.6, top, 'concrete', { tag: 'step', tint: i % 2 ? 0xc0b4a0 : 0xb0a490, faces: { px: false, nx: false } });
      if (nHigh < nLow) B(72, 78, n1 - 0.07, n1, top, top + 0.012, 'white', { collide: false, faces: flatTop, tint: 0xc8bc98 });
      else B(72, 78, n0, n0 + 0.07, top, top + 0.012, 'white', { collide: false, faces: flatTop, tint: 0xc8bc98 });
    }
    W.seg = 1.25;
  };
  stairs(94, 82); stairs(18, 30);
  // side walls on the steps: four stepped blocks each side, a lantern on every other one
  for (const [nLow, nHigh] of [[94, 82], [18, 30]]) for (const [e0, e1, q] of [[70, 72, 1], [78, 80, 3]]) for (let k = 0; k < 4; k++) {
    const a = nLow + ((nHigh - nLow) * k) / 4, b = nLow + ((nHigh - nLow) * (k + 1)) / 4, top = 1.5 * (k + 1) + 0.75;
    B(e0, e1, Math.min(a, b), Math.max(a, b), 0, top, 'concrete', { tint: 0xa89c8c, tag: 'wall' });
    B(e0 - 0.04, e1 + 0.04, Math.min(a, b) - 0.04, Math.max(a, b), top, top + 0.08, 'concrete', { tint: 0xd0c4b0, collide: false });
    const e = (e0 + e1) / 2, n = (a + b) / 2;
    if (k % 2 === 0) { put(at(LAMP, 0, 0), e, n, top + 0.08, q); glowLight(e + (q === 1 ? 0.8 : -0.8), n, top + 1.1, RED, 1.1, 7); }
    else put(LOOKS.plantPot, e, n, top + 0.08);
  }
  for (const [e0, e1] of [[70, 72], [78, 80]]) { stop(e0, e1, 82, 94.1, 1.5, 14); stop(e0, e1, 17.9, 30, 1.5, 14); } stop(69.7, R0[0], 30, 82, 6, 14); stop(R0[1], 80.3, 30, 82, 6, 14);
  // the deck's sides: a railing, planters and benches, lamp posts
  for (const [e, q, c] of [[70.12, 1, 71.95], [79.88, 3, 78.05]]) {
    for (let n = D.n0; n < D.n1 - 0.1; n += 4) put([tube([-2, 1.0, 0], [2, 1.0, 0], 0.045, 'metal', 0x9a5a48, { seg: 5 }), tube([-2, 0.5, 0], [2, 0.5, 0], 0.03, 'metal', 0x9a5a48, { seg: 4 }), ...[-2, -1, 0, 1].map((x) => box(x - 0.04, 0, -0.04, x + 0.04, 1.02, 0.04, 'metal', 0x9a5a48))], e, n + 2, D.h, q);
    // (a raised bed along the railing, and things standing in front of it)
    B(Math.min(e, c) + (q === 1 ? 0.1 : 0.55), Math.max(e, c) - (q === 1 ? 0.55 : 0.1), D.n0, D.n1, D.h, D.h + 0.35, 'brickRed', { collide: false, tint: 0xc8b0a0, faces: { py: 'concrete' }, faceTint: { py: 0x6a5238 } });
    for (let n = D.n0 + 1; n < D.n1 - 0.5; n += 1.7) put([ball(0, 0.2, 0, 0.42 + (Math.round(n * 3) % 3) * 0.06, 'leaf', [0xffffff, 0xd8ffc0, 0xb8e8b0][Math.round(n) % 3], { w: 6, h: 4 })], e + (q === 1 ? 0.75 : -0.75), n, D.h + 0.3, q);
    for (let n = D.n0 + 2, k = 0; n < D.n1 - 1; n += 4, k++) {
      const m = (k + (q === 1 ? 0 : 1)) % 3;
      if (m === 0) put([box(-1.1, 0, -0.35, 1.1, 0.42, 0.38, 'noise', 0x9a6a50, { topTint: 0x4a3626 }), ...[-0.8, -0.25, 0.3, 0.82].map((x, i) => ball(x, 0.56, 0, 0.3, 'leaf', [0xffffff, 0xd8ffc0, 0xb8e8b0][i % 3], { w: 6, h: 4 }))], c, n, D.h, q);
      else if (m === 1) { put([cyl(0, 0, 0, 2.6, 0.05, 'metal', 0x4a4e58, { seg: 6 }), ball(0, 2.7, 0, 0.2, 'noise', 0xffe0a0, { w: 7, h: 5, glow: true }), box(-0.9, 0.36, -0.2, -0.2, 0.44, 0.3, 'wood', 0xc08a58), box(0.2, 0.36, -0.2, 0.9, 0.44, 0.3, 'wood', 0xc08a58), ...[-0.8, -0.3, 0.3, 0.8].map((x) => box(x - 0.04, 0, -0.1, x + 0.04, 0.36, 0.2, 'dark'))], c, n, D.h, q); glowLight(c + (q === 1 ? 0.9 : -0.9), n, D.h + 2.5, [1.0, 0.78, 0.5], 1.2, 8.5); }
      else put([...at(CRATE, -0.5, 0.05), ...at(LOOKS.boxes, 0.35, 0)], c, n, D.h, q);
    }
  }

  // ---------------------------------------------------------------- the strips along the sides
  // side: 'N' 'S' 'W' 'E' of the street; a..b along it; w: the wall, r: where he can run to; list: the things, in order, again and again
  const strip = (side, a, b, w, r, list, o = {}) => {
    const q = { N: 0, W: 1, S: 2, E: 3 }[side], ew = side === 'N' || side === 'S', lo = Math.min(w, r), hi = Math.max(w, r), mid = Math.abs(w - r) < 1.5 ? (w + r) / 2 : r + Math.sign(w - r) * 0.9;
    const R = ew ? [a, b, lo, hi] : [lo, hi, a, b];
    B(...R, 0, K, 'flag', { collide: false, faces: { pz: side === 'N', px: side === 'W' || !!ew, nx: side === 'E' || !!ew } });
    // solid from end to end, so he slides along it and never snags; 0.5 m short of a wall, so the wall keeps its windows
    const gap = o.low ? 0 : 0.5, inner = side === 'N' || side === 'E' ? [r, w - gap] : [w + gap, r];
    stop(...(ew ? [a, b, ...inner] : [...inner, a, b]), 0, o.top ?? 12);
    strips.push({ side, a, b, w, r });
    let u = a + 0.1, k = o.from || 0, miss = 0;
    while (u < b - 0.5 && miss < list.length) {
      const name = list[k % list.length], T = THINGS[name](Math.floor(k / 2) + (o.from || 0));
      k++;
      if (u + T.w > b + 0.02) { miss++; continue; }
      miss = 0;
      const c = u + T.w / 2, e = ew ? c : mid, n = ew ? mid : c;
      put(T.look, e, n, K, q);
      if (['car', 'taxi', 'van', 'minibus'].includes(name)) { const hl = name === 'minibus' ? 2.63 : name === 'van' ? 2.2 : 2.06; parked.push(ew ? [c - hl, c + hl, mid - 0.88, mid + 0.88] : [mid - 0.88, mid + 0.88, c - hl, c + hl]); }
      if (T.light) { const [y, z, col, p, rg] = T.light, s = Math.sign(r - w) * z; glowLight(ew ? c : mid + s, ew ? mid + s : c, K + y, col, p, rg); }
      u += T.w + 0.14;
    }
  };
  const LOW = ['fruitTable', 'lantern', 'crates', 'diner', 'scooters', 'greens', 'lantern', 'barrels', 'tubs', 'planter', 'boxes', 'steamers', 'lantern', 'bikes', 'sacks', 'barrier'];
  const TALL = ['stall', 'lamp', 'taxi', 'stall', 'phone', 'crates', 'post', 'van', 'board', 'stall', 'lamp', 'vending', 'scooters', 'stall', 'post', 'stack', 'car', 'bin'];
  const R = CHASE.run;
  // A: Market Street (the north strip stops well before the inside of the corner at E 114)
  strip('N', -13, 69.6, 60.4, R.A[1], TALL); strip('N', 80.4, 95.2, 60.4, R.A[1], ['stall', 'lamp', 'minibus', 'stall', 'post'], { from: 0 }); strip('N', 100.8, 107.4, 60.4, R.A[1], ['lamp', 'stall', 'vending', 'board']);
  strip('N', 70, 80, 60.4, 59.2, [], { top: 4.4 });   // (under the deck: the stops end below it)
  strip('S', -13, 70, 51.6, R.A[0], LOW, { low: true }); strip('S', 70, 80, 51.6, R.A[0], [], { low: true, top: 4.4 }); strip('S', 80, 95, 51.6, R.A[0], LOW, { low: true, from: 3 }); strip('S', 101, 124.4, 51.6, R.A[0], LOW, { low: true, from: 8 });
  // B: Fruit Street (gaps at N 92..94.4, where the fruit cart comes out and where it ends up)
  strip('E', 53.7, 92.8, 124.4, R.B[1], ['lamp', 'stall', 'greens', 'post', 'van', 'stall', 'crates', 'lamp', 'stall', 'fruitTable', 'phone', 'stall', 'car', 'post', 'boxes'], { from: 0 }); strip('E', 95.4, 111.4, 124.4, R.B[1], ['lamp', 'stall', 'stack', 'post', 'fruitTable', 'van', 'bags'], { from: 0 });
  strip('W', 67.4, 92.8, 115.6, R.B[0], ['post', 'stall', 'fruitTable', 'scooters', 'lamp', 'stall', 'greens', 'stack', 'post', 'stall', 'tank', 'crates'], { from: 0 });
  // C: Lantern Row (the south side is the back of the fruit market: low stalls; the corners are kept clear for the car)
  const back = (e0, e1, n0, n1) => { B(e0, e1, n0, n1, 0, 0.12, 'flag', { collide: false }); stop(e0, e1, n0, n1, 0, 12); };
  back(84, 111.5, 94, 101.6); back(80, 84, 94, 97.2);
  { const L2 = ['fruitTable', 'greens', 'lantern', 'crates', 'tubs', 'fruitTable', 'sacks', 'lantern', 'boxes', 'diner'];
    for (let u = 84.1, k = 0; u < 109.2; k++) { const T = THINGS[L2[k % L2.length]](k); if (u + T.w > 111.4) break; put(T.look, u + T.w / 2, 100.65, K, 2); if (T.light) glowLight(u + T.w / 2, 101.5, K + T.light[0], T.light[2], T.light[3], T.light[4]); u += T.w + 0.14; }
    for (let u = 84.6, k = 3; u < 109; k++) { const T = THINGS[L2[(k * 3) % L2.length]](k); put(T.look, u + T.w / 2, 98.0, K, 0); u += T.w + 0.4; }
    put(THINGS.stack().look, 82.2, 95.6, K, 0); put(THINGS.barrels().look, 80.9, 96.2, K, 0); }
  strip('N', 72.8, 122.4, 113.4, R.outside[1], ['post', 'stall', 'lamp', 'car', 'stall', 'crates', 'post', 'minibus', 'stall', 'lamp', 'vending', 'stall', 'post', 'board', 'van', 'bin'], { from: 1 });
  strip('W', 98.2, 111.2, 70, 72.2, ['lamp', 'van', 'stall', 'post', 'crates'], { from: 0 });
  // the crate row that splits it
  for (let e = 84, k = 0; e < 111.5; e += 2.2, k++) { B(e, e + 2.0, 106.4, 107.4, 0, 0.9, 'crate', { faces: { px: false, nx: false, py: false, pz: false } }); put([wood(-0.98, 0, -0.48, -0.02, 0.88, 0.48, k % 2 ? 0xe8d0a8 : 0xffffff, { top: ['orange', 'fruit', 'melon'][k % 3] }), wood(0.02, 0, -0.48, 0.98, 0.88, 0.48, k % 2 ? 0xffffff : 0xe0c8a0, { top: ['fruit', 'melon', 'orange'][k % 3] })], e + 1, 106.9); }
  // D's foot, by the pipe and by the awning after the steps
  strip('E', 94.2, 96.9, 80, 78.4, ['slimBox', 'slimLamp']);
  strip('W', 94.2, 98.1, 70, R.D[0], ['lantern', 'barrels', 'crates']);
  strip('W', 12.4, 17.8, 70, R.D[0], ['lantern', 'crates', 'barrels']); strip('E', 15.2, 17.8, 80, R.D[1], ['boxes', 'lantern']);
  // E: Harbour Road; its west end is closed by a parked minibus and barriers
  strip('W', 2.4, 12, 60, 70, []);
  put(at(turned(minibus()), 0, 0), 68.6, 7.4, 0, 0); parked.push([67.7, 69.5, 4.77, 10.03]);
  for (const [e, n] of [[69.2, 3.6], [65.8, 4], [65.8, 8], [63, 10]]) put(THINGS.barrier().look, e, n, 0, 1);
  put(THINGS.lamp().look, 69, 11.6, 0, 1); glowLight(70.6, 11.6, 4.1, WARM, 1.3, 11);
  strip('N', 83.4, 135.6, 10.4, R.E[1], ['stall', 'lamp', 'van', 'bollards', 'stall', 'tank', 'post', 'taxi', 'crates', 'stall', 'lamp', 'barrels', 'scooters', 'phone', 'stall', 'post', 'stack'], { from: 1 });
  strip('S', 60, 152, 1.6, R.E[0], ['bollards', 'crates', 'lantern', 'barrels', 'planter', 'bollards', 'tubs', 'sacks', 'lantern', 'bikes', 'boxes', 'bollards', 'barrier'], { low: true });
  B(58, 156, 0.9, 1.6, 0, 0.55, 'concrete', { tint: 0xb0a898, collide: false }); B(58, 156, -6, 0.9, -0.02, 0.05, 'seaOut', { collide: false, faces: flatTop });   // the sea wall
  // strings of lanterns along the shop fronts (high, by the walls)
  const string = (e0, e1, n, h) => { const L = e1 - e0, k = Math.round(L / 2.2); put([tube([0, 0.25, 0], [L, 0.25, 0], 0.012, 'dark', 0x303030, { seg: 3 })], e0, n, h); for (let i = 0; i <= k; i++) put([ball(0, 0, 0, 0.19, 'lantern', 0xffffff, { w: 6, h: 4, glow: true })], e0 + (L * i) / k, n, h - Math.sin((Math.PI * ((i * 2.2) % 8.8)) / 8.8) * 0.15); for (let e = e0 + 3; e < e1; e += 7) glowLight(e, n - 0.4, h - 0.3, RED, 0.8, 6); };
  string(-10, 24, 59.4, 3.55); string(44, 69, 59.4, 3.55); string(81, 94, 59.4, 3.55); string(73, 121, 112.2, 3.55); string(84, 134, 9.4, 3.55);
  // the lantern gate at the end of Fruit Street
  for (const e of [117.2, 122.8]) put([box(-0.16, 0, -0.16, 0.16, 3.6, 0.16, 'woodDark', 0xd04030), box(-0.24, 0, -0.24, 0.24, 0.5, 0.24, 'noise', 0x8a8278)], e, 96.6);
for (const [e, d] of [[117.2, 1], [122.8, -1]]) put([box(Math.min(0, d * 1.5), 3.2, -0.1, Math.max(0, d * 1.5), 3.36, 0.1, 'woodDark', 0xd04030), box(-0.24, 3.6, -0.24, 0.24, 3.7, 0.24, 'gold'), ...[0.6, 1.4].map((x) => ball(d * x, 2.88, 0, 0.27, 'lantern', 0xffffff, { w: 7, h: 4, glow: true }))], e, 96.6); glowLight(120, 96, 4.4, RED, 1.2, 8);
  stop(117.0, 117.4, 96.4, 96.8, 0, 6); stop(115.6, 117, 95.2, 98, 0, 12);
  put(THINGS.stack().look, 116.1, 96.4, 0, 1);
  // the fruit cart's door
  put([box(-1.05, 0, 0, 1.05, 2.35, 0.04, 'dark', 0x8a8a90), box(-1.2, 0, 0, -1.05, 2.5, 0.12, 'woodDark'), box(1.05, 0, 0, 1.2, 2.5, 0.12, 'woodDark'), box(-1.2, 2.35, 0, 1.2, 2.5, 0.12, 'woodDark')], 124.4, 94.1, 0, 3); glowLight(123, 94.1, 2.4, WARM, 1.0, 5);

  // more light where he runs: the corners, the inside lane, the south half of the long streets
  for (const [e, n, p] of [[17, 57, 0.9], [112, 56, 1.1], [119, 60, 1.2], [122, 66, 0.9], [120, 99, 1.2], [119, 105, 1.2], [112, 104, 1], [106, 103.6, 1], [99, 103.6, 1], [92, 103.6, 1], [85, 103.6, 1], [78, 101, 1.1], [75, 9, 1.2], [81, 6, 1], [89, 4.6, 0.9], [98, 4.6, 0.9], [107, 4.6, 0.9], [116, 4.6, 0.9], [125, 4.6, 0.9], [133, 5, 1],
    [2, 54.6, 0.8], [11, 54.6, 0.9], [20, 54.6, 0.8], [29, 54.6, 0.9], [38, 54.6, 0.8], [47, 54.6, 0.9], [56, 54.6, 0.8], [65, 54.6, 0.9], [84, 54.6, 0.8], [92, 54.6, 0.9], [105, 54.6, 0.9]]) glowLight(e, n, 3.6, [1.0, 0.72, 0.46], p, 8);

  // ---------------------------------------------------------------- what's in his way
  const NONE = { px: false, nx: false, py: false, ny: false, pz: false, nz: false };
  // Everything he must get past, by its place on the course (s). pieces: what breaks when the car comes through or throws
  // him through it. kind: 'hop' (jump: he vaults it), 'slide' (under it), 'weave' (round it), 'drop' (a sign that falls).
  const barriers = [];
  // a piece across the street at s, from o0 to o1 metres right of the middle line, d deep, h0..h1 high. look: x across the
  // street, its middle on the piece's, y from the street
  const piece = (s, o0, o1, d, h0, h1, look, tag = 'solid') => {
    const c = courseAt(s), ew = Math.abs(c.tx) > 0.5, o = (o0 + o1) / 2, x = c.x - c.tz * o, z = c.z + c.tx * o, hw = (o1 - o0) / 2, hx = ew ? d / 2 : hw, hz = ew ? hw : d / 2;
    const e = W.box(x - hx, c.y + h0, z - hz, x + hx, c.y + h1, z + hz, 'plain', { dynamic: true, kind: 'crate', tag, ledge: false, occluder: false, faces: NONE });
    W.addLook(e.parts, look, x, c.y, z, ew ? 1 : 0);
    smashers.push(e);
    return e;
  };
  const barrier = (kind, s, pieces, o = {}) => { const b = { kind, s, pieces, failed: false, passed: false, ...o }; barriers.push(b); return b; };
  const L0 = 2.4;   // half the running width
  // a row to jump, 0.95 m: three pieces, so the car leaves the two ends standing
  const HOPS = {
    crates: (w, i) => Array.from({ length: Math.round(w / 0.95) }, (_, k, q = w / Math.round(w / 0.95)) => wood(-w / 2 + q * k + 0.01, 0, -0.42, -w / 2 + q * (k + 1) - 0.01, 0.95, 0.42, (k + i) % 2 ? 0xe8d0a8 : 0xffffff)),
    fish: (w, i) => Array.from({ length: Math.round(w / 0.8) }, (_, k, q = w / Math.round(w / 0.8)) => [box(-w / 2 + q * k + 0.02, 0, -0.4, -w / 2 + q * (k + 1) - 0.02, 0.5, 0.4, 'noise', [0x2a6ab0, 0xc8d4dc, 0x2a8a9a][(k + i) % 3]), box(-w / 2 + q * k + 0.06, 0.5, -0.36, -w / 2 + q * (k + 1) - 0.06, 0.93, 0.36, 'noise', [0xd8e0e8, 0x2a7ab0, 0xe8e8e0][(k + i) % 3], { top: 'water' })]).flat(),
    fruit: (w, i) => Array.from({ length: Math.round(w / 0.95) }, (_, k, q = w / Math.round(w / 0.95)) => wood(-w / 2 + q * k + 0.01, 0, -0.42, -w / 2 + q * (k + 1) - 0.01, 0.92, 0.42, 0xffffff, { top: ['orange', 'melon', 'fruit'][(k + i) % 3] })),
    planters: (w, i) => [box(-w / 2 + 0.02, 0, -0.36, w / 2 - 0.02, 0.6, 0.36, 'noise', 0xb07a58, { topTint: 0x4a3626 }), ...Array.from({ length: Math.round(w / 0.6) }, (_, k) => ball(-w / 2 + 0.3 + (k * (w - 0.6)) / Math.max(1, Math.round(w / 0.6) - 1), 0.68, 0, 0.3, 'leaf', [0xffffff, 0xd8ffc0][(k + i) % 2], { w: 6, h: 4 }))],
  };
  const hop = (s, look, o0 = -L0, o1 = L0) => barrier('hop', s, (o1 - o0 > 4 ? [[o0, -1.15], [-1.15, 1.15], [1.15, o1]] : [[o0, o1]]).map(([a, b], i) => piece(s, a, b, 0.85, 0, 0.95, HOPS[look](b - a, i), 'hop')));
  // a thing at chest height to slide under (1.0..1.4 m), on two posts
  const under = (s, kind, o0 = -L0, o1 = L0) => {
    const w = o1 - o0, n = Math.round(w / 1.2), q = w / n, cloth = { awning: 'awning', banner: 'cloth2', green: 'ribs' }[kind];
    const look = kind === 'pipe' ? [tube([-w / 2, 1.2, 0], [w / 2, 1.2, 0], 0.2, 'rust', 0xffffff, { seg: 8, caps: 'both', cap: 'dark' }), ...[-w * 0.3, 0, w * 0.3].map((x) => tube([x - 0.08, 1.2, 0], [x + 0.08, 1.2, 0], 0.235, 'metal', 0xb0a090, { seg: 8, caps: 'both' }))]
      : [tube([-w / 2, 1.38, 0], [w / 2, 1.38, 0], 0.05, 'stalk', 0xffffff, { seg: 6, caps: 'both' }), ...Array.from({ length: n }, (_, i) => box(-w / 2 + q * i, 1.0, -0.17, -w / 2 + q * (i + 1), 1.38, 0.17, cloth, 0xffffff, { top: cloth }))];
    const c = courseAt(s), ew = Math.abs(c.tx) > 0.5;
    for (const o of [o0 + 0.08, o1 - 0.08]) W.addLook(W.parts, thin([cyl(0, 0, 0, 1.45, 0.07, 'woodDark', 0xffffff, { seg: 6 }), box(-0.2, 0, -0.2, 0.2, 0.12, 0.2, 'noise', 0x8a8278)]), c.x - c.tz * o, c.y, c.z + c.tx * o, ew ? 1 : 0, true);
    return barrier('slide', s, [piece(s, o0, o1, 0.36, 1.0, 1.4, look)]);
  };
  // a fruit stall that shuts one side of the street (side: -1 left, 1 right) and leaves 1.9 m on the other
  const weave = (s, side) => { const w = 2.9, a = side < 0 ? -L0 : L0 - w; return barrier('weave', s, [piece(s, a, a + w, 1.0, 0, 1.05, [box(-w / 2, 0, -0.5, w / 2, 0.66, 0.5, 'woodV', 0xd8a868, { front: 'cabinet' }), ...[0, 1, 2].map((i) => tray(-w / 3 + (i * w) / 3, 0.0, ['fruit', 'orange', 'melon'][(i + (side > 0 ? 1 : 0)) % 3], 0xffffff, w / 6 - 0.03, 0.45, 0.66)), box(-w / 2, 0.95, -0.5, w / 2, 1.05, -0.12, 'awning', 0xffffff, { top: 'awning' }), ...[-w / 2, w / 2 - 0.07].map((x) => box(x, 0.66, -0.5, x + 0.07, 1.0, -0.43, 'woodDark'))])], { side }); };
  hop(16, 'crates'); under(30, 'awning'); hop(56, 'fish'); under(79, 'green'); hop(101.5, 'crates');
  weave(122.3, -1); weave(131.3, 1); weave(140.3, -1);
  hop(169.2, 'fruit'); under(179.5, 'banner'); hop(174, 'crates', 3.4, 7.4).outside = true;
  under(201.7, 'pipe', -3.4, L0); hop(226, 'planters'); under(245.5, 'banner'); under(284.2, 'awning', -L0, L0); hop(337.5, 'fish');
  // the shop sign that comes down in front of him, on whichever side he's running: one waits over each side
  const fallen = [box(-1.1, 0.06, -0.14, 1.1, 1.0, 0.14, 'woodDark', 0xffffff, { front: 'sign', back: 'sign', side: 'sign' }), box(-1.16, 0, -0.18, 1.16, 0.08, 0.18, 'noise', 0xb02a20), box(-1.16, 0.98, -0.18, 1.16, 1.05, 0.18, 'noise', 0xb02a20)];
  barrier('drop', 44.5, [piece(44.5, -L0, -0.1, 0.36, 0, 1.0, fallen), piece(44.5, 0.1, L0, 0.36, 0, 1.0, fallen)]);
  barriers.sort((a, b) => a.s - b.s);
  // spilt fruit on Fruit Street: he slips on it (the runtime lays the slippery patch)
  put([...[[-1.6, 0.4, 0.5], [-0.7, -0.5, 0.6], [0.3, 0.35, 0.65], [1.2, -0.4, 0.55], [1.8, 0.5, 0.35], [-1.9, -0.6, 0.3]].map(([x, z, q], i) => cyl(x, z, 0, 0.03, q, 'noise', [0xc86a18, 0xa83018, 0xd08a20][i % 3], { seg: 8, cap: 'noise' })),
    ...Array.from({ length: 34 }, (_, i) => ball(-2.1 + ((i * 37) % 42) / 10, 0.09, -0.95 + ((i * 23) % 20) / 10, 0.11, i % 3 ? 'orange' : 'noise', i % 3 ? 0xffffff : 0xd83020, { w: 5, h: 3 })), wood(1.2, 0, 0.5, 1.75, 0.4, 0.95, 0xffffff, { top: 'orange' })], 120, 82.4);
  // small things at the edges that break as he runs through (and that the car scatters)
  const loose = [];
  for (const [k, e, n] of [['boxes', 12, 54.1], ['oranges', 29, 57.9], ['bags', 43, 57.9], ['bottles', 69, 57.9], ['oranges', 91, 54.1], ['boxes', 104, 54.1], ['melons', 121, 62], ['boxes', 118.4, 102.6], ['oranges', 100, 108], ['boxes', 82.5, 110], ['barrel', 90, 4.1], ['boxes', 106, 7.9], ['bags', 118, 4.1], ['crate', 129, 7.9]]) loose.push(W.breakable(k, KINDS[k], e, 0, -n, {}));

  // ---------------------------------------------------------------- the truck across the road, and the restaurant
  const TR = CHASE.truck, tn = (TR.n0 + TR.n1) / 2, tl = (TR.n1 - TR.n0) / 2;
  // crates stacked against its side (a running jump up), then its canvas (too high from the road: it throws him over)
  B(TR.e0, TR.ledge, TR.n0, TR.n1, 0, 0.9, 'plain', { ledge: true, faces: NONE });
  for (let i = 0, w = (TR.n1 - TR.n0) / 7; i < 7; i++) put([wood(-0.8, 0, -w / 2 + 0.01, 0.0, 0.9, w / 2 - 0.01, i % 2 ? 0xffffff : 0xe8d0a8), i % 3 === 1 ? box(0.02, 0, -w / 2 + 0.01, 0.8, 0.9, w / 2 - 0.01, 'card', 0xffffff, { top: 'cardTop' }) : wood(0.02, 0, -w / 2 + 0.01, 0.8, 0.9, w / 2 - 0.01, 0xd8c098)], (TR.e0 + TR.ledge) / 2, TR.n0 + w * (i + 0.5));
  B(TR.ledge, TR.e1, TR.n0, TR.n1, 0, 1.85, 'awning', { bounce: true, tag: 'awning', tint: 0xfff0d0, faces: { px: false, nx: false, pz: false } });
  { const hw = (TR.e1 - TR.ledge) / 2, e = (TR.ledge + TR.e1) / 2;   // the bed and canvas (its long side along N): local x along the truck
    put([box(-tl, 0.55, -hw, tl, 0.9, hw, 'woodDark', 0x9aa8b8), box(-tl, 0.9, -hw, tl, 1.82, hw, 'cloth', 0xc8b080, { skip: ['py'] }), ...[-tl, -tl / 2, 0, tl / 2, tl - 0.08].map((x) => box(x, 0.9, hw, x + 0.08, 1.84, hw + 0.04, 'metal', 0x6a5a40)), ...[-tl + 1.1, -tl + 2.1, tl - 1.2].flatMap((x) => [-1, 1].map((s) => tube([x, 0.42, s * (hw - 0.3)], [x, 0.42, s * hw], 0.42, 'tire', 0xffffff, { seg: 10, caps: 'both', cap: 'wheel' }))), box(-tl - 0.04, 0.6, -hw + 0.1, -tl, 0.8, -hw + 0.5, 'noise', 0xff3020, { glow: true }), box(-tl - 0.04, 0.6, hw - 0.5, -tl, 0.8, hw - 0.1, 'noise', 0xff3020, { glow: true })], e, tn, 0, 1);
    // its cab, at the north end
    const c = 'noise', t = 0x3a6a9a;
    put([box(-1.45, 0.5, -0.95, 1.45, 1.3, 0.95, c, t), box(-1.4, 1.3, -0.85, 1.4, 2.25, 0.85, 'glass', 0x7a94a8, { top: c, topTint: t }), box(-1.45, 2.2, -0.95, 1.45, 2.36, 0.95, c, t), ...[-1.45, 1.35].map((x) => box(x, 1.3, 0.78, x + 0.1, 2.2, 0.88, c, t)), ...[-1, 1].map((s) => tube([s * 1.2, 0.42, 0], [s * 1.5, 0.42, 0], 0.42, 'tire', 0xffffff, { seg: 10, caps: 'both', cap: 'wheel' }))], e, 9.37);
    W.collider(TR.ledge, 0, -10.4, TR.e1, 2.36, -TR.n1, { ledge: false, occluder: false, tag: 'solid' }); stop(TR.e0, TR.e1, TR.n1, 12, 0, 12); stop(TR.e0, TR.e1, 0, TR.n0, 0, 12);
    put(THINGS.stack().look, TR.e0 + 0.6, 9.4, 0, 3); }
  // the Golden Dragon (its doors face the camera)
  const RE = 147;
  B(141.4, 152.6, 12, 26, 0, 8, 'plaster', { tint: 0xd85a40, tag: 'wall', faces: { py: 'tiles', nx: false } });
  put([box(-5.5, 3.1, 0, 5.5, 3.4, 1.0, 'ribs', 0xffffff), box(-5.7, 3.4, -0.1, 5.7, 3.55, 1.15, 'gold'), ...[-5.2, -2.2, 2.2, 5.2].flatMap((x) => [cyl(x, 0.55, 0, 3.1, 0.2, 'noise', 0xd02820, { seg: 8, caps: false }), cyl(x, 0.55, 0, 0.25, 0.28, 'gold', 0xffffff, { seg: 8 }), cyl(x, 0.55, 2.85, 0.25, 0.26, 'gold', 0xffffff, { seg: 8, caps: false })]),
    box(-1.5, 0.2, 0, 1.5, 2.7, 0.06, 'woodDark', 0xffd080), box(-1.35, 0.2, 0.05, -0.03, 2.55, 0.1, 'cabinet', 0xff6048), box(0.03, 0.2, 0.05, 1.35, 2.55, 0.1, 'cabinet', 0xff6048), ball(-0.2, 1.35, 0.14, 0.09, 'gold'), ball(0.2, 1.35, 0.14, 0.09, 'gold'),
    ...[-3.7, 3.7].flatMap((x) => [box(x - 1.1, 0.6, 0, x + 1.1, 2.4, 0.06, 'winLit', 0xffffff, { glow: true }), box(x - 1.2, 0.45, 0, x + 1.2, 0.6, 0.25, 'gold')]), box(-2.0, 0, 0, 2.0, 0.1, 1.5, 'noise', 0xc8b8a0), box(-1.8, 0.1, 0, 1.8, 0.2, 1.0, 'noise', 0xd8c8b0),
    ...[-4.4, -3.0, -1.6, 1.6, 3.0, 4.4].map((x) => ball(x, 2.72, 0.9, 0.24, 'lantern', 0xffffff, { w: 7, h: 4, glow: true }))], RE, 12);
  signQuad(0, RE, 11.0, 5.6, 0.85, 3.55, 0);
  for (const s of [-1, 1]) put([box(-0.35, 0, -0.35, 0.35, 0.5, 0.35, 'noise', 0xa8a098), ball(0, 0.78, 0, 0.3, 'gold', 0xffffff, { w: 7, h: 5 }), ball(0, 1.15, 0.08, 0.22, 'gold', 0xffffff, { w: 7, h: 5 }), box(-0.12, 0.5, 0.2, 0.12, 0.7, 0.34, 'gold')], RE + s * 2.6, 10.4);
  B(RE - 1.2, RE + 1.2, 4.2, 10.5, 0.01, 0.04, 'plain', { collide: false, faces: flatTop, tint: 0xa02420 });
  glowLight(RE, 9.6, 2.6, [1, 0.62, 0.32], 2.0, 9); glowLight(RE - 4, 10, 2.4, RED, 1.2, 7); glowLight(RE + 4, 10, 2.4, RED, 1.2, 7); glowLight(RE - 1, 5, 3.4, WARM, 1.2, 9);
  stop(141.4, 152, 10.4, 12, 0, 12); bld(152, 160, -2, 20, 7, { w: false, px: false }); strip('E', 3.6, 10.4, 152, 150.2, ['post', 'taxi', 'post']);

  // ---------------------------------------------------------------- past the map's edges
  outskirts(W, { e: [-20, 160], n: [-0.5, 124], y: -0.05, ground: 'concrete', block: 'skyline', trim: 'concrete', gap: 2.5 });

  // ---------------------------------------------------------------- the camera
  // low and close behind the kerb, so the street rushes past; the lens is wider here too (the runtime)
  W.zone(-20, -63, 126, -50, -1, 12, { dist: 8.2, pitch: 35, aheadZ: 0.5 }); W.zone(82, -14, 160, 2, -1, 12, { dist: 8.2, pitch: 35, aheadZ: 0.5 });
  W.zone(80, -113, 126, -99, -1, 4, { dist: 8.6, pitch: 38, aheadZ: 0.7 });
  W.zone(112, -99, 128, -60, -1, 4, { dist: 8.6, pitch: 34 });
  W.zone(141.5, -12, 160, 2, -1, 12, { dist: 10.5, pitch: 25, aheadZ: -0.6 });   // past the truck: the Golden Dragon's front
  // over the bridge he runs south, toward the camera: look further ahead
  W.zone(68, -100, 82, -12, 0.25, 12, { dist: 9, pitch: 37, aheadZ: 2.2 }); W.zone(68, -101, 80, -82.5, -1, 12, { dist: 9.6, pitch: 47, aheadZ: 0 });
  // under the bridge the camera comes down under the deck with him (nothing has to hide)
  W.zone(61.5, -61, 81.5, -50, -1, 4, { dist: 7.2, pitch: 18, aheadZ: 1.1 });

  // ---------------------------------------------------------------- checkpoints, the cars' stops, the rest
  for (const [s, label] of CHASE.cps) { const p = courseAt(s + 1); W.checkpoint('C' + s, p.x, p.y, p.z, Math.atan2(p.tx, p.tz), label); }
  const carCol = W.collider(0, 0, 0, 1, CHASE.car.h, 1, { ledge: false, occluder: false, tag: 'car' });
  const car2Col = W.collider(0, 0, 0, 1, CHASE.car.h, 1, { ledge: false, occluder: false, tag: 'car' }); car2Col.active = false;
  const backWall = W.collider(0, -50, 0, 0.3, -49, 0.3, { ledge: false, tag: 'solid', occluder: false });   // follows the car: no running back past it

  W.areaKey = 'chase';
  W.finalize(scene);
  const ref = (e, n, h = 0) => ({ x: e, y: h, z: -n }), c0 = carPose(-9);
  return {
    W, chase: CHASE, carCol, car2Col, backWall, smashers, barriers, shutter, parked, strips,
    storyRefs: { carStart: { x: c0.x, y: c0.y, z: c0.z }, kaiStart: ref(6, 56), truck: ref((TR.e0 + TR.e1) / 2, tn), finish: ref(145, 6), restaurantDoor: ref(RE, 11.2) },
    colliders: W.colliders, lights: W.lights, ladders: W.ladders, zones: W.zones, groups: W.groupMeshes,
    planks: W.planks, platforms: W.platforms, ringOuts: W.ringOuts, waters: W.waters, fallZones: W.fallZones,
    checkpoints: W.checkpoints, pickups: W.pickups, shortcuts: W.shortcuts,
    smashables: [...smashers, ...loose], cutaways: [], airCoins: [],
    spawn: { x: 6, y: 0, z: -56, yaw: Math.PI / 2 }, thugs: [], dragons: [], fallY: -8,
  };
}
