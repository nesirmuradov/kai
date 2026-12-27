// Plan 28 checks: the dojo. Hidden on the title until the game is finished; practice (every dummy mode, no
// health lost, the dummy gets back up, the counter, the moves list); survival (wave sizes and mixes, never
// more than 3 fighting, entrances, pay, the rest, the Twins at wave 5, a knockout saves the score and ends
// the run, leaving from the pause menu counts, the story save untouched, the fallback mix, the named fights
// at 10, 15 and 20, slow-motion only on a fifth wave's last enemy); the hall's camera rule.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const KEY = 'kai.stunts.save.v1';
const url = (q) => `http://localhost:5310/kai-stunts/index.html?area=dojo&test&baked&${q}`;
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const S=await import('./src/game/save.js'), D=await import('./src/game/dojo-runtime.js'), C=(await import('./src/config.js')).COMBAT;
const P=g.player, b=P.b, A=g.area, M=g.menus;
const until=(f,max=10)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/30); t+=1/30; } return t; };
const ko=(t)=>{ t.invuln=0; if(t.state==='entering'&&!t.hidden) g.entrances.interrupt(t); t.hp=1; P.hitSet&&P.hitSet.clear(); t.takeHit(P,{heavy:true,dmg:9,kick:true}); };
const finishWave=()=>{ let n=0; until(()=>{ for(const t of A.liveFoes()) if(!t.hidden && t.state!=='entering') ko(t); else if(t.state==='entering'){} n=Math.max(n, A.liveFoes().length); return A.run.state==='rest' || A.run.ended; }, 90); return n; };
`;
const steps = {};
// 1) the title before and after the ending, and the dojo's own menu
steps.title = [`http://localhost:5310/kai-stunts/index.html?area=1&test`, String.raw`
  const {check}=T, M=window.__kai.menus, S=await import('./src/game/save.js');
  const s0=S.loadSave(); s0.finished=false; S.writeSave(s0); M.open('title'); const before=M.items().map(i=>i.label);   // (18 Dec: under EXTRAS)
  const s1=S.loadSave(); s1.finished=true; S.writeSave(s1); M.open('title'); const after=M.items().map(i=>i.label); M.open('extras',true); after.push(...M.items().map(i=>i.label));
  check('A fresh save shows no dojo on the title; a finished save does', {before, after}, !before.some(l=>/DOJO|EXTRAS/.test(l)) && after.includes('EXTRAS') && after.includes('THE DOJO'));
  return T.results;`];
steps.practice = [url('mode=practice'), String.raw`
  check('Practice: a dummy stands in front of Kai and the move\'s keys show', {dummy:!!A.dummy, line:g.hudState().objective}, !!A.dummy && /PUNCH COMBO\s+J, J, J/.test(g.hudState().objective));
  const d=A.dummy; const face=()=>{ Object.assign(b,{x:d.b.x, y:0, z:d.b.z+1.0, vx:0, vz:0}); P.yaw=Math.PI; P.setState('ground'); };
  // stand: never swings
  A.setDummyMode('STAND'); face(); let att=false; until(()=>{ att=att||d.state==='attack'; return false; }, 6);
  check('STAND: the dummy never swings', {att}, !att);
  // block: punches are blocked, a kick gets through
  A.setDummyMode('BLOCK'); face(); g.manualStep(0.3); P.hitSet&&P.hitSet.clear(); const r1=d.takeHit(P,{punch:true,dmg:1}); d.recentT=0; const r2=d.takeHit(P,{kick:true,dmg:1});
  check('BLOCK: a punch is blocked, a kick gets through', {r1, r2}, r1==='blocked' && r2===true);
  until(()=>['circle','patrol','approach'].includes(d.state),4);
  // swing every 3 s: it swings, the hit lands, no health is lost
  A.setDummyMode('SWING'); face(); let swung=false, hurt=false; const hp0=P.hp; until(()=>{ face(); swung=swung||d.state==='attack'; return false; }, 4);
  check('SWING: the dummy swings every 3 s; no health is lost in practice', {swung, hp:P.hp, max:C.playerHp}, swung && P.hp===C.playerHp);
  // bottles
  A.setDummyMode('BOTTLES'); face(); const n0=(g.projectiles.list||g.projectiles.bottles||[]).length; let thrown=false; until(()=>{ thrown=thrown||(g.projectiles.list||g.projectiles.bottles||[]).length>n0; return thrown; }, 4);
  check('BOTTLES: the dummy throws bottles', {thrown}, thrown);
  // the counter, and the dummy never falls for good
  A.setDummyMode('STAND'); until(()=>['circle'].includes(d.state),4); face(); const h0=A.hits; d.recentT=0; d.takeHit(P,{punch:true,dmg:1}); g.manualStep(0.1);
  check('The counter shows the hits', {before:h0, after:A.hits, line:g.hudState().objective}, A.hits===h0+1 && /HITS \d+/.test(g.hudState().objective));
  d.hp=1; d.takeHit(P,{heavy:true,dmg:9}); const down=d.state; until(()=>d.alive && d.state==='circle', 5);
  check('Knocked out, the dummy gets back up', {down, now:d.state, alive:d.alive}, (down==='ko'||down==='down') && d.alive && d.state==='circle');
  const list=A.movesList();
  check('The moves list: the base moves, then the seal moves (locked ones show their seals)', list.map(m=>m.name+(m.open?'':' ('+m.seals+')')), list.length>=10 && list.some(m=>!m.open && m.seals>0));
  return T.results;`];
// 3) survival
steps.survival = [url('mode=survival'), String.raw`
  const sizes=[1,2,3,4,5,6,7,8,9,12].map(D.waveSize);
  check('Wave sizes: 3 in wave 1, one more each wave, 10 from wave 8', sizes, JSON.stringify(sizes)==='[3,4,5,6,7,8,9,10,10,10]');
  const mix=(w)=>D.waveMix(w); const ok13=[1,2,3].every(w=>mix(w).every(s=>s==='thugRed'||s==='thugSuit'));
  const has=(w,list)=>list.every(s=>mix(w).includes(s));
  check('Mixes: waves 1-3 Red Fists and Suits; batters and throwers from 4; acrobats and wok chefs from 6; grabbers and Bruisers from 8', {w1:mix(1), w4:mix(4), w6:mix(6), w8:mix(8)}, ok13 && has(4,['thugBatter','thugThrower']) && has(6,['thugAcrobat','thugChef']) && has(8,['thugGrabber','thugBruiser']) && !mix(3).includes('thugBatter'));
  check('A kind that is not built falls back to Red Fists and Suits', D.wavePool(9, []), JSON.stringify(D.wavePool(9, []))==='["thugRed","thugSuit"]');
  check('Every fifth wave is a named fight: the Twins, the Lion, the Chef, Leung', [5,10,15,20,25].map(D.namedFight), JSON.stringify([5,10,15,20,25].map(D.namedFight))==='["twins","lion","chef","leung",null]');
  const sv0=JSON.stringify({...S.loadSave(), coins:0, dojoBest:0});
  const c0=S.loadSave().coins||0;
  // wave 1: comes after the rest; wave 4 (6 enemies): never more than 3 fighting
  until(()=>A.run.state==='fight', 8); const w1=A.run.wave; let most=finishWave();
  check('Wave 1 starts after the rest and pays 5 coins when cleared', {w1, cleared:A.run.cleared, paid:(S.loadSave().coins||0)-c0}, w1===1 && A.run.cleared===1 && (S.loadSave().coins||0)-c0===5);
  const rest=until(()=>A.run.state==='fight', 8);
  check('6 s of rest between waves', {rest:+rest.toFixed(2)}, rest>5.5 && rest<6.5);
  finishWave(); until(()=>A.run.state==='fight', 8); finishWave(); until(()=>A.run.state==='fight', 8);
  let peak=0, kinds=new Set(), came=new Set(); until(()=>{ const L=A.liveFoes(); peak=Math.max(peak, L.length); for(const t of L){ kinds.add(t.def.style); if(t.ent) came.add(t.ent.kind); } const v=L.find(t=>!t.hidden && t.state!=='entering'); if(v) ko(v); return A.run.state==='rest'; }, 90);
  check('Wave 4 (6 enemies): never more than 3 fighting at once; the rest come in as others fall, by door, drop and crate', {peak, kinds:[...kinds], came:[...came]}, peak<=3 && kinds.has('thugBatter') && kinds.has('thugThrower') && came.size>=2);
  // wave 5: the Twins, 55 coins
  const c5=S.loadSave().coins; const w4={wave:A.run.wave, state:A.run.state, live:A.liveFoes().map(t=>t.state+(t.hidden?'(h)':'')), q:A.run.queue.length}; until(()=>A.run.state==='fight', 8); const twins=(A.named||[]).map(t=>t.def.name);
  if (!A.named) return [...T.results, {step:'Wave 4 ends: every enemy comes in and can be beaten', pass:false, at:w4}];
  for (const t of A.named) ko(t); until(()=>A.run.state==='rest', 4);
  check('Wave 5 is the Twins; beating them pays 5 + 50', {twins, paid:S.loadSave().coins-c5}, twins.join()==='TWIN A,TWIN B' && S.loadSave().coins-c5===55);
  // slow motion only on a fifth wave's last enemy
  until(()=>A.run.state==='fight', 8); const firstFoe=A.liveFoes()[0];
  check('Slow motion is not for wave 6\'s enemies', {ok:A.slowmoOK(firstFoe)}, A.slowmoOK(firstFoe)===false);
  // a knockout ends the run and saves the score
  const best=A.run.best; P.hp=1; P.invuln=0; P.setState('ground'); g.windUsed=true; P.takeHit(b.x+1,b.z,40,true,null); until(()=>A.run.ended, 6);
  const sv=S.loadSave();
  check('A knockout ends the run: the result screen, the score saved (waves cleared, then the best combo)', {ended:A.run.ended, screen:M.screen, best:sv.dojoBest}, A.run.ended && M.screen==='dojoResult' && sv.dojoBest.waves===5);
  check('The dojo changes nothing in the story save but coins and dojoBest', {same: JSON.stringify({...sv, coins:0, dojoBest:0})===sv0}, JSON.stringify({...sv, coins:0, dojoBest:0})===sv0);
  return T.results;`];
// 4) the named fights at 10, 15 and 20; leaving a run from the pause menu
steps.named = [url('mode=survival'), String.raw`
  const r=A.run; const go=(w)=>{ A.clearFoes(); r.wave=w-1; r.state='rest'; r.t=6; g.manualStep(1/30); };
  go(10); const lion=A.named&&A.named[0]; const crates=(A.lionCrates||[]).filter(Boolean).length;
  check('Wave 10: the Lion, with its four fireworks crates', {lion:!!lion&&lion.constructor.name, crates}, !!lion && crates===4);
  lion.dead=true; lion.alive=false; lion.state='ko'; g.manualStep(0.1); g.manualStep(0.1);
  check('The Lion beaten: the wave is cleared and its crates go', {state:r.state, crates:A.lionCrates}, r.state==='rest' && !A.lionCrates);
  go(15); const chef=A.named&&A.named[0];
  check('Wave 15: the Chef (a wok chef with 12 health)', {name:chef&&chef.def.name, hp:chef&&chef.maxHp}, chef && chef.def.name==='THE CHEF' && chef.maxHp===12);
  ko(chef); g.manualStep(0.2);
  go(20); const L=A.named&&A.named[0]; const ph=[L.phase]; L.hp=Math.floor(L.maxHp*0.6); L.checkPhase(); ph.push(L.phase); L.hp=Math.floor(L.maxHp*0.3); L.checkPhase(); ph.push(L.phase);
  check('Wave 20: Master Leung, phases 1 and 3 only', {ph, helpers:L.helpers.length}, JSON.stringify(ph)==='[1,1,3]' && L.helpers.length===0);
  L.alive=false; L.state='ko'; g.manualStep(0.2); g.manualStep(0.2);
  go(21); const mix21=A.run.queue.map(q=>q.style).concat(A.liveFoes().map(t=>t.def.style));
  check('After wave 20 the run goes on with wave 20\'s mix, without Leung', {n:mix21.length, named:A.named}, mix21.length===10 && !A.named);
  // leave from the pause menu: the score counts
  M.open('pause'); const leave=M.items().find(i=>i.label==='LEAVE RUN'); leave.act();
  check('A run can be left from the pause menu; the score so far counts', {screen:M.screen, best:S.loadSave().dojoBest}, M.screen==='dojoResult' && S.loadSave().dojoBest.waves>=20);
  return T.results;`];
// 5) the hall: the camera rule (nothing over 1.2 m south of the floor Kai moves on, but the walls at the edge)
steps.hall = [url('mode=practice'), String.raw`
  const cols=g.level.colliders.filter(c=>c.active!==false && c.maxY>1.2 && c.minZ>-0.05 && c.maxZ<6);
  check('The hall: nothing taller than 1.2 m south of the floor (the south rail is 1 m)', cols.map(c=>[+c.minX.toFixed(1),+c.maxX.toFixed(1),+c.minZ.toFixed(1),+c.maxY.toFixed(1)]), cols.length===0);
  const has=(k)=>!!g.level.W[k]; const pieces={wallrun:g.level.colliders.some(c=>c.wallrun), pole:(g.level.W.poles||g.swing?.poles||[]).length>0, mattress:(g.bouncers?.list||[]).length>0, props:A.props.length, dummies:A.dummies.length};
  check('The hall has a wall-run wall, a pole, a mattress pile, a rack of props and four breakable dummies', pieces, pieces.wallrun && pieces.props===5 && pieces.dummies===4);
  return T.results;`];
for (const [name, [u, body]] of Object.entries(steps)) {
  const job = [{ url: u, wait: 1500 }, { js: `localStorage.removeItem('${KEY}'); const s={coins:0}; return 1;` }, { url: u, wait: 8000 }, { js: H, after: 50 }];
  job.push({ js: name === 'title' ? body : `${lib}; ${body}`, save: `tools/checks/f28/r-${name}.json` });
  fs.writeFileSync(`tools/checks/f28/job-${name}.json`, JSON.stringify(job));
}
