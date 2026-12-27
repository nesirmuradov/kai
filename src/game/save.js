// LocalStorage campaign save & settings persistence for Kai: Midnight Stunt.
// One shared save object per page (loadSave() returns the same object every time), so a volume
// change in the pause menu and an area clear never overwrite each other.

const SAVE_KEY = 'kai.stunts.save.v1';

const GRADE_RANK = { C: 1, B: 2, A: 3, S: 4 };
export const COIN_CAP = 9999;

// the three campaign areas, in order: page ?area=N <-> save district id
export const AREAS = [
  { n: '1', id: 'backstreets', name: 'BACKSTREETS AND TEA MARKET', par: 840 },
  { n: '2', id: 'harbor', name: 'DIM SUM KITCHEN AND HARBOR', par: 900 },
  { n: '3', id: 'rooftops', name: 'NEON ROOFTOPS AND TOWER', par: 1080 },
];

// Plan 08: every few Golden Seals (all areas together) Kai learns a move. None is ever needed for the main
// path, a mission or a boss. Saved the moment the seal is, and never lost.
export const MOVE_LADDER = [
  { id: 'riseKick', seals: 2, name: 'RISING KICK', keys: 'J, J, J, K' },
  { id: 'throw', seals: 5, name: 'PROP THROW', keys: 'E' },
  { id: 'pound', seals: 8, name: 'GROUND POUND', keys: 'SHIFT OR L IN THE AIR' },
  { id: 'spinKick', seals: 12, name: 'SPIN KICK', keys: 'HOLD K' },
  { id: 'counter', seals: 16, name: 'COUNTER THROW', keys: 'J AFTER A PARRY' },
  { id: 'secondWind', seals: 20, name: 'SECOND WIND', keys: 'ONCE PER AREA' },
  { id: 'gold', seals: 24, name: 'GOLD OUTFIT', keys: 'AND A GOLD TRAIL' },
];
let ALL_MOVES = false;   // ?allmoves (tests): every move, whatever the save says
try { ALL_MOVES = new URLSearchParams(location.search).has('allmoves'); } catch { /* node */ }

function defaultSave() {
  return {
    version: 2,
    unlocked: ['backstreets'],
    districts: {
      backstreets: { cleared: false, bestGrade: null, bestTime: null, seals: [] },
      harbor: { cleared: false, bestGrade: null, bestTime: null, seals: [] },
      rooftops: { cleared: false, bestGrade: null, bestTime: null, seals: [] },
    },
    // version 2 (shared rules, section 9). An old save loads with these empty; nothing is wiped.
    coins: 0,            // plan 25: capped at 9,999
    moves: [],           // plan 08: moves unlocked with seals
    shop: {},            // plan 25: item id -> times bought
    costume: null,       // plan 26
    last: null,          // (18 Dec) the level CONTINUE goes to: set as one starts, moved on as it's cleared, empty after the ending
    finished: false,     // plan 01: has seen the ending
    filmMode: null,      // plan 01: null = the game's default (strings.js FILM_DEFAULT), else the player's choice
    dojoBest: {},        // plan 28
    jobs: [],            // plan 27: side jobs done
    spots: [],           // plan 15: daredevil spots done
    wreck: {},           // plan 03: best wreckage % per area
    settings: {
      vcr: true,
      ps1: true,
      muted: false,
      // 0..1 in steps of 0.1. The defaults give the stage 1-4 mix (effects bus 0.42, music 0.55 of that).
      musicVol: 0.6,
      sfxVol: 0.8,
      impact: 'full',   // plan 04: full | low | off
    },
  };
}

let shared = null;

function readSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    const base = defaultSave();
    const s = {
      ...base,
      ...parsed,
      unlocked: Array.isArray(parsed.unlocked) && parsed.unlocked.length ? parsed.unlocked : base.unlocked,
      districts: {
        backstreets: { ...base.districts.backstreets, ...(parsed.districts?.backstreets || {}) },
        harbor: { ...base.districts.harbor, ...(parsed.districts?.harbor || {}) },
        rooftops: { ...base.districts.rooftops, ...(parsed.districts?.rooftops || {}) },
      },
      settings: { ...base.settings, ...(parsed.settings || {}) },
    };
    // version 2: fields an old save doesn't have come from the defaults above; wrong types are reset
    s.version = 2;
    s.coins = Math.max(0, Math.min(COIN_CAP, Math.floor(Number(s.coins) || 0)));
    for (const k of ['moves', 'jobs', 'spots']) if (!Array.isArray(s[k])) s[k] = [];
    for (const k of ['shop', 'dojoBest', 'wreck']) if (!s[k] || typeof s[k] !== 'object' || Array.isArray(s[k])) s[k] = {};
    s.finished = !!s.finished;
    // (18 Dec) film mode stays off in the levels, also once the game is finished, until the player picks it in SETTINGS
    if (typeof s.filmMode !== 'boolean' || !s.filmPick) s.filmMode = null;
    // volumes snap to the menu's 0.1 steps
    for (const k of ['musicVol', 'sfxVol']) {
      const v = Number(s.settings[k]);
      s.settings[k] = Number.isFinite(v) ? Math.round(Math.max(0, Math.min(1, v)) * 10) / 10 : base.settings[k];
    }
    return s;
  } catch {
    return defaultSave();
  }
}

export function loadSave() {
  if (!shared) shared = readSave();
  return shared;
}

export function writeSave(data) {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private-mode errors cleanly
  }
}

export function resetSave() {
  const fresh = defaultSave();
  if (shared) { for (const k of Object.keys(shared)) delete shared[k]; Object.assign(shared, fresh); } else shared = fresh;
  writeSave(shared);
  return shared;
}

export function saveSettings(patch) {
  const s = loadSave();
  Object.assign(s.settings, patch);
  writeSave(s);
  return s.settings;
}

export function recordSeal(save, districtId, sealId) {
  const d = save.districts[districtId];
  if (!d) return false;
  if (!d.seals.includes(sealId)) {
    d.seals.push(sealId);
    writeSave(save);
    return true;
  }
  return false;
}

// An area clear: best grade, best time and fewest takes are kept; the last run's time, takes and
// seals are kept too (the campaign totals on the final credits use the last run of each area).
export function recordDistrictClear(save, districtId, { grade, timeSec, nextDistrictId, takes = null, seals = null }) {
  const d = save.districts[districtId];
  if (!d) return save;
  d.cleared = true;
  if (!d.bestGrade || (GRADE_RANK[grade] || 0) > (GRADE_RANK[d.bestGrade] || 0)) {
    d.bestGrade = grade;
  }
  const t = Math.round(timeSec * 10) / 10;
  if (d.bestTime == null || timeSec < d.bestTime) d.bestTime = t;
  d.lastTime = t;
  d.lastGrade = grade;
  if (takes != null) {
    d.lastTakes = takes;
    if (d.bestTakes == null || takes < d.bestTakes) d.bestTakes = takes;
  }
  if (seals != null) d.lastSeals = seals;
  if (nextDistrictId && !save.unlocked.includes(nextDistrictId)) {
    save.unlocked.push(nextDistrictId);
  }
  writeSave(save);
  return save;
}

export function countTotalSeals(save) {
  let n = 0;
  for (const d of Object.values(save.districts || {})) {
    n += Array.isArray(d.seals) ? d.seals.length : 0;
  }
  return n;
}

// Campaign totals for the final credits: the last clear of each area (time and takes), and every
// seal ever found (x/24). allCleared is false until all three areas have a clear on record.
export function campaignTotals(save) {
  let time = 0, takes = 0, allCleared = true;
  for (const a of AREAS) {
    const d = save.districts[a.id];
    if (!d || !d.cleared) { allCleared = false; continue; }
    time += d.lastTime ?? d.bestTime ?? 0;
    takes += d.lastTakes ?? d.bestTakes ?? 1;
  }
  return { time, takes, seals: countTotalSeals(save), totalSeals: 24, allCleared };
}

// The furthest area the save has unlocked (CONTINUE starts it), as the page's ?area value.
export function furthestArea(save) {
  let n = '1';
  for (const a of AREAS) if (save.unlocked.includes(a.id)) n = a.n;
  return n;
}

export function isUnlocked(save, areaN, unlockAll = false) {
  if (unlockAll) return true;
  const a = AREAS.find((x) => x.n === String(areaN));
  return !!a && save.unlocked.includes(a.id);
}

// a save exists once anything has been recorded (a seal, a clear, a later area unlocked)
// (18 Dec) where CONTINUE goes, or null (an older save that never noted it: the furthest area)
export function continueTo(save) { return save.last || (!save.finished && hasProgress(save) ? furthestArea(save) : null); }
export function noteLevel(n) { const s = loadSave(); if (s.last === n) return; s.last = n; writeSave(s); }
export function hasProgress(save) {
  return save.unlocked.length > 1 || Object.values(save.districts).some((d) => d.cleared || (d.seals || []).length);
}

// Coins (plan 25): saved the moment they are picked up; a knockout or restart never takes them away.
export function addCoins(n) {
  const s = loadSave();
  s.coins = Math.max(0, Math.min(COIN_CAP, (s.coins || 0) + Math.floor(n)));
  writeSave(s);
  return s.coins;
}

// One-time things (daredevil spots, side jobs): true the first time, false after.
export function markDone(listName, id) {
  const s = loadSave();
  if (!Array.isArray(s[listName])) s[listName] = [];
  if (s[listName].includes(id)) return false;
  s[listName].push(id);
  writeSave(s);
  return true;
}

// Plan 08: is this move unlocked? (the save's list, or enough seals saved; ?allmoves for tests)
export function hasMove(id) {
  if (ALL_MOVES) return true;
  const s = loadSave(), m = MOVE_LADDER.find((x) => x.id === id);
  return (s.moves || []).includes(id) || (!!m && countTotalSeals(s) >= m.seals);
}
// After a seal is saved (and once at load, for saves from before plan 08): adds every move its count has
// reached to the save. Returns the new ones (for the banner).
export function unlockMoves() {
  const s = loadSave(), n = countTotalSeals(s), fresh = [];
  if (!Array.isArray(s.moves)) s.moves = [];
  for (const m of MOVE_LADDER) if (n >= m.seals && !s.moves.includes(m.id)) { s.moves.push(m.id); fresh.push(m); }
  if (fresh.length) writeSave(s);
  return fresh;
}
// The HUD's seal counter: seals saved so far, and the next move's count (24 once the ladder is done)
export function sealGoal() {
  const n = countTotalSeals(loadSave()), next = MOVE_LADDER.find((m) => m.seals > n);
  return [n, next ? next.seals : MOVE_LADDER[MOVE_LADDER.length - 1].seals];
}

// Plan 04: how strong the hit effects are (IMPACT: FULL / LOW / OFF in the options): 1, 0.5 or 0
export function impactScale() { const v = loadSave().settings?.impact || 'full'; return v === 'off' ? 0 : v === 'low' ? 0.5 : 1; }
