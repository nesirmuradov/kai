// Enemies pillar checks (pass / fail). Each job writes tools/checks/fenemies/r-<name>.json.
//   node tools/checks/fenemies/mkchecks.mjs [base url]
import fs from 'fs';
import { lib } from './lib.mjs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const BOT = fs.readFileSync(new URL('../f29/bot.js', import.meta.url), 'utf8');
const ANS = fs.readFileSync(new URL('./answer.js', import.meta.url), 'utf8');
const base = process.argv[2] || 'http://localhost:5310/kai-stunts/index.html';
const R = String.raw`const R=[]; const check=(step, at, pass)=>R.push({step, pass:!!pass, at});`;
const jobs = {
  // 1. reach: a plain thug's punch lands on a Kai who stands still
  reach: [`${base}?area=1&test&noextras`, String.raw`
    for (const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; }
    const res={};
    for (const style of ['thugRed','thugSuit','thugBruiser']){
      const t=g.spawnThug({style, x:b.x, y:b.y, z:b.z-4, patrol:[b.x-1,b.x+1], axis:'x'}); t.blockChance=0;
      at(b.x,b.y,b.z); P.yaw=Math.PI; D={total:0,n:0,byMove:{},parries:0,guarded:0,shock:[]};
      for(let i=0;i<10*30;i++){ g.manualStep(1/30); if(P.hp<40)P.hp=100; }
      res[style]={hurt:D.total, n:D.n}; D=null; t.alive=false; t.state='gone'; t.c.root.visible=false;
    }
    check('Reach: a Red Fist, an Enforcer and an Iron Vest each land punches on a Kai who stands still (10 s each)', res, res.thugRed.n>=2 && res.thugSuit.n>=2 && res.thugBruiser.n>=2);
  `],
  // 1b. a group of three: one swing at a time with a breather between turns, spread round Kai, still a threat
  group: [`${base}?area=1&test&noextras`, String.raw`
    A.spawnGroup('sentries'); settle(0.2); const grp=g.thugs.filter(t=>t.def.group==='sentries');
    const cx=grp.reduce((a,t)=>a+t.def.x,0)/grp.length, cz=grp.reduce((a,t)=>a+t.def.z,0)/grp.length;
    at(cx, 0, cz+2); settle(4);
    D={total:0,n:0,byMove:{},parries:0,guarded:0,shock:[]};
    const starts=[]; for(const t of grp){ const o=t.setState.bind(t); t.setState=(s)=>{ if(s==='attack') starts.push(g.time); return o(s); }; }
    let frames=0, close=0, most=0;
    for(let i=0;i<25*30;i++){ keep(); Object.assign(b,{vx:0,vz:0}); g.manualStep(1/30);
      const E=grp.filter(t=>t.alive&&t.engaged); most=Math.max(most,E.filter(t=>t.state==='attack').length);
      if(E.length>=2){ frames++; let c=false; for(let p=0;p<E.length;p++)for(let q=p+1;q<E.length;q++) if(Math.hypot(E[p].b.x-E[q].b.x,E[p].b.z-E[q].b.z)<1.0) c=true; if(c) close++; } }
    const gaps=starts.slice(1).map((x,i)=>+(x-starts[i]).toFixed(2));
    check('A group of three on a still Kai: he is hit at least 4 times in 25 s', {hits:D.n, hurt:D.total}, D.n>=4);
    check('... only one swings at a time, with a breather of at least 1.2 s between punches', {gaps, most}, most<=1 && gaps.length && Math.min(...gaps)>=1.2);
    check('... and they spread round him (two of them closer than 1 m in under 35% of the time; it was 40%, now usually under 5%)', {close, frames}, frames>0 && close/frames<0.35);
    D=null;
  `],
  // 6. the Lion: reads as a costume, telegraphs its moves, and is fair
  lion: [`${base}?area=1&test&noextras`, String.raw`
    at(24.5,0.15,-19.3); A.startLion(); const Ln=A.lion; Object.assign(Ln.b,{x:25.5,z:-22.4});
    const s0=Ln.state, man0=Ln.man.visible, head0=Ln.headIsOff, r0=Ln.takeHit(P,{dmg:1,punch:true});
    settle(2.0);
    check('The Lion opens with the front man in view and the head off; it cannot be hit then; he puts the head on and it dances', {s0, man0, head0, r0, now:Ln.state, man:Ln.man.visible, headOff:Ln.headIsOff}, s0==='intro' && man0 && head0 && r0===false && Ln.state!=='intro' && !Ln.man.visible && !Ln.headIsOff);
    check('Costume: human legs (hips and knees) and hands on the head; it shares one light and flash set (the lamps and the wind-up flash reach it)', {legs:Ln.legs.length, knees:Ln.legs.every(l=>l.knee), hands:Ln.hands.visible, mats:Ln.mats.length, shared:Ln.mats.every(m=>m.uniforms.uFlash===Ln.mats[0].uniforms.uFlash && m.uniforms.uLightCol===Ln.mats[0].uniforms.uLightCol)}, Ln.legs.length===4 && Ln.legs.every(l=>l.knee) && Ln.hands.visible && Ln.mats.length>5 && Ln.mats.every(m=>m.uniforms.uFlash===Ln.mats[0].uniforms.uFlash && m.uniforms.uLightCol===Ln.mats[0].uniforms.uLightCol));
    // the paw: the lane shows, flashes, and its aim locks before the run
    Ln.crates.forEach(k=>{ if(k&&!k.broken){ k.collider.active=false; k.broken=true; } });
    Object.assign(Ln.b,{x:25.5,z:-23.5}); at(25.5,0.15,-19.5); Ln.setState('paw'); Ln.dir=null;
    let flashSeen=false, laneSeen=false, dirAtLock=null, moved=false;
    for(let i=0;i<Math.round(0.7*30)+1 && Ln.state==='paw';i++){ if(Ln.t>0.45 && !moved){ moved=true; at(27.5,0.15,-19.5); } g.manualStep(1/30); if(Ln.mats[0].uniforms.uFlash.value.r>0) flashSeen=true; if(Ln.lane.visible) laneSeen=true; if(Ln.dir && !dirAtLock) dirAtLock={...Ln.dir}; }
    const runDir={...Ln.dir};
    check('The charge: a lane is painted where it will run, the costume flashes, and the aim locks before the run (stepping aside late works)', {flashSeen, laneSeen, dirAtLock, runDir, state:Ln.state}, flashSeen && laneSeen && dirAtLock && Math.abs(dirAtLock.x-runDir.x)<1e-6 && Math.abs(dirAtLock.z-runDir.z)<1e-6);
    settle(2.5);
    // one crate counts once (the blast and the charge both stunned it: each crate counted twice)
    { const k=Ln.crates.find(c=>c); const pop0=Ln.popped; if(k){ k.broken=false; k.collider.active=true; Object.assign(Ln.b,{x:k.center.x,z:k.center.z+2.2,vx:0,vz:0}); Ln.yaw=Math.PI; Ln.setState('charge'); Ln.dir={x:0,z:-1}; Ln.ran=0; for(let i=0;i<30 && Ln.state==='charge';i++) g.manualStep(1/30); }
      check('A charge into one crate counts as one popped crate (it counted two, so the firecrackers started a crate early)', {before:pop0, after:Ln.popped, st:Ln.state}, Ln.popped===pop0+1); settle(3.5); }
    // the lane is honest: just outside the paint is safe, inside it is not
    const laneTest=(off)=>{ Object.assign(Ln.b,{x:25.5,z:-24.2,vx:0,vz:0}); Ln.yaw=0; Ln.setState('charge'); Ln.dir={x:0,z:1}; Ln.ran=0; Ln.hitKai=false; at(25.5+off,0.15,-21.0); const hp0=P.hp; P.invuln=0; for(let i=0;i<30 && Ln.state==='charge';i++){ Object.assign(b,{vx:0,vz:0}); g.manualStep(1/30);} const r={off, hurt:hp0-P.hp, laneHalf:+(Ln.lane.geometry.parameters.width/2).toFixed(2)}; settle(1.5); return r; };
    const inL=laneTest(0.5), outL=laneTest(Ln.lane.geometry.parameters.width/2+0.1);
    check('The charge lane is honest: inside the paint it hits, just outside the paint it misses', {inL, outL}, inL.hurt>0 && outL.hurt===0);
    // the rear-up stamp: hits inside its ring, not outside; then it's dazed and front hits land
    const stamp=(dist)=>{ Object.assign(Ln.b,{x:25.5,z:-22.5,vx:0,vz:0}); Ln.yaw=0; Ln.setState('rear'); at(25.5,0.15,-22.5+LION_AHEAD+dist); const hp0=P.hp; P.invuln=0; for(let i=0;i<40 && Ln.state==='rear';i++){ Object.assign(b,{vx:0,vz:0}); g.manualStep(1/30);} return {hurt:hp0-P.hp, st:Ln.state}; };
    const LION_AHEAD=1.2; const near=stamp(0.6); settle(2); const far=stamp(2.6);
    const rH=Ln.state==='dazed' ? null : 'x'; Ln.setState('dazed'); Ln.yaw=0; at(25.5,0.15,-21.3); P.yaw=Math.PI; const hpL=Ln.hp; const rd=Ln.takeHit(P,{dmg:1,punch:true});
    check('The rear-up stamp: a ring shows its reach; inside it hurts, outside it misses; then it is dazed and a front hit lands', {near, far, rd, hp:[hpL,Ln.hp]}, near.hurt>0 && far.hurt===0 && near.st==='dazed' && rd===true && Ln.hp===hpL-1);
    // floor hazards don't wear it down
    Ln.setState('circle'); const hpH=Ln.hp; const rz=Ln.takeHit({b:{x:Ln.b.x,z:Ln.b.z}},{dmg:1}); Ln.stagger(1.0);
    check('A floor hazard (the live wire) does not hurt or stun it (it used to wear itself down while Kai stood still)', {rz, hp:[hpH,Ln.hp], st:Ln.state}, rz===false && Ln.hp===hpH && Ln.state!=='stagger');
  `],
  // 7. the Twin Suits fight as a pair; the Iron Vest waits his turn
  twinpair: [`${base}?area=2&test&noextras`, String.raw`
    A.lockSmashed(); settle(1); const [ta,tb,iv]=A.bosses; const C={x:-12, z:-20};
    const place=(t,x,z)=>{ Object.assign(t.b,{x,y:0.15,z,vx:0,vz:0}); t.setState('circle'); t.cool=99; };
    const ang=()=>{ const a1=Math.atan2(ta.b.x-b.x,ta.b.z-b.z), a2=Math.atan2(tb.b.x-b.x,tb.b.z-b.z); let d=Math.abs(a1-a2)%(2*Math.PI); if(d>Math.PI) d=2*Math.PI-d; return +(d*57.3).toFixed(0); };
    at(C.x,0.15,C.z); place(ta,C.x,C.z-1.6); place(tb,C.x+1.5,C.z-1.2); g.token=ta; ta.pair.t=99;
    const a0=ang(); for(let i=0;i<4*30;i++){ keep(); Object.assign(b,{x:C.x,z:C.z,vx:0,vz:0}); g.token=ta; g.manualStep(1/30);} const a1=ang();
    check('The pincer: while one twin has the turn, the other goes round to the far side of Kai (over 120 degrees apart)', {from:a0, to:a1}, a0<70 && a1>120);
    g.token=null; place(ta,C.x,C.z-2.5); place(tb,C.x,C.z+2.5); ta.pair.t=0; ta.pair.lead=ta; P.hp=100; P.invuln=0; let st=[];
    let lanes=false; for(let i=0;i<2.5*30;i++){ Object.assign(b,{x:C.x,z:C.z,vx:0,vz:0}); g.manualStep(1/30); if(!st.includes(ta.state)) st.push(ta.state); if(ta.lane.visible&&tb.lane.visible) lanes=true; }
    const stand={hurt:100-P.hp, states:st, bonk:[ta.bonkLog||0,tb.bonkLog||0], lanes};
    check('The scissors: both flash and paint a lane through Kai, then dash; standing in them hurts', stand, stand.lanes && st.includes('scissor') && st.includes('dash') && stand.hurt>0 && !stand.bonk[0]);
    settle(1.5); g.token=null; place(ta,C.x,C.z-2.5); place(tb,C.x,C.z+2.5); ta.pair.t=0; P.hp=100; P.invuln=0; let moved=false;
    for(let i=0;i<2.5*30;i++){ if(!moved && ta.state==='scissor' && ta.t>0.62) moved=true; if(!moved) Object.assign(b,{x:C.x,z:C.z,vx:0,vz:0}); else g.hold('KeyD',true); g.manualStep(1/30); } g.hold('KeyD',false);
    const dodge={hurt:100-P.hp, bonk:[ta.bonkLog||0,tb.bonkLog||0]};
    check('... step out of the lanes as they lock, and they run into each other: both stunned and open, no damage', dodge, dodge.hurt===0 && dodge.bonk[0]===1 && dodge.bonk[1]===1);
    settle(2.5); const ivWait=iv.state; ta.hp=0; ta.alive=false; ta.setState('gone'); ta.c.root.visible=false; settle(1.5);
    check('The Iron Vest waits on his mark while both twins stand, and steps in when one falls', {before:ivWait, after:iv.state, hold:!!iv.holdBack}, ivWait==='patrol' && !iv.holdBack && iv.state!=='patrol');
    check('... and the twin left standing is furious (quicker)', {furious:tb.furious, walk:tb.walkSpeed, rate:tb.punchRate}, tb.furious && tb.punchRate>1);
  `],
  // 8. the Head Chef's spin shows its line; Leung's phase 3 has a counter stance
  chefspin: [`${base}?area=2&test&noextras`, String.raw`
    for(const id of ['dining','kitchen']){ if(!A.groups[id]&&A.spawnGroup) A.spawnGroup(id); for(const t of g.thugs) if(t.def.group===id){ t.hp=0; t.alive=false; t.state='gone'; t.c.root.visible=false; if(g.onKO) g.onKO(t); } }
    settle(1); const C=A.chef; C.hp=6; C.toPart2(); settle(0.5); at(C.b.x+0.5, 0.15, C.b.z+3); C.cool=99; C.setState('spinwind');
    let laneSeen=false, dirAt=null, moved=false; for(let i=0;i<40 && C.state==='spinwind';i++){ if(C.t>0.8 && !moved){ moved=true; at(C.b.x+2.5,0.15,C.b.z+3); } g.manualStep(1/30); if(C.lane.visible) laneSeen=true; if(C.dir && !dirAt) dirAt={...C.dir}; }
    const runDir=C.dir&&{...C.dir};
    check('The Head Chef: his spin paints its line while he winds up, and its aim locks before he goes (stepping aside late works)', {laneSeen, dirAt, runDir, st:C.state, width:C.lane.geometry.parameters.width}, laneSeen && dirAt && runDir && Math.abs(dirAt.x-runDir.x)<1e-6 && Math.abs(dirAt.z-runDir.z)<1e-6 && C.state==='spin');
  `],
  leungstance: [`${base}?area=3&test&noending`, String.raw`
    A.spawnLeung(); settle(1); const boss=A.leung; at(boss.b.x, boss.b.y, boss.b.z+1.6); settle(1.5);
    boss.hp=7; boss.phase=3; boss.setState('circle'); boss.cool=99; settle(0.2);
    at(boss.b.x, boss.b.y, boss.b.z+1.5); boss.startStance(); const hpG=P.hp; const rg=boss.takeHit(P,{dmg:1,punch:true});
    check('Leung, phase 3: a punch already on its way as the stance starts only bounces (0.3 s grace, no counter)', {rg, kai:hpG-P.hp, st:boss.state}, rg==='blocked' && P.hp===hpG && boss.state==='stance');
    settle(0.35); P.invuln=0; const hp0=P.hp, bh0=boss.hp; const r=boss.takeHit(P,{dmg:1,punch:true});
    check('Leung, phase 3: hit him while he waits in his stance and he counters (Kai is hurt, Leung is not)', {r, kai:hp0-P.hp, leung:bh0-boss.hp, st:boss.state, n:boss.counterLog}, r==='blocked' && hp0-P.hp>0 && boss.hp===bh0);
    settle(2.5); boss.cool=99; boss.setState('circle'); settle(0.2); boss.startStance(); let kicked=false; for(let i=0;i<60;i++){ keep(); Object.assign(b,{x:boss.b.x,z:boss.b.z+1.5,vx:0,vz:0}); g.manualStep(1/30); if(boss.state==='kick') kicked=true; }
    check('... wait it out in reach and he kicks (with its usual opening after)', {kicked}, kicked);
    settle(2.5); boss.cool=99; boss.setState('circle'); settle(0.2); boss.startStance(); let leapt=false; for(let i=0;i<60;i++){ keep(); Object.assign(b,{x:boss.b.x,z:boss.b.z+2.7,vx:0,vz:0}); g.manualStep(1/30); if(['leapWind','leap'].includes(boss.state)) leapt=true; }
    check('... wait it out of reach and he leaps at Kai (no stand-off)', {leapt}, leapt);
  `],
  // 9. the break-out can be answered after a full J, J, K
  breakout: [`${base}?area=2&test&noextras`, String.raw`
    A.lockSmashed(); settle(1); const [ta,tb,iv]=A.bosses; const C={x:-12, z:-20}; const R2={};
    const park=(t)=>{ Object.assign(t.b,{x:-28,y:0.15,z:-30}); t.setState('patrol'); t.cool=99; t.holdBack=()=>true; };
    for (const ans of ['none','guard']) {
      for (const t of [ta,tb]) park(t); iv.holdBack=null;
      iv.hp=iv.maxHp; at(C.x,0.15,C.z); P.yaw=Math.PI; P.invuln=0; settle(0.1); Object.assign(iv.b,{x:C.x,y:0.15,z:C.z-1.15,vx:0,vz:0}); iv.yaw=0; iv.setState('circle'); iv.cool=99; iv.recent=0; iv.recentT=0; P.yaw=Math.PI;
      let boT=null, res='none', pi=0, tt=0, acted=false; const keys=['KeyJ','KeyJ','KeyK'];
      const pr=P.takeHit.bind(P); P.takeHit=(...a)=>{ const r=pr(...a); if(a[4]===iv) res=r; return r; };
      for (let i=0;i<90;i++){ if(pi<3 && tt>=pi*0.32){ g.press(keys[pi]); pi++; } if(iv.state==='breakout' && boT===null) boT=tt; if(ans==='guard' && boT!==null && !acted && tt-boT>=0.3){ acted=true; g.press('KeyQ'); g.hold('KeyQ',true); } g.manualStep(1/30); tt+=1/30; }
      g.hold('KeyQ',false); P.takeHit=pr; R2[ans]={breakout:boT!==null, result:res}; settle(1.5);
    }
    check('The break-out after J, J, K: taken full if Kai does nothing, but a guard pressed 0.3 s in blocks it (or parries it)', R2, R2.none.breakout && R2.none.result===true && R2.guard.breakout && (R2.guard.result==='guard' || R2.guard.result==='parry'));
  `],
  // 10. named fights are not joined by extra thugs from around them (plan 23)
  outsiders: [`${base}?area=1&test`, String.raw`
    at(24.5,0.15,-19.3); A.startLion(); const Ln=A.lion; settle(0.2);
    const ex=g.spawnThug({style:'thugRed', x:Ln.b.x+4, y:Ln.b.y, z:Ln.b.z+5, patrol:[Ln.b.x+3,Ln.b.x+5], axis:'x', extra:true, group:'street'});
    D={total:0,n:0,byMove:{},parries:0,guarded:0,shock:[]}; let engaged=0; for(let i=0;i<8*30;i++){ keep(); Object.assign(b,{x:24.5,z:-19.3,vx:0,vz:0}); g.manualStep(1/30); if(ex.engaged) engaged++; }
    const byEx=Object.keys(D.byMove).filter(k=>k.startsWith('RED FIST')); D=null;
    check('An extra thug near the Lion waits while it is up (does not join the fight; the hold is checked twice a second)', {engagedFrames:engaged, hold:!!ex.holdBack, byEx}, engaged<30 && !!ex.holdBack && byEx.length===0);
  `],
  // 2. poise: mashing Leung no longer wins for free; he shows his moves in every phase
  leungmash: [`${base}?area=3&test&noending`, String.raw`
    A.spawnLeung(); settle(1); const boss=A.leung; at(boss.b.x, boss.b.y, boss.b.z+2.5); settle(1.5);
    const ph={}; const o=boss.setState.bind(boss); boss.setState=(s)=>{ if(['punch','kick','leapWind','breakout'].includes(s)){ const k='p'+boss.phase; (ph[k]=ph[k]||{})[s]=(ph[k][s]||0)+1; } return o(s); };
    const r=run('leung','mash',[boss],240);
    check('Mashing Leung still wins inside 4 minutes', {t:r.t, won:r.won}, r.won && r.t<240);
    check('Mashing Leung costs Kai health (was 0 before the poise change)', {hurt:r.hurt, byMove:r.byMove}, r.hurt>=30);
    check('While mashed, Leung still gets to strike in every phase (a punch, kick or leap in phases 1, 2 and 3)', ph, ['p1','p2','p3'].every(k=>ph[k] && ((ph[k].punch||0)+(ph[k].kick||0)+(ph[k].leapWind||0))>0));
    check('Both phase changes play (two taunts)', r.bossMoves, (r.bossMoves.taunt||0)>=2);
  `],
  // 3. fair windows: the answer bot (backs off from wind-ups, jumps the ring, hits in openings) beats Leung cheaply
  leunganswer: [`${base}?area=3&test&noending`, String.raw`
    A.spawnLeung(); settle(1); const boss=A.leung; at(boss.b.x, boss.b.y, boss.b.z+2.6); settle(1.5);
    const r=run('leung','answer',[boss],240);
    check('Answering Leung (back off from wind-ups, jump the ring, hit his openings) wins inside 4 minutes', {t:r.t, won:r.won}, r.won && r.t<240);
    // (how much it costs is an audit number, not a check: one bot's footwork varies run to run; see mkaudit.mjs)
  `],
  // 4. phase line and the out-of-court leap
  leungrules: [`${base}?area=3&test&noending`, String.raw`
    A.spawnLeung(); settle(1); const boss=A.leung; at(boss.b.x, boss.b.y, boss.b.z+2.5); settle(1.5);
    boss.cool=99; boss.setState('circle'); boss.hp=17;
    const r1=boss.takeHit(P, {dmg:5, heavy:true}); const hp1=boss.hp, st1=boss.state, ph1=boss.phase;
    check('A big hit can\'t skip a phase: health stops at the phase line and the phase change starts at once', {r1, hp:hp1, state:st1, phase:ph1}, hp1===16 && st1==='taunt' && ph1===2);
    settle(2.5);
    // Kai just past the painted court line, not moving: he leaps at him inside about 3 s
    const C=boss.court; at(C.x1+1.4, boss.b.y, (C.z0+C.z1)/2); boss.cool=0;
    let leapt=false; for(let i=0;i<4*30;i++){ keep(); g.manualStep(1/30); if(['leapWind','leap'].includes(boss.state)) leapt=true; }
    check('Kai standing just outside the court: Leung leaps at him (no stand-off at the line)', {leapt, boss:[boss.b.x,boss.b.z,boss.state]}, leapt);
  `],
  // 5. the Twin Suits and the Iron Vest: mashing them costs health, and they break out
  twins: [`${base}?area=2&test`, String.raw`
    A.lockSmashed(); settle(1); const bs=A.bosses||[]; at(bs[0].b.x, bs[0].b.y, bs[0].b.z+3); settle(0.3);
    let bo=0; for(const t of bs){ const o=t.setState.bind(t); t.setState=(s)=>{ if(s==='breakout') bo++; return o(s); }; }
    const r=run('twins','mash',bs,180);
    check('Twin Suits and Iron Vest: mashing still wins in time, but costs health (was 0)', {t:r.t, won:r.won, hurt:r.hurt}, r.won && r.t<180 && r.hurt>=20);
    check('... and at least one of them breaks out of a flurry', {breakouts:bo}, bo>=1);
  `],
};
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(new URL(`./job-${name}.json`, import.meta.url), JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js: BOT, after: 50 }, { js: ANS, after: 50 }, { js: `${lib}; ${R}; try { ${body} } catch(e) { R.push({step:'error: '+e.message, pass:false, at:e.stack}); } return R;`, save: `tools/checks/fenemies/r-${name}.json` }]));
