// Plan 25 checks: Auntie Lan's stall. Prices, buying (J), leaving (Q, Escape), grey when the coins don't reach,
// sold out, saved at once and after a reload; each item's effect measured in the lab (health, tough hands,
// coin pull, long combo, thermos); coins survive a reload and a knockout, and stop at 9,999; the stall's
// place on the title and the clear card; its film-mode name; and a first run's coins worked out from the build.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lab = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked&noslowmo';
const KEY = 'kai.stunts.save.v1';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const S=await import('./src/game/save.js'), SH=await import('./src/game/shop.js'), C=(await import('./src/config.js')).COMBAT;
const P=g.player, b=P.b, M=g.menus;
const setSave=(f)=>{ const s=S.loadSave(); f(s); S.writeSave(s); };
`;
const steps = {};
// 1) the menus: title and clear card, prices, buying, refusing, leaving, film mode
steps.menu = [[lab, String.raw`
  setSave(s=>{ s.coins=0; s.shop={}; });
  M.open('title'); const t0=M.items().map(i=>i.label);
  setSave(s=>{ s.coins=1000; }); M.open('title'); const t1=M.items().map(i=>i.label);
  const keep=S.loadSave(), was={last:keep.last, finished:keep.finished, unlocked:keep.unlocked}; setSave(s=>{ s.last=null; s.finished=false; s.unlocked=s.unlocked.slice(0,1); }); M.open('title'); const t2=M.items().map(i=>i.label).filter(l=>!/DEV|STREET|LAB/.test(l));
  setSave(s=>{ s.last='chase'; }); M.open('title'); const t3=M.items().map(i=>i.label); setSave(s=>{ s.last=null; s.finished=true; }); M.open('title'); const t4=M.items().map(i=>i.label); setSave(s=>{ Object.assign(s, was); });
  check('The title (18 Dec): NEW GAME, MOVES, SHOP, SETTINGS, with or without coins; CONTINUE first once a game is under way; LEVEL SELECT and EXTRAS only after the ending', {t0, t1, t2, t3, t4}, [t0,t1].every(t=>t.includes('SHOP')) && t2.slice(0,4).join()==='NEW GAME,MOVES,SHOP,SETTINGS' && t3[0]==='CONTINUE' && t3[1]==='NEW GAME' && ![...t2,...t3].some(l=>/LEVEL SELECT|EXTRAS/.test(l)) && t4[0]==='NEW GAME' && t4.includes('LEVEL SELECT') && t4.includes('EXTRAS'));
  M.openClear({next:'2', title:'AREA CLEAR'}); const cl=M.items().map(i=>i.label);
  check('The clear card offers the shop after NEXT', cl, cl[1]==='SHOP');
  M.stamped=true; M.sel=1; M.key('Enter'); const inShop=M.screen==='shop'; M.key('Escape'); const backQ=M.screen;
  M.sel=1; M.key('Enter'); M.key('Escape'); const backEsc=M.screen;
  check('From the clear card: the stall opens; Escape leaves, back to the card', {inShop, backQ, backEsc}, inShop && backQ==='clear' && backEsc==='clear');
  M.open('shop'); const rows=M.items(); const prices=rows.map(r=>r.value);
  check('The stock and its prices: health 150, tough hands 200, coin pull 150, long combo 250, thermos 200', prices, JSON.stringify(prices.slice(0,5))==='["150","200","150","250","200"]' && rows.at(-1).label==='LEAVE');
  // J buys health three times: 150, 300, 450; then it's sold out
  M.sel=0; const paid=[]; for(let i=0;i<3;i++){ const c0=S.loadSave().coins; setSave(s=>{ s.coins=Math.max(s.coins, 600); }); const c1=S.loadSave().coins; M.key('KeyJ'); paid.push(c1-S.loadSave().coins); }
  const c2=S.loadSave().coins; M.key('KeyJ'); const after=S.loadSave();
  check('J buys: health costs 150, 300 and 450, three times; a fourth is refused (SOLD OUT) and costs nothing', {paid, owned:after.shop.hp, again:c2-after.coins, msg:M.shopMsg.text, row:M.items()[0].value}, JSON.stringify(paid)==='[150,300,450]' && after.shop.hp===3 && c2===after.coins && M.shopMsg.text==='SOLD OUT' && M.items()[0].value==='OWNED');
  check('Health bought makes the bar bigger at once: 160', {max:C.playerHp}, C.playerHp===160);
  // too few coins: grey with its price, and refused
  setSave(s=>{ s.coins=120; }); const r2=M.items(); M.sel=1; M.key('Enter'); const s3=S.loadSave();
  check('With too few coins an item is grey with its price; buying it is refused (NOT ENOUGH COINS) and nothing changes', {dim:r2[1].dim, val:r2[1].value, coins:s3.coins, owned:s3.shop.toughHands||0, msg:M.shopMsg.text}, r2[1].dim && r2[1].value==='200' && s3.coins===120 && !s3.shop.toughHands && M.shopMsg.text==='NOT ENOUGH COINS');
  // (18 Dec, the user: "Shop (current Craft Services)") one name everywhere, film mode or not
  const F=await import('./src/game/strings.js'); M.clearData={next:'2'}; F.setFilmMode(true); M.open('clear'); const film=M.items()[1].label; F.setFilmMode(false); const back=M.items()[1].label;
  check('It is SHOP in film mode and out of it', {film, back}, film==='SHOP' && back==='SHOP');
  M.close();
`]];
// 2) the effects, after a reload with everything bought (a save written before the page loads)
steps.fx = [[lab, String.raw`
  setSave(s=>{ s.coins=777; s.shop={hp:2, toughHands:1, coinPull:1, longCombo:1, thermos:1}; }); return 'set';
`], [lab, String.raw`
  const sv=S.loadSave();
  check('What was bought and the coins survive a reload', {coins:sv.coins, shop:sv.shop}, sv.coins===777 && sv.shop.hp===2 && sv.shop.thermos===1);
  check('Bigger health, twice: 140 health, a full bar, and the bar drawn longer', {max:C.playerHp, hp:P.hp, hud:g.hudState().hpMax}, C.playerHp===140 && P.hp===140 && g.hudState().hpMax===140);
  check('The thermos: the area starts with 20 above the bar', {extra:P.extra, hud:g.hudState().extra}, P.extra===20 && g.hudState().extra===20);
  P.invuln=0; P.setState('ground'); P.takeHit(b.x+1, b.z, 15, false, null); const a={hp:P.hp, extra:P.extra}; P.invuln=0; P.setState('ground'); P.takeHit(b.x+1, b.z, 15, false, null);
  check('A hit takes the thermos\'s health first, then the bar', {first:a, second:{hp:P.hp, extra:P.extra}}, a.hp===140 && a.extra===5 && P.hp===130 && P.extra===0);
  const PS=g.props; Object.assign(b,{x:-26.7,y:0,z:11.5,vx:0,vy:0,vz:0}); P.setState('ground'); P.yaw=Math.PI/2; P.invuln=0; const it=PS.spawn('stool',-26,0,11.5); g.press('KeyE'); g.manualStep(0.4);
  check('Tough hands: a stool picked up lasts 5 hits instead of 3', {held:P.prop===it, dur:it.durability}, P.prop===it && it.durability===5);
  g.combo.reset(); g.combo.add();
  check('Long combo: the combo timer lasts 2.7 s instead of 1.7', {t:g.combo.t}, Math.abs(g.combo.t-2.7)<1e-6);
  if(P.prop){ PS.drop(P); } Object.assign(b,{x:-20,y:0,z:5,vx:0,vy:0,vz:0}); P.setState('ground'); g.manualStep(0.1);
  const CS=g.coins; const n0=CS.coins.length; CS.drop(b.x+2.5, 0.6, b.z, 1); const coin=CS.coins.at(-1); coin.vx=coin.vz=0; coin.x=b.x+2.5; coin.z=b.z; const got0=CS.got; g.manualStep(1.5);
  check('Coin pull: a coin 2.5 m away flies to Kai and is picked up', {got:CS.got-got0}, CS.got-got0===1);
`]];
// 3) without the shop: nothing changes; coins survive a knockout and stop at 9,999; nothing bought = the old numbers
steps.base = [[lab, String.raw`
  check('With nothing bought: 100 health, no thermos, a 1.7 s combo', {max:C.playerHp, extra:P.extra||0}, C.playerHp===100 && !(P.extra>0));
  g.combo.reset(); g.combo.add(); const ct=g.combo.t;
  const CS=g.coins; Object.assign(b,{x:-20,y:0,z:5,vx:0,vy:0,vz:0}); P.setState('ground'); CS.drop(b.x+2.5, 0.6, b.z, 1); const coin=CS.coins.at(-1); coin.vx=coin.vz=0; coin.x=b.x+2.5; coin.z=b.z; const got0=CS.got; g.manualStep(1.5);
  check('Without coin pull a coin 2.5 m away stays where it fell; the combo lasts 1.7 s', {got:CS.got-got0, ct}, CS.got-got0===0 && Math.abs(ct-1.7)<1e-6);
  setSave(s=>{ s.coins=300; }); P.hp=1; P.invuln=0; P.setState('ground'); P.takeHit(b.x+1, b.z, 50, true, null); g.manualStep(4);
  check('A knockout takes no coins away', {coins:S.loadSave().coins}, S.loadSave().coins===300);
  setSave(s=>{ s.coins=9990; }); const top=S.addCoins(50);
  check('Coins stop at 9,999', {top}, top===9999);
`]];
// 4) a first run's coins, worked out from the build (every coin source, every scene)
const est = String.raw`
  const g=window.__kai, L=g.level, k='f25.count';
  const row={ scene:new URLSearchParams(location.search).get('area'),
    trail:(g.coins?g.coins.coins:[]).filter(c=>c.trail||c.air).reduce((a,c)=>a+(c.value||1),0),
    brk:(L.smashables||[]).filter(s=>s.kind==='breakable').length,
    thugs:(L.thugDefs||[]).filter(d=>!d.noCoins).length + (L.boss?1:0),
    spots:g.spotSys?g.spotSys.list.length:0,
    jobs:g.jobs?g.jobs.jobs.reduce((a,j)=>a+(j.coins||0),0):0,
    toys:g.toys?g.toys.toys.reduce((a,T)=>a+(T.kind==='arcade'?5:T.kind==='payphone'?3:T.kind==='cat'?1:0),0):0 };
  const all=JSON.parse(localStorage.getItem(k)||'[]'); all.push(row); localStorage.setItem(k, JSON.stringify(all));`;
const estRow = est + ' return row;';
steps.coins = [['http://localhost:5310/kai-stunts/index.html?area=1&test', estRow], ['http://localhost:5310/kai-stunts/index.html?area=chase&test', estRow], ['http://localhost:5310/kai-stunts/index.html?area=2&test', estRow], ['http://localhost:5310/kai-stunts/index.html?area=train&test', estRow], ['http://localhost:5310/kai-stunts/index.html?area=3&test', est + String.raw`
  ;
  const T2=window.T; const rows=JSON.parse(localStorage.getItem(k));
  // breakables: 30% drop coins, 2 on average; thugs 3 each (a boss 10: Bruiser, Lion, Twins, Head Chef, Leung = 5 named fights, +7 each over a thug)
  const parts={trail:0,brk:0,thugs:0,spots:0,jobs:0,toys:0}; for(const r of rows){ parts.trail+=r.trail; parts.brk+=Math.round(r.brk*0.3*2); parts.thugs+=r.thugs*3; parts.spots+=r.spots*20; parts.jobs+=r.jobs; parts.toys+=r.toys; }
  parts.named=5*7; const total=Object.values(parts).reduce((a,v)=>a+v,0);
  T2.check('A first run with every coin source gives between 1,000 and 1,300 (worked out from the build)', {total, parts}, total>=1000 && total<=1300);
  return T2.results;`]];
const out = [];
for (const [name, list] of Object.entries(steps)) {
  const job = [];
  list.forEach(([url, body], i) => {
    if (i === 0 && name !== 'coins') job.push({ url: url.replace('index.html', 'index.html') + '', wait: 1500 }, { js: `localStorage.removeItem('${KEY}'); return 1;` });
    job.push({ url, wait: 8000 }, { js: H, after: 50 });
    const last = i === list.length - 1;
    if (name === 'coins') job.push({ js: body + (last ? '' : ''), save: last ? `tools/checks/f25/r-${name}.json` : undefined });
    else job.push({ js: `${lib}; ${body}; return ${last ? 'T.results' : "'next'"};`, save: last ? `tools/checks/f25/r-${name}.json` : undefined });
  });
  fs.writeFileSync(`tools/checks/f25/job-${name}.json`, JSON.stringify(job));
}
