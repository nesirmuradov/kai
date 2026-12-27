// HUD drawn at the game's own low resolution (it goes through the dither and the VCR pass too).
// Kept simple and our own: health bars, a seal counter, a hit counter, takes, pop-up words.
// Stage 5: our own 13x13 jade and gold seal, a film-reel TAKE badge, a one-line objective strip that
// tucks away under pop-ups and radio lines, the radio strip (portrait + typewriter), phase notches on
// Master Leung's bar, and the menus (menus.js) drawn on top.
import { drawText, textWidth } from './font.js';
import { shown, filmMode, T } from './strings.js';
import { drawBurst, drawPlate } from './comic.js';

function bar(ctx, x, y, w, h, frac, lagFrac) {
  ctx.fillStyle = '#000'; ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#e8e4d8'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
  ctx.fillStyle = '#3a0808'; ctx.fillRect(x, y, w, h);
  const lw = Math.round(w * Math.max(0, Math.min(1, lagFrac)));
  ctx.fillStyle = '#ff4030'; ctx.fillRect(x, y, lw, h);
  const fw = Math.round(w * Math.max(0, Math.min(1, frac)));
  // gold at the top fading to red at the bottom
  const rows = ['#fff2a0', '#ffd848', '#f0a828', '#e07a18', '#c84a14', '#9a2a10', '#7a1a0c', '#5a120a'];
  for (let i = 0; i < h; i++) {
    ctx.fillStyle = rows[Math.min(rows.length - 1, Math.floor((i / h) * rows.length))];
    ctx.fillRect(x, y + i, fw, 1);
  }
}

function dragonIcon(ctx, x, y) {
  // gold coin with a coiled dragon
  const px = (dx, dy, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, 1, 1); };
  ctx.fillStyle = '#000'; ctx.fillRect(x + 2, y - 1, 9, 15); ctx.fillRect(x - 1, y + 2, 15, 9); ctx.fillRect(x, y, 13, 13);
  ctx.fillStyle = '#a8761c'; ctx.fillRect(x + 2, y, 9, 13); ctx.fillRect(x, y + 2, 13, 9); ctx.fillRect(x + 1, y + 1, 11, 11);
  ctx.fillStyle = '#f0c040'; ctx.fillRect(x + 3, y + 1, 7, 11); ctx.fillRect(x + 1, y + 3, 11, 7); ctx.fillRect(x + 2, y + 2, 9, 9);
  const body = [[8, 3], [7, 3], [6, 4], [5, 5], [5, 6], [6, 7], [7, 7], [8, 8], [8, 9], [7, 10], [6, 10], [5, 10], [4, 9]];
  for (const [dx, dy] of body) px(dx, dy, '#8a5a10');
  px(9, 3, '#8a5a10'); px(9, 2, '#8a5a10'); px(10, 4, '#ff3a24'); px(4, 3, '#fff2a0'); px(3, 4, '#fff2a0');
}


// Stage 5: the stunt seal, an octagonal jade disc in a gold rim with a gold stamp mark (our own design)
const SEAL = [
  '....kkkkk....',
  '..kkGGGGgkk..',
  '.kGGgggggggk.',
  '.kGgjjjjjdgk.',
  'kGgjJJjjjjdgk',
  'kGgJjjyjjjdgk',
  'kggjjyYyjjdgk',
  'kggjjjyjjjdgk',
  'kggjjjjjjddgk',
  '.kgdjjjjdddk.',
  '.kggdddddggk.',
  '..kkgggggkk..',
  '....kkkkk....',
];
const SEAL_COL = { k: '#000000', G: '#fff2a0', g: '#d8a030', j: '#2fae78', J: '#8ef0c0', d: '#16704a', y: '#ffd848', Y: '#fffbe0' };
function sprite(ctx, rows, cols, x, y) {
  rows.forEach((r, dy) => { for (let dx = 0; dx < r.length; dx++) { const c = cols[r[dx]]; if (c) { ctx.fillStyle = c; ctx.fillRect(x + dx, y + dy, 1, 1); } } });
}
export function sealIcon(ctx, x, y) { sprite(ctx, SEAL, SEAL_COL, x, y); }
// plan 08: a small pixel heart (second wind ready)
function heart(ctx, x, y) {
  const rows = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, 9, 8);
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) if (r[i] === '#') { ctx.fillStyle = j === 1 && i === 1 ? '#ffb0b8' : '#e8303a'; ctx.fillRect(x + i, y + j, 1, 1); } });
}

// a 13x13 film reel: silver disc, dark hub, four window holes (our own design)
const REEL = [
  '....kkkkk....',
  '..kksssssk...',
  '.ksSSsssssk..',
  '.kSkkssskksk.',
  'ksSkkssskkssk',
  'kssssshssssk.',
  'ksssshkhsssk.',
  'kssssshssssk.',
  'ksskkssskkssk',
  '.kskkssskksk.',
  '.ksssssssssk.',
  '..kksssssk...',
  '....kkkkk....',
];
const REEL_COL = { k: '#000000', s: '#a8b0b8', S: '#e8eef0', h: '#3a3e44' };
// the TAKE badge: the reel with a strip of film running out to the right carrying the count
function takeBadge(ctx, xr, y, takes) {
  const label = `TAKE ${takes}`, tw = textWidth(label);
  const w = 13 + 4 + tw + 6, x = xr - w;
  // film strip
  const fx = x + 7, fw = w - 7;
  ctx.fillStyle = '#000'; ctx.fillRect(fx, y, fw, 13);
  ctx.fillStyle = '#2a2218'; ctx.fillRect(fx + 1, y + 1, fw - 2, 11);
  ctx.fillStyle = '#c8962a'; ctx.fillRect(fx + 1, y + 1, fw - 2, 1); ctx.fillRect(fx + 1, y + 11, fw - 2, 1);
  ctx.fillStyle = '#e8e0c8';
  for (let hx = fx + 8; hx < fx + fw - 2; hx += 4) { ctx.fillRect(hx, y + 2, 2, 1); ctx.fillRect(hx, y + 10, 2, 1); }
  sprite(ctx, REEL, REEL_COL, x, y);
  drawText(ctx, label, x + 17, y + 3, { color: '#e8e4d8', color2: '#b8b4a8' });
  return { x, w };
}

// radio portraits, 24x24, drawn in code: who is on the walkie-talkie
const SPEAKERS = { DIRECTOR: 'DIRECTOR', MEI: 'MEI', 'UNCLE WING': 'UNCLE WING', WING: 'UNCLE WING', KAI: 'KAI', LEUNG: 'LEUNG' };
export function portrait(ctx, x, y, who, t) {
  const R = (c, a, b, w, h) => { ctx.fillStyle = c; ctx.fillRect(x + a, y + b, w, h); };
  R('#000', -1, -1, 26, 26);
  const bg = { DIRECTOR: '#1e3a5a', MEI: '#1e3a4a', 'UNCLE WING': '#3a2a1a', KAI: '#2a1a3a', LEUNG: '#4a0e0e' }[who] || '#222';
  R(bg, 0, 0, 24, 24);
  R('rgba(255,255,255,0.06)', 0, 0, 24, 2); R('rgba(0,0,0,0.25)', 0, 21, 24, 3);
  const skin = '#e0b088', skinD = '#b88060';
  const mouth = Math.floor(t * 10) % 2 === 0;
  if (who === 'DIRECTOR') {
    R('#304050', 4, 18, 16, 6);                    // jacket
    R(skin, 7, 7, 10, 10); R(skinD, 7, 15, 10, 2);  // face
    R('#c03028', 5, 4, 14, 4); R('#c03028', 13, 7, 8, 2); // cap and its peak
    R('#ffffff', 9, 5, 4, 2);                       // cap badge
    R('#101010', 7, 9, 10, 3); R('#5a6a7a', 8, 10, 3, 1); R('#5a6a7a', 13, 10, 3, 1); // sunglasses
    R('#202020', 3, 9, 3, 6); R('#202020', 18, 9, 3, 6); R('#202020', 5, 7, 14, 1); // headset
    R('#202020', 16, 14, 4, 1);                     // mic arm
    R(mouth ? '#6a2018' : '#8a4030', 10, 14, 4, mouth ? 2 : 1);
  } else if (who === 'MEI') {
    // plan 01: Kai's friend on the walkie-talkie (the director, as the ending shows)
    R('#b02a24', 4, 18, 16, 6); R('#e8e4d8', 11, 18, 2, 3);  // red jacket, white collar
    R(skin, 7, 6, 10, 11); R(skinD, 7, 15, 10, 2);
    R('#141018', 5, 3, 14, 4); R('#141018', 5, 6, 3, 9); R('#141018', 16, 6, 3, 9); // black bob
    R('#141018', 8, 6, 8, 2);                           // fringe
    R('#101010', 9, 10, 2, 1); R('#101010', 13, 10, 2, 1);
    R('#303438', 18, 11, 4, 8); R('#303438', 20, 6, 1, 5); R('#ff3020', 19, 12, 1, 1); // walkie-talkie
    R(mouth ? '#6a2018' : '#a04838', 10, 14, 4, mouth ? 2 : 1);
  } else if (who === 'UNCLE WING') {
    R('#d8cfb0', 4, 18, 16, 6); R('#8a7a5a', 11, 18, 2, 6); // cream vest
    R(skin, 7, 6, 10, 11); R(skinD, 7, 15, 10, 2);
    R('#a8a49c', 6, 3, 12, 4); R('#a8a49c', 6, 6, 2, 4); R('#a8a49c', 16, 6, 2, 4); // silver hair
    R('#c02a20', 6, 5, 12, 2); R('#c02a20', 17, 6, 3, 2); // red bandana and its knot
    R('#101010', 9, 10, 2, 1); R('#101010', 13, 10, 2, 1); R('#8a8478', 8, 9, 3, 1); R('#8a8478', 13, 9, 3, 1);
    R('#a8a49c', 9, 14, 6, 1);                      // moustache
    R(mouth ? '#6a2018' : '#8a4030', 10, 15, 4, mouth ? 2 : 1);
  } else if (who === 'KAI') {
    R('#e8e4d8', 4, 18, 16, 6); R('#c83a20', 4, 18, 16, 1); // white tee, red trim
    R(skin, 7, 6, 10, 11); R(skinD, 7, 15, 10, 2);
    R('#141018', 6, 3, 12, 4); R('#141018', 6, 6, 2, 3); R('#141018', 15, 2, 3, 2); // black spiky hair
    R('#141018', 9, 1, 3, 2);
    R('#101010', 9, 10, 2, 2); R('#101010', 13, 10, 2, 2); R('#141018', 8, 9, 3, 1); R('#141018', 13, 9, 3, 1);
    R(mouth ? '#6a2018' : '#8a4030', 10, 14, 4, mouth ? 2 : 1);
  } else if (who === 'LEUNG') {
    R('#f0ece0', 3, 18, 18, 6); R('#c02a20', 3, 21, 18, 2); // white robe, red sash
    R(skin, 7, 6, 10, 11); R(skinD, 7, 15, 10, 2);
    R('#202020', 7, 3, 10, 3); R('#202020', 10, 1, 4, 2); // topknot
    R('#101010', 8, 9, 3, 1); R('#101010', 13, 9, 3, 1);  // stern brows
    R('#ff3020', 9, 10, 2, 1); R('#ff3020', 13, 10, 2, 1); // angry eyes
    R('#e8e4d8', 9, 15, 6, 4); R('#e8e4d8', 10, 19, 4, 2); // white beard
    R(mouth ? '#6a2018' : '#8a4030', 10, 15, 4, 1);
  }
}

// split text into lines no wider than maxW
function wrap(text, maxW) {
  const words = text.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? cur + ' ' + w : w;
    if (textWidth(next) <= maxW || !cur) cur = next;
    else { lines.push(cur); cur = w; }
  }
  if (cur) lines.push(cur);
  return lines;
}

export class Hud {
  constructor() {
    this.popups = [];
    this.toast = null;
    this.hint = 1;
    this.mode = 'title';
    this.comboShow = 0;
    this.lastCombo = 0;
    this.menus = null;        // stage 5: menus.js draws on top
    this.onRadio = null;      // called when a new radio line starts (the beep)
    this.radio = null;        // { text, who, body, t }
    this.objTuck = 0;         // 0 shown .. 1 tucked away
  }
  popup(text, color = '#ffd23f') {
    const same = this.popups.find((p) => p.text === text);   // (17 Dec, review 2: 'GET UP, KAI!' stacked three times)
    if (same) { same.t = 0; same.color = color; return; }
    this.popups.push({ text, color, t: 0 });
    if (this.popups.length > 3) this.popups.shift();
  }
  say(text) { this.toast = { text, t: 0 }; }
  banner(text, sec = 3) { this.bannerMsg = { text, t: sec, sec }; }   // plan 08: NEW MOVE
  // plan 25: the coin count shows for 2 s after it changes
  coinFlash(total) { this.coins = { n: total, t: 2 }; }

  draw(ctx, W0, H0, s, dt) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W0, H0);
    // the HUD is laid out for about 240 lines; scale it up when the picture is finer (HD mode)
    const k = Math.max(1, Math.round(H0 / 240));
    ctx.setTransform(k, 0, 0, k, 0, 0);
    const W = Math.floor(W0 / k), H = Math.floor(H0 / k);
    this.lastSize = { W, H };
    if (this.mode === 'title') {
      if (this.menus && this.menus.isOpen()) return this.menus.draw(ctx, W, H, s, dt);
      return this.drawTitle(ctx, W, H, s);
    }
    if (s.cut) return s.cut.draw(ctx, W, H);   // (18 Dec) a story scene has the whole picture
    if (s.ending) return s.ending.draw(ctx, W, H);   // plan 01: during the reveal only its card, lines, REC and credits
    if (s.camB && filmMode()) drawText(ctx, 'REPLAY CAM B', W - 12, 30, { align: 'right', color: '#ff5a3a' });   // plan 05
    // plan 11: the speech bubble over the speaker's head (kept off the corners, the objective line and the boss bar)
    if (s.useAt && !s.bubble && !(this.menus && this.menus.isOpen()) && !(s.impacts || []).length) {   // (18 Dec) a small E key over what he can talk to, use or pick up
      const x = Math.round(Math.max(8, Math.min(W - 16, s.useAt.nx * W - 5))), y = Math.round(Math.max(30, Math.min(H - 30, s.useAt.ny * H - 6)) + Math.sin(s.time * 5) * 1.2);
      ctx.fillStyle = '#140505'; ctx.fillRect(x - 1, y - 1, 13, 15); ctx.fillStyle = '#b08a30'; ctx.fillRect(x, y, 11, 13); ctx.fillStyle = '#ffe9a8'; ctx.fillRect(x, y, 11, 10);
      drawText(ctx, 'E', x + 5.5, y + 2, { align: 'center', color: '#3a1408', outline: '#ffe9a8' });
    }
    if (s.bubble && !(s.impacts || []).length) {   // (18 Dec: not under a knockdown word)
      const B = s.bubble, L = B.lines || [B.line], tw = Math.max(...L.map((l) => textWidth(l))), bw = tw + 10, bh = 7 + 9 * L.length - 1;
      const x = Math.round(Math.max(110 + bw / 2, Math.min(W - 110 - bw / 2, B.nx * W))), y = Math.round(Math.max(74, Math.min(H - 80, B.ny * H - bh - 6)));   // (17 Dec: below the objective line, not on it)
      ctx.fillStyle = '#000'; ctx.fillRect(x - bw / 2 - 1, y - 1, bw + 2, bh + 2);
      ctx.fillStyle = '#f8f4e8'; ctx.fillRect(x - bw / 2, y, bw, bh);
      const tx = Math.round(Math.max(x - bw / 2 + 4, Math.min(x + bw / 2 - 8, B.nx * W)));   // the tail points at the speaker
      ctx.fillStyle = '#000'; ctx.fillRect(tx - 1, y + bh, 6, 4); ctx.fillStyle = '#f8f4e8'; ctx.fillRect(tx, y + bh, 4, 3); ctx.fillRect(tx + 1, y + bh + 3, 2, 1);
      L.forEach((l, i) => drawText(ctx, l, x, y + 4 + i * 9, { align: 'center', color: '#1a1410', outline: '#f8f4e8' }));
    }
    // plan 04: the red edge when Kai is hit, and the comic words at the hit (never over the objective line or the boss bar)
    if (s.hurt > 0) { const a = Math.min(1, s.hurt / 0.2) * 0.5; ctx.fillStyle = `rgba(220,20,20,${a.toFixed(3)})`; ctx.fillRect(0, 0, W, 4); ctx.fillRect(0, H - 4, W, 4); ctx.fillRect(0, 0, 4, H); ctx.fillRect(W - 4, 0, 4, H); }
    // (18 Dec) the hits' spiky bursts, and the knockdown words on their stars (comic.js)
    for (const b of s.bursts || []) if (b.front) drawBurst(ctx, { ...b, x: b.nx * W, y: b.ny * H });
    for (const w of s.impacts || []) if (w.front) drawPlate(ctx, { ...w, x: w.nx * W, y: w.ny * H - 22 }, W, H);
    const menuOpen = !!(this.menus && this.menus.isOpen());
    const page = menuOpen && ['moves', 'tutorial'].includes(this.menus.screen);   // (18 Dec: the moves page has the whole screen)
    if (s.hudOn && !page) this.drawPlay(ctx, W, H, s, dt, menuOpen);
    if (menuOpen) this.menus.draw(ctx, W, H, s, dt);
    else if (s.clear && !this.menus) this.drawClear(ctx, W, H, s.clear);
    else if (s.paused && !this.menus) this.drawPause(ctx, W, H, s);
  }

  drawPlay(ctx, W, H, s, dt, menuOpen) {
    // plan 22: the tunnel goes dark (only the train's lamps); the HUD itself stays readable on top
    if (s.dark > 0) { ctx.fillStyle = `rgba(0,0,0,${(0.82 * s.dark).toFixed(3)})`; ctx.fillRect(0, 0, W, H); }
    // plan 22: a red light on the right edge while a signal gantry or sign is coming
    if (s.warn && Math.floor(performance.now() / 140) % 2 === 0) {
      const y = Math.round(H / 2 - 22);
      ctx.fillStyle = '#000'; ctx.fillRect(W - 14, y - 1, 13, 46);
      ctx.fillStyle = '#ff3020'; ctx.fillRect(W - 13, y, 11, 44);
      ctx.fillStyle = '#ffd0c0'; ctx.fillRect(W - 11, y + 2, 4, 6);
    }
    // ---- top left: Kai ----
    // plan 25: the bar grows with the bigger health bars (92 px for 100 health); the thermos's 20 sit after it in pale blue
    const hbw = Math.round(92 * (s.hpMax || 100) / 100);
    bar(ctx, 10, 10, hbw, 7, s.hp / s.hpMax, s.hpLag / s.hpMax);
    if (s.extra > 0) {
      const ew = Math.max(2, Math.round(92 * s.extra / 100));
      ctx.fillStyle = '#000'; ctx.fillRect(10 + hbw + 2, 8, ew + 4, 11);
      ctx.fillStyle = '#e8e4d8'; ctx.fillRect(10 + hbw + 3, 9, ew + 2, 9);
      ctx.fillStyle = '#9ad8ff'; ctx.fillRect(10 + hbw + 4, 10, ew, 7);
      ctx.fillStyle = '#d8f2ff'; ctx.fillRect(10 + hbw + 4, 10, ew, 2);
    }
    drawText(ctx, 'KAI', 10, 22, { color: '#ffb040', color2: '#e07018' });
    // seal counter: our own jade and gold seal
    // plan 08: in the areas it shows the seals saved so far against the next move's count (SEALS 4/5)
    const sealText = s.area ? (s.sealGoal ? `NEXT MOVE ${s.sealGoal[0]}/${s.sealGoal[1]}` :   /* (17 Dec, review 1: 'SEALS 0/2' read as the area's seals) */ `SEALS ${s.dragons}/${s.dragonsMax}`) : `${s.dragons}/${s.dragonsMax}`;
    if (!s.noSeals) {
      const sw = 13 + 6 + textWidth(sealText) + 8;
      ctx.fillStyle = 'rgba(10,10,14,0.75)'; ctx.fillRect(9, 34, sw, 19);
      ctx.fillStyle = '#c8962a'; ctx.fillRect(9, 34, sw, 1); ctx.fillRect(9, 52, sw, 1); ctx.fillRect(9, 34, 1, 19); ctx.fillRect(9 + sw - 1, 34, 1, 19);
      sealIcon(ctx, 13, 37);
      drawText(ctx, sealText, 32, 40, { color: '#ffffff', color2: '#d8d8d8' });
      if (s.wind) heart(ctx, 9 + sw + 4, 38);   // plan 08: second wind is ready
    }
    // plan 08: the NEW MOVE banner, 3 s, the game keeps going
    if (this.bannerMsg && this.bannerMsg.t > 0) {
      const B = this.bannerMsg; B.t -= dt;
      const tw = textWidth(B.text), bw = tw + 24, bx = Math.round(W / 2 - bw / 2), by = Math.max(58, Math.round(H * 0.2));
      ctx.globalAlpha = Math.min(1, B.t * 3, (B.sec - B.t) * 6);
      ctx.fillStyle = 'rgba(10,10,14,0.85)'; ctx.fillRect(bx, by, bw, 20);
      ctx.fillStyle = '#c8962a'; ctx.fillRect(bx, by, bw, 1); ctx.fillRect(bx, by + 19, bw, 1);
      drawText(ctx, B.text, W / 2, by + 6, { align: 'center', color: '#ffd23f', color2: '#e08a1a' });
      ctx.globalAlpha = 1;
    }
    // ---- coins (plan 25): under the seals, for 2 s after a change ----
    if (this.coins && this.coins.t > 0) {
      this.coins.t -= dt;
      const ct = String(this.coins.n), cw = 9 + 5 + textWidth(ct) + 8;
      ctx.globalAlpha = Math.min(1, this.coins.t * 3);
      ctx.fillStyle = 'rgba(10,10,14,0.75)'; ctx.fillRect(9, 56, cw, 14);
      ctx.fillStyle = '#c8962a'; ctx.fillRect(9, 56, cw, 1); ctx.fillRect(9, 69, cw, 1);
      ctx.fillStyle = '#000'; ctx.fillRect(13, 58, 9, 10);
      ctx.fillStyle = '#a8761c'; ctx.fillRect(14, 58, 7, 10); ctx.fillRect(13, 59, 9, 8);
      ctx.fillStyle = '#f0c040'; ctx.fillRect(14, 59, 7, 8);
      ctx.fillStyle = '#fff2a0'; ctx.fillRect(15, 60, 2, 3);
      ctx.fillStyle = '#a8761c'; ctx.fillRect(17, 62, 2, 2);
      drawText(ctx, ct, 27, 60, { color: '#ffe080', color2: '#e0a020' });
      ctx.globalAlpha = 1;
    }
    // ---- top right: enemy + hits ----
    if (s.enemy) {
      const ew = 70;
      bar(ctx, W - ew - 10, 10, ew, 6, s.enemy.hp / s.enemy.max, s.enemy.hp / s.enemy.max);
      drawText(ctx, s.enemy.name, W - 10, 21, { align: 'right', color: '#e8e4d8' });
    }
    if (s.combo >= 2) {
      if (s.combo !== this.lastCombo) this.comboShow = 0.25;
      this.comboShow = Math.max(0, this.comboShow - dt);
      const sc = this.comboShow > 0.12 ? 3 : 2;
      drawText(ctx, `${s.combo} HITS`, W - 10, s.enemy ? 34 : 14, { scale: sc, align: 'right', color: '#fff070', color2: '#f0c020' });
    }
    this.lastCombo = s.combo;

    // ---- radio strip (lines that start with a speaker: DIRECTOR, WING, KAI, LEUNG) ----
    const msg = s.msg && !s.clear ? shown(s.msg) : null;   // plan 01: DIRECTOR -> MEI with film mode off
    const m = msg && /^([A-Z ]+): (.+)$/.exec(msg);
    const who = m && SPEAKERS[m[1]];
    if (who) {
      if (!this.radio || this.radio.text !== msg) {
        this.radio = { text: msg, who, body: m[2], t: 0 };
        if (this.onRadio) this.onRadio(who);
      }
      this.radio.t += dt;
    } else this.radio = null;
    let radioTop = H;
    if (this.radio && !menuOpen) radioTop = this.drawRadio(ctx, W, H, this.radio);

    // ---- objective strip: one line, top centre; tucks away under pop-ups, notes and radio lines ----
    const busy = this.popups.length > 0 || !!this.toast || !!this.radio || menuOpen || !!s.clear || !!(this.bannerMsg && this.bannerMsg.t > 0);   // (17 Dec: banners too)
    this.objTuck = Math.max(0, Math.min(1, this.objTuck + (busy ? dt : -dt) / 0.18));
    if (s.objective && this.objTuck < 1) {
      const text = s.objective, tw = textWidth(text) + 18;
      const ox = Math.round(W / 2 - tw / 2), oy = 59 - Math.round(this.objTuck * 8);
      ctx.globalAlpha = 1 - this.objTuck;
      ctx.fillStyle = 'rgba(8,10,16,0.62)'; ctx.fillRect(ox, oy, tw, 12);
      ctx.fillStyle = '#c8962a'; ctx.fillRect(ox, oy + 11, tw, 1);
      ctx.fillStyle = '#ffd848'; ctx.fillRect(ox + 4, oy + 4, 3, 3);   // a small gold marker
      drawText(ctx, text, ox + 11, oy + 3, { color: '#ffd848', color2: '#e0a020' });
      ctx.globalAlpha = 1;
    }

    // ---- bottom right: the TAKE badge (moves up above the radio strip) ----
    // plan 01: the badge is a film clue, so it shows only in film mode (takes still count silently)
    if (!s.clear && filmMode()) takeBadge(ctx, W - 8, radioTop < H ? radioTop - 17 : H - 29, s.takes);

    // ---- goal arrow (step 0): at the screen edge while the goal is off screen ----
    if (s.goal && !menuOpen && !s.clear) this.drawGoalArrow(ctx, W, H, s.goal, radioTop);   // (17 Dec: kept above the radio strip)
    // ---- pop-up words ----
    let py = Math.max(this.bannerMsg && this.bannerMsg.t > 0 ? 86 : 76, Math.round(H * 0.32));   // (17 Dec: below a banner)
    for (let i = this.popups.length - 1; i >= 0; i--) {
      const p = this.popups[i];
      p.t += dt;
      if (p.t > 1.3) { this.popups.splice(i, 1); continue; }
      if (menuOpen) continue;
      const rise = Math.round(Math.min(p.t, 1) * 6);
      if (p.t < 1.15 || Math.floor(p.t * 20) % 2 === 0) drawText(ctx, p.text, W / 2, py - rise, { scale: 2, align: 'center', color: p.color, color2: '#e07018' });
      py += 18;
    }
    // ---- area hints without a speaker (PRESS J ..., area notes) ----
    if (msg && !who && !menuOpen) {
      const lines = wrap(msg, W - 26);
      lines.forEach((l, i) => {
        const mw = textWidth(l) + 10, y = H - 44 - (lines.length - 1 - i) * 12;
        ctx.fillStyle = 'rgba(8,10,16,0.72)'; ctx.fillRect(Math.round(W / 2 - mw / 2), y - 2, mw, 12);
        drawText(ctx, l, W / 2, y, { align: 'center', color: '#a8e0ff' });
      });
    }
    // ---- boss bar (Twin Suits, Iron Vest, Master Leung), bottom centre; Leung's has phase notches ----
    if (s.boss && !s.clear) {
      const bw = Math.min(180, W - 160), bx = Math.round(W / 2 - bw / 2), by = (radioTop < H ? radioTop : H - 14) - 10;   // (17 Dec: at the bottom, out of the fight)
      drawText(ctx, s.boss.name + (s.boss.phase ? `  ·  PHASE ${s.boss.phase}` : ''), W / 2, by - 11, { align: 'center', color: '#ffd848', color2: '#e0a020' });
      bar(ctx, bx, by, bw, 6, s.boss.hp / s.boss.max, s.boss.hp / s.boss.max);
      if (s.boss.phase > 0) {
        for (const f of [1 / 3, 2 / 3]) {
          const nx = bx + Math.round(bw * f);
          ctx.fillStyle = '#000'; ctx.fillRect(nx - 1, by - 3, 3, 12);
          ctx.fillStyle = '#e8e4d8'; ctx.fillRect(nx, by - 2, 1, 10);
        }
      }
    }
    // ---- notes (checkpoints, toggles): in the objective's row ----
    if (this.toast) {
      this.toast.t += dt;
      if (this.toast.t > 1.6) this.toast = null;
      else if (!menuOpen) {
        const tw = textWidth(this.toast.text) + 10;
        ctx.fillStyle = 'rgba(8,10,16,0.55)'; ctx.fillRect(Math.round(W / 2 - tw / 2), 58, tw, 12);
        drawText(ctx, this.toast.text, W / 2, 61, { align: 'center', color: '#a8e0ff' });
      }
    }
    // ---- control strip (fades after a while; hidden under menus) ----
    this.hint = Math.max(0, this.hint - dt / 14);
    if (this.hint > 0.02 && !menuOpen && !s.clear && !this.radio) {
      ctx.globalAlpha = Math.min(1, this.hint * 3);
      ctx.fillStyle = 'rgba(8,10,16,0.72)'; ctx.fillRect(0, H - 13, W, 13);
      const long = 'WASD MOVE  SPACE JUMP  J PUNCH  K KICK  SHIFT SLIDE  Q GUARD  E USE';
      drawText(ctx, textWidth(long) <= W - 8 ? long : 'WASD  SPACE JUMP  J PUNCH  K KICK  Q GUARD  E USE', W / 2, H - 10, { align: 'center', color: '#d8d4c8' });
      ctx.globalAlpha = 1;
    }
  }

  drawGoalArrow(ctx, W, H, a, radioTop = H) {
    const cx = W / 2, cy = H / 2;
    // aim from the centre; clamp to a box inside the HUD's edges
    const ang = Math.atan2(-a.ny * cy, a.nx * cx);
    const ex = cx - 22, ey = cy - 30;
    const c = Math.cos(ang), s = Math.sin(ang);
    const t = Math.min(ex / Math.max(1e-3, Math.abs(c)), ey / Math.max(1e-3, Math.abs(s)));
    const x = Math.round(cx + c * t), y = Math.min(Math.round(cy + s * t), radioTop - 24);
    const pulse = 1 + Math.sin(performance.now() / 160) * 0.12;
    const L = 9 * pulse, Wd = 6 * pulse;
    const pt = (u, v) => [x + c * u - s * v, y + s * u + c * v];
    const tri = [pt(L, 0), pt(-L * 0.5, Wd), pt(-L * 0.5, -Wd)];
    ctx.fillStyle = '#000';
    ctx.beginPath(); tri.forEach(([px, py], i) => (i ? ctx.lineTo(px + 1, py + 1) : ctx.moveTo(px + 1, py + 1))); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd848';
    ctx.beginPath(); tri.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py))); ctx.closePath(); ctx.fill();
    const label = `${Math.round(a.dist)}M`;
    const lx = Math.round(x - c * 16), ly = Math.round(y - s * 14) - 3;
    drawText(ctx, label, lx, ly, { align: 'center', color: '#ffd848', color2: '#e0a020' });
  }

  // the radio strip: a portrait, the speaker's name and the line typed out at 40 characters a second
  drawRadio(ctx, W, H, r) {
    const x = 6, w = W - 12, tx = x + 34, maxW = w - 34 - 8;
    if (!r.lines || r.maxW !== maxW) { r.lines = wrap(r.body, maxW); r.maxW = maxW; }
    const lines = r.lines;
    const h = 15 + lines.length * 10 + 3, y = H - 15 - h;
    ctx.fillStyle = 'rgba(6,8,14,0.86)'; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = '#3aa070'; ctx.fillRect(x, y, w, 1);
    ctx.fillStyle = '#1a4a36'; ctx.fillRect(x, y + h - 1, w, 1);
    const shown = Math.floor(r.t * 40);
    const talking = shown < r.body.length;
    portrait(ctx, x + 5, y + Math.round((h - 24) / 2), r.who, talking ? r.t : 0);
    // signal bars by the name
    drawText(ctx, r.who, tx, y + 4, { color: '#6ef0a4', color2: '#3aa070' });
    const nb = tx + textWidth(r.who) + 6;
    for (let i = 0; i < 3; i++) { ctx.fillStyle = (Math.floor(r.t * 6) + i) % 4 === 0 && talking ? '#2a4a3a' : '#6ef0a4'; ctx.fillRect(nb + i * 3, y + 9 - i * 2, 2, 2 + i * 2); }
    let left = shown;
    lines.forEach((l, i) => {
      if (left <= 0) return;
      drawText(ctx, l, tx, y + 15 + i * 10, { color: '#e8e4d8', reveal: left });
      left -= l.length + 1;
    });
    return y;
  }

  drawTitle(ctx, W, H, s) {
    const cx = W / 2;
    ctx.fillStyle = 'rgba(6,8,14,0.45)'; ctx.fillRect(0, 0, W, H);
    drawText(ctx, 'KAI', cx, Math.round(H * 0.2), { scale: 6, align: 'center', color: '#ffd848', color2: '#e0601a' });
    drawText(ctx, 'STUNT TEST', cx, Math.round(H * 0.2) + 52, { scale: 2, align: 'center', color: '#e8e4d8' });
    if (s.loading) drawText(ctx, s.loading, cx, Math.round(H * 0.72), { align: 'center', color: '#a8e0ff' });
    else if (Math.floor(s.time * 2.2) % 2 === 0) drawText(ctx, 'PRESS ENTER', cx, Math.round(H * 0.72), { scale: 2, align: 'center', color: '#fff070', color2: '#f0b020' });
    // (17 Dec, review 1: no developer lines on the loading screen; the clip count stays in game.mocapLine for the checks)
  }

  drawClear(ctx, W, H, c) {
    const m = Math.floor(c.time / 60), sec = Math.floor(c.time % 60);
    const lines = [
      [c.sub, '#a8b4c8'],
      ['', null],
      [`TIME ......... ${m}:${String(sec).padStart(2, '0')}`, '#e8e4d8'],
      [`SEALS ........ ${c.seals}/${c.total}`, '#ffd848'],
      [T(`KNOCKDOWNS ... ${c.takes - 1}`, `TAKES ........ ${c.takes}`), '#e8e4d8'],
      [`GRADE ........ ${c.grade}`, '#6ef0a4'],
      ...(c.wreck != null ? [[T(`WRECKAGE ..... ${c.wreck}%`, `PROPS SPENT .. ${c.wreck}%`), '#e8e4d8']] : []),
      ['', null],
      [c.reelLine || 'FILM REEL 1 IN THE CAN', '#d8d4c8'],
      ['R  PLAY AGAIN', '#8a96a8'],
    ];
    if (c.nextLine) lines.push([c.nextLine, '#fff070']);
    const bw = 230, bh = 40 + lines.length * 11;
    const x = Math.round(W / 2 - bw / 2), y = Math.round(H / 2 - bh / 2);
    ctx.fillStyle = 'rgba(8,10,16,0.9)'; ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = '#c8962a'; ctx.fillRect(x, y, bw, 1); ctx.fillRect(x, y + bh - 1, bw, 1);
    drawText(ctx, c.title, W / 2, y + 8, { scale: 2, align: 'center', color: '#ffd848', color2: '#e0601a' });
    lines.forEach(([l, col], i) => { if (l) drawText(ctx, l, W / 2, y + 32 + i * 11, { align: 'center', color: col }); });
  }

  drawPause(ctx, W, H, s) {
    const lines = [
      'PAUSED',
      '',
      `P  PS1 LOOK ........ ${s.look.hd ? 'OFF (HD)' : 'ON'}`,
      `V  VCR PASS ........ ${s.look.vcr ? 'ON' : 'OFF'}`,
      `1  DITHER .......... ${s.look.dither ? 'ON' : 'OFF'}`,
      `2  VERTEX WOBBLE ... ${s.look.wobble ? 'ON' : 'OFF'}`,
      `3  TEXTURE WARP .... ${s.look.affine > 0 ? 'ON' : 'OFF'}`,
      `4  15-BIT COLOUR ... ${s.look.bits < 8 ? 'ON' : 'OFF'}`,
      `H  HUD   M  SOUND ${s.muted ? 'OFF' : 'ON'}   R  RESTART`,
      '',
      ...String(s.mocapCount || '').split(', '),
    ];
    const bw = Math.max(250, ...lines.map((l) => l.length * 7 + 24)), bh = lines.length * 11 + 12;
    const x = Math.round(W / 2 - bw / 2), y = Math.round(H / 2 - bh / 2);
    ctx.fillStyle = 'rgba(8,10,16,0.88)'; ctx.fillRect(x, y, bw, bh);
    ctx.fillStyle = '#c8962a'; ctx.fillRect(x, y, bw, 1); ctx.fillRect(x, y + bh - 1, bw, 1);
    lines.forEach((l, i) => drawText(ctx, l, x + 10, y + 8 + i * 11, { color: i === 0 ? '#ffd848' : '#d8d4c8' }));
    void textWidth;
  }
}
