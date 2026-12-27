// Plan 05 checks (the lab): the last enemy of a group slows time (the middle ones don't), 25% for 0.9 s of
// real time from the east side camera; with walls east and west the low camera or the fallback; a ring-out
// finish skips it; presses during it act; not again within 20 s; a boss gets 1.6 s and a 30 degree circle;
// Kai can't be hurt during it; SLOW-MO OFF in the options switches it off; moving platforms slow down too
// and don't jump when time returns.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, SM=g.slowmo;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.hp=100; };
const thug=(e,n,grp,o={})=>{ const t=g.spawnThug({style:'thugRed', x:e, y:0, z:-n, patrol:[e-0.5,e+0.5], axis:'x', group:grp, boss:o.boss}); t.cool=999; t.spawnedAt=-99;
  const u=t.update.bind(t); t.update=(dt,p)=>{ if(['patrol','approach','circle','attack','recover'].includes(t.state)){ t.state='patrol'; t.c.root.position.set(t.b.x,t.b.y,t.b.z); return; } u(dt,p); }; return t; };
const kill=(t)=>t.takeHit(P,{dmg:99, heavy:true});
// steps until the slow motion ends: how many real steps it lasted
const runOut=()=>{ let n=0; until(()=>SM.active,1); while(SM.active && n<200){ g.manualStep(1/60); n++; } return n; };
`;
const jobs = {};
jobs.basic = [`${base}?area=lab&test&noextras`, String.raw`
  place(-23,27,0,Math.PI); const G=[thug(-22,28.2,'gA'), thug(-24,28.2,'gA'), thug(-23,28.6,'gA')];
  kill(G[0]); g.manualStep(0.3); const m1=SM.active||!!SM.pending; kill(G[1]); g.manualStep(0.3); const m2=SM.active||!!SM.pending;
  kill(G[2]); until(()=>SM.active,1); const on=SM.active, ts=g.timeScale, kind=SM.shot&&SM.shot.kind; const n=runOut();
  check('The last enemy of a group slows time; the middle ones do not', {m1, m2, on}, !m1 && !m2 && on);
  check('Slow motion: 25% for 0.9 s of real time (about 54 steps), from the side camera (east, with a clear line)', {ts, steps:n, kind, after:g.timeScale}, ts===0.25 && n>=52 && n<=56 && kind==='east' && g.timeScale===1);
`];
jobs.walls = [`${base}?area=lab&test&noextras`, String.raw`
  // walls east and west of the fight: the low camera (or the fallback)
  const add=(x0,x1)=>{ const c={minX:x0,maxX:x1,minY:0,maxY:4,minZ:-31,maxZ:-25,active:true,ledge:false,occluder:false,tag:'solid'}; g.level.colliders.push(c); return c; };
  const wE=add(-20.5,-19.5), wW=add(-26.5,-25.5);
  place(-23,27,0,Math.PI); const t=thug(-23,28.2,'gB'); kill(t); until(()=>SM.active,1); const kind=SM.shot&&SM.shot.kind; runOut();
  check('With walls east and west of the fight the low camera (or the fallback) is used', {kind}, kind==='low' || kind==='near');
  for (const w of [wE,wW]) g.level.colliders.splice(g.level.colliders.indexOf(w),1);
`];
jobs.rules = [`${base}?area=lab&test&noextras`, String.raw`
  // a ring-out finish: no slow motion
  place(-23,31.8,0,Math.PI); const r=thug(-23,33.2,'gC'); r.ringOutKO('water'); g.manualStep(0.5);
  check('A ring-out finish skips it (just the pop-up)', {active:SM.active, pending:!!SM.pending, log:SM.log.length}, !SM.active && !SM.pending && SM.log.length===0);
  // presses during it act (slowly); Kai can't be hurt
  place(-23,27,0,Math.PI); const t=thug(-23,28.2,'gD'); kill(t); until(()=>SM.active,1); g.manualStep(0.2);
  const hurt=P.takeHit(b.x+1,b.z,30,true,null); g.press('KeyJ'); let att=false; until(()=>{ if(P.state==='attack') att=true; return !SM.active && att; },3);
  check('During it Kai cannot be hurt, and a press during it acts (his punch)', {hurt, att, hp:P.hp}, hurt===false && att && P.hp===100);
  // not again within 20 s
  g.manualStep(0.5); const u=thug(-21,28.2,'gE'); kill(u); g.manualStep(0.5); const again=SM.active||!!SM.pending;
  g.manualStep(20); const v=thug(-25,28.2,'gF'); place(-24,27.5,0,Math.PI); kill(v); until(()=>SM.active,1); const later=SM.active; runOut();
  check('Not more than once every 20 s', {again, later}, !again && later);
  // a new group arriving in view in the same second: skipped; one spawning far off doesn't stop it
  g.manualStep(21); const w=thug(-23,28.2,'gI'); place(-23,27,0,Math.PI); const near=thug(-21,26,'gJ'); near.spawnedAt=g.time; kill(w); g.manualStep(0.4); const skipNear=!(SM.active||SM.pending);
  if (SM.active) runOut(); g.manualStep(21); const w2=thug(-23,28.2,'gK'); const farT=thug(-23,10,'gL'); farT.spawnedAt=g.time; kill(w2); until(()=>SM.active,1); const farOk=SM.active; runOut();
  check('A new group arriving in view in the same second skips it; the next group spawning far off does not', {skipNear, farOk}, skipNear && farOk);
`];
jobs.boss = [`${base}?area=lab&test&noextras`, String.raw`
  place(-23,27,0,Math.PI); const B=thug(-23,28.2,'boss1',{boss:true}); B.hp=1; kill(B); until(()=>SM.active,1);
  const a0=Math.atan2(SM.shot.pos[0]-SM.shot.mid.x, SM.shot.pos[2]-SM.shot.mid.z); let a1=a0; const n=(()=>{ let k=0; while(SM.active && k<300){ a1=Math.atan2(SM.shot.pos[0]-SM.shot.mid.x, SM.shot.pos[2]-SM.shot.mid.z); g.manualStep(1/60); k++; } return k; })();
  check('A boss: 1.6 s (about 96 steps) and the camera circles 30 degrees', {steps:n, turned:+((a1-a0)*180/Math.PI).toFixed(1)}, n>=94 && n<=98 && Math.abs((a1-a0)*180/Math.PI-30)<2);
`];
jobs.off = [`${base}?area=lab&test&noextras`, String.raw`
  const S=await import('./src/game/save.js'); S.saveSettings({slowmo:false});
  const M=g.menus; M.open('options'); const row=(i=>i.label+"  "+i.value)(M.items().find(i=>i.label==='SLOW MOTION')); M.close();
  place(-23,27,0,Math.PI); const t=thug(-23,28.2,'gG'); kill(t); g.manualStep(0.5);
  check('SLOW-MO OFF in the options switches it off', {row, active:SM.active, pending:!!SM.pending}, row==='SLOW MOTION  OFF' && !SM.active && !SM.pending);
  S.saveSettings({slowmo:true});
  // moving platforms slow down too, and don't jump when time returns
  const p=(g.level.platforms||g.dyn.platforms||[]).find(x=>x.motion && !x.motion.locked); let deltas=[];
  if (p) { const pos=()=>p.collider.minX+p.collider.minY+p.collider.minZ; place(-23,27,0,Math.PI); const t2=thug(-23,28.2,'gH'); kill(t2); until(()=>SM.active,1);
    let last=pos(); while(SM.active){ g.manualStep(1/60); const q=pos(); deltas.push(Math.abs(q-last)); last=q; } for(let i=0;i<20;i++){ g.manualStep(1/60); const q=pos(); deltas.push(Math.abs(q-last)); last=q; } }
  const maxD=Math.max(0,...deltas);
  check('Moving platforms slow down with it and do not jump when time returns', {platform:!!p, maxStep:+maxD.toFixed(3)}, !!p && maxD<0.2);
`];
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/f05/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f05/r-${name}.json` }]));
