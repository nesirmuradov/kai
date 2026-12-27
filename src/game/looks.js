// Build step 28 (the user's playtest): the objects' new look. "Objects are very low-detailed, looks like just
// blocks. It needs to be understandable in a pixel form."
// - One shared pixel texture sheet (the object atlas, 256 x 256, 32 px tiles) painted here in code: crate
//   faces, cardboard with tape, barrel hoops, porcelain, lantern paper, a TV screen, fish in water, mahjong
//   felt, fruit, cloth... Bold shapes and few colours, so each thing reads at 240 lines from the play camera.
//   No real brands and no words (invented glyphs only), so the word rule (shared rules, section 7) holds.
// - Each look is a list of parts: boxes (a tile per side, the top and the front), tubes and cylinders
//   (round things, bars, wheels, antennas) and low balls (fruit). The kind's old `boxes` stay its footprint:
//   its bounds, collider, height and hits are unchanged, so placement, the camera rule and every check stand.
// - lookBuffers() turns a look into vertex buffers (local metres, turned by quarter turns like the boxes),
//   one for lit parts and one for glowing ones (screens, neon, lantern paper).
import { THREE } from '../setup.js';

// ---------------------------------------------------------------- the atlas
const TS = 32, AW = 256, AH = 512;   // (build step 29: 128 tiles, 8 across and 16 down)
export const OLD_LOOK = (() => { try { return new URLSearchParams(location.search).has('oldlook'); } catch { return false; } })();
const TILE_NAMES = [
  'noise', 'wood', 'woodV', 'crate', 'crateTop', 'card', 'cardTop', 'barrel',
  'barrelTop', 'sack', 'plastic', 'clay', 'porcelain', 'lantern', 'sign', 'glass',
  'tvScreen', 'tvFront', 'water', 'felt', 'tiles', 'bamboo', 'steamTop', 'melon',
  'orange', 'bottle', 'metal', 'cloth', 'neon', 'plates', 'plateTop', 'cage',
  'tire', 'wheel', 'padRed', 'dark', 'leaf', 'goods', 'fruit', 'awning',
  'noodles', 'stalk', 'stalkEnd', 'dish', 'gold', 'knot', 'shirt', 'trousers',
  'rope', 'fireworks', 'cabinet', 'drawer', 'paper', 'rust', 'chrome', 'woodDark',
  'vendFront', 'arcadeScreen', 'arcadeSide', 'phoneFront', 'gongFace', 'radioFront', 'fur', 'grid',
  // build step 29: bouncy objects
  'ticking', 'carSide', 'carFront', 'carBack', 'plate', 'drumSide', 'drumTop', 'ribs',
  // build step 29: buildings
  'winLit', 'winLit2', 'winDark', 'winShut', 'winBars', 'ac', 'poster1', 'poster2',
  'poster3', 'signV1', 'signV2', 'tank', 'vent', 'cloth2', 'shutter', 'tableCloth',
  // build step 29: the rest
  'bunTop', 'tea', 'hatch',
];
const TILE = Object.fromEntries(TILE_NAMES.map((n, i) => [n, i]));
export function tileRect(name) {
  const i = TILE[name] ?? 0, tx = i % 8, ty = Math.floor(i / 8), e = 0.5 / AW;
  const ev = 0.5 / AH;
  return [(tx * TS) / AW + e, 1 - ((ty + 1) * TS) / AH + ev, ((tx + 1) * TS) / AW - e, 1 - (ty * TS) / AH - ev];
}

function paintTile(c, name, ox, oy, rnd) {
  const R = (x, y, w, h, col) => { c.fillStyle = col; c.fillRect(ox + x, oy + y, w, h); };
  const N = (k = 90, a = 0.12) => { for (let i = 0; i < k; i++) R(Math.floor(rnd() * TS), Math.floor(rnd() * TS), 1, 1, rnd() < 0.5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a + 0.04})`); };
  const glyph = (x, y, s, col) => {   // an invented sign character (never a real word)
    R(x, y + s, s * 5, s, col); R(x + s * 2, y, s, s * 5, col); R(x, y + s * 3, s, s * 2, col); R(x + s * 4, y + s * 3, s, s * 2, col); R(x + s, y + s * 4, s * 3, s, col);
  };
  const ring = (cx, cy, r0, r1, col) => { for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d >= r0 && d < r1) R(x, y, 1, 1, col); } };
  const planks = (cols, vertical) => { for (let i = 0; i < 4; i++) { const col = cols[i % cols.length]; if (vertical) { R(i * 8, 0, 8, TS, col); R(i * 8 + 7, 0, 1, TS, 'rgba(40,24,12,0.8)'); } else { R(0, i * 8, TS, 8, col); R(0, i * 8 + 7, TS, 1, 'rgba(40,24,12,0.8)'); } } };
  switch (name) {
    case 'noise': R(0, 0, TS, TS, '#d0d0d0'); N(160, 0.08); break;
    case 'wood': planks(['#c8a070', '#b88e60', '#d0a878', '#bf9466'], false); for (let i = 0; i < 10; i++) R(Math.floor(rnd() * 28), Math.floor(rnd() * 31), 4, 1, 'rgba(90,56,28,0.35)'); break;
    case 'woodV': planks(['#c8a070', '#b88e60', '#d0a878', '#bf9466'], true); N(60, 0.08); break;
    case 'woodDark': planks(['#7a4a2a', '#6a3e22', '#845230', '#704426'], false); N(60, 0.08); break;
    case 'crate':
      planks(['#c49058', '#b4824c', '#cc9a62', '#ba884f'], false);
      R(0, 0, TS, 4, '#7a5028'); R(0, 28, TS, 4, '#7a5028'); R(0, 0, 4, TS, '#7a5028'); R(28, 0, 4, TS, '#7a5028');
      for (let i = 0; i < 24; i++) R(4 + i, 26 - i, 3, 2, '#8a5c30');   // the brace
      for (const [x, y] of [[1, 1], [29, 1], [1, 29], [29, 29]]) R(x, y, 2, 2, '#2a1a0c');
      break;
    case 'crateTop': planks(['#b8864e', '#c4925a', '#ae7c46', '#c08c54'], true); R(0, 0, TS, 3, '#7a5028'); R(0, 29, TS, 3, '#7a5028'); break;
    case 'card':
      R(0, 0, TS, TS, '#c89a60'); N(120, 0.07); R(0, 13, TS, 6, '#dcc08c'); R(0, 13, TS, 1, '#a87c48');
      R(4, 3, 2, 6, '#3a2a1a'); R(3, 4, 4, 1, '#3a2a1a'); R(9, 3, 2, 6, '#3a2a1a'); R(8, 4, 4, 1, '#3a2a1a');   // "this way up"
      R(20, 23, 8, 6, 'rgba(60,40,20,0.75)'); R(21, 24, 6, 4, '#c89a60'); R(23, 25, 2, 2, 'rgba(60,40,20,0.75)');
      break;
    case 'cardTop': R(0, 0, TS, TS, '#c49660'); N(100, 0.07); R(13, 0, 6, TS, '#dcc08c'); R(0, 15, TS, 1, '#8a6436'); break;
    case 'barrel':
      R(0, 0, TS, TS, '#8e3a26'); for (let x = 0; x < TS; x += 4) R(x, 0, 1, TS, 'rgba(0,0,0,0.18)'); R(10, 0, 3, TS, 'rgba(255,200,170,0.25)');
      for (const y of [4, 26]) { R(0, y, TS, 3, '#2e2420'); R(0, y, TS, 1, '#5a4a44'); }
      R(0, 14, TS, 3, '#3a2a24'); N(70, 0.1); for (let i = 0; i < 6; i++) R(Math.floor(rnd() * 30), Math.floor(rnd() * 30), 3, 2, 'rgba(200,120,40,0.35)');
      break;
    case 'barrelTop': R(0, 0, TS, TS, '#6a4038'); ring(16, 16, 12, 16, '#2e2420'); ring(16, 16, 9, 10, 'rgba(0,0,0,0.3)'); R(20, 9, 4, 4, '#2a2020'); R(21, 10, 2, 2, '#8a8a8a'); break;
    case 'sack':
      R(0, 0, TS, TS, '#c8b07a'); for (let y = 0; y < TS; y += 2) R(0, y, TS, 1, 'rgba(120,90,40,0.25)'); for (let x = 0; x < TS; x += 3) R(x, 0, 1, TS, 'rgba(120,90,40,0.2)');
      ring(16, 17, 7, 9, '#b02a20'); glyph(11, 12, 2, '#b02a20');
      break;
    case 'plastic': R(0, 0, TS, TS, '#2a3430'); N(60, 0.08); for (let i = 0; i < 5; i++) { const x = Math.floor(rnd() * 24), y = Math.floor(rnd() * 26); R(x, y, 6, 1, 'rgba(200,220,210,0.35)'); R(x + 2, y + 1, 3, 1, 'rgba(200,220,210,0.2)'); } R(0, 0, TS, 2, 'rgba(0,0,0,0.3)'); break;
    case 'clay': R(0, 0, TS, TS, '#b45a2e'); R(0, 0, TS, 5, '#c8703e'); R(0, 6, TS, 1, '#7a3418'); R(0, 22, TS, 2, '#8a4020'); R(6, 0, 3, TS, 'rgba(255,220,180,0.22)'); N(80, 0.08); break;
    case 'porcelain':
      R(0, 0, TS, TS, '#eef0f2'); R(0, 0, TS, 3, '#2a4a9a'); R(0, 29, TS, 3, '#2a4a9a'); R(0, 4, TS, 1, '#2a4a9a'); R(0, 27, TS, 1, '#2a4a9a');
      for (let x = 0; x < TS; x++) R(x, 15 + Math.round(Math.sin(x / 2.5) * 3), 1, 2, '#3a5ab0');
      for (const [x, y] of [[6, 9], [22, 9], [14, 21]]) { R(x, y, 4, 4, '#3a5ab0'); R(x + 1, y + 1, 2, 2, '#eef0f2'); }
      break;
    case 'lantern':
      R(0, 0, TS, TS, '#e83a24'); for (let x = 2; x < TS; x += 6) R(x, 0, 1, TS, '#a81e14'); R(0, 0, TS, 3, '#f0c040'); R(0, 29, TS, 3, '#f0c040');
      R(9, 9, 14, 14, '#f8d048'); glyph(11, 11, 2, '#a81e14'); R(0, 4, TS, 1, 'rgba(255,240,200,0.4)');
      break;
    case 'sign': R(0, 0, TS, TS, '#efe2c2'); R(0, 0, TS, 2, '#5a3a20'); R(0, 30, TS, 2, '#5a3a20'); R(0, 0, 2, TS, '#5a3a20'); R(30, 0, 2, TS, '#5a3a20'); glyph(6, 5, 4, '#c0281e'); R(8, 26, 16, 2, '#2a2a2a'); break;
    case 'glass': R(0, 0, TS, TS, '#9ccce0'); for (let i = 0; i < 3; i++) for (let k = 0; k < 14; k++) R(4 + i * 9 + Math.floor(k / 2), 26 - k * 2, 2, 2, 'rgba(255,255,255,0.55)'); R(0, 0, TS, 1, '#e8f8ff'); R(0, 0, 1, TS, '#e8f8ff'); break;
    case 'tvScreen':
      R(0, 0, TS, TS, '#3a7ab8'); for (let y = 0; y < TS; y += 2) R(0, y, TS, 1, 'rgba(0,0,40,0.25)');
      R(10, 10, 6, 6, '#f0e0b0'); R(9, 16, 8, 10, '#e05030'); R(18, 18, 8, 8, '#f0f0f0'); R(0, 0, 8, 5, 'rgba(255,255,255,0.35)');
      break;
    case 'tvFront': R(0, 0, TS, TS, '#3a3a42'); R(2, 2, 22, 22, '#141418'); R(26, 4, 4, 4, '#b8b8c0'); R(26, 11, 4, 4, '#b8b8c0'); for (let y = 18; y < 28; y += 2) R(26, y, 4, 1, '#1e1e24'); N(40, 0.06); break;
    case 'water':
      R(0, 0, TS, TS, '#2e86b4'); R(0, 0, TS, 4, '#6ac0e0'); R(0, 26, TS, 6, '#3a6a3a'); R(4, 20, 2, 8, '#4a9a4a'); R(26, 18, 2, 10, '#4a9a4a');
      R(8, 11, 10, 6, '#f08020'); R(5, 12, 4, 4, '#f0a040'); R(16, 12, 2, 2, '#1a1a1a'); R(20, 7, 2, 2, '#ffffff'); R(22, 3, 2, 2, '#ffffff'); R(13, 22, 6, 4, '#f0d040');
      break;
    case 'felt': R(0, 0, TS, TS, '#2a7040'); N(100, 0.07); for (const [x, y] of [[4, 4], [11, 4], [18, 4], [5, 24], [12, 24], [22, 14], [8, 14]]) { R(x, y, 6, 4, '#efe6cc'); R(x, y + 3, 6, 1, '#b8a888'); R(x + 2, y + 1, 2, 2, ['#c02a20', '#2a7a3a', '#2a4a9a'][(x + y) % 3]); } break;
    case 'tiles': R(0, 0, TS, TS, '#efe6cc'); for (let x = 0; x < TS; x += 8) { R(x, 0, 1, TS, '#b8a888'); R(x + 3, 10, 2, 8, ['#c02a20', '#2a7a3a', '#2a4a9a', '#1a1a1a'][x / 8]); } R(0, 26, TS, 6, '#2a7a3a'); break;
    case 'bamboo': R(0, 0, TS, TS, '#d0aa66'); for (let y = 0; y < TS; y += 4) R(0, y, TS, 1, '#9a7a40'); for (let y = 0; y < TS; y += 4) for (let x = (y % 8) ? 0 : 3; x < TS; x += 6) R(x, y + 1, 1, 3, '#a8884a'); R(0, 0, TS, 2, '#8a6a34'); R(0, 30, TS, 2, '#8a6a34'); break;
    case 'steamTop': R(0, 0, TS, TS, '#d0aa66'); for (let r = 3; r < 16; r += 3) ring(16, 16, r, r + 1, '#9a7a40'); R(14, 14, 4, 4, '#8a6a34'); break;
    case 'melon': R(0, 0, TS, TS, '#4a8a2e'); for (let x = 0; x < TS; x += 5) for (let y = 0; y < TS; y++) R(x + Math.round(Math.sin(y / 3) * 1.5), y, 2, 1, '#1e4a14'); R(20, 4, 5, 3, 'rgba(255,255,220,0.35)'); break;
    case 'orange': R(0, 0, TS, TS, '#f08a1c'); for (let i = 0; i < 70; i++) R(Math.floor(rnd() * 32), Math.floor(rnd() * 32), 1, 1, '#c86a10'); R(18, 6, 6, 4, 'rgba(255,240,180,0.5)'); break;
    case 'bottle': R(0, 0, TS, TS, '#2a7a3e'); R(0, 12, TS, 10, '#efe2c2'); R(12, 14, 8, 6, '#c0281e'); R(6, 0, 3, TS, 'rgba(255,255,255,0.35)'); R(0, 0, TS, 3, '#1a4a26'); break;
    case 'metal': R(0, 0, TS, TS, '#9aa0a8'); N(80, 0.08); for (const [x, y] of [[2, 2], [28, 2], [2, 28], [28, 28]]) R(x, y, 2, 2, '#5a6068'); R(0, 15, TS, 1, '#6a7078'); for (let i = 0; i < 4; i++) R(Math.floor(rnd() * 20), Math.floor(rnd() * 30), 9, 1, 'rgba(255,255,255,0.3)'); break;
    case 'chrome': R(0, 0, TS, TS, '#c8ccd4'); R(0, 4, TS, 3, '#ffffff'); R(0, 20, TS, 4, '#7a808a'); break;
    case 'rust': R(0, 0, TS, TS, '#8a5a3a'); N(160, 0.12); for (let i = 0; i < 8; i++) R(Math.floor(rnd() * 26), Math.floor(rnd() * 26), 5, 4, 'rgba(170,90,40,0.45)'); break;
    case 'cloth': R(0, 0, TS, TS, '#e8e8e8'); for (let x = 0; x < TS; x += 6) R(x, 0, 2, TS, '#c4c4c4'); N(60, 0.06); break;
    case 'neon': R(0, 0, TS, TS, '#ffd8f0'); R(0, 12, TS, 8, '#ffffff'); break;
    case 'plates': R(0, 0, TS, TS, '#f2f2ec'); for (let y = 1; y < TS; y += 4) { R(0, y, TS, 1, '#3a5ab0'); R(0, y + 2, TS, 1, '#c8c8c0'); } break;
    case 'plateTop': R(0, 0, TS, TS, '#f2f2ec'); ring(16, 16, 12, 14, '#3a5ab0'); ring(16, 16, 6, 7, '#3a5ab0'); R(14, 14, 4, 4, '#6a8ad0'); break;
    case 'cage': R(0, 0, TS, TS, '#3a2c1c'); for (let x = 1; x < TS; x += 4) R(x, 0, 1, TS, '#f0c850'); R(0, 0, TS, 2, '#f0c850'); R(0, 22, TS, 1, '#f0c850'); R(13, 12, 6, 5, '#f8e040'); R(18, 13, 3, 2, '#f08020'); R(14, 13, 1, 1, '#1a1a1a'); R(10, 17, 12, 1, '#c8a040'); break;
    case 'tire': R(0, 0, TS, TS, '#1c1c20'); for (let x = 0; x < TS; x += 4) R(x, 8, 2, 16, '#34343a'); break;
    case 'wheel':
      R(0, 0, TS, TS, '#1c1c20'); ring(16, 16, 0, 12, 'rgba(0,0,0,0)');
      for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const d = Math.hypot(x + 0.5 - 16, y + 0.5 - 16); if (d < 12.5) R(x, y, 1, 1, '#5a5e66'); }
      for (let a = 0; a < 8; a++) for (let k = 2; k < 12; k++) R(16 + Math.round(Math.cos(a * Math.PI / 4) * k) - 1, 16 + Math.round(Math.sin(a * Math.PI / 4) * k) - 1, 2, 2, '#c8ccd4');
      ring(16, 16, 12.5, 16, '#1c1c20'); R(14, 14, 4, 4, '#2a2a30');
      break;
    case 'padRed': R(0, 0, TS, TS, '#b8302a'); for (let x = 2; x < 30; x += 3) { R(x, 2, 1, 1, '#f0d8c8'); R(x, 29, 1, 1, '#f0d8c8'); } R(0, 15, TS, 2, '#8a1e18'); R(4, 4, 8, 3, 'rgba(255,220,200,0.3)'); break;
    case 'dark': R(0, 0, TS, TS, '#24242a'); N(80, 0.06); break;
    case 'leaf': R(0, 0, TS, TS, '#2a6a2a'); for (let i = 0; i < 26; i++) { const x = Math.floor(rnd() * 28), y = Math.floor(rnd() * 28); R(x, y, 4, 3, ['#3a8a3a', '#4aa04a', '#2a7a30'][i % 3]); R(x + 1, y, 2, 1, '#6ac05a'); } break;
    case 'goods':
      R(0, 0, TS, TS, '#e8e0d0'); R(0, 15, TS, 2, '#7a5a3a'); R(0, 30, TS, 2, '#7a5a3a');
      for (let i = 0; i < 6; i++) { R(1 + i * 5, 5, 4, 10, ['#c0281e', '#f0c040', '#2a7a3a', '#2a4a9a', '#f08020', '#e8e8e8'][i]); R(2 + i * 5, 4, 2, 1, '#5a3a20'); }
      for (let i = 0; i < 4; i++) { R(2 + i * 8, 21, 6, 9, ['#2a4a9a', '#c0281e', '#e8c860', '#3a8a5a'][i]); R(3 + i * 8, 23, 4, 2, '#efe2c2'); }
      break;
    case 'fruit': R(0, 0, TS, TS, '#5a3a22'); for (let i = 0; i < 16; i++) { const x = (i % 4) * 8 + (Math.floor(i / 4) % 2) * 3, y = Math.floor(i / 4) * 8; R(x + 1, y + 1, 6, 6, ['#d82a20', '#f0c020', '#5aa02a', '#f08a1c'][i % 4]); R(x + 2, y + 2, 2, 2, 'rgba(255,255,255,0.45)'); } break;
    case 'awning': for (let x = 0; x < TS; x += 8) { R(x, 0, 4, TS, '#d02a20'); R(x + 4, 0, 4, TS, '#f2ead8'); } R(0, 26, TS, 6, 'rgba(0,0,0,0.25)'); break;
    case 'noodles': R(0, 0, TS, TS, '#f2f0ea'); ring(16, 16, 11, 16, '#2a4a9a'); for (let i = 0; i < 14; i++) R(8 + Math.floor(rnd() * 14), 8 + Math.floor(rnd() * 14), 4, 1, '#f0d070'); R(12, 12, 3, 2, '#3a9a3a'); R(18, 17, 3, 2, '#3a9a3a'); R(16, 10, 4, 3, '#e8a090'); break;
    case 'stalk': R(0, 0, TS, TS, '#a8a440'); R(0, 0, TS, 4, '#c8c460'); R(0, 26, TS, 4, '#7a7a2a'); for (const x of [10, 24]) { R(x, 0, 2, TS, '#6a6a24'); R(x + 2, 0, 1, TS, '#d8d470'); } break;
    case 'stalkEnd': R(0, 0, TS, TS, '#d8cf8a'); ring(16, 16, 10, 16, '#8a8a2e'); ring(16, 16, 4, 6, '#b8b060'); break;
    case 'dish': R(0, 0, TS, TS, '#e4e4de'); ring(16, 16, 13, 16, '#8a8e96'); ring(16, 16, 6, 7, '#b0b4ba'); R(14, 14, 4, 4, '#5a5e66'); break;
    case 'gold': R(0, 0, TS, TS, '#d8a830'); R(0, 4, TS, 4, '#f8d860'); R(0, 22, TS, 3, '#9a7418'); N(50, 0.07); break;
    case 'knot': R(0, 0, TS, TS, '#c02a20'); for (let y = 0; y < TS; y += 3) R(0, y, TS, 1, '#e8b030'); break;
    case 'shirt': R(0, 0, TS, TS, '#4a7ab8'); R(14, 0, 4, TS, '#e8e8e8'); for (let y = 6; y < TS; y += 7) R(15, y, 2, 2, '#2a2a2a'); R(0, 0, TS, 3, '#3a6aa0'); break;
    case 'trousers': R(0, 0, TS, TS, '#d8c8a0'); R(15, 4, 2, TS, '#b8a880'); R(0, 0, TS, 4, '#7a5a3a'); break;
    case 'rope': R(0, 0, TS, TS, '#b89a60'); for (let y = 0; y < TS; y += 3) R(0, y, TS, 1, '#8a7040'); break;
    case 'fireworks': R(0, 0, TS, TS, '#c8241c'); R(0, 0, TS, 3, '#f0c040'); R(0, 29, TS, 3, '#f0c040'); for (const [x, y] of [[7, 9], [20, 7], [14, 18], [24, 21], [6, 22]]) { R(x, y - 2, 1, 5, '#f8e040'); R(x - 2, y, 5, 1, '#f8e040'); } break;
    case 'cabinet': R(0, 0, TS, TS, '#6a4428'); R(2, 2, 13, 28, '#7a5232'); R(17, 2, 13, 28, '#7a5232'); R(13, 14, 2, 4, '#d8b040'); R(17, 14, 2, 4, '#d8b040'); N(50, 0.06); break;
    case 'drawer': R(0, 0, TS, TS, '#5a3a22'); for (let y = 1; y < TS; y += 8) { R(1, y, 30, 6, '#7a5232'); R(14, y + 2, 4, 2, '#d8b040'); } break;
    case 'paper': R(0, 0, TS, TS, '#f0e8d0'); for (let y = 4; y < TS; y += 4) R(3, y, 22, 1, '#b0a890'); break;
    case 'vendFront':
      R(0, 0, TS, TS, '#e8f0ff'); for (let row = 0; row < 3; row++) for (let i = 0; i < 5; i++) { R(2 + i * 6, 2 + row * 8, 4, 6, ['#d82a20', '#2a6ad8', '#f0c020', '#2aa04a', '#f07a20'][(i + row) % 5]); R(3 + i * 6, 3 + row * 8, 1, 4, 'rgba(255,255,255,0.6)'); }
      R(0, 25, TS, 7, '#b8c0d0'); R(22, 26, 6, 2, '#1a1a1a');
      break;
    case 'arcadeScreen': R(0, 0, TS, TS, '#101830'); for (let y = 0; y < TS; y += 2) R(0, y, TS, 1, 'rgba(0,0,0,0.3)'); R(4, 22, 24, 2, '#40e0a0'); R(8, 14, 4, 8, '#f0e040'); R(20, 10, 6, 6, '#e04080'); R(14, 4, 2, 2, '#ffffff'); R(24, 26, 2, 2, '#f0e040'); break;
    case 'arcadeSide': R(0, 0, TS, TS, '#2a2a6a'); for (let i = 0; i < 6; i++) R(i * 6 - 4, 0, 3, TS, 'rgba(240,80,200,0.5)'); R(0, 12, TS, 3, '#f0e040'); R(4, 20, 6, 6, '#40e0a0'); break;
    case 'phoneFront': R(0, 0, TS, TS, '#c8a020'); R(4, 4, 24, 8, '#1a1a1a'); R(5, 5, 22, 6, '#3a8a5a'); for (let y = 15; y < 28; y += 4) for (let x = 6; x < 22; x += 5) R(x, y, 3, 3, '#e8e8e8'); R(24, 16, 4, 10, '#1a1a1a'); break;
    case 'gongFace': R(0, 0, TS, TS, '#d8a830'); ring(16, 16, 13, 16, '#9a7418'); ring(16, 16, 6, 8, '#f8d860'); R(13, 13, 6, 6, '#b8881c'); R(9, 6, 4, 2, 'rgba(255,250,220,0.6)'); break;
    case 'radioFront': R(0, 0, TS, TS, '#6a4a2a'); for (let y = 4; y < 20; y += 3) R(3, y, 15, 1, '#3a2614'); R(21, 4, 8, 6, '#e8d8a0'); R(22, 6, 6, 1, '#c02a20'); R(22, 14, 3, 3, '#c8c8c8'); R(26, 14, 3, 3, '#c8c8c8'); R(0, 24, TS, 8, '#4a3018'); break;
    case 'fur': R(0, 0, TS, TS, '#f0eee6'); for (let i = 0; i < 40; i++) R(Math.floor(rnd() * 31), Math.floor(rnd() * 30), 1, 2, 'rgba(160,150,140,0.35)'); R(0, 0, 10, 10, '#e8a050'); R(22, 18, 10, 14, '#3a3030'); break;
    case 'grid': R(0, 0, TS, TS, '#20242a'); for (let x = 0; x < TS; x += 4) R(x, 0, 1, TS, '#c8ccd4'); for (let y = 0; y < TS; y += 4) R(0, y, TS, 1, '#c8ccd4'); break;
    case 'ticking': R(0, 0, TS, TS, '#eae6dc'); for (let x = 0; x < TS; x += 6) { R(x, 0, 2, TS, '#9aa8c0'); R(x + 3, 0, 1, TS, '#c8d0dc'); } R(0, 0, TS, 2, '#7a8aa8'); R(0, 30, TS, 2, '#7a8aa8'); break;
    case 'carSide': R(0, 0, TS, TS, '#d8dce4'); R(0, 0, TS, 2, '#ffffff'); R(15, 3, 1, 26, 'rgba(0,0,0,0.45)'); R(5, 12, 5, 2, '#5a5e66'); R(20, 12, 5, 2, '#5a5e66'); R(0, 24, TS, 3, '#b8bcc4'); R(0, 29, TS, 3, '#4a4e56'); break;
    case 'carFront': R(0, 0, TS, TS, '#d8dce4'); R(2, 6, 7, 6, '#fff8c8'); R(23, 6, 7, 6, '#fff8c8'); R(10, 7, 12, 5, '#2a2a30'); for (let x = 11; x < 22; x += 2) R(x, 7, 1, 5, '#7a7e86'); R(0, 18, TS, 4, '#c8ccd4'); R(11, 23, 10, 5, '#efefe8'); R(0, 28, TS, 4, '#4a4e56'); break;
    case 'carBack': R(0, 0, TS, TS, '#d8dce4'); R(2, 6, 7, 5, '#e02a20'); R(23, 6, 7, 5, '#e02a20'); R(11, 21, 10, 5, '#efefe8'); R(0, 18, TS, 2, '#c8ccd4'); R(0, 28, TS, 4, '#4a4e56'); break;
    case 'plate': R(0, 0, TS, TS, '#efefe8'); R(0, 0, TS, 2, '#3a3a40'); R(0, 30, TS, 2, '#3a3a40'); break;
    case 'drumSide': R(0, 0, TS, TS, '#c42a20'); R(0, 0, TS, 4, '#f0c040'); R(0, 28, TS, 4, '#f0c040'); for (const y of [6, 24]) for (let x = 1; x < TS; x += 4) R(x, y, 2, 2, '#f8d860'); R(8, 10, 16, 12, '#a81e14'); ring(16, 16, 4, 6, '#f0c040'); break;
    case 'drumTop': R(0, 0, TS, TS, '#e8d8b0'); ring(16, 16, 13, 16, '#c42a20'); ring(16, 16, 6, 8, '#c42a20'); R(14, 14, 4, 4, '#c42a20'); break;
    case 'ribs': R(0, 0, TS, TS, '#3a7a4a'); for (let x = 0; x < TS; x += 6) { R(x, 0, 2, TS, '#2a5a36'); R(x + 2, 0, 1, TS, '#5aa06a'); } R(0, 0, TS, 3, '#2a4a30'); N(60, 0.07); break;
    case 'winLit': R(0, 0, TS, TS, '#f0c070'); R(0, 0, TS, 3, '#c8904a'); R(0, 0, 7, TS, '#c86a3a'); R(25, 0, 7, TS, '#c86a3a'); R(15, 0, 2, TS, '#6a4a2a'); R(0, 15, TS, 2, '#6a4a2a'); R(10, 20, 6, 12, 'rgba(60,30,20,0.55)'); R(11, 17, 4, 4, 'rgba(60,30,20,0.55)'); break;
    case 'winLit2': R(0, 0, TS, TS, '#c8e0f0'); R(15, 0, 2, TS, '#4a4a52'); R(0, 15, TS, 2, '#4a4a52'); R(3, 3, 9, 9, '#e8f4ff'); R(20, 20, 8, 3, 'rgba(40,40,60,0.4)'); for (let y = 2; y < 14; y += 3) R(18, y, 12, 1, 'rgba(255,255,255,0.5)'); break;
    case 'winDark': R(0, 0, TS, TS, '#1e2a3e'); R(15, 0, 2, TS, '#3a3e48'); R(0, 15, TS, 2, '#3a3e48'); for (let k = 0; k < 10; k++) R(3 + k, 12 - k, 2, 1, 'rgba(160,190,230,0.45)'); R(20, 22, 6, 1, 'rgba(160,190,230,0.3)'); break;
    case 'winShut': R(0, 0, TS, TS, '#4a6a5a'); R(15, 0, 2, TS, '#2a3a32'); for (let y = 2; y < TS; y += 3) { R(1, y, 13, 1, '#2e4a3c'); R(18, y, 13, 1, '#2e4a3c'); } R(12, 14, 2, 4, '#c8a040'); R(18, 14, 2, 4, '#c8a040'); break;
    case 'winBars': R(0, 0, TS, TS, '#22283a'); for (let k = 0; k < 8; k++) R(4 + k, 10 - k, 2, 1, 'rgba(160,190,230,0.35)'); for (let x = 2; x < TS; x += 5) R(x, 0, 2, TS, '#6a6e76'); R(0, 4, TS, 2, '#6a6e76'); R(0, 26, TS, 2, '#6a6e76'); break;
    case 'ac': R(0, 0, TS, TS, '#c8ccd0'); ring(12, 16, 0, 9, '#4a4e56'); for (let a = 0; a < 4; a++) R(12 + Math.round(Math.cos(a * 1.57) * 4) - 1, 16 + Math.round(Math.sin(a * 1.57) * 4) - 1, 3, 3, '#8a8e96'); for (let y = 4; y < 28; y += 3) R(23, y, 7, 1, '#7a7e86'); R(0, 0, TS, 2, '#e8ecf0'); R(0, 29, TS, 3, 'rgba(90,70,40,0.6)'); break;
    case 'poster1': R(0, 0, TS, TS, '#e8d8b0'); R(2, 2, 28, 16, '#c0281e'); glyph(9, 4, 2, '#f8e8a0'); R(4, 21, 24, 2, '#2a2a2a'); R(4, 25, 16, 2, '#2a2a2a'); R(0, 0, TS, 1, 'rgba(0,0,0,0.3)'); break;
    case 'poster2': R(0, 0, TS, TS, '#2a4a8a'); R(6, 4, 20, 16, '#f0c040'); R(12, 8, 8, 8, '#e04080'); glyph(9, 22, 1, '#ffffff'); glyph(19, 22, 1, '#ffffff'); break;
    case 'poster3': R(0, 0, TS, TS, '#f0f0e8'); R(0, 0, TS, 10, '#2a8a5a'); glyph(10, 12, 2, '#c0281e'); R(4, 26, 24, 2, '#2a8a5a'); R(30, 0, 2, TS, 'rgba(0,0,0,0.25)'); break;
    case 'signV1': R(0, 0, TS, TS, '#f84a6a'); R(2, 2, 28, 28, '#ffe8f0'); glyph(6, 6, 4, '#e0204a'); R(0, 0, TS, 2, '#ffffff'); break;
    case 'signV2': R(0, 0, TS, TS, '#30d8f0'); R(2, 2, 28, 28, '#e0fcff'); glyph(6, 6, 4, '#1a8aa8'); R(0, 0, TS, 2, '#ffffff'); break;
    case 'tank': R(0, 0, TS, TS, '#8a9098'); for (let y = 0; y < TS; y += 8) R(0, y, TS, 1, '#5a6068'); R(8, 0, 3, TS, 'rgba(255,255,255,0.25)'); for (let i = 0; i < 6; i++) R(Math.floor(rnd() * 28), Math.floor(rnd() * 28), 4, 3, 'rgba(150,80,40,0.4)'); break;
    case 'vent': R(0, 0, TS, TS, '#9aa0a8'); for (let y = 4; y < 28; y += 4) R(3, y, 26, 2, '#4a4e56'); R(0, 0, TS, 2, '#c8ccd4'); break;
    case 'cloth2': R(0, 0, TS, TS, '#c42a20'); R(0, 4, TS, 2, '#f0c040'); R(0, 26, TS, 2, '#f0c040'); for (let x = 2; x < TS; x += 8) R(x, 12, 4, 8, '#e04030'); break;
    case 'shutter': R(0, 0, TS, TS, '#8a9098'); for (let y = 0; y < TS; y += 3) { R(0, y, TS, 1, '#5a6068'); R(0, y + 1, TS, 1, '#a8aeb6'); } R(12, 28, 8, 3, '#3a3e46'); break;
    case 'tableCloth': R(0, 0, TS, TS, '#f2ece0'); R(0, 12, TS, 8, '#c42a20'); R(0, 13, TS, 1, '#f0c040'); R(0, 18, TS, 1, '#f0c040'); N(40, 0.05); break;
    case 'bunTop': R(0, 0, TS, TS, '#f6eedc'); for (let a = 0; a < 10; a++) for (let k = 3; k < 15; k++) R(16 + Math.round(Math.cos(a * 0.628 + k * 0.08) * k), 16 + Math.round(Math.sin(a * 0.628 + k * 0.08) * k), 1, 1, '#d8ccb4'); R(14, 14, 4, 4, '#e8402a'); break;
    case 'tea': R(0, 0, TS, TS, '#8a5a20'); ring(16, 16, 0, 9, '#a87030'); R(10, 9, 5, 2, 'rgba(255,240,200,0.5)'); break;
    case 'hatch': R(0, 0, TS, TS, '#5a6068'); R(2, 2, 28, 28, '#6a7078'); R(2, 2, 28, 2, '#8a9098'); for (const [x, y] of [[4, 4], [26, 4], [4, 26], [26, 26]]) R(x, y, 2, 2, '#3a3e46'); R(13, 14, 6, 3, '#3a3e46'); break;
    default: R(0, 0, TS, TS, '#ff00ff');
  }
}

let ATLAS = null;
export function objectAtlas() {
  if (ATLAS) return ATLAS;
  const c = document.createElement('canvas');
  c.width = AW; c.height = AH;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  let s = 7;
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  TILE_NAMES.forEach((n, i) => paintTile(ctx, n, (i % 8) * TS, Math.floor(i / 8) * TS, rnd));
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.colorSpace = THREE.NoColorSpace;
  t.userData = { canvas: c };
  ATLAS = t;
  return t;
}

// ---------------------------------------------------------------- parts
const WH = 0xffffff;
// a box: tile on the sides, o.top on the top, o.front on the local south face (+z), o.glow: lit by itself
export const box = (x0, y0, z0, x1, y1, z1, t, tint = WH, o = {}) => ({ k: 'b', p: [x0, y0, z0, x1, y1, z1], t, tint, ...o });
// an upright cylinder from y0, h tall, radius r at the bottom and o.r2 at the top; o.caps 'top' | 'both' | false
export const cyl = (x, z, y0, h, r, t, tint = WH, o = {}) => ({ k: 't', a: [x, y0, z], b: [x, y0 + h, z], r, r2: o.r2 ?? r, t, tint, seg: o.seg ?? 8, caps: o.caps ?? 'top', cap: o.cap, glow: o.glow });
// a tube between two points (bars, frames, antennas, wheels with caps 'both')
export const tube = (a, b, r, t, tint = WH, o = {}) => ({ k: 't', a, b, r, r2: o.r2 ?? r, t, tint, seg: o.seg ?? 5, caps: o.caps ?? false, cap: o.cap, glow: o.glow });
// a low ball (fruit)
export const ball = (x, y, z, r, t, tint = WH, o = {}) => ({ k: 's', c: [x, y, z], r, t, tint, w: o.w ?? 6, h: o.h ?? 4, glow: o.glow, sx: o.sx ?? 1, sy: o.sy ?? 1, sz: o.sz ?? 1 });

const turn = (x, z, q) => (q === 0 ? [x, z] : q === 1 ? [z, -x] : q === 2 ? [-x, -z] : [-z, x]);
// which local face ends up on each world side after q quarter turns
const FACE_FROM = [
  { px: 'px', nx: 'nx', pz: 'pz', nz: 'nz' },
  { px: 'pz', nz: 'px', nx: 'nz', pz: 'nx' },
  { px: 'nx', nz: 'pz', nx: 'px', pz: 'nz' },
  { pz: 'px', nx: 'pz', nz: 'nx', px: 'nz' },
];
const newBuf = () => ({ pos: [], nrm: [], uv: [], col: [], idx: [], n: 0 });
const RGB = (h) => [((h >> 16) & 255) / 255, ((h >> 8) & 255) / 255, (h & 255) / 255];

function pushQuad(B, O, U, V, rect, tint) {
  const N = new THREE.Vector3().crossVectors(U, V).normalize(), c = RGB(tint), base = B.n;
  const pts = [[0, 0], [1, 0], [1, 1], [0, 1]];
  for (const [i, j] of pts) {
    B.pos.push(O.x + U.x * i + V.x * j, O.y + U.y * i + V.y * j, O.z + U.z * i + V.z * j);
    B.nrm.push(N.x, N.y, N.z);
    B.uv.push(rect[0] + (rect[2] - rect[0]) * i, rect[1] + (rect[3] - rect[1]) * j);
    B.col.push(c[0], c[1], c[2]);
    B.n++;
  }
  B.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
}
function pushGeo(B, geo, rectOf, tint, matrix) {
  const pos = geo.attributes.position, nrm = geo.attributes.normal, uv = geo.attributes.uv, c = RGB(tint), base = B.n;
  const nm = new THREE.Matrix3().getNormalMatrix(matrix), v = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(matrix); n.fromBufferAttribute(nrm, i).applyMatrix3(nm).normalize();
    const r = rectOf(i);
    B.pos.push(v.x, v.y, v.z); B.nrm.push(n.x, n.y, n.z);
    B.uv.push(r[0] + (r[2] - r[0]) * uv.getX(i), r[1] + (r[3] - r[1]) * uv.getY(i));
    B.col.push(c[0], c[1], c[2]); B.n++;
  }
  const ix = geo.index ? geo.index.array : [...Array(pos.count).keys()];
  for (const k of ix) B.idx.push(base + k);
}

// a look (list of parts) -> { lit, glow } vertex buffers in local metres, turned q quarter turns
export function lookBuffers(look, q = 0) {
  const out = { lit: newBuf(), glow: newBuf() };
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const p of look) {
    const B = p.glow ? out.glow : out.lit;
    if (p.k === 'b') {
      const [x0, y0, z0, x1, y1, z1] = p.p;
      const [ax, az] = turn(x0, z0, q), [bx2, bz2] = turn(x1, z1, q);
      const X0 = Math.min(ax, bx2), X1 = Math.max(ax, bx2), Z0 = Math.min(az, bz2), Z1 = Math.max(az, bz2), w = X1 - X0, h = y1 - y0, d = Z1 - Z0;
      const local = (f) => (f === 'py' ? p.top ?? p.t : f === 'ny' ? p.t : (FACE_FROM[q][f] === 'pz' ? p.front ?? p.t : FACE_FROM[q][f] === 'nz' ? p.back ?? p.t : p.side ?? p.t));
      const defs = {
        px: [V3(X1, y0, Z1), V3(0, 0, -d), V3(0, h, 0)], nx: [V3(X0, y0, Z0), V3(0, 0, d), V3(0, h, 0)],
        pz: [V3(X0, y0, Z1), V3(w, 0, 0), V3(0, h, 0)], nz: [V3(X1, y0, Z0), V3(-w, 0, 0), V3(0, h, 0)],
        py: [V3(X0, y1, Z1), V3(w, 0, 0), V3(0, 0, -d)],
      };
      for (const [f, [O, U, V]] of Object.entries(defs)) { if (p.skip && p.skip.includes(f)) continue; pushQuad(B, O, U, V, tileRect(local(f)), (f === 'py' && p.topTint) || p.tint); }
    } else if (p.k === 't') {
      const [ax, az] = turn(p.a[0], p.a[2], q), [bx2, bz2] = turn(p.b[0], p.b[2], q);
      const A = V3(ax, p.a[1], az), Bp = V3(bx2, p.b[1], bz2), dir = Bp.clone().sub(A), len = dir.length();
      if (len < 1e-4) continue;
      const m = new THREE.Matrix4().compose(A.clone().add(Bp).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), dir.normalize()), V3(1, 1, 1));
      const side = new THREE.CylinderGeometry(p.r2, p.r, len, p.seg, 1, true);
      pushGeo(B, side, () => tileRect(p.t), p.tint, m);
      const capT = tileRect(p.cap || p.t);
      if (p.caps === 'top' || p.caps === 'both') {
        const g = new THREE.CircleGeometry(Math.max(0.001, p.r2), p.seg); g.rotateX(-Math.PI / 2); g.translate(0, len / 2, 0);
        pushGeo(B, g, () => capT, p.capTint ?? p.tint, m);
      }
      if (p.caps === 'both') {
        const g = new THREE.CircleGeometry(Math.max(0.001, p.r), p.seg); g.rotateX(Math.PI / 2); g.translate(0, -len / 2, 0);
        pushGeo(B, g, () => capT, p.capTint ?? p.tint, m);
      }
    } else if (p.k === 's') {
      const [cx, cz] = turn(p.c[0], p.c[2], q);
      const g = new THREE.SphereGeometry(p.r, p.w, p.h);
      const odd = q % 2 === 1, m = new THREE.Matrix4().compose(V3(cx, p.c[1], cz), new THREE.Quaternion(), V3(odd ? p.sz : p.sx, p.sy, odd ? p.sx : p.sz));
      pushGeo(B, g, () => tileRect(p.t), p.tint, m);
    }
  }
  return out;
}

// a look as meshes of its own (things made while playing, outside the light bake: a simple sky-and-sides light)
export function lookMeshes(look, q, makeMaterial, fakeLight = true) {
  const L = lookBuffers(look, q), group = new THREE.Group();
  for (const [which, B] of Object.entries(L)) {
    if (!B.n) continue;
    if (which === 'lit' && fakeLight) for (let i = 0; i < B.n; i++) { const ny = B.nrm[i * 3 + 1], nz = B.nrm[i * 3 + 2]; const k = 0.62 + 0.38 * Math.max(0, ny) + 0.12 * Math.max(0, nz) - 0.18 * Math.max(0, -ny); B.col[i * 3] *= k; B.col[i * 3 + 1] *= k; B.col[i * 3 + 2] *= k; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(B.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(B.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
    g.setIndex(B.idx);
    group.add(new THREE.Mesh(g, makeMaterial(which)));
  }
  return group;
}

// ---------------------------------------------------------------- the looks, kind by kind (same footprints as the boxes)
const legs4 = (x, z, h, t, tint, r = 0.035) => [box(-x - r, 0, -z - r, -x + r, h, -z + r, t, tint), box(x - r, 0, -z - r, x + r, h, -z + r, t, tint), box(-x - r, 0, z - r, -x + r, h, z + r, t, tint), box(x - r, 0, z - r, x + r, h, z + r, t, tint)];
export const LOOKS = {
  crate: [
    box(-0.31, 0, -0.31, 0.31, 0.64, 0.31, 'crate', WH, { top: 'crateTop' }),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => box(sx * 0.33 - 0.03, 0, sz * 0.33 - 0.03, sx * 0.33 + 0.03, 0.66, sz * 0.33 + 0.03, 'woodDark')),
  ],
  dummy: [
    cyl(0, 0, 0, 0.12, 0.28, 'woodDark', WH, { r2: 0.24, seg: 8 }),
    cyl(0, 0, 0.12, 1.4, 0.08, 'wood', 0xd8b080, { seg: 6, caps: false }),
    tube([-0.38, 1.0, 0], [0.38, 1.0, 0], 0.045, 'woodDark', WH, { seg: 6, caps: 'both' }),
    tube([-0.3, 1.29, 0], [0.3, 1.29, 0], 0.04, 'woodDark', WH, { seg: 6, caps: 'both' }),
    cyl(0, 0, 0.5, 0.36, 0.13, 'padRed', WH, { seg: 8, caps: false }),
    cyl(0, 0, 1.5, 0.3, 0.15, 'padRed', WH, { r2: 0.13, seg: 8, cap: 'padRed' }),
  ],
  boxes: [
    box(-0.4, 0, -0.3, 0.1, 0.45, 0.2, 'card', WH, { top: 'cardTop' }),
    box(0.05, 0, -0.25, 0.45, 0.35, 0.25, 'card', 0xe8dcc4, { top: 'cardTop' }),
    box(-0.25, 0.45, -0.2, 0.15, 0.75, 0.15, 'card', 0xf4eadc, { top: 'cardTop' }),
  ],
  pot: [
    cyl(0, 0, 0, 0.28, 0.14, 'clay', WH, { r2: 0.2, caps: false }),
    cyl(0, 0, 0.28, 0.14, 0.2, 'clay', WH, { r2: 0.14, caps: false }),
    cyl(0, 0, 0.42, 0.06, 0.15, 'clay', 0xc87850, { cap: 'dark' }),
  ],
  plantPot: [
    cyl(0, 0, 0, 0.38, 0.16, 'clay', WH, { r2: 0.22, cap: 'dark' }),
    cyl(0, 0, 0.36, 0.2, 0.2, 'leaf', WH, { r2: 0.29, seg: 7, caps: false }),
    cyl(0, 0, 0.56, 0.24, 0.29, 'leaf', WH, { r2: 0.1, seg: 7, cap: 'leaf' }),
    ball(0.12, 0.7, 0.08, 0.1, 'leaf', 0xd0ffc0, { w: 5, h: 3 }),
  ],
  barrel: [
    cyl(0, 0, 0, 0.25, 0.27, 'barrel', WH, { r2: 0.3, caps: false, seg: 10 }),
    cyl(0, 0, 0.25, 0.4, 0.3, 'barrel', WH, { caps: false, seg: 10 }),
    cyl(0, 0, 0.65, 0.25, 0.3, 'barrel', WH, { r2: 0.27, cap: 'barrelTop', seg: 10 }),
  ],
  bags: [
    cyl(-0.18, -0.07, 0, 0.36, 0.21, 'plastic', WH, { r2: 0.13, seg: 7, cap: 'plastic' }),
    box(-0.21, 0.34, -0.1, -0.15, 0.42, -0.04, 'plastic'),
    cyl(0.2, 0.02, 0, 0.3, 0.19, 'plastic', 0xd8e0d8, { r2: 0.11, seg: 7, cap: 'plastic' }),
    box(0.17, 0.28, -0.01, 0.23, 0.36, 0.05, 'plastic'),
    cyl(-0.02, 0, 0.28, 0.24, 0.15, 'plastic', 0xc8d8cc, { r2: 0.07, seg: 7, cap: 'plastic' }),
  ],
  bicycle: [
    tube([-0.5, 0.26, -0.03], [-0.5, 0.26, 0.03], 0.25, 'tire', WH, { seg: 10, caps: 'both', cap: 'wheel' }),
    tube([0.5, 0.26, -0.03], [0.5, 0.26, 0.03], 0.25, 'tire', WH, { seg: 10, caps: 'both', cap: 'wheel' }),
    tube([-0.05, 0.27, 0], [-0.22, 0.66, 0], 0.025, 'noise', 0xd03028),
    tube([-0.22, 0.62, 0], [0.36, 0.66, 0], 0.025, 'noise', 0xd03028),
    tube([-0.05, 0.27, 0], [0.36, 0.62, 0], 0.028, 'noise', 0xd03028),
    tube([0.38, 0.72, 0], [0.5, 0.26, 0], 0.022, 'chrome', WH),
    tube([-0.5, 0.26, 0], [-0.05, 0.27, 0], 0.02, 'noise', 0xb02820),
    tube([-0.5, 0.26, 0], [-0.22, 0.62, 0], 0.02, 'noise', 0xb02820),
    tube([0.38, 0.62, 0], [0.4, 0.92, 0], 0.022, 'chrome', WH),
    tube([0.4, 0.92, -0.18], [0.4, 0.92, 0.18], 0.02, 'chrome', WH, { caps: 'both' }),
    box(-0.32, 0.66, -0.06, -0.14, 0.71, 0.06, 'dark'),
    box(0.46, 0.66, -0.11, 0.74, 0.86, 0.11, 'cage', 0xb0b8c0, { top: 'dark' }),   // the front basket
  ],
  lantern: [
    cyl(0, 0, 0, 0.06, 0.17, 'dark', WH, { r2: 0.15 }),
    tube([0, 0.06, 0], [0, 0.56, 0], 0.025, 'dark', WH),
    cyl(0, 0, 0.53, 0.04, 0.11, 'gold', WH, { caps: false }),
    cyl(0, 0, 0.57, 0.1, 0.12, 'lantern', WH, { r2: 0.2, seg: 10, caps: false, glow: true }),
    cyl(0, 0, 0.67, 0.2, 0.2, 'lantern', WH, { seg: 10, caps: false, glow: true }),
    cyl(0, 0, 0.87, 0.1, 0.2, 'lantern', WH, { r2: 0.12, seg: 10, caps: false, glow: true }),
    cyl(0, 0, 0.97, 0.04, 0.11, 'gold', WH, { cap: 'gold' }),
  ],
  signboard: [
    box(-0.35, 0, -0.1, 0.35, 0.8, 0.1, 'woodV', 0xd8c8a8, { front: 'sign', back: 'sign' }),
    box(-0.37, 0.72, -0.12, 0.37, 0.86, 0.12, 'noise', 0xb02a20),
    box(-0.36, 0, -0.12, -0.3, 0.78, 0.12, 'woodDark'), box(0.3, 0, -0.12, 0.36, 0.78, 0.12, 'woodDark'),
  ],
  display: [
    box(-0.55, 0, -0.3, 0.55, 0.5, 0.3, 'cabinet', WH, { top: 'woodDark' }),
    box(-0.5, 0.5, -0.25, 0.5, 0.93, 0.25, 'glass', WH, { front: 'goods', back: 'goods', glow: true }),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => box(sx * 0.5 - 0.025, 0.5, sz * 0.25 - 0.025, sx * 0.5 + 0.025, 0.95, sz * 0.25 + 0.025, 'gold')),
    box(-0.52, 0.93, -0.27, 0.52, 0.95, 0.27, 'gold'),
  ],
  birdcage: [
    cyl(0, 0, 0, 0.05, 0.2, 'gold', WH, { r2: 0.19 }),
    cyl(0, 0, 0.05, 0.42, 0.17, 'cage', WH, { seg: 10, caps: false }),
    cyl(0, 0, 0.47, 0.1, 0.17, 'gold', WH, { r2: 0.05, seg: 10 }),
    tube([0, 0.56, -0.03], [0, 0.62, 0.03], 0.03, 'gold', WH, { caps: 'both' }),
  ],
  melons: [
    box(-0.45, 0, -0.3, 0.45, 0.14, 0.3, 'crate', WH, { top: 'crateTop' }),
    ball(-0.25, 0.27, -0.12, 0.14, 'melon'), ball(0.05, 0.27, -0.12, 0.14, 'melon', 0xe8ffe0), ball(0.3, 0.27, -0.1, 0.13, 'melon'),
    ball(-0.12, 0.27, 0.14, 0.14, 'melon', 0xf0fff0), ball(0.18, 0.27, 0.14, 0.13, 'melon'), ball(0.0, 0.47, 0.0, 0.14, 'melon', 0xe0f8d8),
  ],
  oranges: [
    box(-0.33, 0, -0.25, 0.33, 0.4, 0.25, 'crate', WH, { top: 'orange' }),
    ball(-0.18, 0.46, -0.08, 0.08, 'orange', WH, { w: 5, h: 4 }), ball(0.0, 0.46, 0.08, 0.08, 'orange', WH, { w: 5, h: 4 }), ball(0.18, 0.46, -0.06, 0.08, 'orange', WH, { w: 5, h: 4 }), ball(0.06, 0.52, -0.02, 0.07, 'orange', 0xfff0d0, { w: 5, h: 4 }),
  ],
  steamers: [
    cyl(0, 0, 0, 0.2, 0.25, 'bamboo', WH, { seg: 10, caps: false }),
    cyl(0, 0, 0.2, 0.2, 0.245, 'bamboo', 0xe8dcc8, { seg: 10, caps: false }),
    cyl(0, 0, 0.4, 0.2, 0.25, 'bamboo', WH, { seg: 10, caps: false }),
    cyl(0, 0, 0.6, 0.06, 0.27, 'bamboo', 0xd8c8a8, { r2: 0.2, seg: 10, cap: 'steamTop' }),
  ],
  bottles: [
    box(-0.42, 0, -0.16, -0.36, 0.9, 0.16, 'woodDark'), box(0.36, 0, -0.16, 0.42, 0.9, 0.16, 'woodDark'),
    box(-0.42, 0.4, -0.16, 0.42, 0.45, 0.16, 'wood'), box(-0.42, 0, -0.16, 0.42, 0.05, 0.16, 'wood'), box(-0.42, 0.85, -0.16, 0.42, 0.9, 0.16, 'wood'),
    ...[-0.24, -0.08, 0.08, 0.24].flatMap((x, i) => [
      cyl(x, 0, 0.45, 0.24, 0.045, 'bottle', i % 2 ? 0xc8ffd0 : WH, { seg: 6, caps: false }), box(x - 0.018, 0.69, -0.018, x + 0.018, 0.78, 0.018, 'bottle', 0x80c890),
      cyl(x + 0.04, 0, 0.05, 0.24, 0.045, 'bottle', i % 2 ? 0xffe0b0 : 0xe8c890, { seg: 6, caps: false }), box(x + 0.022, 0.29, -0.018, x + 0.058, 0.37, 0.018, 'bottle', 0xb89060),
    ]),
  ],
  noodleTable: [
    box(-0.6, 0.62, -0.4, 0.6, 0.7, 0.4, 'wood', 0xb07040),
    box(-0.56, 0.54, -0.36, 0.56, 0.62, 0.36, 'woodDark'),
    ...legs4(0.52, 0.32, 0.54, 'woodDark', WH, 0.04),
    cyl(-0.25, 0, 0.7, 0.09, 0.08, 'porcelain', WH, { r2: 0.13, cap: 'noodles', seg: 8 }),
    cyl(0.25, 0, 0.7, 0.09, 0.08, 'porcelain', WH, { r2: 0.13, cap: 'noodles', seg: 8 }),
    box(-0.08, 0.7, -0.12, -0.06, 0.72, 0.12, 'woodDark'), box(-0.04, 0.7, -0.12, -0.02, 0.72, 0.12, 'woodDark'),
  ],
  fruitStall: [
    box(-0.8, 0, -0.45, 0.8, 0.7, 0.45, 'woodV', 0xd8b080, { front: 'cabinet' }),
    box(-0.76, 0.7, -0.41, 0.76, 0.82, 0.41, 'wood', 0xa07040, { top: 'fruit' }),
    ball(-0.45, 0.88, 0.1, 0.08, 'fruit', 0xff9080, { w: 5, h: 3 }), ball(-0.2, 0.88, -0.05, 0.08, 'orange', WH, { w: 5, h: 3 }), ball(0.3, 0.88, 0.12, 0.08, 'fruit', 0xffe080, { w: 5, h: 3 }), ball(0.5, 0.88, -0.1, 0.08, 'melon', WH, { w: 5, h: 3 }),
    box(-0.8, 0.7, -0.45, -0.72, 1.15, -0.37, 'woodDark'), box(0.72, 0.7, -0.45, 0.8, 1.15, -0.37, 'woodDark'),
    box(-0.82, 1.06, -0.47, 0.82, 1.15, -0.2, 'awning'),
    box(0.25, 0.82, 0.3, 0.45, 0.98, 0.33, 'sign'),
  ],
  fishTank: [
    box(-0.5, 0, -0.3, 0.5, 0.45, 0.3, 'cabinet', WH, { top: 'dark' }),
    box(-0.48, 0.45, -0.28, 0.48, 1.03, 0.28, 'water', WH, { top: 'glass', glow: true }),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => box(sx * 0.48 - 0.02, 0.45, sz * 0.28 - 0.02, sx * 0.48 + 0.02, 1.05, sz * 0.28 + 0.02, 'dark')),
    box(-0.5, 1.03, -0.3, 0.5, 1.05, 0.3, 'dark'),
    box(0.3, 1.05, -0.1, 0.42, 1.1, 0.02, 'metal'),
  ],
  mahjong: [
    box(-0.5, 0.6, -0.5, 0.5, 0.66, 0.5, 'woodDark', WH, { top: 'felt' }),
    box(-0.5, 0.66, -0.5, 0.5, 0.7, -0.45, 'woodDark'), box(-0.5, 0.66, 0.45, 0.5, 0.7, 0.5, 'woodDark'), box(-0.5, 0.66, -0.45, -0.45, 0.7, 0.45, 'woodDark'), box(0.45, 0.66, -0.45, 0.5, 0.7, 0.45, 'woodDark'),
    ...legs4(0.42, 0.42, 0.6, 'woodDark', WH, 0.04),
    box(-0.3, 0.66, 0.3, 0.3, 0.73, 0.36, 'tiles', WH, { top: 'tiles' }), box(-0.3, 0.66, -0.36, 0.3, 0.73, -0.3, 'tiles', WH, { top: 'tiles' }),
    box(-0.36, 0.66, -0.25, -0.3, 0.73, 0.25, 'tiles', WH, { top: 'tiles' }), box(0.3, 0.66, -0.25, 0.36, 0.73, 0.25, 'tiles', WH, { top: 'tiles' }),
  ],
  chair: [
    box(-0.22, 0.42, -0.22, 0.22, 0.47, 0.22, 'wood', 0xa86a3a),
    ...legs4(0.18, 0.18, 0.42, 'woodDark', WH, 0.025),
    box(-0.22, 0.47, 0.16, -0.17, 0.95, 0.21, 'woodDark'), box(0.17, 0.47, 0.16, 0.22, 0.95, 0.21, 'woodDark'),
    box(-0.17, 0.62, 0.17, 0.17, 0.68, 0.2, 'wood', 0xa86a3a), box(-0.17, 0.82, 0.17, 0.17, 0.92, 0.2, 'wood', 0xa86a3a),
  ],
  table: [
    box(-0.7, 0.7, -0.45, 0.7, 0.78, 0.45, 'wood', 0xb07a48),
    box(-0.64, 0.62, -0.4, 0.64, 0.7, 0.4, 'woodDark'),
    ...legs4(0.6, 0.36, 0.62, 'woodDark', WH, 0.045),
  ],
  vase: [
    cyl(0, 0, 0, 0.25, 0.09, 'porcelain', WH, { r2: 0.14, caps: false }),
    cyl(0, 0, 0.25, 0.2, 0.14, 'porcelain', WH, { r2: 0.06, caps: false }),
    cyl(0, 0, 0.45, 0.11, 0.06, 'porcelain', 0xe8ecff, { caps: false }),
    cyl(0, 0, 0.56, 0.04, 0.06, 'porcelain', WH, { r2: 0.085, cap: 'dark' }),
  ],
  plates: [
    cyl(0, 0, 0, 0.25, 0.17, 'plates', WH, { seg: 10, cap: 'plateTop' }),
    cyl(0, 0, 0.25, 0.03, 0.2, 'plates', WH, { seg: 10, cap: 'plateTop' }),
  ],
  tv: [
    box(-0.35, 0, -0.3, 0.35, 0.5, 0.3, 'drawer', WH, { top: 'woodDark', front: 'drawer' }),
    box(-0.32, 0.5, -0.28, 0.32, 0.98, 0.26, 'metal', 0x6a6a78, { front: 'tvFront' }),
    box(-0.27, 0.56, 0.26, 0.17, 0.92, 0.275, 'tvScreen', WH, { glow: true }),
    tube([0, 0.98, -0.05], [-0.2, 1.18, -0.08], 0.01, 'chrome', WH), tube([0, 0.98, -0.05], [0.2, 1.18, -0.08], 0.01, 'chrome', WH),
    box(-0.05, 0.98, -0.1, 0.05, 1.01, 0.0, 'dark'),
  ],
  pane: [
    box(-0.5, 0, -0.1, 0.5, 0.06, 0.1, 'woodDark'),
    box(-0.5, 0.06, -0.04, -0.45, 1.1, 0.04, 'woodDark'), box(0.45, 0.06, -0.04, 0.5, 1.1, 0.04, 'woodDark'), box(-0.5, 1.05, -0.04, 0.5, 1.1, 0.04, 'woodDark'),
    box(-0.45, 0.06, -0.02, 0.45, 1.05, 0.02, 'glass', WH, { glow: true }),
  ],
  neonTube: [
    box(-0.6, 0, -0.08, 0.6, 0.08, 0.08, 'metal', 0x50505a),
    box(-0.58, 0.08, -0.06, 0.58, 0.6, -0.03, 'dark'),
    tube([-0.5, 0.14, 0], [0.5, 0.14, 0], 0.025, 'neon', 0xff50b0, { glow: true }),
    tube([-0.5, 0.14, 0], [-0.5, 0.55, 0], 0.025, 'neon', 0xff50b0, { glow: true }),
    tube([-0.3, 0.25, 0], [-0.1, 0.5, 0], 0.025, 'neon', 0x60f0ff, { glow: true }),
    tube([-0.1, 0.5, 0], [0.1, 0.25, 0], 0.025, 'neon', 0x60f0ff, { glow: true }),
    tube([0.1, 0.25, 0], [0.3, 0.5, 0], 0.025, 'neon', 0x60f0ff, { glow: true }),
  ],
  bamboo: [
    ...[[-0.09, 0.06], [0.0, 0.06], [0.09, 0.06], [-0.045, 0.17], [0.045, 0.17]].map(([z, y], i) => tube([-0.6, y, z], [0.6, y, z], 0.05, 'stalk', i % 2 ? 0xe8f0c0 : WH, { seg: 6, caps: 'both', cap: 'stalkEnd' })),
    box(-0.32, 0, -0.15, -0.26, 0.23, 0.15, 'rope'), box(0.26, 0, -0.15, 0.32, 0.23, 0.15, 'rope'),
  ],
  washing: [
    tube([-0.58, 0, 0], [-0.58, 1.1, 0], 0.025, 'metal', WH, { caps: 'top' }), tube([0.58, 0, 0], [0.58, 1.1, 0], 0.025, 'metal', WH, { caps: 'top' }),
    tube([-0.58, 1.04, 0], [0.58, 1.04, 0], 0.008, 'paper', WH),
    box(-0.42, 0.62, -0.02, -0.12, 1.02, 0.02, 'shirt'), box(-0.52, 0.86, -0.02, -0.42, 1.02, 0.02, 'shirt'), box(-0.12, 0.86, -0.02, -0.02, 1.02, 0.02, 'shirt'),
    box(0.08, 0.92, -0.02, 0.44, 1.02, 0.02, 'trousers'), box(0.08, 0.55, -0.02, 0.24, 0.92, 0.02, 'trousers'), box(0.28, 0.55, -0.02, 0.44, 0.92, 0.02, 'trousers'),
    box(-0.3, 1.02, -0.03, -0.26, 1.07, 0.03, 'noise', 0xf0c040), box(0.24, 1.02, -0.03, 0.28, 1.07, 0.03, 'noise', 0xf0c040),
  ],
  dish: [
    tube([0, 0, 0], [0, 0.55, 0], 0.04, 'metal', WH),
    cyl(0, 0, 0, 0.04, 0.12, 'metal', 0x80868e, { caps: 'top' }),
    tube([0, 0.7, -0.04], [0, 0.78, 0.06], 0.33, 'dish', WH, { r2: 0.3, seg: 10, caps: 'both' }),
    tube([0, 0.74, 0.04], [0, 0.88, 0.26], 0.012, 'metal', WH), box(-0.03, 0.85, 0.24, 0.03, 0.91, 0.3, 'dark'),
  ],
  bucket: [
    cyl(0, 0, 0, 0.35, 0.15, 'metal', 0x8aa0b8, { r2: 0.18, caps: false, seg: 9 }),
    cyl(0, 0, 0.29, 0.01, 0.17, 'water', WH, { seg: 9, glow: true }),
    tube([-0.18, 0.34, 0], [-0.08, 0.5, 0], 0.01, 'metal', WH), tube([-0.08, 0.5, 0], [0.08, 0.5, 0], 0.01, 'metal', WH), tube([0.08, 0.5, 0], [0.18, 0.34, 0], 0.01, 'metal', WH),
  ],
  fireworks: [
    box(-0.32, 0, -0.32, 0.32, 0.6, 0.32, 'fireworks', WH, { top: 'crateTop' }),
    box(-0.34, 0.6, -0.34, 0.34, 0.66, 0.34, 'gold'),
    ...[[-0.15, -0.12], [0.12, -0.1], [0.0, 0.14]].map(([x, z], i) => cyl(x, z, 0.66, 0.14 + i * 0.03, 0.05, 'knot', WH, { seg: 6, cap: 'dark' })),
    tube([0.0, 0.66, 0], [0.04, 0.85, 0.02], 0.012, 'rope', 0x5a4030),
  ],
};

// props Kai picks up (props.js), in their own local metres: base at y 0, held by props.js
export const PROP_LOOKS = {
  stool: [
    cyl(0, 0, 0.43, 0.06, 0.2, 'wood', 0xb07a48, { cap: 'woodV', seg: 9 }),
    ...[0, 1, 2].map((i) => { const a = (i / 3) * Math.PI * 2; return tube([Math.cos(a) * 0.17, 0, Math.sin(a) * 0.17], [Math.cos(a) * 0.1, 0.44, Math.sin(a) * 0.1], 0.025, 'woodDark', WH); }),
    cyl(0, 0, 0.18, 0.025, 0.14, 'woodDark', WH, { caps: false, seg: 9 }),
  ],
  pot: [
    cyl(0, 0, 0, 0.2, 0.13, 'clay', WH, { r2: 0.23, caps: false }), cyl(0, 0, 0.2, 0.18, 0.23, 'clay', WH, { r2: 0.12, caps: false }),
    cyl(0, 0, 0.38, 0.05, 0.12, 'clay', 0xc87850, { r2: 0.14, cap: 'dark' }),
  ],
  pole: [cyl(0, 0, 0, 1.7, 0.035, 'stalk', WH, { seg: 6, caps: 'both', cap: 'stalkEnd' }), cyl(0, 0, 0.42, 0.2, 0.042, 'rope', WH, { seg: 6, caps: false })],
  wok: [
    cyl(0, 0, 0.1, 0.14, 0.12, 'metal', 0x50545c, { r2: 0.25, cap: 'dark', seg: 10 }),
    cyl(0, 0, 0.24, 0.02, 0.25, 'chrome', 0x9098a0, { caps: false, seg: 10 }),
    tube([0, 0.22, 0.24], [0, 0.24, 0.52], 0.025, 'woodDark', WH, { caps: 'both' }),
  ],
  bottle: [
    cyl(0, 0, 0, 0.22, 0.06, 'bottle', WH, { seg: 7, caps: false }), cyl(0, 0, 0.22, 0.05, 0.06, 'bottle', 0x80c890, { r2: 0.025, seg: 7, caps: false }),
    cyl(0, 0, 0.27, 0.1, 0.022, 'bottle', 0x80c890, { seg: 6, cap: 'gold' }),
  ],
  chair: [
    box(-0.2, 0.43, -0.19, 0.2, 0.47, 0.19, 'metal', 0x9aa0a8), box(-0.2, 0.47, -0.2, 0.2, 0.86, -0.16, 'metal', 0x9aa0a8, { front: 'metal' }),
    tube([-0.18, 0, 0.18], [-0.18, 0.86, -0.18], 0.016, 'chrome', WH), tube([0.18, 0, 0.18], [0.18, 0.86, -0.18], 0.016, 'chrome', WH),
    tube([-0.18, 0, -0.18], [-0.18, 0.45, 0.16], 0.016, 'chrome', WH), tube([0.18, 0, -0.18], [0.18, 0.45, 0.16], 0.016, 'chrome', WH),
  ],
  tray: [cyl(0, 0, 0, 0.03, 0.24, 'woodDark', WH, { cap: 'plateTop', seg: 12 }), cyl(0, 0, 0.03, 0.015, 0.24, 'gold', WH, { caps: false, seg: 12 })],
  fish: [
    ball(0, 0.07, 0, 0.1, 'metal', 0xa8c4d8, { w: 7, h: 4, sx: 0.65, sy: 0.8, sz: 2.1 }),
    box(-0.005, 0.0, -0.32, 0.005, 0.15, -0.2, 'metal', 0x6a8498), box(-0.005, 0.12, -0.06, 0.005, 0.17, 0.08, 'metal', 0x6a8498),
    box(-0.05, 0.09, 0.15, 0.05, 0.11, 0.17, 'dark'),
  ],
  bat: [cyl(0, 0, 0, 0.9, 0.025, 'wood', 0xe0c088, { r2: 0.05, seg: 7, cap: 'woodV' }), cyl(0, 0, 0.05, 0.22, 0.028, 'rope', 0x3a2a20, { seg: 7, caps: false }), cyl(0, 0, 0, 0.03, 0.04, 'woodDark', WH, { seg: 7, caps: 'both' })],
};

// toys (toys.js): the body of each; the parts that move or flash stay toys.js's own meshes, laid over these
export const TOY_LOOKS = {
  vending: (w, h, d) => [
    box(-w / 2, 0, -d / 2, w / 2, h, d / 2, 'metal', 0xc02a24, { front: 'metal', top: 'metal' }),
    box(-w / 2 + 0.06, 0.08, d / 2, w / 2 - 0.06, 0.2, d / 2 + 0.02, 'dark'),
    box(w / 2 - 0.2, 0.5, d / 2, w / 2 - 0.08, 0.9, d / 2 + 0.03, 'phoneFront', 0xd8d8e0),
  ],
  arcade: (w, h, d) => [
    box(-w / 2, 0, -d / 2, w / 2, h * 0.55, d / 2, 'arcadeSide', WH, { front: 'arcadeSide', top: 'dark' }),
    box(-w / 2, h * 0.55, -d / 2, w / 2, h, d / 2 - 0.15, 'arcadeSide', WH, { top: 'dark' }),
    box(-w / 2 + 0.04, h * 0.52, d / 2 - 0.15, w / 2 - 0.04, h * 0.6, d / 2 + 0.05, 'dark', WH, { top: 'grid' }),
    ball(-0.1, h * 0.61, d / 2 - 0.04, 0.03, 'noise', 0xe02a20, { w: 5, h: 3 }), ball(0.08, h * 0.61, d / 2 - 0.04, 0.025, 'noise', 0x40c0f0, { w: 5, h: 3 }),
    box(-w / 2, h - 0.12, d / 2 - 0.15, w / 2, h, d / 2 - 0.1, 'awning', WH, { glow: true }),
  ],
  payphone: (w, h, d) => [
    box(-w / 2, 1.0, -d / 2, w / 2, 1.0 + h, d / 2, 'metal', 0xc8a020, { front: 'phoneFront' }),
    box(-w / 2 - 0.04, 1.0 + h, -d / 2 - 0.04, w / 2 + 0.04, 1.06 + h, d / 2 + 0.06, 'noise', 0x2a6a3a),
    tube([w / 2 - 0.05, 1.45, d / 2 + 0.03], [w / 2 - 0.05, 1.25, d / 2 + 0.04], 0.012, 'dark', WH),
  ],
  radio: () => [
    box(-0.3, 0, -0.25, 0.3, 0.55, 0.25, 'cabinet', WH, { top: 'woodDark', front: 'cabinet' }),
    tube([0.2, 0.83, 0], [0.32, 1.25, -0.05], 0.008, 'chrome', WH),
  ],
  trolley: () => [
    ...[[-0.25, -0.35], [0.25, -0.35], [-0.25, 0.35], [0.25, 0.35]].map(([x, z]) => tube([x, 0.47, z], [x * 0.9, 0.06, z * 0.95], 0.018, 'chrome', WH)),
    ...[[-0.23, -0.33], [0.23, -0.33], [-0.23, 0.33], [0.23, 0.33]].map(([x, z]) => tube([x - 0.02, 0.05, z], [x + 0.02, 0.05, z], 0.05, 'tire', WH, { seg: 7, caps: 'both', cap: 'dark' })),
  ],
  chimes: () => [],
  gong: () => [],
  cat: () => [],
};

// build step 29: the bouncy objects (builder.bouncer). Local metres; the long side along x (along 'z' turns them).
export const BOUNCER_LOOKS = {
  umbrellaPole: () => [cyl(0, 0, 0, 0.08, 0.22, 'metal', 0x6a6e76, { r2: 0.18 }), tube([0, 0.08, 0], [0, 2.4, 0], 0.035, 'chrome', 0xb8bcc4, { seg: 6 })],
  umbrellaTop: (tint) => [
    cyl(0, 0, 2.35, 0.06, 1.1, 'cloth', tint, { caps: false, seg: 10 }),
    cyl(0, 0, 2.41, 0.16, 1.1, 'cloth', tint, { r2: 0.08, seg: 10, cap: 'cloth' }),
    ball(0, 2.6, 0, 0.06, 'gold', 0xffffff, { w: 5, h: 3 }),
  ],
  mattress: (n, hx, hz, tint) => [
    ...Array.from({ length: n }, (_, i) => box(-hx + 0.02, 0.3 * i, -hz + 0.02, hx - 0.02, 0.3 * i + 0.28, hz - 0.02, 'ticking', i % 2 ? 0xe8f0ff : tint, { top: 'ticking' })),
    ...Array.from({ length: n }, (_, i) => box(-hx, 0.3 * i + 0.26, -hz, hx, 0.3 * i + 0.3, hz, 'noise', 0x5a6a8a, { skip: ['py'] })),
    box(-hx + 0.15, 0.3 * n, -hz + 0.12, -hx + 0.75, 0.3 * n + 0.1, hz - 0.12, 'cloth', 0xf0f0f4),
  ],
  car: (tint) => [
    box(-1.95, 0.28, -0.88, 1.95, 0.78, 0.88, 'carSide', tint, { top: 'noise', front: 'carSide', back: 'carSide', skip: [] }),
    box(1.95, 0.3, -0.85, 2.0, 0.74, 0.85, 'carFront', tint, { side: 'carFront' }),
    box(-2.0, 0.3, -0.85, -1.95, 0.74, 0.85, 'carBack', tint, { side: 'carBack' }),
    box(-1.0, 0.78, -0.78, 1.0, 1.36, 0.78, 'glass', 0x5a6a80, { top: 'noise', topTint: tint }),
    box(-1.05, 1.34, -0.8, 1.05, 1.4, 0.8, 'noise', tint),
    box(-1.02, 0.78, -0.79, -0.96, 1.34, 0.79, 'noise', tint), box(-0.03, 0.78, -0.79, 0.03, 1.34, 0.79, 'noise', tint), box(0.96, 0.78, -0.79, 1.02, 1.34, 0.79, 'noise', tint),
    box(2.0, 0.24, -0.88, 2.06, 0.38, 0.88, 'chrome', 0xc8ccd4), box(-2.06, 0.24, -0.88, -2.0, 0.38, 0.88, 'chrome', 0xc8ccd4),
    ...[[-1.3, -0.82], [1.3, -0.82], [-1.3, 0.82], [1.3, 0.82]].map(([x, z]) => tube([x, 0.28, z - 0.1 * Math.sign(z)], [x, 0.28, z + 0.06 * Math.sign(z)], 0.28, 'tire', 0xffffff, { seg: 9, caps: 'both', cap: 'wheel' })),
  ],
  dumpsterBody: (hx, hz) => [
    box(-hx, 0.12, -hz, hx, 1.0, hz, 'ribs', 0xffffff, { top: 'dark', skip: ['py'] }),
    box(-hx - 0.03, 0.85, -hz - 0.03, hx + 0.03, 0.95, hz + 0.03, 'metal', 0x2a4a34, { skip: ['py'] }),
    box(-hx - 0.08, 0.55, -0.35, -hx, 0.62, 0.35, 'metal', 0x50545c), box(hx, 0.55, -0.35, hx + 0.08, 0.62, 0.35, 'metal', 0x50545c),
    ...[[-hx + 0.15, -hz + 0.12], [hx - 0.15, -hz + 0.12], [-hx + 0.15, hz - 0.12], [hx - 0.15, hz - 0.12]].map(([x, z]) => tube([x - 0.04, 0.07, z], [x + 0.04, 0.07, z], 0.07, 'tire', 0xffffff, { seg: 7, caps: 'both', cap: 'dark' })),
  ],
  dumpsterLid: (hx, hz) => [box(-hx, 1.0, -hz, hx, 1.08, hz, 'ribs', 0x9ad8a8, { top: 'ribs' }), box(-0.3, 1.0, hz, 0.3, 1.06, hz + 0.05, 'metal', 0x50545c)],
  drum: (tint) => [
    cyl(0, 0, 0, 0.2, 0.44, 'drumSide', tint, { r2: 0.5, caps: false, seg: 12 }),
    cyl(0, 0, 0.2, 0.5, 0.5, 'drumSide', tint, { caps: false, seg: 12 }),
    cyl(0, 0, 0.7, 0.2, 0.5, 'drumSide', tint, { r2: 0.46, cap: 'drumTop', capTint: 0xffffff, seg: 12 }),
    ...[[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]].map(([x, z]) => tube([x * 0.9, 0, z * 0.9], [x, 0.22, z], 0.025, 'woodDark', 0xffffff)),
  ],
};

// build step 29, stage 4: pickups and the entrances' pieces (their own meshes; local metres)
export const PICKUP_LOOKS = {
  bun: [ball(0, 0.15, 0, 0.24, 'noise', 0xf6eedc, { sy: 0.62, w: 8, h: 5 }), cyl(0, 0, 0.2, 0.09, 0.19, 'noise', 0xf2e8d4, { r2: 0.07, cap: 'bunTop', seg: 8 }), ball(0, 0.3, 0, 0.035, 'noise', 0xe8402a, { w: 4, h: 3 })],
  cup: [cyl(0, 0, 0.02, 0.16, 0.09, 'porcelain', 0xffffff, { r2: 0.12, cap: 'tea', seg: 9 }), cyl(0, 0, 0, 0.02, 0.07, 'porcelain', 0xd8dce8, { seg: 9 })],
  door: [box(-0.55, -1.1, -0.04, 0.55, 1.1, 0.04, 'cabinet', 0xd8b090, { top: 'woodDark' }), box(0.36, -0.05, 0.04, 0.44, 0.05, 0.07, 'gold', 0xffffff)],
  lid: [box(-0.5, -0.04, -0.5, 0.5, 0.04, 0.5, 'crateTop', 0xffffff), box(-0.5, -0.04, -0.05, 0.5, 0.05, 0.05, 'woodDark', 0xffffff)],
  tableTop: [box(-0.6, -0.03, -0.4, 0.6, 0.03, 0.4, 'wood', 0xb07040, { top: 'tableCloth' })],
};
