// Plan 07 checks (the lab): the rising kick (J, J, K with both punches landed), who can be launched, the
// jump-cancel, three air punches and the spike, the drop kick ender, one launch per stand-up, a low ceiling,
// the water, and the hit-stops. The old flows with every move unlocked are rerun by f08.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.invuln=0; P.hp=100; P.chain=0; P.c.play('loco',{fade:0}); };
const thug=(e,n,o={})=>{ const t=g.spawnThug({style:o.style||'thugRed', x:e, y:o.h||0, z:-n, patrol:[0,0.1], axis:'x', group:'f07', boss:o.boss}); t.cool=999; t.yaw=o.yaw??0;
  const u=t.update.bind(t); t.update=(dt,p)=>{ if(['patrol','approach','circle','attack','recover','windup','swingwind','open'].includes(t.state)){ t.state='patrol'; t.c.root.position.set(t.b.x,t.b.y,t.b.z); t.c.root.rotation.y=t.yaw; return; } u(dt,p); }; return t; };
const gone=(list)=>{ for(const t of list){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; };
// a combo: keys pressed one after another, each when the last attack's chain window is open
const combo=(keys, gap=0.32)=>{ for(const k of keys){ g.press(k); g.manualStep(gap); } };
// J, J, K on a thug in front, then watch him
const jjk=(t, keys=['KeyJ','KeyJ','KeyJ','KeyK'])   /* (18 Dec, changed on purpose: the launcher is J, J, J, K, so J and K mix freely) */=>{ let maxY=t.b.y, launched=false, t0=null, el=0; for(const k of keys){ g.press(k); for(let i=0;i<(k==='KeyJ'&&keys.length>3?24:19);i++){ g.manualStep(1/60); el+=1/60; if(t.state==='launched'){ launched=true; if(t0===null) t0=el; } maxY=Math.max(maxY,t.b.y); } }
  until(()=>{ el+=1/60; if(t.state==='launched'){ launched=true; if(t0===null) t0=el; } maxY=Math.max(maxY,t.b.y); return launched && t.state!=='launched'; },2.5);
  return { launched, rise:+(maxY-0).toFixed(2), air:t.airTime&&+t.airTime.toFixed(2), st:t.state, hp:t.maxHp-t.hp, chainLanded:P.chainLanded }; };
`;
const jobs = {};
jobs.rise = [`${base}?area=lab&test&noextras&allmoves`, String.raw`
  place(-23,27,0,Math.PI); let t=thug(-23,27.95); t.hp=t.maxHp=10;
  let r=jjk(t);
  check('J, J, J, K launches a Red Fist (all three punches landed): he rises about 2.2 m and is in the air about 1.0 s', r, r.launched && r.rise>1.9 && r.rise<2.5 && r.air>0.85 && r.air<1.2);
  check('The rising kick does 1 (4 with the three punches), and he lands knocked down', {hp:r.hp, st:r.st}, r.hp===4 && r.st==='down');
  gone([t]); g.manualStep(0.3);
  place(-23,27,0,Math.PI); t=thug(-23,27.95); t.hp=t.maxHp=10; r=jjk(t,['KeyJ','KeyK']);
  check('J, K does not launch (the normal kick)', r, !r.launched);
  gone([t]); g.manualStep(0.3);
  place(-23,27,0,Math.PI); t=thug(-23,27.95); t.hp=t.maxHp=10; r=jjk(t,['KeyJ','KeyJ','KeyJ']);
  check('J, J, J stays the normal finisher (no launch)', r, !r.launched);
  gone([t]); g.manualStep(0.3);
  // both punches must land: a Suit who blocks every punch is not launched by the K that follows
  place(-23,27,0,Math.PI); t=thug(-23,27.95,{style:'thugSuit'}); t.blockChance=1; t.hp=t.maxHp=10; r=jjk(t);
  check('The two punches must land: blocked punches, then K, is the normal kick (no launch)', r, !r.launched);
  gone([t]);
`];
jobs.locked = [`${base}?area=lab&test&noextras`, String.raw`
  place(-23,27,0,Math.PI); const t=thug(-23,27.95); t.hp=t.maxHp=10; const r=jjk(t);
  check('Before the move is unlocked (fresh save), J, J, J, K is the normal kick', r, !r.launched);
  gone([t]);
`];
jobs.juggle = [`${base}?area=lab&test&noextras&allmoves`, String.raw`
  // launch, jump within 0.3 s, three air punches (the third the spike), a thug standing near where he lands
  place(-23,27,0,Math.PI); const t=thug(-23,27.95); t.hp=t.maxHp=10; const by=thug(-22.6,29.4); by.hp=by.maxHp=10;
  combo(['KeyJ','KeyJ','KeyJ'],0.42); g.press('KeyK'); until(()=>t.state==='launched',0.8); const hpLaunch=t.hp+1; const lt=g.time;
  g.press('Space'); until(()=>P.state==='air',0.4); const jumped=P.state==='air', jdt=+(g.time-lt).toFixed(2);   // (the press waits out the kick's hit-stop)
  const hits=[], stops=[]; let tries=0;
  while(hits.length<4 && tries<90){ tries++; g.manualStep(1/60); if(P.state==='air' && g.hitStop<=0 && P.juggleTarget && P.juggleTarget()===t){ const hp=t.hp; g.press('KeyJ'); g.manualStep(1/60); stops.push(+g.hitStop.toFixed(3)); hits.push(hp-t.hp); g.manualStep(0.12); } else if (t.state!=='launched' && hits.length) break; }
  const fourth=hits.length;
  until(()=>t.state==='down'||t.state==='ko',3); g.manualStep(0.2);
  check('Jump is allowed right after the rising kick (it cuts the recovery)', {jumped, jdt}, jumped && jdt<=0.35);
  check('Three air punches land (1 each), the third is the spike; a fourth is impossible', {hits, fourth}, hits.length===3 && hits.every(h=>h===1));
  check('The spike drives him down: he bounces once and takes 2 more (6 from the rising kick on: 1 + 3 + 2)', {fromLaunch:hpLaunch-t.hp, shock:!!t.shockLog, st:t.state}, hpLaunch-t.hp===6 && !!t.shockLog && t.state==='down');
  check('The spike knocks down a thug standing within 1.5 m of the landing', {by:by.state}, by.state==='down');
  check('Air punches use the punch hit-stop, the spike the kick\'s', {stops}, stops.length===3 && stops[0]<stops[2] && stops[1]<stops[2]);
  gone([t,by]); g.manualStep(0.3);
  // K in the air on a launched thug: the drop kick ends it at once for 2, and Kai lands on his back
  place(-23,27,0,Math.PI); const k=thug(-23,27.95); k.hp=k.maxHp=10;
  combo(['KeyJ','KeyJ','KeyJ'],0.42); g.press('KeyK'); until(()=>k.state==='launched',0.8); g.press('Space'); until(()=>P.state==='air',0.4); g.manualStep(0.1); const hp1=k.hp; g.press('KeyK');
  let land=null; until(()=>{ if(P.state==='airKickLand') land=P.state; return k.state!=='launched' && P.b.grounded && P.state!=='airKick'; },3); g.manualStep(0.1);
  check('K in the air on a launched thug is today\'s drop kick: it ends the juggle at once for 2, and Kai lands on his back', {dmg:hp1-k.hp, st:k.state, land:land||P.state}, hp1-k.hp===2 && (k.state==='down'||k.state==='ko') && (land==='airKickLand' || !P.c.moves.airKickLand));
  gone([k]);
`];
jobs.who = [`${base}?area=lab&test&noextras&allmoves`, String.raw`
  const rows=[];
  for (const [style,o] of [['thugBruiser',{}],['thugGrabber',{}],['thugChef',{yaw:0}],['thugRed',{boss:true}]]) {
    place(-23,27,0,Math.PI); const t=thug(-23,27.95,{style,...o}); t.hp=t.maxHp=20; const r=jjk(t);   /* (yaw 0: facing Kai) */ rows.push([style+(o.boss?' boss':''), r.launched, t.state, r.hp]); gone([t]); g.manualStep(0.3); }
  check('Not launched: the Iron Vest, the grabber, a wok chef from the front, a boss (they take a heavy hit)', {rows}, rows.every(r=>!r[1]));
  place(-23,27,0,Math.PI); const bz=thug(-23,27.95,{style:'thugBruiser'}); bz.hp=bz.maxHp=20; const rb=jjk(bz);
  check('A Bruiser staggers and stays on the ground', {launched:rb.launched, st:bz.state, y:+bz.b.y.toFixed(2)}, !rb.launched && bz.b.y<0.05);
  gone([bz]); g.manualStep(0.3);
  // the wok chef from behind can be launched
  place(-23,27,0,Math.PI); const ch=thug(-23,27.95,{style:'thugChef', yaw:Math.PI}); ch.hp=ch.maxHp=20; const rc=jjk(ch);   // (facing away: Kai behind)
  check('A wok chef from behind can be launched', {launched:rc.launched}, rc.launched);
  gone([ch]); g.manualStep(0.3);
  // one launch until he has stood up again
  place(-23,27,0,Math.PI); const t=thug(-23,27.95); t.hp=t.maxHp=30; const r1=jjk(t); const again=t.launchedOnce;
  until(()=>t.state==='patrol'||t.state==='circle',4); const stood=!t.launchedOnce; Object.assign(t.b,{x:-23,z:-27.95,y:0}); place(-23,27,0,Math.PI); const r2=jjk(t);
  check('One launch per enemy until he has stood up again (then he can be launched again)', {r1:r1.launched, onceFlag:again, stood, r2:r2.launched}, r1.launched && again && stood && r2.launched);
  gone([t]);
`];
jobs.edges = [`${base}?area=lab&test&noextras&allmoves`, String.raw`
  // a low ceiling: he rises only as far as it
  const ceil={minX:-24,maxX:-22,minY:2.6,maxY:3.0,minZ:-29.5,maxZ:-27.5,active:true,ledge:false,occluder:false,tag:'solid'}; g.level.colliders.push(ceil);
  place(-23,27,0,Math.PI); const t=thug(-23,27.95); t.hp=t.maxHp=10; const r=jjk(t);
  check('Under a low ceiling (2.6 m) he rises only as far as it', {launched:r.launched, peak:+t.launchPeak.toFixed(2), head:+(t.launchPeak+t.b.h).toFixed(2)}, r.launched && t.launchPeak+t.b.h<=2.62);
  g.level.colliders.splice(g.level.colliders.indexOf(ceil),1); gone([t]); g.manualStep(0.3);
  // launched at the pier's north edge, drifting over the water: rung out once
  let kos=0; const ko=g.onKO; g.onKO=(x,how)=>{ kos++; return ko(x,how); };
  place(-23,32.6,0,Math.PI); const w=thug(-23,33.55); w.hp=w.maxHp=10; w.def.x=w.b.x; jjk(w); until(()=>w.ringOut||!w.alive,3); g.manualStep(0.5);
  check('A launched thug who drifts over the water is rung out, counted once', {ring:w.ringOut, kos}, w.ringOut==='water' && kos===1);
  g.onKO=ko;
`];
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/f07/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f07/r-${name}.json` }]));
