// 15 Dec 2026 (the user: "yes, building walls"): every proper building wall in Areas 1 to 3 can be wall-run, not only
// the hand-picked ones (plan 02). Runs once in WorldBuilder.finalize: markAutoWallRuns before the wall dresser (so the
// dresser keeps things that stand out off these faces), openAutoWallRuns after it (so the dresser still dresses them).
//   - Only box faces the camera sees well: south ('pz', full runs) and east/west ('px'/'nx', 4 m runs). Never north.
//   - Only building walls: brick, plaster, concrete, tile and warehouse walls, and the rooftops' plain building blocks,
//     at least 2.6 m tall and 2 m long. Never crates, containers, stalls, sheds, fences, metal, poles, the train, anything
//     that moves or opens (gates, shortcut doors, bouncers), and not the wall-kick chimneys (a grab there would spoil the climb).
//   - A district can close single faces: W.noWallRun = [{ e: [E0, E1], n: [N0, N1], f: 'pz' }] (map numbers; any box
//     whose face lies inside the box is closed). Used where a wall run would reach a ledge out of order (the shortcut check).
//   - ?handpicked keeps only the hand-picked walls (to compare).
// Plan 31 (15 Dec, the user: "almost anything needs to be climbable", "open everything"): not only building walls but
// every solid face Kai can touch that is 1.5 m tall or more and 1 m long: crates, containers, stalls, sheds, fences,
// metal, the wall-kick chimneys. Still never: north faces, invisible stops (the map's edge), and things that move,
// open or break. The shortcut closures (W.noWallRun) were taken out of the districts.
const NO_GROUPS = /^shortcut/;

export function markAutoWallRuns(W) {
  if (!W.areaKey || !['1', '2', '3'].includes(String(W.areaKey))) return;
  if (typeof location !== 'undefined' && new URLSearchParams(location.search).has('handpicked')) return;
  const moving = new Set();
  for (const d of W.dynamic || []) if (d.collider) moving.add(d.collider);
  for (const sc of Object.values(W.shortcuts || {})) { if (sc && sc.collider) moving.add(sc.collider); if (sc && sc.entry && sc.entry.collider) moving.add(sc.entry.collider); }
  const closed = (c, f) => (W.noWallRun || []).some((b) => b.f === f && -c.maxZ >= b.n[0] - 0.05 && -c.minZ <= b.n[1] + 0.05 && c.minX >= b.e[0] - 0.05 && c.maxX <= b.e[1] + 0.05);
  let n = 0;
  for (const c of W.colliders) {
    if (c.active === false || c.tag !== 'solid' || c.occluder === false || c.bounce || moving.has(c)) continue;
    if (c.group && NO_GROUPS.test(c.group)) continue;
    // (16 Dec, the user: "wall run shouldnt happen on small boxes"): proper walls only: 2.2 m tall, 2.5 m long, never crates
    if (c.maxY - c.minY < 2.2 || /crate/i.test(c.mat || '')) continue;
    const faces = [];
    for (const f of ['pz', 'px', 'nx']) {
      if (c.faces && !c.faces[f]) continue;
      if (c.wallrun && c.wallrun.includes(f)) continue;   // hand-picked already
      const L = f === 'pz' ? c.maxX - c.minX : c.maxZ - c.minZ;
      if (L < 2.5 || closed(c, f)) continue;
      faces.push(f);
    }
    if (faces.length) { c.autoRun = faces; n += faces.length; }
  }
  W.autoWallRuns = n;
}

export function openAutoWallRuns(W) {
  for (const c of W.colliders) if (c.autoRun) c.wallrun = (c.wallrun || []).concat(c.autoRun);
}
// 16 Dec: small boxes no longer take a run (the user): a face needs 2.2 m of height and 2.5 m of length, and crates never
// do. Containers' long sides, sheds, low shop walls and buildings still do.
