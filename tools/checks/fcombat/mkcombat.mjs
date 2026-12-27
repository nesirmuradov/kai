// Combat pillar checks (branch pillar/combat, plans/pillars/combat.md), all in the lab, silent, keys only
// for Kai wherever Kai acts. They catch the combat-feel regressions found on 14 Dec 2026:
//  - reach: a plain thug's punch must reach a Kai who stands still (before: 15 swings, 0 hits, the fist
//    stopped 1.14 m from his chest), but a step back or a sidestep at the wind-up must still dodge it;
//  - tell: every plain punch shows a wind-up tell (a glint at the fist and a sound) long enough to react;
//  - guard and parry work against a plain thug's punch now that it lands;
//  - danger: three thugs hurt a Kai who does nothing, a mashing Kai still wins but takes real damage,
//    and a Kai who guards their swings takes far less than one who does nothing;
//  - input: an attack pressed during a hit reaction, a landing or a roll is kept for a moment and fires
//    as soon as Kai can move (before: dropped);
//  - flank: while Kai attacks one thug, another behind him may swing at his back (at most every 2.5 s);
//  - feel: the struck enemy shivers during the hit-stop.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const BOT = fs.readFileSync(new URL('../f29/bot.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, C=(await import('./src/config.js')).COMBAT;
const steps=(s)=>{ for(let i=0;i<Math.round(s*60);i++) g.manualStep(1/60); };
const place=(e,n,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:0,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.c.play('loco',{fade:0}); P.yaw=yaw; P.hp=100; P.invuln=0; g.cam.snap(b.x,0,b.z); };
const clear=()=>{ for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; };
const spawn=(dx,dz,style='thugRed',cool=0.3)=>{ const t=g.spawnThug({style, x:b.x+dx, y:0, z:b.z+dz, patrol:[b.x+dx-0.5,b.x+dx+0.5], axis:'x', group:'fc'}); t.cool=cool; return t; };
const ring=(n,style='thugRed',r=3)=>{ const L=[]; for(let i=0;i<n;i++){ const a=i/n*Math.PI*2; L.push(spawn(Math.sin(a)*r, Math.cos(a)*r, style, 0.6+i*0.7)); } return L; };
// Kai's results when hit: true (hurt), 'guard', 'parry', false (missed or immune)
const got=[]; { const th=P.takeHit.bind(P); P.takeHit=(...a)=>{ const r=th(...a); got.push(r); return r; }; }
const count=(v)=>got.filter(x=>x===v).length;
// run until thug t reaches its strike frame (or s seconds pass); f(t) runs each step
const toStrike=(t,s=6,f=null)=>{ let k=0; while(k<s){ if(f) f(t); g.manualStep(1/60); k+=1/60; if(t.struck) return true; } return false; };   // (struck stays set after a parry staggers him)
const toAttack=(t,s=6)=>{ let k=0; while(k<s){ g.manualStep(1/60); k+=1/60; if(t.state==='attack') return true; } return false; };
const R={};
`;
const jobs = {};
jobs.reach = String.raw`
  for (const style of ['thugRed','thugSuit','thugBruiser']) {
    clear(); place(-23,27); got.length=0; const t=spawn(2.6,0,style); let s=0;
    // 12 s standing still, health topped up: how many of his swings land?
    let swings=0, was=false; while(s<12){ g.manualStep(1/60); s+=1/60; P.hp=100; const on=t.state==='attack'&&t.struck; if(on&&!was) swings++; was=on; }
    R[style]={swings, hurt:count(true)};
  }
  check('A plain thug, a Suit and an Iron Vest each land most punches on a Kai who stands still (before: 0 of 15)', R,
    ['thugRed','thugSuit','thugBruiser'].every(k=>R[k].swings>=2 && R[k].hurt>=Math.ceil(R[k].swings*0.6)));
  // a step back as the wind-up starts dodges it; so does a sidestep
  const dodge=(keys, late=0)=>{ clear(); place(-23,27); got.length=0; const t=spawn(0,-2.0); t.yaw=0; toAttack(t); steps(late); keys.forEach(k=>g.hold(k,true)); steps(0.45); keys.forEach(k=>g.hold(k,false)); steps(0.6); return count(true); };
  const back=dodge(['KeyS']), side=dodge(['KeyD']);
  // (the thug stands north of Kai: S steps away, D steps sideways)
  check('Stepping back or sideways as the wind-up starts dodges the punch (it lunges at where Kai was, it does not home in)', {back, side}, back===0 && side===0);
  // with a human delay: a step back started 0.15 s into the wind-up still dodges (measured 14 Dec: up to 0.2 s back, about 0.15 s sideways; later, guard or parry)
  const lateBack=dodge(['KeyS'], 0.15);
  check('A step back started 0.15 s into the wind-up (a human reaction) still dodges it', {lateBack}, lateBack===0);
  check('The step-in is capped (at most '+C.thugLunge+' m/s) and is set in COMBAT', {lunge:C.thugLunge, reach:C.thugReach}, C.thugLunge>0 && C.thugLunge<=5 && C.thugReach>0.8 && C.thugReach<1.3);
`;
jobs.tell = String.raw`
  clear(); place(-23,27); got.length=0; const t=spawn(2.6,0);
  const sounds=[]; { const ap=g.audio.play.bind(g.audio); g.audio.play=(n)=>{ sounds.push(n); return ap(n); }; }
  toAttack(t); const started=g.time; g.manualStep(1/60); const tellAt=t.tellAt; toStrike(t); const lead=+(g.time-(tellAt??g.time)).toFixed(3);
  check('Every plain punch shows a tell as its wind-up starts: a glint at the fist and its own sound', {tellAt, started, sound:sounds.includes('tell')}, tellAt!=null && Math.abs(tellAt-started)<0.04 && sounds.includes('tell'));
  check('The tell comes 0.35 s or more before the fist lands (time to guard, parry or step away)', {lead}, lead>=0.35 && lead<=0.8);
`;
jobs.guard = String.raw`
  // guard held: the punch is blocked; a guard press just before it lands: a parry that staggers him
  clear(); place(-23,27); got.length=0; let t=spawn(2.6,0); g.hold('KeyQ',true); toStrike(t); steps(0.1); g.hold('KeyQ',false); steps(0.5);
  const blocked=count('guard');
  clear(); place(-23,27); got.length=0; t=spawn(2.6,0);
  const m=t.c.moves.thugPunch, st=m.strikes[0]; let pressed=false;
  toStrike(t, 6, (th)=>{ if(!pressed && th.state==='attack'){ const left=(st.t-th.c.time)/((th.c.actions[th.c.current]?.timeScale)||1); if(left<0.12){ g.press('KeyQ'); pressed=true; } } });
  steps(0.05); const parried=count('parry'), stag=t.state;
  check('Holding guard blocks a plain thug\'s punch (it used to miss anyway, so guard was never tested by them)', {blocked, got}, blocked===1);
  check('A guard press 0.1 s before the punch lands is a parry: no damage and he staggers open', {parried, stag, vulnerable:t.vulnerable}, parried===1 && stag==='stagger');
`;
jobs.danger = String.raw`
  // 1) Kai does nothing among three thugs for 20 s
  clear(); place(-23,27); got.length=0; ring(3); let lost=0, s=0; while(s<20){ g.manualStep(1/30); s+=1/30; if(P.hp<40){ lost+=100-P.hp; P.hp=100; } } lost+=100-P.hp;
  R.idle={lost, hits:count(true)};
  // 2) Kai guards whenever one of them swings, else stands: the same 20 s
  clear(); place(-23,27); got.length=0; let L=ring(3); lost=0; s=0; while(s<20){ const sw=L.some(t=>t.state==='attack' && Math.hypot(t.b.x-b.x,t.b.z-b.z)<3); g.hold('KeyQ', sw); g.manualStep(1/30); s+=1/30; if(P.hp<40){ lost+=100-P.hp; P.hp=100; } } g.hold('KeyQ',false); lost+=100-P.hp;
  R.guarding={lost, hits:count(true), blocks:count('guard'), parries:count('parry')};
  // 3) the f29 bot mashes three of them
  clear(); place(-23,27); got.length=0; L=ring(3); lost=0; const keep=()=>{ if(P.hp<40){ lost+=100-P.hp; P.hp=100; } };
  const r=BOT.fight(60, (t)=>L.includes(t), keep); lost+=100-P.hp; R.mash={t:r.t, left:r.left, lost, hits:count(true)};
  check('Doing nothing among three thugs costs Kai real health (25 or more in 20 s; before: 0)', R.idle, R.idle.lost>=25);
  check('Guarding their swings costs far less than doing nothing (under half)', {idle:R.idle.lost, guarding:R.guarding.lost}, R.guarding.lost < R.idle.lost*0.5);
  check('A mashing Kai still beats three thugs in time, and is hit along the way', R.mash, R.mash.left===0 && R.mash.t<45 && R.mash.hits>=1);
`;
jobs.flank = String.raw`
  // another thug holds the turn (a stand-in token); A stands in front of Kai, B behind him, ready to swing
  const run=(mash, secs)=>{ clear(); place(-23,27); const A=spawn(0,-1.3); A.cool=99; A.hp=A.maxHp=99; const B=spawn(0,1.6); B.cool=0; B.hp=B.maxHp=99;
    g.token={alive:true, stand:true}; g.flankAt=-99; let starts=[], k=0, was=false;
    while(k<secs){ if(mash && Math.round(k*60)%12===0) g.press('KeyJ'); g.manualStep(1/60); k+=1/60; P.hp=100; A.cool=99; const on=B.state==='attack'; if(on&&!was) starts.push({at:+k.toFixed(2), kai:P.state}); was=on; if(!g.token) g.token={alive:true, stand:true}; }
    g.token=null; return starts; };
  const idle=run(false,3), mash=run(true,5.5);
  const gaps=mash.slice(1).map((x,i)=>+(x.at-mash[i].at).toFixed(2));
  // (COMBAT.flankEvery 0 switches the flank off: then the one behind must never swing while another has the turn)
  const on=C.flankEvery>0;
  check('While another thug has the turn, one behind Kai waits if Kai is not attacking', {idle}, idle.length===0);
  check(on ? 'While Kai attacks the one in front, the one behind him may swing at his back (mashing is no longer safe)' : 'The flank is switched off (COMBAT.flankEvery 0): the one behind waits for his turn', {mash, on}, on ? mash.length>=1 && mash.every(x=>x.kai==='attack') : mash.length===0);
  check('... but at most once every '+C.flankEvery+' s', {gaps, every:C.flankEvery}, gaps.every(x=>x>=C.flankEvery-0.02));
`;
jobs.input = String.raw`
  clear(); place(-23,27);
  const seen=[]; { const sa=P.startAttack.bind(P); P.startAttack=(n)=>{ seen.push({n, st:P.state, at:+g.time.toFixed(3)}); return sa(n); }; }
  // 1) J during a hit reaction: kept, fires when the reaction ends
  P.takeHit(b.x+1,b.z,1,false,null); steps(0.5); seen.length=0; g.press('KeyJ'); let k=0; while(k<0.5 && P.state!=='attack'){ g.manualStep(1/60); k+=1/60; }
  const duringHit={attacked:P.state==='attack', after:+k.toFixed(2)};
  steps(1.2); place(-23,27); steps(0.2);
  // 2) K during a landing
  P.setState('land'); P.hardLand=false; seen.length=0; g.press('KeyK'); k=0; while(k<0.4 && P.state!=='attack'){ g.manualStep(1/60); k+=1/60; }
  const duringLand={attacked:P.state==='attack', move:P.move, after:+k.toFixed(2)};
  steps(1.2); place(-23,27); steps(0.2);
  // 3) J early in a roll (before it can be cut at 0.4 s)
  b.vx=0; b.vz=-4; P.startRoll(); steps(0.25); g.press('KeyJ'); k=0; while(k<0.5 && P.state!=='attack'){ g.manualStep(1/60); k+=1/60; }
  const duringRoll={attacked:P.state==='attack', after:+k.toFixed(2)};
  steps(1.2); place(-23,27); steps(0.2);
  // 4) a press long before Kai can act is not kept (pressed at the start of a 0.62 s hit reaction)
  P.takeHit(b.x+1,b.z,1,false,null); steps(0.02); seen.length=0; g.press('KeyJ'); steps(1.0); const stale=seen.length;
  check('J pressed during a hit reaction is kept and fires as soon as Kai can move (before: dropped)', duringHit, duringHit.attacked);
  check('K pressed during a landing is kept and fires as the kick', duringLand, duringLand.attacked && duringLand.move==='leg1');   // (18 Dec: the first-stage kick)
  check('J pressed early in a roll is kept and fires when the roll can be cut', duringRoll, duringRoll.attacked);
  check('A press made long before Kai can act is not kept (no surprise attacks)', {stale}, stale===0);
`;
jobs.shiver = String.raw`
  clear(); place(-23,27); const t=spawn(0,-1.2); t.cool=99; t.hp=20; steps(0.2);
  P.hitSet.clear(); const n=g.strikeAt({x:t.b.x,y:1.2,z:t.b.z}, P, {heavy:true, dmg:1}); const xs=[];
  for(let i=0;i<5;i++){ g.manualStep(1/60); xs.push(+(t.c.root.position.x-t.b.x).toFixed(3)); }
  const moved=xs.some(v=>Math.abs(v)>0.01), small=xs.every(v=>Math.abs(v)<0.08);
  steps(0.3); const back=+(t.c.root.position.x-t.b.x).toFixed(3);
  check('The struck enemy shivers during the hit-stop (a few cm), then is back in place', {n, xs, back}, n===1 && moved && small && Math.abs(back)<0.001);
`;
for (const [name, body] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/fcombat/job-${name}.json`, JSON.stringify([{ url: `${base}?area=lab&test&noextras&noslowmo`, wait: 8000 }, { js: H, after: 50 }, { js: BOT, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; try { ${body} } catch(e) { T.check('error: '+e.message, {}, false); } return T.results;`, save: `tools/checks/fcombat/r-${name}.json` }]));
