// Plan 01 part 2 checks (Area 3): the reveal after the third tin on a fresh save (the film words hidden until
// "CUT!", its beats at their times, the set hidden until the pull-back, Kai unhurt, not skippable the first
// time), `finished` and film mode saved, then the totals; the second time the tin goes straight to the totals;
// the title menu's ENDING plays it again and can be skipped; FILM MODE in the options.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, A=g.area, E=g.endingSys, Str=await import('./src/game/strings.js'), Sv=await import('./src/game/save.js');
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; };
// win the duel and stand by the tin
const toTin=()=>{ A.gensDone=()=>true; A.gauntletDone(); A.spawnLeung(); place(0,49.5,16.5); until(()=>A.duel==='fight',3); P.invuln=1e9; const L=A.leung; L.hp=1; L.takeHit(P,{dmg:5,heavy:true}); until(()=>A.duel==='won' && A.reel,4); const r=A.reel; place(r.x,-r.z,16.5); g.manualStep(2.0); until(()=>g.hitStop<=0,3); g.manualStep(0.05); return r; };   // (after the K.O.'s freeze-frame)
`;
const jobs = {};
jobs.first = [`${base}?area=3&test&noextras&nohazards&noentrances`, String.raw`
  const film0=Str.filmMode(), fin0=!!Sv.loadSave().finished;
  const r=toTin(); const words=[]; const hp=g.hud.popup.bind(g.hud); g.hud.popup=(t,c)=>{ words.push(Str.shown(String(t))); return hp(t,c); };
  g.press('KeyE'); g.manualStep(2/60);
  check('A fresh save is in the cover story (film mode off), and the third tin starts the reveal', {film0, fin0, active:!!(g.ending&&g.ending.active), got:r.got}, film0===false && !fin0 && g.ending && g.ending.active && r.got);
  const tl={}; const at=(k)=>{ if(tl[k]===undefined) tl[k]=+E.t.toFixed(2); };
  let setEarly=false, hurt=false, skipTried=false, distMax=0;
  until(()=>{ const t=E.t;
    if(Str.filmMode()) at('film'); if(g.pipe.makingOf) at('look'); if(E.set.visible) at('set'); if(t<24 && E.set.visible) setEarly=true;
    if(E.leung && E.leung.c.current==='getUp') at('leungUp'); if(E.camDist>21.5) at('high');   /* (17 Dec, changed on purpose: the pull-back is 22 m now, review 1) */ distMax=Math.max(distMax,E.camDist||0);
    if(E.lines.some(l=>/NO WIRES/.test(l.text))) at('wires'); if(t>=41) at('credits');
    if(t>8 && !skipTried){ skipTried=true; g.press('Space'); }   // not skippable the first time
    if(t>1 && P.takeHit(b.x+1,b.z,40,true,null)===true) hurt=true;
    return !g.ending; },95);
  check('The reveal\'s beats come in order: CUT! and film mode at 3.5 s, the camcorder look at 4.5 s, Leung up at 5 s, the actors talk, the set at 24 s, 22 m up by 32 s, "NO WIRES" at 33.5 s, the credits at 41 s (18 Dec)', {tl, distMax:+distMax.toFixed(1)},
    Math.abs(tl.film-3.5)<0.05 && Math.abs(tl.look-4.5)<0.05 && Math.abs(tl.leungUp-5)<0.1 && Math.abs(tl.set-24)<0.05 && tl.high<=32.1 && Math.abs(tl.wires-33.5)<0.05 && Math.abs(tl.credits-41)<0.05);
  check('The film set stays hidden until the pull-back; no film word shows before CUT! (the pop-ups)', {setEarly, words}, !setEarly && words.every(w=>!Str.bannedWord(w)));
  check('Nothing hurts Kai during the reveal, and the first time it cannot be skipped (it runs the full 81 s)', {hurt, skipTried, log:E.log.map(l=>l[0])}, !hurt && skipTried && E.log.at(-1)[0]==='end' && E.log.at(-1)[2]===false);
  const sv=JSON.parse(localStorage.getItem('kai.stunts.save.v1')||'{}');
  check('At the end: finished saved, film mode on now but not saved for later (18 Dec: Mei in the levels), the marquee shows the real title, then the totals (the credits)', {finished:sv.finished, filmNow:Str.filmMode(), filmMode:sv.filmMode, marquee:E.marqueeFlipped, clear:!!g.clear, credits:g.clear&&g.clear.credits, film:Str.filmMode()}, sv.finished===true && sv.filmMode!==true && E.marqueeFlipped && g.clear && g.clear.credits && Str.filmMode());
`];
jobs.second = [`${base}?area=3&test&noextras&nohazards&noentrances`, String.raw`
  // a save that has seen it: the tin goes straight to the totals
  { const s=Sv.loadSave(); s.finished=true; s.filmMode=true; Sv.writeSave(s); }
  const r=toTin(); g.press('KeyE'); g.manualStep(3/60);
  check('Seen before, the reveal still plays (18 Dec: it used to jump to the totals)', {ending:!!g.ending, clear:!!g.clear}, !!g.ending && !g.clear);
  for(let i=0;i<12;i++){ g.press('KeyJ'); g.manualStep(0.25); } check('... mashing J does not skip it', {ending:!!g.ending}, !!g.ending);
  g.press('Space'); g.manualStep(0.1); check('... SPACE does, to the totals', {ending:!!g.ending, clear:!!g.clear}, !g.ending && !!g.clear);
`];
jobs.menu = [`${base}?area=3&test&noextras&nohazards&noentrances`, String.raw`
  { const s=Sv.loadSave(); s.finished=true; s.filmMode=true; Sv.writeSave(s); }
  const M=g.menus; M.open('title'); const title=M.items().map(i=>i.label); M.open('extras',true); title.push(...M.items().map(i=>i.label)); M.open('options'); const opts=M.items().map(i=>i.label); M.close();
  const fresh=(()=>{ const s=Sv.loadSave(); s.finished=false; Sv.writeSave(s); M.open('title'); const l=M.items().map(i=>i.label); M.open('options'); const o=M.items().map(i=>i.label); M.close(); s.finished=true; Sv.writeSave(s); return {l,o}; })();
  check('After the ending the title menu has EXTRAS (with the ending) and SETTINGS has FILM MODE (neither before)', {title, opts, fresh}, title.includes('EXTRAS') && title.includes('WATCH THE ENDING') && opts.some(o=>/^FILM MODE/.test(o)) && !fresh.l.includes('EXTRAS') && !fresh.o.some(o=>/^FILM MODE/.test(o)));
`];
jobs.staged = [`${base}?area=3&test&noextras&nohazards&noentrances&ending&play`, String.raw`
  // ENDING from the title (a save that has seen it): it plays from the summit in the morning, and J skips it
  g.manualStep(2); const on=!!(g.ending&&g.ending.active), canSkip=E.canSkip, morning=g.weather.sun;
  g.press('Space'); g.manualStep(3/60);
  check('ENDING from the title menu plays the reveal from the summit in the morning, and (seen before) SPACE skips it to the credits', {on, canSkip, morning, after:!!g.ending, clear:!!g.clear, finished:Sv.loadSave().finished}, on && canSkip && morning>=1 && !g.ending && !!g.clear && Sv.loadSave().finished===true);
`];
for (const [name, [url, body]] of Object.entries(jobs)) {
  const pre = name === 'first' ? "localStorage.removeItem('kai.stunts.save.v1');" : name === 'staged' ? '' : "localStorage.removeItem('kai.stunts.save.v1');";
  fs.writeFileSync(`tools/checks/f01/job-${name}.json`, JSON.stringify([...(name === 'staged' ? [{ url: `${base}?area=3&test`, wait: 4000 }, { js: "localStorage.setItem('kai.stunts.save.v1', JSON.stringify({version:2, finished:true, filmMode:true})); return 1;" }] : []), { url, wait: 8000 }, { js: H, after: 50 }, { js: `${pre} ${lib}; ${body}; return T.results;`, save: `tools/checks/f01/r-${name}.json` }]));
}
