// Layout checks: every menu, the radio strip, the objective strip, hints and the boss bar, at the
// window size given (1280x720 -> 427x240, 960x720 -> 320x240). Each state: one exact HUD frame's text
// boxes, checked for clipping (inside W x H) and overlap (within the same layer), plus a screenshot.
import { writeFileSync } from 'node:fs';
const tag = process.argv[2] || 'w';
const B = 'http://localhost:5310/kai-stunts/index.html?baked';
const LAY = String.raw`
window.LAY = async (name) => {
  const F = await import('/src/game/font.js');
  const g = __kai, hud = g.hud;
  if (!hud.__wrapped) { const orig = hud.draw.bind(hud); hud.draw = (...a) => { F.textLog.boxes = []; orig(...a); hud.__last = F.textLog.boxes; F.textLog.boxes = null; }; hud.__wrapped = true; }
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const list = hud.__last || [];
  const { W, H } = hud.lastSize;
  const menuOpen = g.menus.isOpen();
  const layer = list.filter(b => menuOpen ? (b.tag === 'menu') : b.tag !== 'menu');
  const out = layer.filter(b => b.tag !== 'roll' && (b.x0 < 0 || b.y0 < 0 || b.x1 > W || b.y1 > H)).map(b => b.str + ' @' + [b.x0, b.y0, b.x1, b.y1].map(Math.round));
  const over = [];
  const chk = layer.filter(b => b.tag !== 'roll');
  for (let i = 0; i < chk.length; i++) for (let j = i + 1; j < chk.length; j++) {
    const a = chk[i], b = chk[j];
    if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) over.push(a.str + ' X ' + b.str);
  }
  return { name, W, H, n: layer.length, out, over, texts: layer.map(b => b.str).slice(0, 40) };
};
return 'ok';`;
const R = [];
const js = (code, after = 400) => ({ js: code, after });
const lay = (name) => [js(`return await LAY('${name}')`), { out: `tools/checks/s5/lay-${tag}-${name}.png` }];
const ready = `for (let i = 0; i < 200 && !(window.__kai && __kai.ready); i++) await new Promise(r => setTimeout(r, 100));`;
// A: title flow (no ?test, so the title shows)
R.push({ url: B, wait: 1500 }, js(ready + LAY.replace("return 'ok';", '') + "return __kai.menus.screen;", 1200));
R.push(...lay('title'));
R.push(js(`__kai.press('KeyS'); __kai.press('Enter'); return __kai.menus.screen`), ...lay('areas'));
R.push(js(`__kai.press('Escape'); __kai.press('KeyS'); __kai.press('Enter'); return __kai.menus.screen`), ...lay('options'));
R.push(js(`for (let i=0;i<4;i++) __kai.press('KeyS'); __kai.press('Enter'); return __kai.menus.screen`), ...lay('controls'));
// B: Area 1 in play
R.push({ url: B + '&area=1&test', wait: 1500 }, js(ready + LAY.replace("return 'ok';", '') + "return 'ok'", 5500));
R.push(js(`__kai.hud.popups.length=0; __kai.hud.toast=null; __kai.area.msg=null; return __kai.area.objectiveLine()`, 600), ...lay('objective'));
R.push(js(`__kai.area.msg={text:'DIRECTOR: HERE COMES THE IRON VEST. HE SHRUGS OFF A JAB, SO KICK HIM!', t:30}; return 1`, 2600), ...lay('radio'));
R.push(js(`__kai.area.msg={text:'WING: THANKS, KID! LADDER IS DOWN. WATCH THOSE SUITS!', t:30}; __kai.hud.popup('LADDER DOWN!'); return 1`, 600), ...lay('radio-popup'));
R.push(js(`__kai.area.msg={text:'PRESS E TO TAKE FILM REEL 3', t:30}; return 1`, 500), ...lay('hint'));
R.push(js(`__kai.area.msg=null; __kai.press('Escape'); return __kai.menus.screen`, 500), ...lay('pause'));
R.push(js(`__kai.press('Escape'); __kai.collected=5; __kai.area.maxCombo=7; __kai.takes=2; __kai.area.finish(); return __kai.menus.screen`, 1800), ...lay('clear'));
// C: Area 3: Leung's bar with a radio line, then the credits with Areas 1 and 2 on record
R.push({ url: B + '&area=3&test', wait: 1500 }, js(ready + LAY.replace("return 'ok';", '') + "return 'ok'", 5000));
R.push(js(`const g=__kai; g.hud.popups.length=0; g.bossBar=()=>({name:'MASTER LEUNG',hp:14,max:24,phase:2}); g.area.msg={text:'LEUNG: SO THE STUNTMAN WANTS A SPEAKING PART. COME UP AND EARN IT.', t:30}; g.takes=12; g.combo.n=6; g.combo.t=99; return 1`, 2800), ...lay('boss-radio'));
R.push(js(`const g=__kai; g.area.msg=null; return 1`, 500), ...lay('boss'));
R.push(js(`const S=await import('/src/game/save.js'); const sv=S.loadSave(); S.recordDistrictClear(sv,'backstreets',{grade:'A',timeSec:702,nextDistrictId:'harbor',takes:2,seals:5}); S.recordDistrictClear(sv,'harbor',{grade:'B',timeSec:955,nextDistrictId:'rooftops',takes:4,seals:6}); for (const k of ['a','b','c','d','e']) S.recordSeal(sv,'backstreets',k); const g=__kai; g.bossBar=null; g.area.finish(); return __kai.menus.screen`, 2500), ...lay('credits'));
R.push(js(`__kai.press('Enter'); return __kai.menus.screen`, 600), ...lay('credits-areas'));
writeFileSync(`tools/checks/s5/layout-${tag}.json`, JSON.stringify(R, null, 1));
