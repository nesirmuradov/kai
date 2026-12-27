// Plan 08 checks: the seal ladder (fresh save, unlocks at each count, saved, the banner, the HUD goal, the
// MOVES page), each new move in the lab (ground pound, spin kick, counter throw, second wind, the gold trail),
// the moves locked on a fresh save, and the old mission flows rerun with every move unlocked.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b;
const S=await import('./src/game/save.js');
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.invuln=0; P.hp=100; P.c.play('loco',{fade:0}); };
// a thug that takes hits, falls and gets up, but never walks or swings
const thug=(e,n,o={})=>{ const t=g.spawnThug({style:o.style||'thugRed', x:e, y:o.h||0, z:-n, patrol:[0,0.1], axis:'x', group:'f08', boss:o.boss, armor:o.armor}); t.cool=999;
  const u=t.update.bind(t); t.update=(dt,p)=>{ if(['patrol','approach','circle','attack','recover','windup','swingwind','open'].includes(t.state)){ t.state='patrol'; t.c.root.position.set(t.b.x,t.b.y,t.b.z); return; } u(dt,p); }; return t; };
const gone=(list)=>{ for(const t of list){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; };
`;
const jobs = {};

// ---------------------------------------------------------------- the ladder (Area 1, a fresh save)
jobs.ladder = [`${base}?area=1&test&noextras`, String.raw`
  const s0=S.loadSave();
  check('A fresh save has none of the moves (and the HUD goal is SEALS 0/2)', {moves:s0.moves, has:S.MOVE_LADDER.map(m=>S.hasMove(m.id)), goal:g.sealGoal, hud:g.hudState().sealGoal},
    s0.moves.length===0 && S.MOVE_LADDER.every(m=>!S.hasMove(m.id)) && JSON.stringify(g.hudState().sealGoal)==='[0,2]');
  // pick up two real seals: the second one teaches the rising kick
  const banners=[]; const hb=g.hud.banner.bind(g.hud); g.hud.banner=(t,s)=>{ banners.push(t); return hb(t,s); };
  for (const d of g.dragons.slice(0,2)) { Object.assign(b,{x:d.x,y:d.y,z:d.z,vx:0,vy:0,vz:0}); g.manualStep(2/60); }
  const s1=S.loadSave(), raw=JSON.parse(localStorage.getItem('kai.stunts.save.v1')||'{}');
  check('The second seal shows "NEW MOVE: RISING KICK - J, J, J, K" for 3 s (the game does not pause) and saves the move at once', {banners, moves:s1.moves, saved:raw.moves, paused:g.paused, t:g.hud.bannerMsg&&+g.hud.bannerMsg.sec},
    banners.length===1 && banners[0]==='NEW MOVE: RISING KICK - J, J, J, K' && (raw.moves||[]).join()==='riseKick' && !g.paused && g.hud.bannerMsg.sec===3);
  check('The HUD seal counter then shows the next goal: SEALS 2/5', {hud:g.hudState().sealGoal}, JSON.stringify(g.hudState().sealGoal)==='[2,5]');
  // a checkpoint restart (same path as a knockout) never takes a move away
  if (g.onPlayerDown) g.onPlayerDown(); g.manualStep(0.5);
  check('A checkpoint restart keeps the moves', {moves:S.loadSave().moves}, S.loadSave().moves.includes('riseKick'));
  // each line of the ladder at its count (seal totals faked in the save, then unlockMoves as after a pickup)
  const fake=(n)=>{ const s=S.loadSave(); s.moves=[]; s.districts.backstreets.seals=[]; s.districts.harbor.seals=[]; s.districts.rooftops.seals=[];
    for(let i=0;i<n;i++) s.districts[['backstreets','harbor','rooftops'][Math.floor(i/8)]].seals.push('F'+i); S.writeSave(s); return S.unlockMoves().map(m=>m.id); };
  const rows=[]; let ok=true;
  for (const [n, want] of [[1,''],[2,'riseKick'],[4,'riseKick'],[5,'riseKick,throw'],[7,'riseKick,throw'],[8,'riseKick,throw,pound'],[11,'riseKick,throw,pound'],[12,'riseKick,throw,pound,spinKick'],[15,'riseKick,throw,pound,spinKick'],[16,'riseKick,throw,pound,spinKick,counter'],[19,'riseKick,throw,pound,spinKick,counter'],[20,'riseKick,throw,pound,spinKick,counter,secondWind'],[23,'riseKick,throw,pound,spinKick,counter,secondWind'],[24,'riseKick,throw,pound,spinKick,counter,secondWind,gold']]) {
    fake(n); const got=S.loadSave().moves.join(); rows.push([n,got,S.sealGoal()]); if(got!==want) ok=false; }
  check('Each move unlocks at its count: 2 rising kick, 5 prop throw, 8 ground pound, 12 spin kick, 16 counter throw, 20 second wind, 24 the gold outfit', {rows}, ok);
  check('The HUD goal steps through 2, 5, 8, 12, 16, 20, 24 and stays 24/24 at the end', {rows:rows.map(r=>r[2].join('/'))}, rows.map(r=>r[2][1]).join()==='2,5,5,8,8,12,12,16,16,20,20,24,24,24' && rows[rows.length-1][2].join('/')==='24/24');
  // the MOVES page: keys for the ones owned, seals for the locked ones
  fake(8); const M=g.menus; M.open('pause'); const pauseRows=M.items().map(i=>i.label); M.open('moves', true); const moveRows=M.items().map(i=>i.value?i.label+"  "+i.value:i.label); M.close();   // (18 Dec: every move is listed, the seals' ones last)
  check('The pause menu has a MOVES page: every move, its keys, and how many seals the locked ones need', {pauseRows, moveRows},
    pauseRows.includes('MOVES') && moveRows.includes('RISING KICK') && moveRows.includes('GROUND POUND') && moveRows.includes('HURRICANE KICK  12 SEALS') && moveRows.includes('GOLD OUTFIT  24 SEALS') && moveRows.at(-1)==='BACK');
  // a save from before the ladder (seals but no moves) gets its moves at load, with no banner
  { const s=S.loadSave(); s.moves=[]; S.writeSave(s); }
`];
jobs.ladder2 = [`${base}?area=1&test&noextras`, String.raw`
  const banners=[]; const hb=g.hud.banner.bind(g.hud); g.hud.banner=(t,s)=>{ banners.push(t); return hb(t,s); }; g.manualStep(0.5);
  check('After a reload the moves are still there; an old save with seals but no moves gets them at load (no banner)', {moves:S.loadSave().moves, banners, goal:g.sealGoal}, S.loadSave().moves.join()==='riseKick,throw,pound' && banners.length===0 && g.sealGoal.join('/')==='8/12');
`];

// ---------------------------------------------------------------- the moves locked (the lab, a fresh save)
jobs.locked = [`${base}?area=lab&test&noextras`, String.raw`
  // L in the air from 3 m: no pound
  place(-23,28,3); P.setState('air'); P.t=0.5; g.press('KeyL'); g.manualStep(2/60); const st1=P.state;
  until(()=>b.grounded,3); g.manualStep(0.6);
  // K held after a kick: no spin
  place(-23,28,0); g.press('KeyK'); g.hold('KeyK',true); let spun=false; until(()=>{ if(P.state==='spin') spun=true; return false; },1.0); g.hold('KeyK',false); g.manualStep(0.5);
  // a parry then J: a plain punch (the double hit), no throw
  place(-23,28,0,Math.PI); const t=thug(-23,29.2); P.parry(t, P.yaw); g.manualStep(0.05); const hp0=t.hp; g.press('KeyJ'); g.manualStep(0.6);
  // a knockout: no second wind
  P.hp=10; const tk=g.takes; P.invuln=0; P.takeHit(b.x+1,b.z,20,true,null); g.manualStep(0.2);
  check('On a fresh save none of the new moves work: no pound, no spin kick, no counter throw, no second wind', {st1, spun, thrown:t.state, dmg:hp0-t.hp, hp:P.hp, wind:!!g.windUsed, takes:g.takes-tk},
    st1==='air' && !spun && t.state!=='thrown' && !t.throwLog && hp0-t.hp===2 && !g.windUsed);
  gone([t]);
`];

// ---------------------------------------------------------------- ground pound (lab, every move)
jobs.pound = [`${base}?area=lab&test&noextras&allmoves`, String.raw`
  // the pier, 3 m up: two thugs within 2 m, one at 3 m, and two crates (one within 2 m, one at 3 m)
  const near1=thug(-21.8,28), near2=thug(-23,26.3), far=thug(-26,28);
  const c1=g.breakables.addRuntime('crate',-23,0,-29.5), c2=g.breakables.addRuntime('crate',-20,0,-28);
  place(-23,28,3); P.setState('air'); P.t=0.5; b.grounded=false; g.press('KeyL'); g.manualStep(2/60); const st=P.state;
  until(()=>P.state!=='pound',3); g.manualStep(0.1);
  check('Ground pound: L in the air from 3 m slams him down', {st, after:P.state, log:P.poundLog}, st==='pound' && !!P.poundLog);
  check('Ground pound: the 2 m ring knocks down the two thugs inside it for 1 each; the one at 3 m is untouched', {n1:[near1.state,near1.maxHp-near1.hp], n2:[near2.state,near2.maxHp-near2.hp], far:[far.state,far.maxHp-far.hp]},
    near1.state==='down' && near2.state==='down' && near1.maxHp-near1.hp===1 && near2.maxHp-near2.hp===1 && far.maxHp-far.hp===0);
  check('Ground pound: it smashes the breakable inside the ring, not the one outside', {c1:c1.broken, c2:c2.broken}, c1.broken && !c2.broken);
  gone([near1,near2,far]); g.manualStep(0.5);
  // too low (1.0 m up), and too soon after leaving the ground: a normal fall
  place(-23,28,1.0); P.setState('air'); P.t=0.5; b.grounded=false; g.press('KeyL'); g.manualStep(2/60); const low=P.state; until(()=>b.grounded,2); g.manualStep(0.5);
  place(-23,28,3); P.setState('air'); P.t=0.05; b.grounded=false; g.press('KeyL'); g.manualStep(1/60); const soon=P.state; until(()=>b.grounded,2); g.manualStep(0.5);
  check('Ground pound: not from lower than 1.5 m, nor within 0.15 s of leaving the ground', {low, soon}, low==='air' && soon==='air');
  // a boss in the ring takes 1 standing
  const boss=thug(-21.8,28,{boss:true}); boss.hp=boss.maxHp=20; place(-23,28,3); P.setState('air'); P.t=0.5; b.grounded=false; g.press('KeyL'); g.manualStep(2/60); until(()=>P.state!=='pound',3); g.manualStep(0.1);
  check('Ground pound: a boss takes 1 and stays up', {st:boss.state, dmg:20-boss.hp}, boss.state!=='down' && 20-boss.hp===1);
  gone([boss]);
`];

// ---------------------------------------------------------------- spin kick
jobs.spin = [`${base}?area=lab&test&noextras&allmoves`, String.raw`
  place(-23,28,0,Math.PI);
  const a=thug(-23,26.9), c=thug(-21.85,28), d=thug(-23,29.15), far=thug(-25.4,28);
  for (const t of [a,c,d,far]) { t.hp=t.maxHp=10; }
  g.press('KeyK'); g.hold('KeyK',true); let t0=null, tEnd=null, el=0;
  until(()=>{ el+=1/60; if(P.state==='spin' && t0===null) t0=el; if(t0!==null && P.state!=='spin' && tEnd===null) tEnd=el; return tEnd!==null; },3); g.hold('KeyK',false); g.manualStep(0.3);
  check('Spin kick: K kept held after a kick turns into a full spin that hits everyone within 1.6 m for 2 (the one in front has had the first kick as well: 3, 18 Dec)', {dmg:[a,c,d].map(t=>10-t.hp), far:10-far.hp, t0:t0&&+t0.toFixed(2)}, t0!==null && [a,c].every(t=>10-t.hp===2) && 10-d.hp===3 && far.hp===10);
  check('Spin kick: it is a risk, with the spin and a 0.5 s recovery (about 0.95 s locked)', {locked:tEnd&&+(tEnd-t0).toFixed(2)}, tEnd!==null && tEnd-t0>0.9 && tEnd-t0<1.2);   /* (the short freeze of each hit counts too) */
  gone([a,c,d,far]); g.manualStep(0.4);
  // a tap of K is the normal kick
  place(-23,28,0); g.press('KeyK'); let spun=false; until(()=>{ if(P.state==='spin') spun=true; return false; },1.0); g.manualStep(0.4);
  // not with a pole-length prop in hand
  place(-23,28,0); P.prop={K:{reach:1.9}, kind:'pole', mesh:{visible:true}}; g.press('KeyK'); g.hold('KeyK',true); let spunPole=false; until(()=>{ if(P.state==='spin') spunPole=true; return false; },1.0); g.hold('KeyK',false); P.prop=null; g.manualStep(0.4);
  check('Spin kick: a tap of K stays the normal kick, and it never starts with a pole-length prop in hand', {spun, spunPole}, !spun && !spunPole);
  // a Suit can't block it; a boss takes 1
  const suit=thug(-23,29.15,{style:'thugSuit'}); suit.blockChance=1; suit.yaw=0; suit.hp=suit.maxHp=10; const boss=thug(-21.85,28,{boss:true}); boss.hp=boss.maxHp=20;
  place(-23,28,0,Math.PI); g.press('KeyK'); g.hold('KeyK',true); until(()=>P.state==='spin',1.5); const suit0=suit.hp; until(()=>P.state!=='spin',2); g.hold('KeyK',false); g.manualStep(0.3);
  check('Spin kick: a Suit (who blocks every punch here) cannot block it; a boss takes 1', {suit:suit0-suit.hp, boss:20-boss.hp}, suit0-suit.hp===2 && 20-boss.hp===1);
  gone([suit,boss]);
`];

// ---------------------------------------------------------------- counter throw
jobs.counter = [`${base}?area=lab&test&noextras&allmoves`, String.raw`
  // a parry, then J: he flies about 4 m the way Kai faces, knocking down a thug in his path and breaking a crate where he lands
  place(-23,27,0,Math.PI); const t=thug(-23,28.2), inPath=thug(-23,30.2); const crate=g.breakables.addRuntime('crate',-23,0,-32.3);
  P.yaw=Math.PI; P.parry(t, Math.PI); g.manualStep(0.05); const hp0=t.hp; g.press('KeyJ'); until(()=>t.state==='thrown',0.5); const st=t.state;
  until(()=>t.state!=='thrown',2); g.manualStep(0.3);
  check('Counter throw: J right after a parry throws the staggered thug about 4 m the way Kai faces', {st, log:t.throwLog, after:t.state, n:+(-t.b.z).toFixed(2)}, st==='thrown' && t.throwLog && t.throwLog.dist>3.4 && t.throwLog.dist<4.6);
  check('Counter throw: he takes 2 and lands knocked down; the thug he flies into is knocked down; the crate where he lands breaks', {dmg:hp0-t.hp, st:t.state, inPath:inPath.state, crate:crate.broken},
    hp0-t.hp===2 && t.state==='down' && inPath.state==='down' && crate.broken);
  gone([t,inPath]); g.manualStep(0.3);
  // K after a parry is still the double hit
  place(-23,27,0,Math.PI); const k=thug(-23,28.1); k.hp=k.maxHp=10; P.parry(k, Math.PI); g.manualStep(0.05); g.press('KeyK'); g.manualStep(0.8);
  check('K after a parry is still the double-damage hit (no throw)', {dmg:10-k.hp, st:k.state}, 10-k.hp===4 && !k.throwLog);
  gone([k]); g.manualStep(0.3);
  // not the Iron Vest, the grabber or a boss: the parry still staggers them, J is the double punch
  const rows=[];
  for (const [style,o] of [['thugBruiser',{}],['thugGrabber',{}],['thugRed',{boss:true}]]) {
    place(-23,27,0,Math.PI); const x=thug(-23,28.1,{style,...o}); if(style==='thugBruiser'){ x.armor=x.armor||2; } x.hp=x.maxHp=20; P.parry(x, Math.PI); g.manualStep(0.05); const was=x.state; g.press('KeyJ'); g.manualStep(0.6);
    rows.push([style, o.boss?'boss':'', was, !!x.throwLog, 20-x.hp]); gone([x]); g.manualStep(0.3); }
  check('Counter throw: never the Iron Vest, the grabber or a boss (the parry still staggers them; J is the double punch)', {rows}, rows.every(r=>r[2]==='stagger' && !r[3] && r[4]===2));
  // thrown off the pier's north edge into the water: rung out
  place(-23,31.6,0,Math.PI); const w=thug(-23,32.8); P.parry(w, Math.PI); g.manualStep(0.05); g.press('KeyJ'); until(()=>w.ringOut || !w.alive,3); g.manualStep(0.3);
  check('Counter throw: toward the water he is rung out', {ring:w.ringOut, alive:w.alive}, w.ringOut==='water');
`];

// ---------------------------------------------------------------- second wind and the gold trail
jobs.wind = [`${base}?area=1&test&noextras&allmoves`, String.raw`
  check('Second wind: the HUD shows a small heart while it is unused', {wind:g.hudState().wind}, g.hudState().wind===true);
  P.hp=10; P.invuln=0; const tk=g.takes; const r1=P.takeHit(b.x+1,b.z,20,true,null); g.manualStep(0.1);
  check('Second wind: the first knockout becomes a stand-up with 30% health (no take)', {hp:P.hp, takes:g.takes-tk, used:g.windUsed, heart:g.hudState().wind}, P.hp===30 && g.takes===tk && g.windUsed===true && g.hudState().wind===false);
  P.hp=10; P.invuln=0; P.takeHit(b.x+1,b.z,20,true,null); g.manualStep(0.6);
  check('Second wind: only once per area (the next knockout is the normal one: a take, back to the checkpoint)', {hp:P.hp, takes:g.takes-tk}, g.takes===tk+1);
`];
jobs.windchase = [`${base}?area=chase&test&noextras&allmoves`, String.raw`
  check('Second wind: never in the chase (no heart there)', {no:!!g.noSecondWind, wind:g.hudState().wind}, g.noSecondWind===true && !g.hudState().wind);
`];
jobs.gold = [`${base}?area=lab&test&allmoves`, String.raw`
  // the lab's tagged wall (plan 02's check): a run along it leaves gold sparkles
  const before=g.fx.pool.filter(p=>p.life>0 && p.m.material===g.fx.mats.gold).length; let maxGold=0, wr=false;
  T.tp(-29.6,-1.45,1.2,Math.PI/2); g.manualStep(0.15); g.hold('KeyD',true); let jumped=false, t=0, jt=0;
  while(t<3){ if(!jumped && b.x>=-27.3){ g.hold('Space',true); g.press('Space'); jumped=true; g.hold('KeyW',true); } g.manualStep(1/60); t+=1/60; if(P.state==='wallRun'){ wr=true; maxGold=Math.max(maxGold, g.fx.pool.filter(p=>p.life>0 && p.m.material===g.fx.mats.gold).length); } if(jumped && (jt+=1/60)>0.3 && (P.state==='ground'||P.state==='land') && b.grounded) break; }
  for (const k of ['KeyD','KeyW','Space']) g.hold(k,false);
  check('All 24 seals: a gold trail on the wall run', {wr, before, maxGold}, wr && maxGold>before+3);
`];

for (const [name, [url, body]] of Object.entries(jobs)) {
  const keep = name === 'ladder2';   // the reload keeps the save the ladder job left
  fs.writeFileSync(`tools/checks/f08/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `${keep ? '' : "localStorage.removeItem('kai.stunts.save.v1');"} ${lib}; ${body}; return T.results;`, save: `tools/checks/f08/r-${name}.json` }]));
}
// the ladder and its reload in one browser (same profile, same save)
const L1 = JSON.parse(fs.readFileSync('tools/checks/f08/job-ladder.json')), L2 = JSON.parse(fs.readFileSync('tools/checks/f08/job-ladder2.json'));
fs.writeFileSync('tools/checks/f08/job-ladder.json', JSON.stringify([...L1, ...L2]));
fs.unlinkSync('tools/checks/f08/job-ladder2.json');

// ---------------------------------------------------------------- the old mission flows with every move unlocked
const flows = [];
for (const a of ['a1', 'a2', 'a3']) {
  const src = JSON.parse(fs.readFileSync(`tools/checks/${a}/flow.json`, 'utf8'));
  let part = 0;
  for (const j of src) {
    // (second wind counted as spent: it turns these flows' deliberate knockouts into stand-ups, by design; its own checks are above)
    if (j.url) { flows.push({ url: j.url.replace('&test', '&test&allmoves'), wait: j.wait }, { js: 'window.__kai.windUsed = true; return 1;', after: 20 }); continue; }
    if (j.out) continue;
    if (j.save) { part++; flows.push({ js: j.js, save: `tools/checks/f08/flowall-${a}-${part}.json` }); continue; }
    flows.push(j);
  }
}
fs.writeFileSync('tools/checks/f08/job-flows.json', JSON.stringify(flows));
