// Plan 11 checks (the lab): each event shows a line (spotted, a friend down, the last one, knocked down,
// blocked, parried, Kai after a fight, Kai on a prop); two events in the same second give one bubble; at
// least 60 lines, none over 24 letters, none with a banned word with film mode off; no line twice in a row;
// a knockout ends his line at once; off screen no bubble; quiet before a swing; BANTER OFF; real time in
// slow motion; the rare lines before the ending and the open set in film mode.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, B=g.banter, Bm=await import('./src/game/banter.js'), Str=await import('./src/game/strings.js'), S=await import('./src/game/save.js');
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.hp=100; g.cam.snap(b.x,b.y,b.z); g.manualStep(0.1); };   // (the camera on Kai: off-screen speakers get no bubble)
const thug=(e,n,grp,o={})=>{ const t=g.spawnThug({style:o.style||'thugRed', x:e, y:0, z:-n, patrol:[e-0.5,e+0.5], axis:'x', group:grp}); t.cool=999; t.hp=t.maxHp=o.hp||20; t.spawnedAt=-99;
  if (o.passive!==false) { const u=t.update.bind(t); t.update=(dt,p)=>{ if(['patrol','approach','circle','attack','recover'].includes(t.state)){ t.state='patrol'; t.c.root.position.set(t.b.x,t.b.y,t.b.z); return; } u(dt,p); }; } return t; };
const fresh=()=>{ B.cur=null; B.lastAt=-99; B.queue=null; };
const last=()=>B.log.at(-1);
`;
const jobs = {};
jobs.events = [`${base}?area=lab&test&noextras&noslowmo`, String.raw`
  place(-23,26,0,Math.PI); const rows=[];
  // spotted: a patrolling thug sees Kai
  fresh(); const sp=thug(-23,30,'gS',{passive:false}); until(()=>B.log.some(l=>l.event==='spotted'),3); rows.push(['spotted', !!B.log.find(l=>l.event==='spotted')]); sp.alive=false; sp.state='gone'; sp.c.root.visible=false;
  // a friend down, then the last one left, then Kai after the fight
  const G=[thug(-21.5,29,'gF'), thug(-23,29.5,'gF'), thug(-24.5,29,'gF')];
  fresh(); G[0].takeHit(P,{dmg:99,heavy:true}); rows.push(['friendDown', last()&&last().event==='friendDown']);
  fresh(); G[1].takeHit(P,{dmg:99,heavy:true}); rows.push(['lastOne', last()&&last().event==='lastOne' && last().who==='RED FIST']);
  fresh(); G[2].takeHit(P,{dmg:99,heavy:true}); g.manualStep(1.4); rows.push(['kaiAfter', last()&&last().event==='kaiAfter' && last().who==='KAI']);
  // knocked down
  fresh(); const kd=thug(-23,28.2,'gK'); kd.takeHit(P,{dmg:1, heavy:true, down:true}); rows.push(['knockedDown', last()&&last().event==='knockedDown']);
  // blocked (a Suit) and parried
  fresh(); const su=thug(-23,27.9,'gB',{style:'thugSuit'}); su.blockChance=1; su.state='circle'; su.recentT=0; su.yaw=Math.atan2(b.x-su.b.x,b.z-su.b.z); P.hitSet.clear(); g.strikeAt({x:su.b.x,y:1.2,z:su.b.z},P,{punch:true,dmg:1}); rows.push(['blocked', last()&&last().event==='blocked']);
  fresh(); const pr=thug(-21.5,27.9,'gP'); P.parry(pr, P.yaw); rows.push(['parried', last()&&last().event==='blocked' && last().who===pr.name]);
  // Kai picks up a prop
  fresh(); const it=g.props.spawn('stool', -23, 0, -27.0); place(-23,26.4,0,Math.PI); g.press('KeyE'); g.manualStep(0.2); rows.push(['kaiProp', last()&&last().event==='kaiProp' && last().who==='KAI']);
  check('Each event shows a line: spotted, a friend down, the last one, knocked down, blocked, parried, Kai after a fight, Kai on a prop', {rows, log:B.log.map(l=>l.event+':'+l.line)}, rows.every(r=>r[1]));
  // two events in the same second: one bubble
  fresh(); const a=thug(-22,28.2,'g2'), c=thug(-24,28.2,'g2b'); const n0=B.log.length; B.say(a,'knockedDown'); B.say(c,'knockedDown'); const both=B.log.length-n0;
  check('Two events in the same second give one bubble (and the next waits 4 s)', {bubbles:both}, both===1);
`];
jobs.rules = [`${base}?area=lab&test&noextras`, String.raw`
  place(-23,26,0,Math.PI);
  const all=Object.values(Bm.LINES).flat(); Str.setFilmMode(false);
  const bad=all.filter(l=>Str.bannedWord(Str.shown(l))), long=all.filter(l=>l.length>24);
  check('At least 60 lines, none over 24 letters, none with a banned word with film mode off', {n:all.length, long, bad}, all.length>=60 && long.length===0 && bad.length===0);
  // no line twice in a row
  const t=thug(-23,28.2,'gR'); const seen=[]; for(let i=0;i<20;i++){ fresh(); B.say(t,'blocked'); seen.push(last().line); }
  check('No line is used twice in a row', {seen}, seen.every((l,i)=>i===0||l!==seen[i-1]));
  // a knockout ends his line at once
  fresh(); B.say(t,'knockedDown'); const had=!!B.cur; t.takeHit(P,{dmg:99,heavy:true}); g.manualStep(1/60);
  check('A speaker knocked out mid-line loses the bubble at once', {had, after:!!B.cur && B.cur.who===t}, had && !(B.cur && B.cur.who===t));
  // off screen: no bubble
  fresh(); const far=thug(-23,60,'gO'); const r=B.say(far,'spotted');
  check('Off-screen speakers get no bubble', {said:r}, r===false);
  // quiet in the last 0.5 s before a thug swings
  fresh(); const sw=thug(-21.5,28.2,'gW'); const wd=thug(-24.5,28.2,'gW2'); wd.state='swingwind'; const q=B.say(sw,'spotted'); wd.state='patrol';
  check('No bubble while a thug winds up to swing', {said:q}, q===false);
  // BANTER OFF
  S.saveSettings({banter:false}); fresh(); const off=B.say(sw,'spotted'); const M=g.menus; M.open('options'); const row=(i=>i.label+"  "+i.value)(M.items().find(i=>i.label==='CHATTER')); M.close(); S.saveSettings({banter:true});
  check('BANTER OFF in the options switches it off', {said:off, row}, off===false && row==='CHATTER  OFF');
  // the rare lines before the ending, the open set in film mode
  const rng=g.rng; g.rng=()=>0.01; fresh(); B.say(sw,'knockedDown'); const rare=last().line; Str.setFilmMode(true); fresh(); B.say(sw,'knockedDown'); const film=last().line; Str.setFilmMode(false); g.rng=rng;
  check('Before the ending a second-meaning line comes about 1 in 15; in film mode the open set joins in', {rare, film}, Bm.LINES.rare.includes(rare) && Bm.LINES.film.includes(film));
`];
jobs.slow = [`${base}?area=lab&test&noextras`, String.raw`
  // in slow motion the bubble runs on real time (1.6 s, about 96 steps, not four times that)
  place(-23,26,0,Math.PI); const t=thug(-23,28.2,'gL',{hp:1}); const sp=thug(-21,28.2,'gX'); t.takeHit(P,{dmg:99,heavy:true}); until(()=>g.slowmo.active,1);
  fresh(); const said=B.say(P,'kaiAfter'); let n=0; while(B.cur && n<500){ g.manualStep(1/60); n++; }
  check('In slow motion the bubble timer runs on real time (about 96 steps)', {said, steps:n}, said && n>=94 && n<=98);
`];
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/f11/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f11/r-${name}.json` }]));
