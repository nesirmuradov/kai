// Pictures of the chase as it is played (the real play camera; keys-only robots from mk.mjs):
//   node tools/checks/fchase/mkpics.mjs <out folder>, then node tools/shot.mjs 1280 720 tools/checks/fchase/job-pics-<a|b>.json
//   a: a skilled run, one picture at each place and frame strips of a lunge and a vault; b: one who only holds the
//   direction key: a strip of a hit that smashes him through a slide bar, and the toss over the truck
import fs from 'fs';
import { BASE } from './base.mjs';
const dir = decodeURIComponent(new URL('.', import.meta.url).pathname), out = (process.argv[2] || dir).replace(/\/?$/, '/');
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = fs.readFileSync(new URL('./mk.mjs', import.meta.url), 'utf8').match(/const lib = String.raw`([\s\S]*?)`;\nconst jobs/)[1];
// the robots run in one go; a picture needs the page to draw, so each step of the job runs on to the next place and stops
const stepper = lib.replace('const robot=(maxT=140,o={})=>{', 'const robot=(maxT=140,o={})=>{').replace('const {g,check}=T;', 'const {g,check}=T; if(window.__runs) return;');
const start = (o) => ({ js: `${stepper}; window.__runs=1; window.__go=(s)=>robot(60,{...${JSON.stringify(o)},stopS:s}); window.__t=(sec)=>{ const n=A.s; robot(sec,${JSON.stringify(o)}); return A.s; }; place(0); A.start(); return 1;`, after: 20 });
const snap = (name, act) => [{ js: `const g=window.__kai; ${act}; await new Promise(r=>setTimeout(r,140)); return g.area.s.toFixed(1)+' gap '+g.area.gap.toFixed(1)+' '+g.player.state;`, after: 10 }, { out: `${out}${name}.png` }];
const at = (name, s) => snap(name, `window.__go(${s})`), strip = (name, n, dt) => Array.from({ length: n }, (_, i) => snap(`${name}-${i + 1}`, `window.__t(${i ? dt : 0.01})`)).flat();
const open = { url: BASE + 'index.html?area=chase&test', wait: 5000 };
const a = [open, { js: H, after: 20 }, start({}), ...at('01-off-he-goes', 7), ...at('02-the-crates', 13.4), ...strip('s-vault', 4, 0.13), ...at('03-the-awning', 27), ...at('04-sign-falling', 41), ...at('05-fish-boxes', 53), ...at('06-lunge-under-the-bridge', 65), ...strip('s-lunge', 6, 0.23), ...at('07-green-awning', 76.5), ...at('08-the-crossing', 86.5), ...at('09-first-corner', 108), ...at('10-stalls', 121), ...at('11-slip-and-weave', 134), ...at('12-fruit-cart', 144.5), ...at('13-second-corner', 157), ...at('14-lantern-row', 167), ...at('15-banner', 176.5), ...at('16-third-corner', 193), ...at('17-the-pipe', 199), ...at('18-the-steps', 211), ...at('19-planters', 223.5), ...at('20-lunge-on-the-deck', 235), ...at('21-over-the-street', 243.5), ...at('22-second-deck-lunge', 256), ...at('23-steps-down', 274), ...at('24-fourth-corner', 291), ...at('25-barrels', 303.5), ...at('26-barrel-row', 311), ...at('27-last-lunge', 328), ...at('28-last-boxes', 334), ...at('29-the-truck', 346), ...strip('s-over', 4, 0.28)];
const b = [open, { js: H, after: 20 }, start({ hold: true }), ...at('h0', 29), ...strip('s-smash', 8, 0.28)];
fs.writeFileSync(dir + 'job-pics-a.json', JSON.stringify(a)); fs.writeFileSync(dir + 'job-pics-b.json', JSON.stringify(b));
