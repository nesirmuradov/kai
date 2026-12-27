// Plan 04 checks (the lab, and Area 3 for the lightning): a punch, a kick, a prop hit and a finisher each
// shake, flash and sound differently; heavy hits add the lens punch, the tape jolt and a comic word (at most
// one every 0.25 s); knockback 20% further; Kai's hits taken: the red edge and a 0.08 shake; IMPACT LOW halves
// the shake with no lens or jolt, OFF has no shake or flash; in slow motion the shake is halved; 60 fps with
// 3 enemies hit in the same second; plan 24's lightning a soft glow on LOW.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, S=await import('./src/game/save.js');
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.hp=100; };
const thug=(e,n,o={})=>{ const t=g.spawnThug({style:'thugRed', x:e, y:0, z:-n, patrol:[e-0.5,e+0.5], axis:'x', group:o.group||'f04'}); t.cool=999; t.hp=t.maxHp=o.hp||20;
  const u=t.update.bind(t); t.update=(dt,p)=>{ if(['patrol','approach','circle','attack','recover'].includes(t.state)){ t.state='patrol'; t.c.root.position.set(t.b.x,t.b.y,t.b.z); return; } u(dt,p); }; return t; };
const sounds=[]; { const ap=g.audio.play.bind(g.audio); g.audio.play=(n)=>{ sounds.push(n); return ap(n); }; }
// one hit of a given kind at a fresh thug, read straight after it
const hitOf=(o, hp=20)=>{ g.cam.shake=0; g.cam.lens=0; g.pipe.jolt=0; g.lastWordAt=-9; g.impacts.length=0; sounds.length=0; const t=thug(-23,28.2,{hp}); P.hitSet.clear();
  const n=g.strikeAt({x:-23,y:1.2,z:-28.2}, P, o); const r={n, kind:g.lastImpact&&g.lastImpact.kind, shake:+g.cam.shake.toFixed(3), flash:+(t.c.flash*60).toFixed(2), lens:g.cam.lens, jolt:g.pipe.jolt, words:g.impacts.map(w=>w.word), sound:sounds.slice(), knock:+Math.hypot(t.b.vx,t.b.vz).toFixed(2)};
  t.alive=false; t.state='gone'; t.c.root.visible=false; g.manualStep(0.3); return r; };
`;
const jobs = {};
jobs.kinds = [`${base}?area=lab&test&noextras&noslowmo`, String.raw`
  place(-23,27,0,Math.PI);
  const punch=hitOf({punch:true, dmg:1}), kick=hitOf({heavy:true, dmg:2}), prop=hitOf({heavy:true, prop:true, dmg:2}), fin=hitOf({heavy:true, dmg:2}, 2);
  check('A punch, a kick, a prop hit and a finisher each shake differently (0.05, 0.10, 0.16, 0.22) and sound different', {punch:[punch.kind,punch.shake,punch.sound], kick:[kick.kind,kick.shake,kick.sound], prop:[prop.kind,prop.shake,prop.sound], fin:[fin.kind,fin.shake,fin.sound]},
    punch.shake===0.05 && kick.shake===0.1 && prop.shake===0.16 && fin.shake===0.22 && punch.sound.includes('hit') && kick.sound.includes('hitHeavy') && prop.sound.includes('hitProp') && fin.sound.includes('hitFinish'));
  check('The struck enemy flashes white for 1 frame (2 for heavy hits)', {punch:punch.flash, kick:kick.flash}, punch.flash===1 && kick.flash===2);
  check('Heavy hits add the lens punch, the tape jolt and a comic word when he goes down; a punch adds none', {punch:[punch.lens,punch.jolt,punch.words], kick:[kick.lens,kick.jolt,kick.words]}, punch.lens===0 && punch.jolt===0 && punch.words.length===0 && kick.lens===1 && kick.jolt>0 && kick.words.length===1 && ['BAM!','WHAK!','KRAK!','THUD!','KAPOW!','DONK!'].includes(kick.words[0]));
  check('Knockback travels 20% further (a punch 3.2 -> 3.84 m/s, a kick 6.0 -> 7.2 m/s)', {punch:punch.knock, kick:kick.knock}, Math.abs(punch.knock-3.84)<0.05 && Math.abs(kick.knock-7.2)<0.05);
  // at most one word every 0.25 s
  g.impacts.length=0; g.lastWordAt=-9; const a=thug(-22,28.2), c=thug(-24,28.2); P.hitSet.clear(); g.strikeAt({x:-22,y:1.2,z:-28.2},P,{heavy:true,dmg:1}); P.hitSet.clear(); g.strikeAt({x:-24,y:1.2,z:-28.2},P,{heavy:true,dmg:1}); const two=g.impacts.length;
  check('At most one impact word every 0.25 s', {words:two}, two===1);
  // the lens eases back; the jolt lasts 120 ms
  g.cam.lens=1; g.cam.lensT=0; g.pipe.jolt=0.12; g.manual=false; await new Promise(r=>setTimeout(r,450)); const lensAfter=g.cam.lens, joltAfter=g.pipe.jolt; g.manual=true;
  check('The lens punch eases back and the tape jolt ends (120 ms)', {lensAfter:+lensAfter.toFixed(3), joltAfter}, lensAfter<0.1 && joltAfter===0);
`];
jobs.settings = [`${base}?area=lab&test&noextras&noslowmo`, String.raw`
  place(-23,27,0,Math.PI);
  S.saveSettings({impact:'low'}); const low=hitOf({heavy:true, dmg:2});
  S.saveSettings({impact:'off'}); const off=hitOf({heavy:true, dmg:2});
  P.hp=100; P.invuln=0; g.cam.shake=0; P.takeHit(b.x+1,b.z,5,false,null); if(g.onPlayerHurt) g.onPlayerHurt(); const offHurt={edge:P.hurtFlash, shake:g.cam.shake};
  S.saveSettings({impact:'full'}); g.manualStep(0.6); P.hp=100; P.invuln=0; g.cam.shake=0; P.takeHit(b.x+1,b.z,5,false,null); if(g.onPlayerHurt) g.onPlayerHurt(); const fullHurt={edge:P.hurtFlash, shake:+g.cam.shake.toFixed(3)};
  const M=g.menus; M.open('options'); const row=(i=>i.label+"  "+i.value)(M.items().find(i=>i.label==='HIT EFFECTS')); M.close();
  check('IMPACT LOW halves the shake and turns off the lens punch and the tape jolt', {shake:low.shake, lens:low.lens, jolt:low.jolt}, low.shake===0.05 && low.lens===0 && low.jolt===0);
  check('IMPACT OFF: nothing shakes or flashes (no words either), even when Kai is hit', {off:[off.shake,off.flash,off.lens,off.jolt,off.words.length], offHurt}, off.shake===0 && off.flash===0 && off.lens===0 && off.jolt===0 && off.words.length===0 && offHurt.edge===0 && offHurt.shake===0);
  check('Kai\'s own hits taken: the red edge for 0.2 s and a 0.08 shake; IMPACT is in the options', {fullHurt, row}, fullHurt.edge===0.2 && fullHurt.shake===0.08 && row==='HIT EFFECTS  FULL');
`];
jobs.slow = [`${base}?area=lab&test&noextras`, String.raw`
  // in slow motion the shake is halved
  place(-23,27,0,Math.PI); const last=thug(-23,28.2,{group:'solo',hp:1}); P.hitSet.clear(); g.strikeAt({x:-23,y:1.2,z:-28.2},P,{heavy:true,dmg:2}); until(()=>g.slowmo.active,1);
  const t=thug(-21.5,28.2,{group:'x2'}); g.cam.shake=0; P.hitSet.clear(); g.strikeAt({x:-21.5,y:1.2,z:-28.2},P,{heavy:true,dmg:1}); const sh=+g.cam.shake.toFixed(3);
  check('In slow motion the shake is halved (a kick: 0.05)', {slow:g.slowmo.active, shake:sh}, sh===0.05);
  while(g.slowmo.active) g.manualStep(1/60);
  // 60 fps with 3 enemies hit in the same second
  const three=[thug(-22,28.2,{group:'f3'}),thug(-23,28.6,{group:'f3'}),thug(-24,28.2,{group:'f3'})];
  g.manual=false; const t0=performance.now(); for(const th of three){ P.hitSet.clear(); g.strikeAt({x:th.b.x,y:1.2,z:th.b.z},P,{heavy:true,dmg:1}); await new Promise(r=>setTimeout(r,300)); } await new Promise(r=>setTimeout(r,1500)); const fps=+g.fps.toFixed(1); g.manual=true;
  check('60 fps holds with 3 enemies hit in the same second', {fps}, fps>55);
`];
jobs.bolt = [`${base}?area=3&test&noextras&nohazards&noentrances`, String.raw`
  const W=g.weather; const mat=await import('./src/ps1/material.js');
  S.saveSettings({impact:'low'}); W.lightning(); g.manualStep(1/60); const lowV=mat.shared.uBolt.value, lowT=W.boltT;
  S.saveSettings({impact:'full'}); W.boltT=0; g.manualStep(1/60); W.lightning(); g.manualStep(1/60); const fullV=mat.shared.uBolt.value;
  check('Plan 24\'s lightning: a soft glow on IMPACT LOW (a full flash on FULL)', {lowV:+lowV.toFixed(3), lowT, fullV}, lowV>0 && lowV<=0.14 && fullV===0.55);
`];
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/f04/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f04/r-${name}.json` }]));
