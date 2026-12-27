// Every line the player reads, in two versions (plan 01, part 1).
// - Film mode ON: today's film words ("CUT! PRINT IT!", "FILM REEL 1!", "DIRECTOR: ..."). Nothing is lost.
// - Film mode OFF: the cover story (Kai, Uncle Wing's three red tea tins, Mei on the walkie-talkie).
//
// How it works: code keeps writing its film lines (or calls T(cover, film) for new text), and every
// line goes through shown() on its way to the screen (font.js does it in drawText and textWidth).
// shown() looks the whole line up in LINES first, then applies the word rules in WORDS.
//
// SAFETY RULE (plans/features/README.md): film mode stays ON by default until the reveal (build
// step 19) is in. Then the default flips to OFF. Test switch: ?film=0 or ?film=1.
//
// No DOM use here, so node can import this file for the word test (tools/checks/f00/wordtest.mjs).

// The words that must never show before the ending (shared rules, section 8). Whole words, with an
// optional plural S, so TAKES, REELS and STUNTS are caught too ("SUNSET" is fine).
export const BANNED = ['CUT', 'TAKE', 'ACTION', 'DIRECTOR', 'REEL', 'SLATE', 'PRINT', 'WRAP', 'SCENE', 'STUNT', 'SET', 'CREW', 'FILM', 'MOVIE', 'SHOOT'];
const BANNED_RE = new RegExp(`\\b(${BANNED.join('|')})(S|MAN|MEN)?\\b`, 'i');   // (17 Dec, review 2: STUNTMAN slipped through)
export function bannedWord(text) { const m = BANNED_RE.exec(String(text)); return m ? m[0] : null; }

// The cover title until the ending; the real one after it (plan 01: "MIDNIGHT FIST" is the default).
export const TITLE = { cover: 'MIDNIGHT FIST', film: 'MIDNIGHT STUNT' };

// Lines that can only show after the ending (the twist is known by then), like the credits: the reveal's
// own line (film mode is already on when it shows) and the FILM MODE option (only once the game is finished).
// The word test skips them (tools/checks/f00/wordtest.mjs). Template parts are written as X.
export const AFTER_ENDING = ["CUT! ... THAT'S A WRAP, EVERYBODY!", 'FILM MODE  X', 'FILM MODE', 'STUNT GEAR'];   // (plan 26: the stunt gear is listed only once the game is finished)

// The default for a save that hasn't chosen (save.filmMode === null). See SAFETY RULE above.
export const FILM_DEFAULT = false;   // (flipped at build step 19, plan 01 part 2: the reveal is in)
let film = FILM_DEFAULT;
let forced = null;   // ?film=0 / ?film=1 wins over the save
try {
  const q = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null;
  if (q && q.has('film')) { forced = q.get('film') !== '0'; film = forced; }
} catch { /* node */ }

// main.js calls this once with the save's choice (null = the default)
export function initFilmMode(saved) { film = forced ?? (typeof saved === 'boolean' ? saved : FILM_DEFAULT); cache.clear(); }

export function filmMode() { return film; }
export function setFilmMode(on) { film = !!on; cache.clear(); }

// New text: pick the cover or the film version. T('DAREDEVIL!', 'STUNT!').
export function T(cover, film2) { return film ? film2 : cover; }

// Whole lines, film -> cover (from plan 01's word swaps and the 12 Dec text search).
const LINES = {
  DIRECTOR: 'MEI',   // a bare speaker name
  'CUT! PRINT IT!': 'CLEARED!',
  'CUT! BACK TO ONE': 'GET UP, KAI!',
  'ACTION!': 'FIGHT!',   // (17 Dec, review 1: 'GO!' read as '60!' at pop-up size)
  "THAT'S A WRAP!": 'THE STREET IS FREE!',
  "CUT! THAT'S A WRAP!": 'THE STREET IS FREE!',
  'STUNT PARRY!': 'PERFECT PARRY!',
  'STUNT TEST': TITLE.cover,
  'MIDNIGHT STUNT': TITLE.cover,
  'KAI: MIDNIGHT STUNT': `KAI: ${TITLE.cover}`,
  'TAKES': 'KNOCKDOWNS',
  'TOTAL TAKES': 'TOTAL KNOCKDOWNS',
  'CLEAR ALL 3 AREAS FOR THE FULL CUT': 'CLEAR ALL 3 AREAS TO FREE THE STREET',
  'FILM REEL IN THE CAN': 'THE TIN IS SAFE',
  'FILM REEL 1 IN THE CAN': 'RED TIN 1 IS SAFE',
  'FILM REEL 2 IN THE CAN': 'RED TIN 2 IS SAFE',
  'FILM REEL 3 IN THE CAN': 'RED TIN 3 IS SAFE',
  'ALL 3 FILM REELS IN THE CAN': 'ALL 3 TINS ARE SAFE',
  'TAKE FILM REEL 3': 'GRAB RED TIN 3',
  'PRESS E TO TAKE FILM REEL 3': 'PRESS E TO GRAB RED TIN 3',
  'PHASE 2: STUNT SHOWDOWN': 'PHASE 2: THE STUDENTS',
  'PHASE 3: FINAL TAKE': 'PHASE 3: LAST STAND',
  'DIRECTOR: HE CALLED HIS STUNT TEAM. WATCH THE SQUARE AND JUMP THE WAVE!': 'MEI: HE CALLED HIS STUDENTS. WATCH THE SQUARE AND JUMP THE WAVE!',
  'DIRECTOR: FINAL TAKE. HE IS OPEN, GO GO GO!': 'MEI: LAST CHANCE. HE IS OPEN, GO GO GO!',
  'DIRECTOR: CUT! RESET THE DECK. RIDE BACK UP WHEN YOU ARE READY.': 'MEI: BREATHE. RIDE BACK UP WHEN YOU ARE READY.',
  'DIRECTOR: LAST REEL, KAI. BOUNCE THE ALLEY CLOTH AND HEAD FOR THE CRANE.': 'MEI: LAST TIN, KAI. BOUNCE THE ALLEY CLOTH AND HEAD FOR THE CRANE.',
  'DIRECTOR: CUT! PRINT IT! TAKE THAT REEL, KID.': 'MEI: YOU DID IT! GRAB THAT TIN, KID.',
  'DIRECTOR: NICE TAKE. NOW THE MARKET: UP OVER THE TEA SHOP.': 'MEI: NICE WORK. NOW THE MARKET: UP OVER THE TEA SHOP.',
  'DIRECTOR: TWIN SUITS AND AN IRON VEST ON THE FLOOR. MAKE IT LOOK GOOD!': 'MEI: TWIN SUITS AND AN IRON VEST ON THE FLOOR. BE CAREFUL!',
  'WING: BEAUTIFUL! TAKE THE REEL TO THE FREIGHT LIFT, KID.': 'WING: BEAUTIFUL! BRING THE TIN TO THE FREIGHT LIFT, KID.',
  'LEUNG: HMPH. A GOOD TAKE, BOY. THE REEL IS YOURS.': 'LEUNG: HMPH. YOU FIGHT WELL, BOY. THE TIN IS YOURS.',
  "KAI: THAT'S REEL ONE. HARBOR GATE, HERE I COME.": "KAI: THAT'S TIN ONE. HARBOR GATE, HERE I COME.",
  'DIRECTOR: ROLLING! TWO OF THEM ON THE PLAZA, RIGHT AHEAD.': 'MEI: KAI, YOU HEAR ME? TWO OF THEM ON THE PLAZA, RIGHT AHEAD.',
  'DIRECTOR: ROLLING! THE CINEMA SIGN IS LIT. TWO THUGS ON THE PLAZA, WEST.': 'MEI: KAI, YOU HEAR ME? TWO THUGS ON THE PLAZA, WEST.',
};

// Word rules, in order, for anything not in LINES (and for wrapped pieces of lines).
const WORDS = [
  [/^DIRECTOR:/, 'MEI:'],
  [/^SLATE SAVED:/, 'SAVED:'],
  [/\bCUT! PRINT IT!/g, 'YOU DID IT!'],
  [/\bCUT! /g, ''],
  [/\bTAKE \d+!/g, 'GET UP, KAI!'],
  [/\bALL (\d) FILM REELS\b/g, 'ALL $1 TINS'],
  [/\bFILM REELS\b/g, 'RED TINS'],
  [/\bFILM REEL\b/g, 'RED TIN'],
  [/\bREEL ONE\b/g, 'TIN ONE'],
  [/\bREELS\b/g, 'TINS'],
  [/\bREEL\b/g, 'TIN'],
  [/\bNICE TAKE\b/g, 'NICE WORK'],
  [/\bSTUNT PARRY\b/g, 'PERFECT PARRY'],
  [/\bTAKE\b/g, 'GRAB'],
  [/\bIN THE CAN\b/g, 'IS SAFE'],
];

const cache = new Map();
// The line as the player should see it now.
export function shown(text) {
  if (text == null) return text;
  // (18 Dec, the user: it should always be Mei, and the Director only once the final boss is beaten) film mode is the Director's
  // version, everywhere: lines written for Mei say DIRECTOR there too
  if (film) return String(text).replace(/^MEI\b(?=:| \(RADIO\)|$)/, 'DIRECTOR').replace('IT IS MEI!', 'IT IS ME!');
  const s = String(text);
  let out = cache.get(s);
  if (out !== undefined) return out;
  out = LINES[s];
  if (out === undefined) {
    out = s;
    for (const [re, to] of WORDS) out = out.replace(re, to);
  }
  if (cache.size > 2000) cache.clear();
  cache.set(s, out);
  return out;
}

// For the word test: every film line we know about, with its cover version.
export const ALL_LINES = LINES;
