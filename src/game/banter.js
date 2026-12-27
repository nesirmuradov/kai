// Plan 11: banter in speech bubbles. Short lines pop over heads: thugs talk big, panic and complain; Kai
// answers. One bubble on screen at a time, at least 4 s between them, 1.6 s each (on real time, so slow motion
// doesn't hang it), never in a boss warning or the last 0.5 s before a thug swings, never for a speaker off
// screen; a speaker knocked out mid-line loses it at once. At most 24 letters. No line twice in a row.
// Before the ending about 1 in 15 lines is one with a second meaning; in film mode the open set joins in.
// OPTIONS: BANTER ON/OFF. (Every line here is checked by step 0's word test with film mode off.)
import { filmMode } from './strings.js';
import { loadSave } from './save.js';

export const BANTER = { show: 1.6, gap: 4, max: 24, rare: 1 / 15, swingQuiet: 0.5 };

export const LINES = {
  spotted: ["THAT'S HIM!", 'GET THE KID!', 'WRONG STREET, KID.', 'THERE HE IS!', 'GRAB HIM!', 'HEY! YOU!', 'NOT ON MY CORNER.', 'OI, TEA BOY!', 'BOSS SAID NO VISITORS', 'WRONG DOOR, KID.'],
  friendDown: ['HE GOT BIG LO!', 'UH OH.', 'THAT LOOKED BAD.', 'GET UP, MAN!', 'OKAY, NOW I AM MAD.', 'HE OWED ME MONEY!', 'WHO TRAINED THIS KID?'],
  lastOne: ['I JUST WORK HERE!', 'NICE WEATHER, EH?', 'TRUCE?', 'LET US TALK THIS OUT.', 'I WAS NEVER HERE.', 'MY MUM IS WAITING!', 'CAN I GO HOME?'],
  knockedDown: ['MY BACK...', 'NOT THE FACE!', 'I QUIT.', 'OW OW OW.', 'FIVE MORE MINUTES.', 'I SAW STARS.', 'THE FLOOR IS COLD.'],
  blocked: ['HOW?!', 'LUCKY.', 'TOO SLOW!', 'NICE TRY.', 'WHAT WAS THAT?!'],
  kaiAfter: ["WHO'S NEXT?", 'SORRY ABOUT THE STALL.', 'UNCLE WING, HOLD ON.', 'THAT WAS WARM-UP.', 'TEA BREAK OVER.', 'STAY DOWN.', 'NEXT TIME, KNOCK.'],
  kaiProp: ['BORROWING THIS.', 'FRESH FISH!', 'THIS WILL DO.', 'HANDY.', "I'LL BRING IT BACK."],
  batter: ['BATTER UP!', 'HOME RUN TIME!', 'STRIKE ONE!'],
  chef: ['OUT OF MY KITCHEN!', 'NO SHOES IN HERE!', 'TOO MANY COOKS!'],
  thrower: ['HEADS UP!', 'CATCH!', 'INCOMING!'],
  job: ['PSST! KID! (E)'],   // (17 Dec, review 1: say which key talks)
  // a second meaning, rarely, before the ending
  rare: ["THAT WASN'T THE PLAN!", 'WATCH THE NOSE!', 'AGAIN? REALLY?', 'DID THAT LOOK REAL?'],
  // the open set (film mode)
  film: ['IS THE MAT THERE?', "I'M NOT PAID ENOUGH", 'LUNCH AFTER THIS?', 'WAS THAT TOO HARD?'],
};
const THUG_EVENTS = ['spotted', 'friendDown', 'lastOne', 'knockedDown', 'blocked'];

export class Banter {
  constructor(game) { this.g = game; this.cur = null; this.lastAt = -99; this.lastLine = null; this.log = []; this.queue = null; }
  enabled() { return loadSave().settings?.banter !== false; }

  // an event: who says it (a thug, or the player), and what happened
  say(who, event) {
    const g = this.g;
    if (!who || !this.enabled() || this.cur) return false;
    if (g.time - this.lastAt < BANTER.gap) return false;
    if (who !== g.player && (!who.alive || who.hidden || who.state === 'ko' || who.state === 'gone')) return false;
    if (this.quiet()) return false;
    if (!this.onScreen(who)) return false;
    let pool = LINES[event] || [];
    // a thug of a kind has his own lines for spotting Kai
    if (event === 'spotted' && who.def && LINES[{ thugBatter: 'batter', thugChef: 'chef', thugThrower: 'thrower' }[who.def.style]]) pool = LINES[{ thugBatter: 'batter', thugChef: 'chef', thugThrower: 'thrower' }[who.def.style]];
    const rnd = g.rng ? g.rng() : Math.random();
    if (THUG_EVENTS.includes(event) && who !== g.player) {
      if (filmMode() && rnd < 0.25) pool = LINES.film;             // the open set joins in
      else if (!filmMode() && rnd < BANTER.rare) pool = LINES.rare;   // a second meaning, rarely
    }
    const choices = pool.filter((l) => l !== this.lastLine);
    if (!choices.length) return false;
    const line = choices[Math.floor((g.rng ? g.rng() : Math.random()) * choices.length)].slice(0, BANTER.max);
    this.cur = { who, line, t: BANTER.show, event };
    this.lastAt = g.time; this.lastLine = line;
    this.log.push({ event, line, who: who === g.player ? 'KAI' : who.name, at: +g.time.toFixed(2) });
    return true;
  }
  // no bubbles in a boss warning, or in the last 0.5 s before a thug swings
  quiet() {
    const g = this.g;
    for (const t of g.thugs) {
      if (!t.alive) continue;
      if (t.mark && t.mark.visible) return true;                                   // Leung's leap square
      if (['windup', 'swingwind', 'leapwind', 'throwwind', 'leapWind', 'chargeWind'].includes(t.state)) return true;
      if (t.state === 'attack' && t.c.moves.thugPunch) { const s = t.c.moves.thugPunch.strikes?.[0]?.t ?? 0.3; if (t.c.time < s && s - t.c.time < BANTER.swingQuiet) return true; }
    }
    return !!(g.area && g.area.warnT > 0);
  }
  onScreen(who) {
    const g = this.g, cam = g.cam.cam, b = who.b;
    cam.updateMatrixWorld();   // (fresh matrices: between frames they can be a step behind)
    const v = { x: b.x, y: b.y + 2.1, z: b.z };
    const p = new (cam.position.constructor)(v.x, v.y, v.z).project(cam);
    return p.z < 1 && Math.abs(p.x) < 0.95 && Math.abs(p.y) < 0.95;
  }
  // a line a little later (Kai after a fight)
  later(who, event, delay) { this.queue = { who, event, at: this.g.time + delay }; }
  // every step on the real step length (slow motion doesn't stretch it)
  update(rawDt) {
    if (this.queue && this.g.time >= this.queue.at) { const q = this.queue; this.queue = null; this.say(q.who, q.event); }
    const c = this.cur;
    if (!c) return;
    c.t -= rawDt;
    const w = c.who;
    if (c.t <= 0 || (w !== this.g.player && (!w.alive || w.state === 'ko' || w.state === 'gone' || w.hidden))) this.cur = null;   // a knockout ends his line at once
  }
}
