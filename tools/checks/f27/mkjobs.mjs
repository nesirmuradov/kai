// Plan 27 checks: each of the six jobs is offered ("!" and "PSST! KID!"), asked (Q), accepted (Q again), won,
// failed and retried in its own area; carrying stops punches and a hit drops the load; a job can't start in a
// fight; a mission fight ends a job quietly (the mission line returns); walking away declines; a done job is
// saved and its giver says thanks; givers can't be hit.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, J=g.jobs, A=g.area, S=await import('./src/game/save.js');
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.hp=100; P.invuln=0; g.cam.snap(b.x,b.y,b.z); g.manualStep(0.05); };
const q=()=>{ g.press('KeyE'); g.manualStep(2/60); };
const job=(id)=>J.jobs.find(j=>j.id===id);
const toGiver=(id)=>{ const G=job(id).g; place(G.x, -G.z-0.9, G.y, 0); };
const ask=(id)=>{ toGiver(id); q(); const asked=J.asking===job(id); q(); return {asked, on:!!(J.cur&&J.cur.job.id===id), line:g.hudState().objective}; };
const coins=()=>S.loadSave().coins||0;
const paid=(id)=>{ const w=J.log.filter(l=>l.id===id && l.ev==='win').at(-1); return w?w.coins:0; };   // (the job's own payout: teleports also pick up trail coins)
`;
const jobs = {};
jobs.area1 = [`${base}?area=1&test&noextras&nohazards&noentrances&noslowmo`, String.raw`
  // the call: "!" over her head, "PSST! KID!" within 6 m
  const fong=job('cat').g; place(fong.x, -fong.z-8, fong.y); g.manualStep(0.2); const bang=fong.bang.visible; place(fong.x, -fong.z-4, fong.y); g.manualStep(0.2);
  check('A giver shows "!" and calls "PSST! KID!" when Kai comes within 6 m', {bang, said:g.banter.log.some(l=>l.event==='job')}, bang && g.banter.log.some(l=>l.event==='job'));
  // walking away declines
  toGiver('cat'); q(); const askedA=J.asking===job('cat'); place(fong.x, -fong.z-8, fong.y); g.manualStep(0.2);
  check('Q asks (a two-line request); walking away declines', {askedA, after:J.asking, lines:g.banter.cur&&g.banter.cur.lines}, askedA && J.asking===null);
  // the cat: accept, fail (60 s), retry, a hit drops her (she goes back to the roof), carrying stops punches, win
  let r=ask('cat'); const c0=coins();
  check('The cat: Q again accepts; the objective line shows the job and its timer', r, r.asked && r.on && /BRING THE CAT DOWN\s+60/.test(r.line));
  g.manualStep(60.5); const failed=!J.cur && J.log.at(-1).ev==='fail';
  r=ask('cat'); const cat=job('cat'); place(cat.home.x, -cat.home.z-0.6, cat.home.y, 0); q(); const held=J.carry&&J.carry.kind==='cat';
  g.press('KeyJ'); g.manualStep(2/60); const punched=P.state==='attack';
  P.takeHit(b.x+1,b.z,5,false,null); g.manualStep(0.1); const dropped=!J.carry, back=Math.hypot(cat.item.position.x-cat.home.x, cat.item.position.z-cat.home.z)<0.01;
  place(cat.home.x, -cat.home.z-0.6, cat.home.y, 0); q(); toGiver('cat'); q();
  const sv=S.loadSave();
  check('The cat: failed at 60 s ("MAYBE LATER."), retried at once; carrying her he cannot punch; a hit makes her jump back to the roof', {failed, held, punched, dropped, back}, failed && held && !punched && dropped && back);
  check('The cat: brought down: +40 coins, saved as done, and the mission line returns', {coins:paid('cat'), done:sv.jobs, line:g.hudState().objective, mission:A.objectiveLine()}, paid('cat')===40 && (sv.jobs||[]).includes('cat') && g.hudState().objective===A.objectiveLine());
  toGiver('cat'); q(); const thanks=g.banter.cur&&g.banter.cur.line;
  check('A done job\'s giver stays and says thanks', {thanks, bang:fong.bang.visible}, /THANK|GOOD|TEA/.test(thanks||'') && !fong.bang.visible);
  // the noodles: a slide spills the bowl (a fail); retried; delivered to the man on the roof
  r=ask('noodles'); const bowl=J.carry&&J.carry.kind==='bowl'; Object.assign(b,{vx:7.4,vz:0}); P.yaw=Math.PI/2; P.startSlide(); g.manualStep(0.1); const spilled=!J.cur && J.log.at(-1).ev==='fail';
  const c1=coins(); r=ask('noodles'); const to=job('noodles').to; place(to.x, -to.z-0.9, to.y, 0); q();
  check('Noodles: the bowl comes with the job; a slide spills it ("MAYBE LATER."); retried and taken up to the man on the roof: +45', {bowl, spilled, coins:paid('noodles'), done:(S.loadSave().jobs||[]).includes('noodles')}, bowl && spilled && paid('noodles')===45);
  // a job can't start in a fight; a mission fight ends one quietly
  const t=g.spawnThug({style:'thugRed', x:fong.x+2, y:fong.y, z:fong.z-1, patrol:[0,0.1], axis:'x', group:'zz'}); t.cool=999; S.markDone; const jd=job('cat'); jd.done=false; toGiver('cat'); q(); const busy=!J.cur && J.asking!==jd && /NOT NOW/.test(g.banter.cur&&g.banter.cur.line||'');
  t.alive=false; t.state='gone'; t.c.root.visible=false; g.manualStep(0.2); r=ask('cat'); const t2=g.spawnThug({style:'thugRed', x:b.x+3, y:b.y, z:b.z, patrol:[0,0.1], axis:'x', group:'market'}); t2.state='approach'; g.manualStep(0.1);
  check('A job cannot start with an enemy within 8 m; a mission fight that starts during a job ends it quietly, and the mission line returns', {busy, ended:!J.cur, ev:J.log.at(-1).ev, line:g.hudState().objective===A.objectiveLine()}, busy && !J.cur && J.log.at(-1).ev==='quiet' && g.hudState().objective===A.objectiveLine());
  t2.alive=false; t2.state='gone'; t2.c.root.visible=false;
  // (build step 25: plan 27's objective line once hid the HUD's message field; the area's radio lines must still show)
  A.msg={text:'TEST RADIO LINE', t:2}; const shownMsg=g.hudState().msg; A.msg=null;
  check('The area\'s radio lines still reach the HUD next to a job\'s line', {shownMsg}, shownMsg==='TEST RADIO LINE');
  // givers can't be hit
  P.hitSet.clear(); const n=g.strikeAt({x:fong.x,y:fong.y+1.2,z:fong.z},P,{heavy:true,dmg:2});
  check('Givers cannot be hit', {hits:n}, n===0);
`];
jobs.area2 = [`${base}?area=2&test&noextras&nohazards&noentrances&noslowmo`, String.raw`
  // closed until their places are open
  const thief=job('thief'), ice=job('ice'); g.manualStep(0.1); const shut=[thief.g.bang.visible, ice.g.bang.visible];
  for (const id of ['dining','kitchen']) { const o=A.tracker.objectives.find(x=>x.id===id); if(o) o.done=true; } A.L.gates.pier.unlocked=true;
  for (const id of ['dining','kitchen','bay','hall','pier']) A.groups[id]=A.groups[id]||[];   // (no group spawns round the givers while the jobs are tried)
  // (17 Dec, changed on purpose: the area's own thugs face a random way at the start, and one sometimes spotted Kai by the
  // thief's giver, which ends a job quietly by design; the jobs are tried with nobody about)
  g.thugs.forEach(t=>{ t.alive=false; t.state='gone'; t.c.root.visible=false; });
  g.manualStep(0.1);
  check('A job whose place is not open yet does not offer itself (the kitchen fight, the pier gate)', {shut, open:[thief.g.bang.visible, ice.g.bang.visible]}, !shut[0] && !shut[1] && thief.g.bang.visible && ice.g.bang.visible);
  // the thief: fail at 40 s, retry, catch him with a hit
  let r=ask('thief'); g.manualStep(40.5); const failed=!J.cur && J.log.at(-1).ev==='fail';
  const c0=coins(); r=ask('thief'); g.manualStep(1.0); const pos={...thief.pos}; let moved=Math.hypot(pos.x-thief.path[0].x, pos.z-thief.path[0].z);
  place(pos.x, -pos.z-0.8, 0.15, 0); P.hitSet.clear(); g.strikeAt({x:thief.pos.x, y:1.2, z:thief.pos.z}, P, {punch:true, dmg:1});
  check('Stop, thief!: he runs his loop (and fails at 40 s); retried, any hit catches him: +40', {failed, moved:+moved.toFixed(2), coins:paid('thief'), done:(S.loadSave().jobs||[]).includes('thief')}, failed && moved>2 && paid('thief')===40);
  // the vault over the banquet table
  r=0; const tj=thief; tj.done=false; ask('thief'); let maxY=0; until(()=>{ maxY=Math.max(maxY, tj.runner.root.position.y); return false; },16); J.fail(true);
  check('The thief vaults the banquet table on his loop', {maxY:+maxY.toFixed(2)}, maxY>1.0);
  // the ice: five crates kicked onto the sampan (one into the water first comes back)
  const c1=coins(); ask('ice'); const boat=ice.boat; const atPier=()=>Math.abs(boat.collider.maxZ - (-47.2))<0.05;
  until(()=>atPier(),20); const kick=(cr)=>{ place(cr.x, -cr.z-0.8, 0.15, Math.PI); P.hitSet.clear(); g.strikeAt({x:cr.x, y:0.6, z:cr.z}, P, {heavy:true, dmg:1}); };
  let loaded=0; for (const cr of ice.crates) { until(()=>atPier(),20); kick(cr); until(()=>cr.state!=='slide',3); if(cr.state==='loaded') loaded++; }
  check('Ice for the boat: kicked crates slide onto the sampan when it is at the pier; five loaded: +50', {loaded, coins:paid('ice'), cur:!!J.cur}, loaded===5 && paid('ice')===50);
`];
jobs.area3 = [`${base}?area=3&test&noextras&nohazards&noentrances&noslowmo`, String.raw`
  for (const k of ['tenement','balcony','scaffold','hotel','terrace']) A.groups[k]=A.groups[k]||[];   // (no roof group spawns while the jobs are tried)
  // lanterns: carry one at a time; a hit drops it; four hung: +50
  const L=job('lanterns'); const c0=coins(); ask('lanterns');
  const take=(l)=>{ place(l.m.position.x, -l.m.position.z-0.6, 3, 0); q(); };
  take(L.lanterns[0]); const held=J.carry&&J.carry.kind==='lantern'; P.takeHit(b.x+1,b.z,5,false,null); g.manualStep(0.1); const dropped=!J.carry && L.lanterns[0].state==='home';
  for (let i=0;i<4;i++){ const l=L.lanterns[i]; take(l); const h=L.hooks[i]; place(h.x, -h.z-0.9, h.y, 0); q(); }
  check('Lanterns up: one at a time; a hit drops it where he stands; four hung on the hooks: +50', {held, dropped, hung:L.hooks.filter(h=>h.full).length, coins:paid('lanterns')}, held && dropped && paid('lanterns')===50);
  // the gongs: fail at 30 s, retry, three hit: +60
  const G=job('gongs'); ask('gongs'); g.manualStep(30.5); const failed=!J.cur && J.log.at(-1).ev==='fail';
  const c1=coins(); ask('gongs'); for (const T of G.gongs) g.toys.hit(T);
  check('Ring the three gongs: failed at 30 s, retried, all three rung: +60', {gongs:G.gongs.length, failed, coins:paid('gongs')}, G.gongs.length===3 && failed && paid('gongs')===60);
`];
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/f27/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f27/r-${name}.json` }]));
