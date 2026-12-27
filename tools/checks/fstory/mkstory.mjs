// 18 Dec 2026, the user: cutscenes at the start and end of every level, a tutorial when Area 1 starts, every move in the menu
// later on, and a menu in order ("too many selections on the escape menu. Settings should be on settings").
import fs from 'node:fs';
import { bannedWord, shown } from '../../../src/game/strings.js';
import { STORY } from '../../../src/game/story.js';
import { MOVES, LESSONS } from '../../../src/game/movelist.js';
const R0 = [], ck = (step, at, pass) => R0.push({ step, pass: !!pass, at });
const fake = { player: { b: { x: 0, y: 0, z: 0 } }, level: { storyRefs: { kaiStart: { x: 0, y: 0, z: 0 }, finish: { x: 0, y: 0, z: 0 }, restaurantDoor: { x: 0, y: 0, z: 0 } }, train: { engine: 5, carX: () => 0 } }, area: {} };
const scenes = Object.entries(STORY).map(([k, f]) => [k, f(fake)]);
const want = ['1:start', '1:end', 'chase:start', 'chase:end', '2:start', '2:end', 'train:start', 'train:end', '3:start'], bosses = ['1:lion', '1:vest', '1:vestEnd', '2:chef', '2:chefEnd', '2:twins', '2:twinsEnd', 'train:grabber', '3:hook', '3:leung', '3:leungEnd'];
ck('Every mini boss and boss has his own opening scene, the big ones a closing one too', bosses.filter((w) => !STORY[w]), bosses.every((w) => STORY[w]));
ck('Every level has an opening and a closing scene (Area 3 closes with the ending)', scenes.map((s) => s[0]), want.every((w) => STORY[w]));
const words = [...scenes.flatMap(([k, s]) => [...s.lines.map((l) => [k, l.text]), ...(s.card ? [[k, s.card.text], [k, s.card.sub]] : [])]), ...MOVES.flatMap((m) => [['move', m.name], ['move', m.how]]), ...LESSONS.flatMap((l) => [['lesson', l.title], ['lesson', l.note || '']])];
ck('No line gives the twist away, and none is changed by the word rules', words.filter(([, t]) => bannedWord(t) || shown(t) !== t), words.every(([, t]) => !bannedWord(t) && shown(t) === t));
ck('Each scene is 5 to 32 s, and every line has time to be read', scenes.filter(([, s]) => s.len > 32 || s.len < 5 || s.lines.some((l) => l.sec * 20 < l.text.length - 14 || l.t + l.text.length / 42 > s.len)).map((s) => s[0]), scenes.every(([, s]) => s.len >= 5 && s.len <= 32 && s.lines.every((l) => l.sec * 20 >= l.text.length - 14 && l.t + l.text.length / 42 <= s.len)));
fs.writeFileSync(new URL('./r-words.json', import.meta.url), JSON.stringify(R0));

const base = 'http://localhost:5310/kai-stunts/index.html';
const pre = `const g=__kai; g.manual=true; const R=[]; const check=(step,at,pass)=>R.push({step,pass:!!pass,at}); const run=(s)=>{ for(let i=0;i<s*30;i++) g.manualStep(1/30); }; const sleep=(ms)=>new Promise(r=>setTimeout(r,ms));`;
const job = (name, url, js) => fs.writeFileSync(new URL(`./job-${name}.json`, import.meta.url), JSON.stringify([{ url: base + url, wait: 2500 }, { js: 'const g=window.__kai; g.manual=true; for(let i=0;i<200&&!g.ready;i++) await new Promise(r=>setTimeout(r,100)); return g.ready', after: 600 }, { js: pre + js + ' return R;', save: `tools/checks/fstory/r-${name}.json` }]));
// each level: the scene plays through, then the level starts with Kai where he should be and nothing left behind
for (const [a, end] of [['1', "Object.assign(b,{x:3,y:0,z:-59})"], ['2', "Object.assign(b,{x:4.5,y:0.15,z:-45})"], ['train', "Object.assign(b,{x:83.5,y:0,z:0})"], ['3', null], ['chase', 'const f=g.level.storyRefs.finish; Object.assign(b,{x:f.x,y:0,z:f.z})']]) {
  job('area-' + a, `?area=${a}&test&story&noextras`, `
  const b=g.player.b, S=g.level.spawn, n0=g.level.lights.length;
  check('${a}: the opening scene plays first', {cut:g.cut&&g.cut.def.id, area:g.area.elapsed}, g.cut && g.cut.def.id==='${a}:start');
  const st=g.hudState(); check('${a}: nothing of the play screen shows over it', {cut:!!st.cut}, !!st.cut);
  const t0=g.cut.t, x0=b.x; for(let i=0;i<33*30&&g.cut;i++) g.manualStep(1/30); check('${a}: it ends by itself', {left:!!g.cut}, !g.cut);
  if('${a}'==='1'){ check('1: the first time, the lessons come next, and the game waits', {screen:g.menus.screen, paused:g.paused}, g.menus.screen==='tutorial' && g.paused);
    const seen=[]; for(let i=0;i<8&&g.menus.screen;i++){ await sleep(120); seen.push(g.studio.id); g.press('Space'); } check('1: five lessons with Kai showing the moves, then play', {seen, paused:g.paused, learned:JSON.parse(localStorage.getItem(Object.keys(localStorage).find(k=>/kai/i.test(k)))||'{}').settings?.learned}, seen.length===5 && !g.paused && !g.studio.on); }
  run(0.2); check('${a}: then the level starts, Kai on his mark', {d:+Math.hypot(b.x-S.x,b.z-S.z).toFixed(2), st:g.player.state, over:!!g.cam.override && '${a}'!=='chase'}, Math.hypot(b.x-S.x,b.z-S.z)<1.6 && (!g.cam.override||'${a}'==='chase'));
  check('${a}: no figure or light of the scene is left', {lights:g.level.lights.length-n0}, g.level.lights.length<=n0);
  const vis=g.thugs.filter(t=>t.alive&&!t.hidden&&t.state!=='gone'&&!t.c.root.visible).length; check('${a}: the level\\'s own people are back', {hidden:vis}, vis===0);
  ${end ? `${end}; g.area.finish(); run(0.1); check('${a}: the closing scene comes before the clear card', {cut:g.cut&&g.cut.def.id, menu:g.menus.screen}, g.cut && g.cut.def.id==='${a}:end' && g.menus.screen!=='clear');
  g.press('Space'); run(0.2); const early=!!g.cut; for(let i=0;i<6;i++){ g.press('KeyJ'); run(0.2); } const mashed=!!g.cut; g.press('Space'); run(0.1); await sleep(200); check('${a}: SPACE skips it (not in the first moment, and mashing J never does), then the card', {early, mashed, cut:!!g.cut, menu:g.menus.screen}, early && mashed && !g.cut && g.menus.screen==='clear');` : ''}`);
}
job('off', '?area=1&test&noextras', `check('The checks run without scenes (?test)', {cut:!!g.cut, screen:g.menus.screen}, !g.cut && !g.menus.screen);`);
job('menus', '?area=1&test&noextras', `
  const M=g.menus, L=()=>M.items().map(i=>i.label);
  g.press('Escape'); const p=L(); check('Esc: six rows, no switches or volumes among them', p, p.join()==='RESUME,RESTART CHECKPOINT,MOVES,CHALLENGES,SETTINGS,MAIN MENU' && !M.items().some(i=>i.bar||i.adjust));
  M.open('options',true); const it=M.items(); check('SETTINGS has every switch, in three groups', it.map(i=>(i.head?i.head+': ':'')+i.label), it.filter(i=>i.head).map(i=>i.head).join()==='SOUND,PICTURE,GAME' && it.filter(i=>i.bar).length===2 && it.filter(i=>i.adjust).length===7);
  const was=it[5].value; it[5].act(); check('A switch there works', {was, now:M.items()[5].value}, M.items()[5].value!==was); M.items()[5].act();
  M.back(); check('Esc goes back to the pause menu', M.screen, M.screen==='pause');
  M.sel=5; g.press('Enter'); check('MAIN MENU asks first', {screen:M.screen, rows:L()}, M.screen==='leave' && L()[0]==='STAY'); M.back();
  M.open('moves',true); const mv=M.items(); check('MOVES lists every move, the locked ones with their seals', mv.length, mv.length===21 && mv.filter(i=>/SEALS/.test(i.value||'')).length===7);
  const bad=[]; const kai0=g.player.c.current; for(let i=0;i<mv.length-1;i++){ M.sel=i; await sleep(60); g.studio.t=0; let ok=g.studio.on && g.studio.id===mv[i].move.id; let lo=99, played=new Set(); for(let k=0;k<150;k++){ g.studio.update(1/30); played.add(g.studio.kai.current); lo=Math.min(lo,g.studio.kai.root.position.y+300); } if(!ok||lo<-0.01||!g.studio.plan.steps.length||![...played].some(m=>m===mv[i].move.demo.steps.at(-1).m)) bad.push([mv[i].label,ok,lo,[...played].join()]); }
  check('Kai shows each of them live', bad, bad.length===0);
  check('The game\\'s own Kai is left alone', {was:kai0, now:g.player.c.current}, kai0===g.player.c.current);
  M.back(); await sleep(80); check('Back: the little room is put away', {on:g.studio.on, over:!!g.cam.override}, !g.studio.on && !g.cam.override);
  M.close(); g.paused=false; M.open('title'); const t=L(); check('Title: short, in order', t, t.includes('MOVES') && t.includes('SETTINGS') && !t.some(x=>/DOJO|ENDING|OPTIONS/.test(x)) && t.length<=7);`);

// the bosses' scenes, started by the game itself: once each, with acting (never the idle clip), then the fight goes on
const boss = (name, area, when, at, go, o = {}) => job('boss-' + name, `?area=${area}&test&story&noextras`, `
  const b=g.player.b; for(let i=0;i<4;i++){ if(g.cut) g.cut.end(); } if(g.menus.isOpen()&&g.menus.endTutorial) g.menus.endTutorial(); g.paused=false; ${o.pre || ''}
  Object.assign(b,{x:${at[0]},y:${at[1]},z:${at[2]},vx:0,vy:0,vz:0,grounded:true}); g.player.setState('ground'); g.player.hp=100; g.player.invuln=99; g.manualStep(0.1);
  ${go} let t=0; while(!(g.cut&&g.cut.def.id==='${area}:${when}')&&t<${o.within || 4}){ g.manualStep(1/30); t+=1/30; if(g.cut&&g.cut.def.id!=='${area}:${when}') g.cut.end(); g.player.invuln=9; }
  check('${name}: the scene starts by itself', {t:+t.toFixed(1), cut:g.cut&&g.cut.def.id}, g.cut && g.cut.def.id==='${area}:${when}');
  if(g.cut){ const was={...g.cut.was}, idle=new Set(), acts=new Set(); let k=0; while(g.cut&&k<1000){ for(const [id,a] of Object.entries(g.cut.people)){ const c=a.c.current; if((c==='idle'||c==='loco')&&!a.path) idle.add(id+':'+c); if(/^act_/.test(c)) acts.add(c.slice(4)); } g.manualStep(1/30); k++; }
    check('${name}: nobody stands in the idle clip, everyone acts', {idle:[...idle], acts:[...acts]}, idle.size===0 && acts.size>=3);
    check('${name}: Kai is back where he was, and the game goes on', {d:+Math.hypot(b.x-was.x,b.z-was.z).toFixed(2), st:g.player.state, over:!!(g.cam.override&&!g.moments.active), lines:g.story.log.length}, Math.hypot(b.x-was.x,b.z-was.z)<1.2 && !g.cut);
    const e0=g.area.elapsed; g.manualStep(0.5); check('${name}: the level runs again', {e0, e1:g.area.elapsed}, g.area.elapsed>e0);
    const n=g.story.log.length; ${o.again || go.replace(/^.*?;/, '')} g.manualStep(0.6); g.tell('${when}'); g.manualStep(0.4); check('${name}: it plays only once', {n, now:g.story.log.length}, g.story.log.length===n); }`);
boss('The Lion', '1', 'lion', [25.5, 0.15, -14], 'g.area.startLion();', { again: ' ' });
boss('Iron Vest', '1', 'vest', [1, 0, -50], "g.area.relaySmashed();", { again: ' ' });
boss('Iron Vest beaten', '1', 'vestEnd', [1, 0, -44], "g.area.spawnGroup('bruiser'); g.area.bruiserDown(g.thugs.find(t=>t.name==='IRON VEST'));", { again: ' ' });
boss('Head Chef', '2', 'chef', [21, 0.15, 1], 'g.area.startHeadChef();', { again: ' ' });
boss('Head Chef beaten', '2', 'chefEnd', [21, 0.15, 1], 'g.area.startHeadChef(); g.area.headChefDown();', { again: ' ', within: 6 });
boss('The Twins', '2', 'twins', [-21.8, 5.6, -27.6], 'g.area.lockSmashed();', { again: ' ' });
boss('The Twins beaten', '2', 'twinsEnd', [-8, 0.15, -14], 'g.area.lockSmashed(); g.area.bossDone(g.area.bosses[0]);', { again: ' ', within: 6 });
boss('The Grabber', 'train', 'grabber', [1.2, 0, 0], 'const T=g.level.train; Object.assign(b,{x:T.carX(T.engine)+1.2,y:0,z:0}); g.area.reached=T.engine-1; g.area.enterCar(T.engine);', { again: ' ' });
boss('Hook', '3', 'hook', [-19, 7, -18], 'g.area.startHook();', { again: ' ' });
boss('Master Leung', '3', 'leung', [0, 16.5, -51], 'g.area.spawnLeung();', { again: ' ', within: 8 });
boss('Master Leung beaten', '3', 'leungEnd', [0, 16.5, -51], 'g.area.spawnLeung(); g.area.startFight(); g.area.leungDown(g.area.leung);', { again: ' ', within: 8 });
