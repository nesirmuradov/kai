// 17 Dec (the user, with a picture of a flat brown strip by Area 1's start: "fix this empty areas on every map ... It
// should be all polished look"). Past a map's edge nothing was drawn, so the play camera saw the fog colour there.
// outskirts() closes it, all drawn only (no colliders: everything stands beyond the invisible stops):
//   - a ground floor under and round the whole map (hidden under the map's own floors, seen only past its edges),
//   - city blocks just outside the west, east and north edges (the camera stands south, so nothing tall on that side),
//     their faces in the lit-window skyline texture, heights and widths varied,
//   - optionally the sea, running on past the harbour to the horizon.
// o: { e: [E0, E1], n: [N0, N1] map edges; y: ground level; ground: material key; block: material key;
//      gap: metres between the edge and the blocks; sides: 'WEN'; sea: { y, n0 } (no ground north of n0; sea instead);
//      seaKey: material key; skip: [[E0, E1, N0, N1], ...] stretches of edge with no blocks }
export function outskirts(W, o) {
  const keepSeg = W.seg;   // (big tiles: it's far, under fog, and must stay cheap: the vertex guide)
  const [E0, E1] = o.e, [N0, N1] = o.n, y = o.y ?? 0, gap = o.gap ?? 2, far = 90;
  let s = 7;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const top = { px: false, nx: false, pz: false, nz: false, ny: false };
  const box = (e0, e1, n0, n1, y0, y1, key, faces) => W.box(e0, y0, -n1, e1, y1, -n0, key, { collide: false, ledge: false, faces });
  // the ground (north of the sea line, if any, there's sea instead)
  if (o.sea && !W.mats.seaOut) W.defineMat('seaOut', { color: o.sea.color ?? 0x1c3040 });   // the harbour water's own colour
  const gN1 = o.sea ? o.sea.n0 : N1 + far;
  W.seg = 16;
  box(E0 - far, E1 + far, N0 - 40, gN1, y - 0.6, y - 0.05, o.ground, top);
  if (o.sea) box(E0 - far * 1.5, E1 + far * 1.5, o.sea.n0, N1 + far * 1.6, o.sea.y - 0.6, o.sea.y - 0.04, 'seaOut', top);
  W.seg = 6;
  const skipped = (e, n) => (o.skip || []).some(([a, b, c, d]) => e >= a && e <= b && n >= c && n <= d);
  // the blocks: a row along each side, a little apart, 6 to 10 m wide, 7 to 16 m tall, 8 m deep
  const sides = o.sides || 'WEN';
  const row = (side) => {
    const along = side === 'N' ? [E0 - 12, E1 + 12] : [N0 - 6, N1 + 12];
    for (let a = along[0]; a < along[1];) {
      const w = 6 + r() * 4, h = 7 + Math.floor(r() * 4) * 3, d = 8;
      const a1 = Math.min(a + w, along[1]);
      let e0, e1, n0, n1;
      if (side === 'W') { e0 = E0 - gap - d; e1 = E0 - gap; n0 = a; n1 = a1; }
      else if (side === 'E') { e0 = E1 + gap; e1 = E1 + gap + d; n0 = a; n1 = a1; }
      else { e0 = a; e1 = a1; n0 = N1 + gap; n1 = N1 + gap + d; }
      if (!skipped((e0 + e1) / 2, (n0 + n1) / 2)) {
        // faces toward the map only (and the top, unseen; the south faces show on the side rows)
        const faces = { py: false, ny: false, nz: false, px: side === 'W', nx: side === 'E', pz: true };
        box(e0, e1, n0, n1, y - 0.6, y + h, o.block, faces);
        // a parapet line on top, a shade darker, so the blocks don't read as one flat slab
        box(e0 - 0.1, e1 + 0.1, n0 - 0.1, n0 + 0.3, y + h, y + h + 0.5, o.trim || o.ground, { py: false, ny: false, nz: false, px: false, nx: false, pz: true });
      }
      a = a1 + 0.6 + r() * 1.2;   // a narrow alley between blocks
    }
  };
  for (const side of sides) row(side);
  W.seg = keepSeg;
}
