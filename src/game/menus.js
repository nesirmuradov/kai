// Stage 5 menus, all drawn on the 240-line HUD canvas with our pixel font (no HTML popups):
// title, area select, options, pause, controls, the area clear card ("CUT! PRINT IT!") and the
// final credits ("CUT! THAT'S A WRAP!"). Keyboard: W/S or Up/Down move, Enter/Space choose,
// A/D or Left/Right change a value, Esc goes back.
// Layout rule: everything fits a 320x240 (4:3) picture as well as 427x240 (16:9); panels are at
// most 304 px wide and text lines at most 40 characters.
import { filmMode, T, setFilmMode } from './strings.js';
import { drawText, textWidth, textLog } from './font.js';
import { AREAS, loadSave, saveSettings, campaignTotals, isUnlocked, continueTo, hasMove } from './save.js';
import { campaignGrade } from './missions.js';
import { MOVES, LESSONS, sealsFor } from './movelist.js';
import { STOCK, owned, maxed, priceOf, buy } from './shop.js';
import { COSTUMES, listed, owns, priceOf as clothesPrice, buyCostume, wear, currentId, styleFor, wardrobeTitle } from './costumes.js';

const GOLD = '#ffd848', GOLD2 = '#e0a020', DIM = '#8a96a8', TXT = '#d8d4c8', SEL = '#fff070', OFF = '#5a6272';

export function clock(sec) {
  if (sec == null || !Number.isFinite(sec)) return '--:--';
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

const CONTROLS = [   // (18 Dec, the user's keys)
  ['MOVE', 'WASD OR ARROWS'],
  ['JUMP', 'SPACE (HOLD)'],
  ['PUNCH', 'J OR LEFT CLICK'],
  ['KICK', 'K OR RIGHT CLICK'],
  ['SLIDE', 'SHIFT OR L'],
  ['GUARD / PARRY', 'Q'],
  ['TALK / USE / PICK UP', 'E'],
  ['THROW WHAT YOU HOLD', 'E'],
  ['PAUSE', 'ESC OR P'],
  ['HIDE HUD', 'H'],
  ['SOUND ON / OFF', 'M'],
];

export const CREDITS = [   // plan 01: credits roll after the reveal, so the word test lets these through
  ['KAI: MIDNIGHT STUNT', GOLD], ['', null],
  ['STARRING', DIM], ['KAI', TXT], ['', null],
  ['STUNT COORDINATOR', DIM], ['UNCLE WING', TXT], ['', null],
  ['THE VILLAIN', DIM], ['MASTER LEUNG', TXT], ['', null],
  ['ON THE MEGAPHONE', DIM], ['THE DIRECTOR', TXT], ['', null],
  ['MUSIC', DIM], ['MADE WITH ELEVENLABS', TXT], ['', null],
  ['3D ENGINE', DIM], ['THREE.JS', TXT], ['', null],
  ['MOTION CAPTURE', DIM], ['MIXAMO', TXT], ['', null],
  ['NO STUNT FOLK WERE HURT', DIM], ['THANKS FOR PLAYING!', GOLD], ['', null], ['', null],
];

// a dotted "LABEL ...... VALUE" line that is exactly `chars` long
function dots(label, value, chars) {
  const n = Math.max(2, chars - label.length - String(value).length - 2);
  return `${label} ${'.'.repeat(n)} ${value}`;
}

// ---------- the look of the game's shop fronts (18 Dec): red lacquer, gold trim, hanging signs and lanterns ----------
const LEVEL_NAMES = { 1: 'TEA MARKET', chase: 'THE CHASE', 2: 'GOLDEN DRAGON', train: 'NIGHT TRAIN', 3: 'NEON ROOFS' };
const px = (ctx, c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
// a page: dark wood in a double gold frame with cut corners
function panel(ctx, x, y, w, h, alpha = 0.93) {
  px(ctx, `rgba(18,7,8,${alpha})`, x, y, w, h);
  for (let i = 3; i < h - 3; i += 4) px(ctx, 'rgba(90,20,14,0.10)', x + 2, y + i, w - 4, 1);
  for (const [a, b, c, d, k] of [[0, 0, w, 1, 1], [0, h - 1, w, 1, 1], [0, 0, 1, h, 1], [w - 1, 0, 1, h, 1], [2, 2, w - 4, 1, 0], [2, h - 3, w - 4, 1, 0], [2, 2, 1, h - 4, 0], [w - 3, 2, 1, h - 4, 0]]) px(ctx, k ? '#c8962a' : '#5a2a14', x + a, y + b, c, d);
  for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + w - 1, y, -1, 1], [x, y + h - 1, 1, -1], [x + w - 1, y + h - 1, -1, -1]]) {   // the corners: a small key pattern
    const q = (a, b, c, d) => px(ctx, '#e8b840', Math.min(cx + sx * a, cx + sx * (a + c - 1)), Math.min(cy + sy * b, cy + sy * (b + d - 1)), c, d);
    q(0, 0, 9, 1); q(0, 0, 1, 9); q(2, 2, 6, 1); q(2, 2, 1, 6); q(4, 4, 3, 1); q(4, 4, 1, 3);
  }
}
// the red board a page's name hangs on
function nameBoard(ctx, x, y, w) { px(ctx, '#1a0806', x + 8, y + 5, w - 16, 20); px(ctx, '#7a1812', x + 9, y + 6, w - 18, 18); px(ctx, '#a82a1c', x + 9, y + 6, w - 18, 2); px(ctx, '#c8962a', x + 9, y + 6, w - 18, 1); px(ctx, '#c8962a', x + 9, y + 23, w - 18, 1); }
// the chosen row: a red strip, gold at its left end
function chosen(ctx, x, y, w, h) { px(ctx, '#6a1610', x, y, w, h); px(ctx, '#8e2418', x, y, w, 1); px(ctx, '#ffd848', x, y, 2, h); }
// a paper lantern that swings a little
function lantern(ctx, x, y, t) {
  const s = Math.round(Math.sin(t * 2.2) * 1.2);
  ctx.fillStyle = 'rgba(255,90,30,0.16)'; ctx.fillRect(x - 5 + s, y - 1, 19, 14); ctx.fillStyle = 'rgba(255,120,40,0.16)'; ctx.fillRect(x - 2 + s, y - 3, 13, 18);
  px(ctx, '#c8962a', x + 4, y - 3, 1, 3); px(ctx, '#2a0c06', x + 1 + s, y, 7, 1); px(ctx, '#e8b840', x + 2 + s, y, 5, 1);
  for (let i = 0; i < 8; i++) { const w = [5, 7, 9, 9, 9, 9, 7, 5][i]; px(ctx, i % 2 ? '#d8281a' : '#f04a2a', x + s + (9 - w) / 2, y + 1 + i, w, 1); }
  px(ctx, '#ffd070', x + 3 + s, y + 3, 3, 4); px(ctx, '#e8b840', x + 2 + s, y + 9, 5, 1); px(ctx, '#e8b840', x + 4 + s, y + 10, 1, 3);
}
// 9 x 9 marks for the signs
const ICONS = {
  go: ['.#.......', '.###.....', '.#####...', '.#######.', '.########', '.#######.', '.#####...', '.###.....', '.#.......'],
  fist: ['..######.', '.#.#.#.##', '.#.#.#.##', '.########', '#########', '#########', '.#######.', '..#####..', '..#####..'],
  scroll: ['#########', '#.......#', '.#.###.#.', '.#.....#.', '.#.###.#.', '.#.....#.', '.#.###.#.', '#.......#', '#########'],
  coin: ['..#####..', '.#######.', '###...###', '##.....##', '##.....##', '##.....##', '###...###', '.#######.', '..#####..'],
  gear: ['...###...', '.#.###.#.', '.#######.', '####.####', '###...###', '####.####', '.#######.', '.#.###.#.', '...###...'],
  map: ['##.###.##', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '#.#.#.#.#', '#.#...#.#', '##.###.##'],
  star: ['....#....', '....#....', '...###...', '#########', '.#######.', '..#####..', '..#####..', '.##...##.', '.#.....#.'],
};
function icon(ctx, name, x, y, c) { const I = ICONS[name]; if (!I) return; ctx.fillStyle = c; I.forEach((r, j) => { for (let i = 0; i < 9; i++) if (r[i] === '#') ctx.fillRect(x + i, y + j, 1, 1); }); }

// a strip of film: dark band with sprocket holes along its top and bottom edges
function filmStrip(ctx, x, y, w, h, t = 0) {
  // plan 01: before the ending (film mode off) a plain red banner: a film strip would give the twist away
  if (!filmMode()) { ctx.fillStyle = '#7a1410'; ctx.fillRect(x, y, w, h); ctx.fillStyle = '#c8962a'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1); return; }
  ctx.fillStyle = '#16120c'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#c8962a'; ctx.fillRect(x, y, w, 1); ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillStyle = '#e8e0c8';
  const off = Math.floor(t * 12) % 8;
  for (let hx = x + 2 - off; hx < x + w - 3; hx += 8) {
    if (hx < x + 1) continue;
    ctx.fillRect(hx, y + 2, 3, 2); ctx.fillRect(hx, y + h - 4, 3, 2);
  }
}

// plan 01: the clapperboard on the title screen once the game is finished
function clapper(ctx, x, y) {
  ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, 30, 24);
  ctx.fillStyle = '#1a1a1a'; ctx.fillRect(x, y + 7, 28, 15);
  ctx.fillStyle = '#e8e4d8'; ctx.fillRect(x + 2, y + 10, 24, 1); ctx.fillRect(x + 2, y + 14, 24, 1); ctx.fillRect(x + 2, y + 18, 24, 1);
  for (let i = 0; i < 4; i++) { ctx.fillStyle = i % 2 ? '#e8e4d8' : '#1a1a1a'; ctx.fillRect(x + i * 7, y + 1, 7, 5); }
  ctx.fillStyle = '#e8e4d8'; ctx.fillRect(x, y, 28, 1);
}

// (16 Dec) the area select's rows: the three areas, and the scenes between them in story order
const SELECT_ROWS = [
  { area: '1' },
  { scene: 'chase', name: 'THE CAR CHASE', tag: '>>', unlock: '2', sub: 'BETWEEN AREAS 1 AND 2' },
  { area: '2' },
  { scene: 'train', name: 'THE TRAIN', tag: '>>', unlock: '3', sub: 'BETWEEN AREAS 2 AND 3' },
  { area: '3' },
];

export class Menus {
  // act: { here, campaignPage, freePlay, unlockAll, startHere(), goArea(n), resume(), restartCheckpoint(),
  //        getLook(), setLook(key, on), setVolume(kind, v), sound(name) }
  constructor(game, act) {
    this.g = game;
    this.act = act;
    this.screen = null;
    this.stack = [];
    this.sel = 0;
    this.t = 0;
    this.clearData = null;
    this.stampT = 0;
    this.stamped = false;
    this.scrollT = 0;
  }

  get save() { return loadSave(); }
  isOpen() { return !!this.screen; }

  open(screen, push = false) {
    if (this.screen === 'wardrobe' && screen !== 'wardrobe') this.endPreview();   // plan 26
    if (push && this.screen) this.stack.push({ screen: this.screen, sel: this.sel });
    else if (!push) this.stack.length = 0;
    this.screen = screen;
    this.sel = 0;
    this.t = 0;
    if (screen === 'credits') this.scrollT = 0;
    // start on the first item that can be chosen
    const it = this.items();
    while (this.sel < it.length - 1 && it[this.sel].disabled) this.sel++;
  }
  // (16 Dec) back to the title menu (the page without &play)
  toTitle() { const q = new URLSearchParams(location.search); q.delete('play'); q.delete('ending'); q.set('area', '1'); location.search = q.toString(); }   // (the title stands over Area 1, as the dojo's TITLE does)
  close() { if (this.screen === 'wardrobe') this.endPreview(); this.screen = null; this.stack.length = 0; this.studio(null); }
  // (18 Dec) the live figure on the MOVES page and in the tutorial (studio.js); null: put away
  studio(id) { const S = this.g.studio; if (!S) return; if (id) S.show(id); else S.hide(); }
  openTutorial(onDone) { this.lesson = 0; this.row = 0; this.lessonDone = onDone; this.open('tutorial'); }
  nextLesson() {
    if (this.lesson < LESSONS.length - 1) { this.lesson++; this.row = 0; this.t = 0; return; }
    this.endTutorial();
  }
  endTutorial() { const f = this.lessonDone; this.lessonDone = null; this.close(); if (f) f(); }
  back() {
    const prev = this.stack.pop();
    if (prev && this.screen === 'wardrobe') this.endPreview();   // plan 26
    if (prev) { this.screen = prev.screen; this.sel = prev.sel; this.t = 0; this.act.sound('menuBack'); return true; }
    if (this.screen === 'tutorial') { this.endTutorial(); this.act.sound('menuBack'); return true; }
    if (this.screen === 'pause') { this.act.resume(); this.act.sound('menuBack'); return true; }
    return false;
  }

  // plan 26: wear an outfit, buy it at the stall (and wear it), or say why not
  wardrobePick(c) {
    const a = this.act;
    if (owns(c.id)) { wear(c.id); a.sound('menuOk'); this.shopMsg = { text: 'LOOKING GOOD!', t: 1.4 }; return; }
    if (clothesPrice(c.id) == null) { a.sound('menuNo'); this.shopMsg = { text: c.how || 'NOT YET', t: 1.6 }; return; }
    if (!this.wardrobeAtStall) { a.sound('menuNo'); this.shopMsg = { text: 'BUY IT IN THE SHOP', t: 1.6 }; return; }
    if (buyCostume(c.id)) { wear(c.id); a.sound('coin'); a.sound('menuOk'); this.shopMsg = { text: 'THANK YOU!', t: 1.4 }; return; }
    a.sound('menuNo'); this.shopMsg = { text: 'NOT ENOUGH COINS', t: 1.4 };
  }
  // the turning preview: the live Kai in the chosen row's outfit; back in what he wears on the way out
  previewOutfit(style) {
    const P = this.g.player; if (!P || !P.c || !P.c.setStyle) return;
    P.c.setStyle(style);
  }
  endPreview() {
    const P = this.g.player; if (!P || !P.c || !P.c.setStyle) return;
    P.c.setStyle(styleFor(currentId()));
    P.c.root.rotation.y = P.yaw;
    this.previewYaw = null;
    if (this.wardCam) { this.g.cam.override = null; this.wardCam = false; }   // (16 Dec) the game camera again
  }

  // plan 25: buy one at the stall: the coins go, it's saved, a coin sound; otherwise a no
  shopBuy(it) {
    if (buy(it.id)) { this.act.sound('coin'); this.act.sound('menuOk'); this.shopMsg = { text: 'THANK YOU!', t: 1.4 }; return true; }
    this.act.sound('menuNo');
    this.shopMsg = { text: maxed(it.id) ? 'SOLD OUT' : 'NOT ENOUGH COINS', t: 1.4 };
    return false;
  }

  openClear(c) {
    this.clearData = c;
    this.stampT = 0;
    this.stamped = false;
    this.open(c.credits || c.title === 'THE END' ? 'credits' : 'clear');
  }

  // ---------- items per screen ----------
  volumeItem(label, kind) {
    const key = kind === 'music' ? 'musicVol' : 'sfxVol';
    const v = this.save.settings[key];
    const adjust = (d) => {
      const nv = Math.round(Math.max(0, Math.min(1, v + d * 0.1)) * 10) / 10;
      if (nv === v) return false;
      saveSettings({ [key]: nv });
      this.act.setVolume(kind, nv);
      return true;
    };
    // Enter steps it up, and wraps from 10 back to 0
    return { label, value: v, bar: true, adjust, act: () => adjust(v >= 1 ? -10 : 1) };
  }
  lookItem(label, key) {
    const on = this.act.getLook()[key];
    return { label, value: on ? 'ON' : 'OFF', adjust: () => { this.act.setLook(key, !on); return true; }, act: () => this.act.setLook(key, !on) };
  }

  items() {
    const a = this.act, s = this.save, ready = this.g.ready;
    switch (this.screen) {
      case 'title': {
        if (!ready) return [];
        const list = [];
        // (18 Dec, the user: "First item should say New game, then Moves, then Shop, then Settings. Extras and Level select should
        // appear after the game ends. If some one comes back, it should have Continue")
        const go = continueTo(s);
        if (go) list.push({ label: 'CONTINUE', icon: 'go', value: LEVEL_NAMES[go], act: () => a.goArea(go) });
        list.push({ label: 'NEW GAME', icon: 'fist', act: () => (go && go !== '1' ? this.open('newgame', true) : a.goArea('1')) });
        list.push({ label: 'MOVES', icon: 'scroll', act: () => this.open('moves', true) });
        list.push({ label: 'SHOP', icon: 'coin', act: () => this.open('shop', true) });   // plan 25 (the clothes inside: plan 26)
        list.push({ label: 'SETTINGS', icon: 'gear', act: () => this.open('options', true) });
        if (s.finished) list.push({ label: 'LEVEL SELECT', icon: 'map', act: () => this.open('areas', true) }, { label: 'EXTRAS', icon: 'star', act: () => this.open('extras', true) });   // plans 01 and 28
        if (a.freePlay) list.push({ label: a.freePlay, act: () => a.startHere(), dim: true });
        return list;
      }
      case 'areas': {
        // (16 Dec, the user: "on area selection, car chase and train mission should be there") the three areas and,
        // in story order between them, the car chase (open with Area 2) and the train (open with Area 3)
        const list = SELECT_ROWS.map((r) => {
          if (r.scene) { const open = isUnlocked(s, r.unlock, a.unlockAll); return { scene: r, label: r.name, disabled: !open, act: () => a.goArea(r.scene) }; }
          const ar = AREAS.find((x) => x.n === r.area), open = isUnlocked(s, ar.n, a.unlockAll);
          return { area: ar, label: ar.name, disabled: !open, act: () => a.goArea(ar.n) };
        });
        list.push({ label: 'BACK', act: () => this.back() });
        return list;
      }
      case 'options': {
        const set = s.settings, flip = (key) => () => { saveSettings({ [key]: set[key] === false }); return true; };
        const sw = (label, key) => ({ label, value: set[key] === false ? 'OFF' : 'ON', adjust: flip(key), act: flip(key) });
        const impact = () => { saveSettings({ impact: { full: 'low', low: 'off', off: 'full' }[set.impact || 'full'] }); return true; };
        const film = () => { const sv = loadSave(); setFilmMode(!filmMode()); sv.filmMode = filmMode(); sv.filmPick = true; saveSettings({}); return true; };
        return [{ ...this.volumeItem('MUSIC', 'music'), head: 'SOUND' }, this.volumeItem('SOUND EFFECTS', 'sfx'),
          { ...this.lookItem('PS1 LOOK', 'ps1'), head: 'PICTURE' }, this.lookItem('VIDEO TAPE LOOK', 'vcr'),
          { label: 'HIT EFFECTS', value: (set.impact || 'full').toUpperCase(), adjust: impact, act: impact },   // plan 04
          { ...sw('SLOW MOTION', 'slowmo'), head: 'GAME' }, sw('CHATTER', 'banter'),   // plans 05, 11
          ...(s.finished ? [{ label: 'FILM MODE', value: filmMode() ? 'ON' : 'OFF', adjust: film, act: film }] : []),   // plan 01: after the ending
          { label: 'CONTROLS', act: () => this.open('controls', true) }, { label: 'BACK', act: () => this.back() }];
      }
      case 'pause': {
        // (18 Dec, the user: "too many selections on the escape menu. Settings should be on settings") six rows; every switch
        // and volume lives under SETTINGS, the levels under MAIN MENU
        // plan 15: SKIP during a daredevil spot already done
        const ss = this.g.spotSys, top = [];
        if (ss && ss.canSkip()) top.push({ label: 'SKIP', act: () => { ss.skip(); a.resume(); } });
        const D = this.g.area && this.g.area.isDojo ? this.g.area : null;   // plan 28: the dojo's own rows
        const movesRow = { label: 'MOVES', act: () => this.open('moves', true) }, settingsRow = { label: 'SETTINGS', act: () => this.open('options', true) };
        if (D) return [{ label: 'RESUME', act: () => a.resume() }, ...(D.mode === 'survival' && D.run && !D.run.ended ? [{ label: 'LEAVE RUN', act: () => D.endRun('LEFT') }] : []),
          { label: 'PRACTICE MENU', act: () => this.open('practice', true) }, { label: 'DOJO MENU', act: () => this.open('dojo', true) },
          movesRow, settingsRow, { label: 'MAIN MENU', act: () => this.toTitle() }];
        const spotRow = ss && ss.list.length ? [{ label: T('CHALLENGES', 'STUNTS'), value: `${ss.list.filter((x) => x.done).length}/${ss.list.length}`, act: () => this.open('spots', true) }] : [];
        return [...top,
          { label: 'RESUME', act: () => a.resume() },
          { label: 'RESTART CHECKPOINT', act: () => a.restartCheckpoint() },
          movesRow, ...spotRow, settingsRow,
          { label: 'MAIN MENU', act: () => this.open('leave', true) },
        ];
      }
      case 'newgame':   // (18 Dec) a game is under way: CONTINUE would start from Area 1 again
        return [{ label: 'GO BACK', act: () => this.back() }, { label: 'NEW GAME', act: () => a.goArea('1') }];
      case 'leave':   // (18 Dec) the area starts over next time, so ask first
        return [{ label: 'STAY', act: () => this.back() }, { label: 'LEAVE', act: () => this.toTitle() }];
      case 'extras':
        return [{ label: 'THE DOJO', act: () => a.goArea('dojo') }, ...(a.goEnding ? [{ label: 'WATCH THE ENDING', act: () => a.goEnding() }] : []), { label: 'CREDITS', act: () => this.open('credits', true) }, { label: 'BACK', act: () => this.back() }];
      case 'moves':   // plan 08, and (18 Dec) every move with Kai showing the chosen one; the seals teach the last ones
        return [...MOVES.map((m) => { const n = sealsFor(m.id), open = !n || hasMove(m.id); return { label: m.name, move: m, dim: !open, value: open ? '' : `${n} SEALS`, act: () => {} }; }), { label: 'BACK', act: () => this.back() }];
      case 'tutorial': {
        const last = this.lesson >= LESSONS.length - 1;
        return [{ label: last ? 'START' : 'NEXT', act: () => this.nextLesson() }];
      }
      case 'spots': {
        const ss = this.g.spotSys;
        return [...(ss ? ss.list : []).map((x) => ({ label: `${x.done ? '[X]' : '[ ]'}  ${x.title}`, act: () => {}, dim: !x.done })), { label: 'BACK', act: () => this.back() }];
      }
      case 'controls':
        return [{ label: 'BACK', act: () => this.back() }];
      case 'clear': {
        const c = this.clearData || {};
        const list = [];
        if (c.next) list.push({ label: c.next === 'train' ? 'NEXT  (THE TRAIN)' : c.next === 'chase' ? 'NEXT  (THE CHASE)' : `NEXT AREA  (AREA ${c.next})`, act: () => a.goArea(c.next) });
        list.push({ label: 'SHOP', act: () => this.open('shop', true) });   // plan 25: spend the coins between areas
        list.push({ label: 'PLAY IT AGAIN', act: () => a.goArea(a.here) });
        list.push(s.finished ? { label: 'LEVEL SELECT', act: () => this.open('areas', true) } : { label: 'MAIN MENU', act: () => this.toTitle() });
        return list;
      }
      case 'wardrobe': {
        // plan 26: every outfit (the stunt gear only after the ending): worn, owned, its price, or locked
        const worn = currentId(s);
        return [...COSTUMES.filter((c) => listed(c, s)).map((c) => {
          const have = owns(c.id, s), p = clothesPrice(c.id, s);
          const value = c.id === worn ? 'WORN' : have ? '' : p != null ? String(p) : 'LOCKED';
          return { label: c.name, costume: c, value, dim: !have && (p == null || !this.wardrobeAtStall || (s.coins || 0) < p), act: () => this.wardrobePick(c) };
        }), { label: 'BACK', act: () => this.back() }];
      }
      case 'dojo': {
        // plan 28: practice or survival, the best run so far
        const D = this.g.area, best = s.dojoBest || {};
        return [
          { label: 'PRACTICE', act: () => this.open('practice', true) },
          { label: 'SURVIVAL', act: () => { a.resume(); D.startSurvival(); } },
          { label: `BEST  ${best.waves ? `${best.waves} WAVES, COMBO ${best.combo || 0}` : 'NONE YET'}`, act: () => {}, dim: true },
          { label: 'TITLE', act: () => { location.search = 'area=1'; } },
        ];
      }
      case 'practice': {
        // plan 28: the dummy's mode (A/D or Enter), then every move: pick one to practise it
        const D = this.g.area, modes = ['STAND', 'BLOCK', 'SWING', 'BOTTLES'], cur = D.dummyMode || 'STAND';
        const step = (d) => { D.setDummyMode(modes[(modes.indexOf(cur) + d + modes.length) % modes.length]); return true; };
        return [{ label: 'DUMMY', value: cur, adjust: step, act: () => step(1) },
          ...D.movesList().map((m) => ({ label: m.name, value: m.open ? m.keys : `${m.seals} SEALS`, dim: !m.open, locked: !m.open, act: () => { if (!m.open) { a.sound('menuNo'); return; } a.resume(); D.startPractice(m); } })),
          { label: 'BACK', act: () => this.back() }];
      }
      case 'dojoResult': {
        const D = this.g.area;
        return [{ label: 'AGAIN', act: () => { a.resume(); D.startSurvival(); } }, { label: 'PRACTICE', act: () => this.open('practice', true) }, { label: 'TITLE', act: () => { location.search = 'area=1'; } }];
      }
      case 'shop': {
        // plan 25: every item with its price (grey when the coins don't reach), OWNED when it's sold out
        const rows = STOCK.map((it) => {
          const p = priceOf(it.id, s), n = owned(it.id, s), multi = it.prices.length > 1;
          const label = multi ? `${it.name}  ${n}/${it.prices.length}` : it.name;
          return { label, stock: it, value: p == null ? 'OWNED' : String(p), dim: p == null || (s.coins || 0) < p, act: () => this.shopBuy(it) };
        });
        return [...rows, { label: wardrobeTitle(), act: () => { this.wardrobeAtStall = true; this.open('wardrobe', true); } }, { label: 'LEAVE', act: () => this.back() }];   // plan 26: the clothes
      }
      case 'credits':   // (16 Dec, the user: "after the game ends, we should be able to click to main menu") a click picks the first
        return [{ label: 'MAIN MENU', act: () => this.toTitle() }, { label: 'LEVEL SELECT', act: () => this.open('areas', true) }];
      default: return [];
    }
  }

  // ---------- keys ----------
  // returns true when the menu took the key (it always does while open, so play never sees it)
  key(code) {
    if (!this.screen) return false;
    const it = this.items();
    const move = (d) => {
      if (!it.length) return;
      let i = this.sel;
      for (let n = 0; n < it.length; n++) { i = (i + d + it.length) % it.length; if (!it[i].disabled) break; }
      if (i !== this.sel) { this.sel = i; this.act.sound('menuMove'); }
    };
    switch (code) {
      case 'KeyW': case 'ArrowUp': move(-1); break;
      case 'KeyS': case 'ArrowDown': move(1); break;
      case 'KeyA': case 'ArrowLeft': case 'KeyD': case 'ArrowRight': {
        const cur = it[this.sel];
        const d = code === 'KeyA' || code === 'ArrowLeft' ? -1 : 1;
        if (cur && cur.adjust) { if (cur.adjust(d)) this.act.sound('menuMove'); else this.act.sound('menuNo'); }
        break;
      }
      case 'KeyJ': case 'KeyE':
        if (this.screen !== 'shop' && this.screen !== 'wardrobe') break;
        if (this.screen === 'wardrobe') { const cur = it[this.sel]; if (cur) cur.act(); break; }
        // falls through: J and E buy, as Enter does
      case 'Enter': case 'Space': case 'Click': {
        if (this.screen === 'wardrobe') { const cur = it[this.sel]; if (cur) cur.act(); break; }
        if (this.screen === 'shop') { const cur = it[this.sel]; if (cur && cur.stock) this.shopBuy(cur.stock); else if (cur) { this.act.sound('menuOk'); cur.act(); } break; }
        // the clear card's stamp lands first: Enter skips its animation, then chooses
        if (this.screen === 'clear' && !this.stamped) { this.stampT = 1; break; }
        const cur = it[this.sel];
        if (!cur) break;
        if (cur.disabled) { this.act.sound('menuNo'); break; }
        this.act.sound('menuOk');
        cur.act();
        break;
      }
      case 'Escape': case 'Backspace': this.back(); break;
      case 'KeyP': if (this.screen === 'pause') this.act.resume(); break;
      default: break;
    }
    return true;
  }

  // ---------- drawing ----------
  draw(ctx, W, H, s, dt) {
    if (!this.screen) return;
    this.t += dt;
    if (this.screen !== 'moves' && this.screen !== 'tutorial') this.studio(null);
    const fn = { title: this.drawTitle, areas: this.drawAreas, options: this.drawList, pause: this.drawList, leave: this.drawList, newgame: this.drawList, extras: this.drawList, spots: this.drawList, moves: this.drawMoves, tutorial: this.drawTutorial, controls: this.drawControls, clear: this.drawClear, credits: this.drawCredits, shop: this.drawShop, dojo: this.drawList, practice: this.drawList, dojoResult: this.drawDojoResult, wardrobe: this.drawWardrobe }[this.screen];
    const prev = textLog.tag;
    textLog.tag = 'menu';
    if (fn) fn.call(this, ctx, W, H, s, dt);
    textLog.tag = prev;
  }

  // one menu line: centred, the chosen one gold with a blinking marker on each side
  itemLine(ctx, it, i, cx, y) {
    const on = i === this.sel;
    const col = it.disabled ? OFF : on ? SEL : it.dim ? DIM : TXT;
    drawText(ctx, it.label, cx, y, { align: 'center', color: col, color2: on ? '#f0b020' : null });
    if (on && Math.floor(this.t * 3) % 2 === 0) {
      const hw = Math.ceil(textWidth(it.label) / 2);
      drawText(ctx, '>', cx - hw - 10, y, { color: SEL });
      drawText(ctx, '<', cx + hw + 5, y, { color: SEL });
    }
  }

  footer(ctx, W, H, text) {
    ctx.fillStyle = 'rgba(8,10,16,0.72)'; ctx.fillRect(0, H - 13, W, 13);
    drawText(ctx, text, W / 2, H - 10, { align: 'center', color: DIM });
  }

  drawTitle(ctx, W, H, s) {
    // (18 Dec) the street behind stays in sight on the right (title.js); the left side falls into the dark, for the signs
    for (let i = 0; i < 12; i++) { ctx.fillStyle = `rgba(10,4,6,${(0.80 * (1 - i / 12)).toFixed(3)})`; ctx.fillRect(Math.round(i * W * 0.052), 0, Math.ceil(W * 0.052) + 1, H); }
    const x = 22, w = 158, it = this.items(), film = filmMode();
    drawText(ctx, 'KAI', x, 14, { scale: 6, color: GOLD, color2: '#e0601a' });
    if (this.save.finished) clapper(ctx, x + 118, 24);
    px(ctx, '#1a0806', 0, 62, x + w + 14, 21); px(ctx, '#8e1c14', 0, 63, x + w + 13, 19); px(ctx, '#b83020', 0, 63, x + w + 13, 2); px(ctx, '#e8b840', 0, 63, x + w + 13, 1); px(ctx, '#e8b840', 0, 81, x + w + 13, 1);
    if (film) filmStrip(ctx, 0, 63, x + w + 13, 19, this.t);
    drawText(ctx, 'MIDNIGHT STUNT', x, 66, { scale: 2, color: '#fff2d8', color2: '#e8c890' });
    if (!this.g.ready || !it.length) { drawText(ctx, s.loading || 'LOADING', x, 104, { color: '#ffd848' }); return; }
    const gap = it.length > 7 ? 16 : 18, h = 14, y0 = 92;
    // the two chains the signs hang on
    for (const cx of [x + 10, x + w - 12]) for (let y = 83; y < y0 + (it.length - 1) * gap; y += 3) { px(ctx, '#c8962a', cx, y, 1, 2); px(ctx, '#5a3a10', cx + 1, y + 1, 1, 1); }
    it.forEach((item, i) => {
      const on = i === this.sel, y = y0 + i * gap, sx = x + (on ? 6 : 0);
      px(ctx, '#140505', sx - 1, y - 1, w + 2, h + 3);
      px(ctx, on ? '#b4281a' : '#5e1610', sx, y, w, h); px(ctx, on ? '#d8442c' : '#7a2418', sx, y, w, 2); px(ctx, on ? '#8a1a10' : '#460e0a', sx, y + h - 2, w, 2);
      for (const yy of [y, y + h - 1]) px(ctx, on ? '#ffd848' : '#a87a24', sx, yy, w, 1); for (const xx of [sx, sx + w - 1]) px(ctx, on ? '#ffd848' : '#a87a24', xx, y, 1, h);
      for (const [a, b] of [[2, 2], [w - 4, 2], [2, h - 4], [w - 4, h - 4]]) px(ctx, on ? '#fff0a0' : '#c8962a', sx + a, y + b, 2, 2);
      icon(ctx, item.icon, sx + 8, y + 3, on ? '#fff2b8' : '#d8a848');
      drawText(ctx, item.label, sx + 24, y + 4, { color: on ? '#fff6c8' : item.dim ? '#b09070' : '#f0d090', color2: on ? '#ffd848' : null });
      if (item.value && on) { const vw = textWidth(item.value) + 12; px(ctx, '#140505', sx + w + 3, y, vw + 2, h); px(ctx, '#2a120c', sx + w + 4, y + 1, vw, h - 2); drawText(ctx, item.value, sx + w + 10, y + 4, { color: '#ffd848' }); }
      if (on) lantern(ctx, x - 13, y + 1, this.t);
    });
    this.footer(ctx, W, H, 'W/S CHOOSE   ENTER OK');
  }

  // a list menu in a panel (pause and options), values on the right
  drawList(ctx, W, H) {
    const it = this.items();
    // (18 Dec) a row may start a group: its heading stands above it
    const rowY = []; let ry = 34;
    for (const q of it) { if (q.head) ry += 13; rowY.push(ry); ry += 13; }
    const note = { newgame: 'YOU START AGAIN IN THE TEA MARKET. YOUR COINS, CLOTHES AND SEALS STAY.', leave: 'THIS LEVEL STARTS OVER WHEN YOU COME BACK.' }[this.screen], words = note ? this.wrapText(note, 33) : [];
    const pw = Math.min(W - 16, 264), ph = ry + 8 + (words.length ? words.length * 10 + 4 : 0);
    const x = Math.round(W / 2 - pw / 2), y = Math.max(4, Math.round((H - 13) / 2 - ph / 2));
    if (['pause', 'spots', 'leave', 'newgame'].includes(this.screen)) { ctx.fillStyle = 'rgba(6,8,14,0.35)'; ctx.fillRect(0, 0, W, H); }
    else { ctx.fillStyle = 'rgba(6,8,14,0.5)'; ctx.fillRect(0, 0, W, H); }
    panel(ctx, x, y, pw, ph);
    nameBoard(ctx, x, y, pw);
    drawText(ctx, this.screen === 'newgame' ? 'NEW GAME?' : this.screen === 'dojo' ? 'THE DOJO' : this.screen === 'practice' ? 'PRACTICE' : this.screen === 'pause' ? 'PAUSED' : this.screen === 'spots' ? T('CHALLENGES', 'STUNTS') : this.screen === 'leave' ? 'LEAVE THE AREA?' : this.screen === 'extras' ? 'EXTRAS' : 'SETTINGS', W / 2, y + 8, { scale: 2, align: 'center', color: GOLD, color2: '#e0601a' });
    it.forEach((item, i) => {
      if (i === 0) words.forEach((l, k) => drawText(ctx, l, x + 14, y + ry + 4 + k * 10, { color: DIM }));
      const yy = y + rowY[i], on = i === this.sel;
      if (item.head) { drawText(ctx, item.head, x + 14, yy - 13, { color: GOLD2 }); ctx.fillStyle = 'rgba(200,150,42,0.45)'; ctx.fillRect(x + 20 + textWidth(item.head), yy - 10, pw - 32 - textWidth(item.head), 1); }
      if (on) { chosen(ctx, x + 4, yy - 3, pw - 8, 13); }
      const col = on ? SEL : TXT;
      drawText(ctx, item.label, x + 14, yy, { color: col, color2: on ? '#f0b020' : null });
      if (on && Math.floor(this.t * 3) % 2 === 0) drawText(ctx, '>', x + 6, yy, { color: SEL });
      if (item.bar) {
        // ten blocks and the step number
        const bx = x + pw - 82;
        for (let k = 0; k < 10; k++) {
          ctx.fillStyle = k < Math.round(item.value * 10) ? (on ? '#ffd848' : '#c8a040') : '#2a2e38';
          ctx.fillRect(bx + k * 6, yy, 5, 7);
        }
        drawText(ctx, String(Math.round(item.value * 10)), x + pw - 10, yy, { align: 'right', color: col });
      } else if (item.value != null) {
        drawText(ctx, item.value, x + pw - 10, yy, { align: 'right', color: item.value === 'OFF' || item.locked ? DIM : '#6ef0a4' });
      }
    });
    this.footer(ctx, W, H, this.screen === 'pause' ? 'W/S  A/D CHANGE  ENTER OK  ESC RESUME' : 'W/S  A/D CHANGE  ENTER OK  ESC BACK');
  }

  // ---------- (18 Dec) the MOVES page and the tutorial: Kai shows the move on the left, the words are on the right ----------
  panelRight(W) { const pw = Math.round(W * 0.54); return { x: W - pw - 6, pw }; }
  // the key caps under him, each lit as he uses it
  caps(ctx, m, cx, y) {
    const S = this.g.studio, lit = S && S.on ? S.lit : -1, w = m.keys.map((k) => textWidth(k) + 10), tot = w.reduce((a, b) => a + b + 4, -4);
    let x = Math.round(cx - tot / 2);
    m.keys.forEach((k, i) => {
      const on = i === lit, dy = on ? 1 : 0;
      ctx.fillStyle = '#000'; ctx.fillRect(x - 1, y - 1, w[i] + 2, 17);
      ctx.fillStyle = on ? '#a06a10' : '#6a6e78'; ctx.fillRect(x, y, w[i], 15);
      ctx.fillStyle = on ? '#ffd848' : '#e8e4d8'; ctx.fillRect(x, y + dy, w[i], 12);
      drawText(ctx, k, x + w[i] / 2 + 1, y + 3 + dy, { align: 'center', color: '#1a1410', outline: on ? '#ffd848' : '#e8e4d8' });
      x += w[i] + 4;
    });
  }
  wrapText(text, chars) { const out = ['']; for (const w of String(text).split(' ')) { const l = out[out.length - 1]; if (l && l.length + 1 + w.length > chars) out.push(w); else out[out.length - 1] = l ? `${l} ${w}` : w; } return out; }
  drawMoves(ctx, W, H) {
    const it = this.items(), { x, pw } = this.panelRight(W), cur = it[this.sel].move || this.lastMove || MOVES[0], rows = 11;
    this.lastMove = cur; this.studio(cur.id);
    const y = 6, ph = H - 25, lx = (x - 2) / 2;
    panel(ctx, x, y, pw, ph, 0.94);
    nameBoard(ctx, x, y, pw);
    drawText(ctx, 'MOVES', x + pw / 2, y + 8, { scale: 2, align: 'center', color: GOLD, color2: '#e0601a' });
    this.top = Math.max(0, Math.min(it.length - rows, Math.max(this.sel - rows + 2, Math.min(this.top || 0, this.sel - 1))));
    for (let k = 0; k < rows; k++) {
      const i = this.top + k, item = it[i]; if (!item) break;
      const yy = y + 30 + k * 12, on = i === this.sel;
      if (on) { chosen(ctx, x + 4, yy - 3, pw - 8, 12); }
      drawText(ctx, item.label, x + 14, yy, { color: on ? SEL : item.dim ? OFF : TXT, color2: on ? '#f0b020' : null });
      if (on && Math.floor(this.t * 3) % 2 === 0) drawText(ctx, '>', x + 6, yy, { color: SEL });
      if (item.value) drawText(ctx, item.value, x + pw - 10, yy, { align: 'right', color: DIM });
    }
    // where the list stands
    const bh = rows * 12 - 2; ctx.fillStyle = '#2a2e38'; ctx.fillRect(x + pw - 5, y + 28, 2, bh); ctx.fillStyle = '#c8962a'; ctx.fillRect(x + pw - 5, y + 28 + Math.round(bh * this.top / it.length), 2, Math.round(bh * rows / it.length));
    ctx.fillStyle = '#5a4214'; ctx.fillRect(x + 8, y + 163, pw - 16, 1);
    const n = sealsFor(cur.id), open = !n || hasMove(cur.id);
    const lines = this.wrapText(open ? cur.how : `${cur.how} FIND ${n} SEALS TO LEARN IT.`, Math.floor((pw - 22) / 7));
    lines.slice(0, 4).forEach((l, i) => drawText(ctx, l, x + 12, y + 168 + i * 10, { color: open ? TXT : DIM }));
    drawText(ctx, cur.name, lx, 14, { align: 'center', color: GOLD, color2: '#e0601a' });
    this.caps(ctx, cur, lx, H - 36);
    this.footer(ctx, W, H, 'W/S CHOOSE   ESC BACK');
  }
  drawTutorial(ctx, W, H, s, dt) {
    const L = LESSONS[this.lesson], S = this.g.studio, { x, pw } = this.panelRight(W), lx = (x - 2) / 2, ms = L.moves.map((id) => MOVES.find((m) => m.id === id));
    // each move is shown once through, then the next one
    if (S && S.on && S.id === ms[this.row]?.id && S.loops >= 1) this.row = (this.row + 1) % ms.length;
    const cur = ms[this.row] || ms[0]; this.studio(cur.id);
    const y = 6, ph = H - 25;
    panel(ctx, x, y, pw, ph, 0.94);
    drawText(ctx, 'HOW TO PLAY', x + pw / 2, y + 7, { align: 'center', color: DIM });
    drawText(ctx, L.title, x + pw / 2, y + 20, { align: 'center', color: GOLD, color2: '#e0601a' });
    let yy = y + 38; const chars = Math.floor((pw - 26) / 7);
    ms.forEach((m, i) => {
      const on = i === this.row, lines = this.wrapText(m.how, chars), h = 12 + lines.length * 10 + 4;
      if (on) { chosen(ctx, x + 4, yy - 4, pw - 8, h); ctx.fillStyle = '#ffd848'; ctx.fillRect(x + 4, yy - 4, 2, h); }
      drawText(ctx, m.name, x + 12, yy, { color: on ? SEL : TXT, color2: on ? '#f0b020' : null });
      lines.forEach((l, k) => drawText(ctx, l, x + 12, yy + 11 + k * 10, { color: DIM }));
      yy += h + 3;
    });
    if (L.note) this.wrapText(L.note, chars).forEach((l, k) => drawText(ctx, l, x + 12, yy + 4 + k * 10, { color: '#6ef0a4' }));
    LESSONS.forEach((q, i) => { ctx.fillStyle = i === this.lesson ? '#ffd848' : '#4a4e58'; ctx.fillRect(x + pw / 2 - LESSONS.length * 5 + i * 10, y + ph - 26, 6, 3); });
    this.itemLine(ctx, this.items()[0], 0, x + pw / 2, y + ph - 16);
    drawText(ctx, cur.name, lx, 14, { align: 'center', color: GOLD, color2: '#e0601a' });
    this.caps(ctx, cur, lx, H - 36);
    this.footer(ctx, W, H, 'SPACE NEXT   ESC SKIP');
  }

  // plan 26: the wardrobe: the list on the right, Kai turning in the middle in the outfit chosen
  drawWardrobe(ctx, W, H, s, dt) {
    const it = this.items(), cur = it[this.sel], P = this.g.player;
    if (cur && cur.costume) this.previewOutfit(cur.costume.style);
    if (P && P.c) {
      this.previewYaw = (this.previewYaw ?? P.yaw) + dt * 1.6; P.c.root.rotation.y = this.previewYaw;
      // (16 Dec, the user: "while selecting outfit from aunties shop, we should be able to see the clothes") a close shot
      // of Kai from the front, on the left of the screen (the list is on the right); the game camera comes back on the way out
      const b = P.b;
      this.g.cam.override = { pos: [b.x + 0.95, b.y + 1.35, b.z + 3.3], look: [b.x + 0.95, b.y + 0.95, b.z], fov: 42 };
      this.wardCam = true;
    }
    ctx.fillStyle = 'rgba(6,8,14,0.25)'; ctx.fillRect(0, 0, W, H);
    const pw = Math.min(236, Math.round(W * 0.54)), ph = 40 + it.length * 13 + 22, x = W - pw - 6, y = Math.max(4, Math.round((H - 13) / 2 - ph / 2));
    panel(ctx, x, y, pw, ph);
    drawText(ctx, wardrobeTitle(), x + pw / 2, y + 7, { align: 'center', color: GOLD, color2: '#e0601a' });
    drawText(ctx, String(this.save.coins || 0), x + pw / 2, y + 20, { align: 'center', color: '#ffe680' });
    it.forEach((item, i) => {
      const yy = y + 36 + i * 13, on = i === this.sel;
      if (on) { chosen(ctx, x + 4, yy - 3, pw - 8, 13); }
      drawText(ctx, item.label, x + 12, yy, { color: on ? SEL : item.dim ? OFF : TXT, color2: on ? '#f0b020' : null });
      if (item.value) drawText(ctx, item.value, x + pw - 8, yy, { align: 'right', color: item.value === 'WORN' ? '#6ef0a4' : item.dim ? OFF : '#ffe680' });
    });
    if (this.shopMsg && this.shopMsg.t > 0) this.shopMsg.t -= dt;
    const note = this.shopMsg && this.shopMsg.t > 0 ? this.shopMsg.text : cur && cur.costume && cur.value === 'LOCKED' ? cur.costume.how : '';
    if (note) drawText(ctx, note, x + pw / 2, y + ph - 14, { align: 'center', color: '#ffb040' });
    this.footer(ctx, W, H, this.wardrobeAtStall ? 'W/S CHOOSE   ENTER WEAR OR BUY   ESC BACK' : 'W/S CHOOSE   ENTER WEAR   ESC BACK');
  }

  // plan 28: the end of a survival run
  drawDojoResult(ctx, W, H) {
    const r = this.dojoResult || {}, it = this.items();
    ctx.fillStyle = 'rgba(6,8,14,0.6)'; ctx.fillRect(0, 0, W, H);
    const pw = Math.min(W - 16, 240), ph = 118 + it.length * 13, x = Math.round(W / 2 - pw / 2), y = Math.max(4, Math.round((H - 13) / 2 - ph / 2));
    panel(ctx, x, y, pw, ph);
    drawText(ctx, r.why === 'LEFT' ? 'RUN OVER' : 'KNOCKED OUT', W / 2, y + 8, { scale: 2, align: 'center', color: GOLD, color2: '#e0601a' });
    const rows = [['WAVES CLEARED', String(r.waves || 0)], ['BEST COMBO', String(r.combo || 0)], ['COINS', `+${r.coins || 0}`], ['BEST RUN', `${(r.best && r.best.waves) || 0} WAVES`]];
    rows.forEach(([k, v], i) => { drawText(ctx, k, x + 14, y + 36 + i * 13, { color: DIM }); drawText(ctx, v, x + pw - 14, y + 36 + i * 13, { align: 'right', color: TXT }); });
    if (r.newBest && Math.floor(this.t * 3) % 2 === 0) drawText(ctx, 'NEW BEST!', W / 2, y + 92, { align: 'center', color: '#6ef0a4' });
    it.forEach((item, i) => this.itemLine(ctx, item, i, W / 2, y + 108 + i * 13));
    this.footer(ctx, W, H, 'W/S CHOOSE   ENTER OK');
  }

  // plan 25: Auntie Lan's stall: her behind the counter on the left, the stock on the right
  drawShop(ctx, W, H, s, dt) {
    const sv = this.save, it = this.items(), film = filmMode();
    ctx.fillStyle = '#0c0a12'; ctx.fillRect(0, 0, W, H);
    // the night street behind: a dark wall and two hanging lanterns
    ctx.fillStyle = '#1a1420'; ctx.fillRect(0, 0, W, H - 13);
    for (let i = 0; i < 2; i++) {
      const lx = 22 + i * 96, sw = Math.round(Math.sin(this.t * 1.4 + i) * 1.5);
      ctx.fillStyle = '#3a2a18'; ctx.fillRect(lx + 7, 0, 1, 14);
      ctx.fillStyle = '#c8301c'; ctx.fillRect(lx + sw, 14, 16, 12);
      ctx.fillStyle = '#ff6a3a'; ctx.fillRect(lx + 2 + sw, 16, 12, 8);
      ctx.fillStyle = '#ffd848'; ctx.fillRect(lx + 5 + sw, 18, 6, 4);
    }
    const sx = 8, sw = 136, cy = Math.round(H * 0.62);
    // inside the stall: a warm-lit back wall with a shelf of jars (her dark hair reads against it)
    ctx.fillStyle = '#5a3420'; ctx.fillRect(sx + 4, 53, sw - 8, cy - 63);
    ctx.fillStyle = '#7a4a2a'; ctx.fillRect(sx + 4, 70, sw - 8, 2);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#c8a040', '#a8d0c0', '#d86a4a'][i % 3]; ctx.fillRect(sx + 12 + i * 20, 62, 8, 8); }
    // the sign board above the awning
    ctx.fillStyle = '#efe2c4'; ctx.fillRect(sx + sw / 2 - 40, 20, 80, 13); ctx.fillStyle = '#5a3a1c'; ctx.fillRect(sx + sw / 2 - 40, 32, 80, 2);
    // the awning: red and cream stripes with a scalloped edge
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#efe2c4' : '#c8301c'; ctx.fillRect(sx + i * 16, 34, 16, 16); }
    for (let i = 0; i < 9; i++) { ctx.fillStyle = i % 2 ? '#efe2c4' : '#c8301c'; ctx.fillRect(sx + i * 16 + 2, 50, 12, 3); }
    ctx.fillStyle = '#5a3a1c'; ctx.fillRect(sx + 2, 53, 3, cy - 53); ctx.fillRect(sx + sw - 5, 53, 3, cy - 53);
    drawText(ctx, film ? 'CRAFT' : "LAN'S", sx + sw / 2, 23, { align: 'center', color: '#a0200e' });
    // Auntie Lan: hair in a bun, a round face, a green apron over a red top
    const lx = sx + 44, ly = cy - 62, bob = Math.round(Math.sin(this.t * 2) * 1);
    ctx.fillStyle = '#1c1418'; ctx.fillRect(lx + 10, ly - 6 + bob, 12, 7); ctx.fillRect(lx + 6, ly + bob, 20, 8);
    ctx.fillStyle = '#e8b890'; ctx.fillRect(lx + 7, ly + 6 + bob, 18, 16);
    ctx.fillStyle = '#1c1418'; ctx.fillRect(lx + 10, ly + 12 + bob, 3, 2); ctx.fillRect(lx + 19, ly + 12 + bob, 3, 2);
    ctx.fillStyle = '#b05a4a'; ctx.fillRect(lx + 13, ly + 18 + bob, 6, 2);
    ctx.fillStyle = '#c03a2a'; ctx.fillRect(lx + 2, ly + 22 + bob, 28, 30);
    ctx.fillStyle = '#3a8a5a'; ctx.fillRect(lx + 8, ly + 26 + bob, 16, 26);
    ctx.fillStyle = '#e8b890'; ctx.fillRect(lx - 2, ly + 40 + bob, 6, 6); ctx.fillRect(lx + 28, ly + 40 + bob, 6, 6);
    if (film) {   // the twist is out: a crew lanyard and its pass
      ctx.fillStyle = '#2a5ad8'; ctx.fillRect(lx + 9, ly + 22 + bob, 2, 12); ctx.fillRect(lx + 21, ly + 22 + bob, 2, 12); ctx.fillRect(lx + 11, ly + 33 + bob, 10, 2);
      ctx.fillStyle = '#f4f4f0'; ctx.fillRect(lx + 12, ly + 35 + bob, 8, 10); ctx.fillStyle = '#2a5ad8'; ctx.fillRect(lx + 12, ly + 35 + bob, 8, 3);
    }
    // the counter, a steaming pot and a jar of sweets
    ctx.fillStyle = '#6a3a1a'; ctx.fillRect(sx, cy - 10, sw, 10); ctx.fillStyle = '#8a5428'; ctx.fillRect(sx, cy - 10, sw, 2);
    ctx.fillStyle = '#4a2a14'; ctx.fillRect(sx + 4, cy, sw - 8, 28);
    ctx.fillStyle = '#9aa0a8'; ctx.fillRect(sx + 92, cy - 22, 22, 12); ctx.fillStyle = '#c8ccd4'; ctx.fillRect(sx + 92, cy - 22, 22, 2);
    for (let i = 0; i < 3; i++) { const k = (this.t * 0.8 + i / 3) % 1; ctx.fillStyle = `rgba(230,230,240,${0.5 * (1 - k)})`; ctx.fillRect(sx + 96 + i * 6 + Math.round(Math.sin(k * 6 + i) * 2), cy - 26 - k * 16, 3, 3); }
    ctx.fillStyle = 'rgba(180,220,255,0.5)'; ctx.fillRect(sx + 10, cy - 24, 14, 14);
    for (let i = 0; i < 6; i++) { ctx.fillStyle = ['#ff5a5a', '#ffd848', '#6ef0a4'][i % 3]; ctx.fillRect(sx + 12 + (i % 3) * 4, cy - 20 + Math.floor(i / 3) * 4, 3, 3); }
    // the stock
    const px = sx + sw + 10, pw = Math.min(W - px - 8, 250), ph = 46 + it.length * 13 + 22;
    const py = Math.max(4, Math.round((H - 13) / 2 - ph / 2));
    panel(ctx, px, py, pw, ph);
    nameBoard(ctx, px, py + 1, pw); drawText(ctx, "AUNTIE LAN'S SHOP", px + pw / 2, py + 8, { align: 'center', color: GOLD, color2: '#e0601a' });
    // the coins she can see
    const ct = String(sv.coins || 0);
    ctx.fillStyle = '#f0c040'; ctx.fillRect(px + pw / 2 - (textWidth(ct) + 12) / 2, py + 23, 7, 7);
    ctx.fillStyle = '#a8761c'; ctx.fillRect(px + pw / 2 - (textWidth(ct) + 12) / 2 + 2, py + 25, 3, 3);
    drawText(ctx, ct, px + pw / 2 - (textWidth(ct) + 12) / 2 + 12, py + 23, { color: '#ffe680' });
    it.forEach((item, i) => {
      const yy = py + 40 + i * 13, on = i === this.sel;
      if (on) chosen(ctx, px + 4, yy - 3, pw - 8, 13);
      const col = on ? SEL : item.dim ? OFF : TXT;
      drawText(ctx, item.label, px + 14, yy, { color: col, color2: on ? '#f0b020' : null });
      if (on && Math.floor(this.t * 3) % 2 === 0) drawText(ctx, '>', px + 6, yy, { color: SEL });
      if (item.value != null) drawText(ctx, item.value, px + pw - 10, yy, { align: 'right', color: item.value === 'OWNED' ? '#6ef0a4' : item.dim ? OFF : '#ffe680' });
    });
    // what the chosen one does, or her answer to the last buy
    if (this.shopMsg && this.shopMsg.t > 0) this.shopMsg.t -= dt;
    const cur = it[this.sel], msg = this.shopMsg && this.shopMsg.t > 0 ? this.shopMsg.text : cur && cur.stock ? cur.stock.note : '';
    if (msg) drawText(ctx, msg, px + pw / 2, py + ph - 14, { align: 'center', color: this.shopMsg && this.shopMsg.t > 0 ? '#ffb040' : DIM });
    this.footer(ctx, W, H, 'W/S CHOOSE   ENTER BUY   ESC LEAVE');
  }

  drawControls(ctx, W, H) {
    const pw = Math.min(W - 16, 264), ph = 34 + CONTROLS.length * 11 + 26;
    const x = Math.round(W / 2 - pw / 2), y = Math.max(4, Math.round((H - 13) / 2 - ph / 2));
    ctx.fillStyle = 'rgba(6,8,14,0.5)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, x, y, pw, ph);
    nameBoard(ctx, x, y, pw);
    drawText(ctx, 'CONTROLS', W / 2, y + 8, { scale: 2, align: 'center', color: GOLD, color2: '#e0601a' });
    CONTROLS.forEach(([k, v], i) => {
      const yy = y + 32 + i * 11;
      drawText(ctx, k, x + 12, yy, { color: DIM });
      drawText(ctx, v, x + pw - 12, yy, { align: 'right', color: TXT });
    });
    this.itemLine(ctx, this.items()[0], 0, W / 2, y + ph - 16);
    this.footer(ctx, W, H, 'ENTER OR ESC BACK');
  }

  drawAreas(ctx, W, H) {
    const s = this.save, it = this.items();
    const pw = Math.min(W - 16, 288), rowH = SELECT_ROWS.length > 3 ? 24 : 27;   // (16 Dec: five rows)
    const ph = 30 + SELECT_ROWS.length * rowH + 14 + 14;
    const x = Math.round(W / 2 - pw / 2), y = Math.max(4, Math.round((H - 13) / 2 - ph / 2));
    ctx.fillStyle = 'rgba(6,8,14,0.55)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, x, y, pw, ph, 0.92);
    nameBoard(ctx, x, y, pw);
    drawText(ctx, 'LEVEL SELECT', W / 2, y + 8, { scale: 2, align: 'center', color: GOLD, color2: '#e0601a' });
    SELECT_ROWS.forEach((row, i) => {
      const item = it[i], on = this.sel === i, yy0 = y + 28 + i * rowH;
      if (row.scene) {   // (16 Dec) the chase or the train
        if (on) { if (item.disabled) { ctx.fillStyle = 'rgba(120,130,150,0.12)'; ctx.fillRect(x + 4, yy0 - 3, pw - 8, rowH - 3); } else chosen(ctx, x + 4, yy0 - 3, pw - 8, rowH - 3); }
        drawText(ctx, row.tag, x + 10, yy0, { color: item.disabled ? OFF : '#6ec8f0' });
        drawText(ctx, row.name, x + 30, yy0, { color: item.disabled ? OFF : on ? SEL : TXT, color2: on && !item.disabled ? '#f0b020' : null });
        drawText(ctx, item.disabled ? `LOCKED  ·  CLEAR AREA ${Number(row.unlock) - 1} FIRST` : row.sub, x + 30, yy0 + 10, { color: item.disabled ? OFF : DIM });
        if (on && Math.floor(this.t * 3) % 2 === 0) drawText(ctx, '>', x + 2, yy0, { color: item.disabled ? OFF : SEL });
        return;
      }
      const ar = AREAS.find((a2) => a2.n === row.area);
      const d = s.districts[ar.id];
      const yy = yy0;
      if (on) { if (item.disabled) { ctx.fillStyle = 'rgba(120,130,150,0.12)'; ctx.fillRect(x + 4, yy - 3, pw - 8, rowH - 3); } else chosen(ctx, x + 4, yy - 3, pw - 8, rowH - 3); }
      const col = item.disabled ? OFF : on ? SEL : TXT;
      drawText(ctx, `0${ar.n}`, x + 10, yy, { color: item.disabled ? OFF : GOLD });
      drawText(ctx, ar.name, x + 30, yy, { color: col, color2: on && !item.disabled ? '#f0b020' : null });
      let line2;
      if (item.disabled) line2 = `LOCKED  ·  CLEAR AREA ${Number(ar.n) - 1} FIRST`;
      else line2 = `GRADE ${d.bestGrade || '-'}   SEALS ${(d.seals || []).length}/8   BEST ${clock(d.bestTime)}`;
      drawText(ctx, line2, x + 30, yy + 10, { color: item.disabled ? OFF : d.cleared ? '#6ef0a4' : DIM });
      if (on && Math.floor(this.t * 3) % 2 === 0) drawText(ctx, '>', x + 2, yy, { color: item.disabled ? OFF : SEL });
    });
    const by = y + 28 + SELECT_ROWS.length * rowH;
    this.itemLine(ctx, it[SELECT_ROWS.length], SELECT_ROWS.length, W / 2, by);
    const tot = AREAS.reduce((n, ar) => n + (s.districts[ar.id].seals || []).length, 0);
    drawText(ctx, `TOTAL SEALS ${tot}/24`, W / 2, by + 14, { align: 'center', color: GOLD, color2: GOLD2 });
    this.footer(ctx, W, H, 'W/S CHOOSE   ENTER PLAY   ESC BACK');
  }

  // the area clear card: CUT! PRINT IT! on a film strip, the numbers, and a stamped grade
  drawClear(ctx, W, H, s, dt) {
    const c = this.clearData || {};
    const it = this.items();
    const pw = Math.min(W - 16, 280), ph = 168 + Math.max(0, it.length - 3) * 12;   // (17 Dec: room for every row)
    const x = Math.round(W / 2 - pw / 2), y = Math.max(2, Math.round((H - 13) / 2 - ph / 2));
    ctx.fillStyle = 'rgba(6,8,14,0.5)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, x, y, pw, ph, 0.93);
    filmStrip(ctx, x + 1, y + 1, pw - 2, 26, this.t);
    drawText(ctx, 'CUT! PRINT IT!', W / 2, y + 7, { scale: 2, align: 'center', color: GOLD, color2: '#e0601a' });
    drawText(ctx, c.title || 'AREA CLEAR', W / 2, y + 32, { align: 'center', color: '#6ef0a4' });
    drawText(ctx, c.sub || '', W / 2, y + 43, { align: 'center', color: DIM });
    // numbers on the left
    const rows = [['TIME', clock(c.time)], [T('KNOCKDOWNS', 'TAKES'), String(filmMode() ? (c.takes ?? 1) : Math.max(0, (c.takes ?? 1) - 1))], ...((c.total ?? 8) > 0 ? [['SEALS', `${c.seals ?? 0}/${c.total ?? 8}`]] : []), ['BEST COMBO', `${c.combo ?? 0} HITS`]];
    // plan 03: the wreckage meter (props budget in film mode)
    if (c.wreck != null) rows.push([T('WRECKAGE', 'PROPS SPENT'), `${c.wreck}%`]);
    const rowGap = rows.length > 4 ? 10 : 12;
    rows.forEach(([k, v], i) => drawText(ctx, dots(k, v, 24), x + 12, y + 60 + i * rowGap, { color: i === 2 ? GOLD : TXT }));
    // the grade stamp on the right: it drops in, then lands with a thump
    const gx = x + pw - 56, gy = y + 56, gw = 46, gh = 50;
    this.stampT = Math.min(1, this.stampT + dt / 0.55);
    const k = this.stampT < 0.5 ? 0 : (this.stampT - 0.5) / 0.5;
    if (this.stampT >= 0.5) {
      if (!this.stamped && k >= 1) { this.stamped = true; this.act.sound('stamp'); }
      const sc = k >= 1 ? 5 : Math.round(9 - 4 * k);
      ctx.fillStyle = '#c03018'; ctx.fillRect(gx, gy, gw, gh);
      ctx.fillStyle = '#1a0806'; ctx.fillRect(gx + 2, gy + 2, gw - 4, gh - 4);
      drawText(ctx, 'GRADE', gx + gw / 2, gy + 5, { align: 'center', color: '#ff8a6a' });
      if (k >= 1) drawText(ctx, c.grade || 'C', gx + gw / 2, gy + 15, { scale: sc, align: 'center', color: '#ff5a3a', color2: '#c02010' });
      else if (sc <= 7) drawText(ctx, c.grade || 'C', gx + gw / 2, gy + 15 - (sc - 5) * 3, { scale: sc, align: 'center', color: '#ff5a3a', color2: '#c02010' });
    }
    drawText(ctx, c.reelLine || 'FILM REEL IN THE CAN', W / 2, y + 112, { align: 'center', color: TXT });
    it.forEach((item, i) => this.itemLine(ctx, item, i, W / 2, y + 128 + i * 12));
    this.footer(ctx, W, H, 'W/S CHOOSE   ENTER OK');
  }

  // the final credits after Area 3: totals, overall grade and a short scrolling roll
  drawCredits(ctx, W, H, s, dt) {
    const sv = this.save, tot = campaignTotals(sv);
    const grade = campaignGrade({ timeSec: tot.time, takes: tot.takes, seals: tot.seals });
    const pw = Math.min(W - 12, 300), ph = 214;
    const x = Math.round(W / 2 - pw / 2), y = Math.max(2, Math.round((H - 13) / 2 - ph / 2));
    ctx.fillStyle = 'rgba(6,8,14,0.6)'; ctx.fillRect(0, 0, W, H);
    panel(ctx, x, y, pw, ph, 0.94);
    filmStrip(ctx, x + 1, y + 1, pw - 2, 26, this.t);
    drawText(ctx, "CUT! THAT'S A WRAP!", W / 2, y + 7, { scale: 2, align: 'center', color: GOLD, color2: '#e0601a' });
    const rows = [['TOTAL TIME', clock(tot.time)], [T('KNOCKDOWNS', 'TOTAL TAKES'), String(filmMode() ? tot.takes : Math.max(0, tot.takes - 3))], ['SEALS', `${tot.seals}/24`], ['OVERALL GRADE', grade]];
    rows.forEach(([k, v], i) => drawText(ctx, dots(k, v, 30), W / 2, y + 34 + i * 11, { align: 'center', color: i === 3 ? '#6ef0a4' : i === 2 ? GOLD : TXT }));
    let sy = y + 82;
    if (!tot.allCleared) { drawText(ctx, 'CLEAR ALL 3 AREAS FOR THE FULL CUT', W / 2, sy, { align: 'center', color: DIM }); }
    // the roll: a window the credits scroll up through, over and over
    const wy = y + 94, wh = 84;
    ctx.fillStyle = '#05060a'; ctx.fillRect(x + 8, wy, pw - 16, wh);
    this.scrollT += dt;
    const lineH = 11, total = CREDITS.length * lineH;
    const off = (this.scrollT * 14) % (total + wh);
    ctx.save();
    ctx.beginPath(); ctx.rect(x + 8, wy + 1, pw - 16, wh - 2); ctx.clip();
    textLog.tag = 'roll';
    CREDITS.forEach(([l, col], i) => {
      const ly = Math.round(wy + wh - off + i * lineH);
      if (l && ly > wy - 10 && ly < wy + wh) drawText(ctx, l, W / 2, ly, { align: 'center', color: col });
    });
    textLog.tag = 'menu';
    ctx.restore();
    this.items().forEach((item, i) => this.itemLine(ctx, item, i, W / 2, y + ph - 30 + i * 12));   // (16 Dec) MAIN MENU, LEVEL SELECT
    void sy;
    this.footer(ctx, W, H, 'W/S CHOOSE   ENTER OR CLICK OK');
  }
}
