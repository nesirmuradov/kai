// The plot-twist word test (shared rules, section 8; plan 01).
// Part 1, static: every upper-case string literal in src/ (the game's shown text is upper case),
// passed through shown() with film mode off, must hold no banned word.
// Part 2, in play: writes words.json, a job that plays each area's old mission flow with ?film=0 and
// records every popup, note, radio line, objective and drawn line. sumwords.mjs reads the results.
// The lab and the credits are left out (the lab isn't for players; credits roll after the reveal).
import fs from 'fs';
import path from 'path';
import { setFilmMode, shown, bannedWord } from '../../../src/game/strings.js';

const root = 'src';
const skip = (f) => /districts\/lab\.js$|lab-runtime\.js$|README|game\/strings\.js$/.test(f);
const files = [];
(function walk(d) { for (const n of fs.readdirSync(d)) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else if (p.endsWith('.js') && !skip(p)) files.push(p); } })(root);

// a small tokenizer: skips comments, collects '..', "..", `..` (with ${...} turned into X)
// The second argument of T(cover, film) is the film version, so it is left out.
function literals(src) {
  const out = [];
  let i = 0;
  const tcalls = [];   // open T( calls: { depth, arg }
  let depth = 0;
  while (i < src.length) {
    const c = src[i], d = src[i + 1];
    if (c === 'T' && d === '(' && (!/[A-Za-z0-9_$.]/.test(src[i - 1] || ' ') || src.slice(i - 4, i) === 'film')) { depth++; tcalls.push({ depth, arg: 0 }); i += 2; continue; }
    if (c === '(') { depth++; i++; continue; }
    if (c === ')') { if (tcalls.length && tcalls[tcalls.length - 1].depth === depth) tcalls.pop(); depth--; i++; continue; }
    if (c === ',' && tcalls.length && tcalls[tcalls.length - 1].depth === depth) { tcalls[tcalls.length - 1].arg++; i++; continue; }
    if (c === '/' && d === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2); if (i < 0) break; i += 2; continue; }
    if (c === "'" || c === '"' || c === '`') {
      let j = i + 1, s = '';
      while (j < src.length && src[j] !== c) {
        if (src[j] === '\\') { s += src[j + 1]; j += 2; continue; }
        if (c === '`' && src[j] === '$' && src[j + 1] === '{') { let depth = 1; j += 2; while (j < src.length && depth) { if (src[j] === '{') depth++; else if (src[j] === '}') depth--; j++; } s += 'X'; continue; }
        s += src[j]; j++;
      }
      const top = tcalls[tcalls.length - 1];
      if (!(top && top.depth === depth && top.arg === 1)) out.push(s);
      i = j + 1; continue;
    }
    i++;
  }
  return out;
}

const { CREDITS } = await import('../../../src/game/menus.js').catch(() => ({ CREDITS: [] }));
const creditSet = new Set((CREDITS || []).map((r) => r[0]));
const { AFTER_ENDING } = await import('../../../src/game/strings.js');   // (build step 19: lines shown only after the ending)
for (const l of AFTER_ENDING || []) creditSet.add(l);
setFilmMode(false);
const fails = [];
let n = 0;
for (const f of files) {
  for (const s of literals(fs.readFileSync(f, 'utf8'))) {
    if (!/[A-Z]{2}/.test(s) || /[a-z]/.test(s)) continue;   // shown text only
    if (creditSet.has(s)) continue;
    n++;
    const out = shown(s), w = bannedWord(out);
    if (w && w === w.toUpperCase()) fails.push({ file: f, text: s, shown: out, word: w });
  }
}
const res = [{ step: `Static: ${n} upper-case lines in src/ show no banned word with film mode off`, pass: fails.length === 0, at: fails.slice(0, 30) }];
const { ALL_LINES } = await import('../../../src/game/strings.js');
const badCover = Object.entries(ALL_LINES).filter(([, v]) => bannedWord(v));
res.push({ step: `Static: all ${Object.keys(ALL_LINES).length} cover lines in strings.js are clean`, pass: badCover.length === 0, at: badCover });
fs.writeFileSync('tools/checks/f00/r-wordstatic.json', JSON.stringify(res, null, 1));

// ---- part 2: the in-play job ----
const REC = `const g=window.__kai; const S=await import('./src/game/strings.js'); window.__words=window.__words||new Set();
const rec=(t)=>{ if(t) window.__words.add(S.shown(String(t))); };
if(!g.hud.__rec){ g.hud.__rec=1; const hp=g.hud.popup.bind(g.hud); g.hud.popup=(t,...a)=>{rec(t);return hp(t,...a)}; const hs=g.hud.say.bind(g.hud); g.hud.say=(t)=>{rec(t);return hs(t)};
const ms=g.manualStep; g.manualStep=(sec=1/60)=>{ const n=Math.max(1,Math.round(sec*60)); for(let i=0;i<n;i++){ ms(1/60); const h=g.hudState(); rec(h.msg); rec(h.objective);} }; }
g.textLog.lines=window.__words; return S.filmMode();`;
const DUMP = (name) => ({ js: `await new Promise(r=>setTimeout(r,900)); const g=window.__kai; const h=g.hudState(); const S=await import('./src/game/strings.js'); window.__words.add(S.shown(h.msg||'')); return { film:S.filmMode(), lines:[...window.__words].filter(Boolean) };`, save: `tools/checks/f00/words-${name}.json` });
const jobs = [];
for (const a of ['a1', 'a2', 'a3']) {
  const src = JSON.parse(fs.readFileSync(`tools/checks/${a}/flow.json`, 'utf8'));
  let part = 0;
  for (const j of src) {
    if (j.url) { jobs.push({ url: j.url.replace('&test', '&test&film=0'), wait: j.wait }); jobs.push({ js: REC, after: 50 }); continue; }
    if (j.out) continue;
    if (j.save) { part++; jobs.push({ js: j.js, save: `tools/checks/f00/flowfilm-${a}-${part}.json` }); jobs.push(DUMP(`${a}-${part}`)); continue; }
    jobs.push(j);
  }
}
fs.writeFileSync('tools/checks/f00/words.json', JSON.stringify(jobs));
for (const r of res) console.log(r.pass ? 'PASS' : 'FAIL', r.step, r.pass ? '' : JSON.stringify(r.at).slice(0, 800));
