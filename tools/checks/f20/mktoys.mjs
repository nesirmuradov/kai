// Plan 20 checks: each toy in the lab (the vending machine's 5 cans and the burst of 3, a can heals 5 and waits
// at full health, a thug knocked into it shakes one out, a slide tilts it; the gong; the trolley bowling two
// thugs and stopping at an edge, Space out, back home after; the arcade, payphone, radio, lucky cat and
// chimes), and where each is placed in the areas (on its floor; a tall one never with walkable floor just
// north of it, the camera rule).
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, TS=g.toys;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.hp=100; };
const toy=(kind,e,h,n,o={})=>{ const t=TS.make({kind,e,h,n,...o}); TS.toys.push(t); return t; };
const thug=(e,n,o={})=>{ const t=g.spawnThug({style:o.style||'thugRed', x:e, y:0, z:-n, patrol:[e-0.5,e+0.5], axis:'x', group:'f20', boss:o.boss}); t.cool=999;
  const u=t.update.bind(t); t.update=(dt,p)=>{ if(['patrol','approach','circle','attack','recover'].includes(t.state)){ t.state='patrol'; t.c.root.position.set(t.b.x,t.b.y,t.b.z); return; } u(dt,p); }; return t; };
const gone=(l)=>{ for(const t of l){ t.alive=false; t.state='gone'; t.c.root.visible=false; } };
const sounds=[]; { const ap=g.audio.play.bind(g.audio); g.audio.play=(n)=>{ sounds.push(n); return ap(n); }; }
// a punch on a toy: stand in front of it, facing it, J, wait the swing out
const punch=(T,n=1)=>{ for(let i=0;i<n;i++){ P.setState('ground'); P.c.play('loco',{fade:0}); g.press('KeyJ'); until(()=>P.state==='attack',0.3); until(()=>P.state!=='attack',1.2); g.manualStep(0.05); } };
const faceToy=(T,dist=0.85)=>{ place(T.x, -(T.z+dist), T.y, Math.PI); };
`;
const jobs = {};
jobs.vending = [`${base}?area=lab&test&noextras`, String.raw`
  const V=toy('vending',-27,0,33.3); faceToy(V,0.95); const c0=TS.log.cans;
  punch(V,5); const five=TS.log.cans-c0; punch(V,1); const burst=TS.log.cans-c0, dark=V.panel.material.uniforms.uColor.value.getHex()===0x202028;
  check('Vending machine: each hit drops one can (5), the 6th bursts the door: 3 more cans spray out, and the light goes dark', {five, burst, dark, door:V.door.visible}, five===5 && burst===8 && dark && V.door.visible);
  // a can heals 5; at full health it waits
  g.manualStep(1.0); const can=TS.cans[0]; for(const c of TS.cans.slice(1)){ g.scene?0:0; } const keep=TS.cans.slice(1); TS.cans.length=1; P.hp=100; Object.assign(b,{x:can.x, z:can.z}); g.manualStep(0.1); const waited=TS.cans.includes(can);
  P.hp=50; Object.assign(b,{x:can.x, z:can.z}); g.manualStep(0.1);
  check('A can heals 5 (walking over it); at full health it waits', {waited, hp:P.hp, taken:!TS.cans.includes(can)}, waited && P.hp===55 && !TS.cans.includes(can));
  // a gold can heals 25
  TS.cans.length=0; P.hp=100; place(-20,26,0); const gc=TS.dropCan(V); gc.gold=true; g.manualStep(1.0); P.hp=40; Object.assign(b,{x:gc.x, z:gc.z}); g.manualStep(0.1);
  check('One in 20 cans is gold: +25 health', {hp:P.hp}, P.hp===65);
  // cans not picked up are gone after 20 s
  TS.cans.push(...keep); const left=TS.cans.length; place(-20,26,0); g.manualStep(20.5);
  check('Cans not picked up stay 20 s, then are gone', {left, after:TS.cans.length}, left>0 && TS.cans.length===0);
  // a thug knocked into a fresh machine shakes a can out
  const V2=toy('vending',-21,0,33.3); const t=thug(-21,31.6); place(-21,30.3,0,Math.PI); const c1=TS.log.cans; t.takeHit({b:{x:-21,z:-30.3}},{heavy:true,dmg:1,knock:6}); g.manualStep(0.6);
  check('A thug knocked into it shakes out a can', {cans:TS.log.cans-c1, hits:V2.hits}, TS.log.cans-c1===1);
  gone([t]);
  // a slide into it tilts it, and it rocks back (it never falls)
  place(-21,29,0,Math.PI); Object.assign(b,{vz:-7.4}); P.yaw=Math.PI; P.startSlide(); let maxTilt=0; until(()=>{ maxTilt=Math.max(maxTilt, Math.abs(V2.mesh.rotation.z)); return P.state!=='slide'; },2); g.manualStep(2.5);
  check('A slide into it tilts it and it rocks back upright (it never falls over)', {maxTilt:+maxTilt.toFixed(3), after:+V2.mesh.rotation.z.toFixed(3)}, maxTilt>0.05 && Math.abs(V2.mesh.rotation.z)<0.01);
`];
jobs.others = [`${base}?area=lab&test&noextras`, String.raw`
  // the gong: thugs within 4 m hold their ears for 0.8 s (not one at 5 m, not a boss); again only after 10 s
  const Gn=toy('gong',-24,0,33.5); const a=thug(-22,31), c=thug(-26,31.5), far=thug(-19,30.5), boss=thug(-25,32,{boss:true});
  faceToy(Gn,0.6); punch(Gn,1); const st=[a.state,c.state,far.state,boss.state]; g.manualStep(1.0); const after=[a.state,c.state];
  punch(Gn,1); const again=[a.state,c.state];
  check('Gong: a huge note; thugs within 4 m hold their ears for 0.8 s (not one at 5 m, not a boss); not again within 10 s', {st, after, again, gong:sounds.includes('gong')}, st[0]==='stagger' && st[1]==='stagger' && st[2]!=='stagger' && st[3]!=='stagger' && after.every(s=>s!=='stagger') && again.every(s=>s!=='stagger') && sounds.includes('gong'));
  gone([a,c,far,boss]); g.manualStep(0.3);
  // the arcade: the screen flashes, a jingle, the third punch pays 5 coins, once
  const Ar=toy('arcade',-28.5,0,33.4); faceToy(Ar,0.85); const k0=TS.log.coins; punch(Ar,2); const two=TS.log.coins-k0; punch(Ar,2); const four=TS.log.coins-k0;
  check('Arcade cabinet: the screen flashes and plays a jingle; the third punch pays out 5 coins, once', {two, four, jingle:sounds.includes('jingle')}, two===0 && four===5 && sounds.includes('jingle'));
  // the payphone rings as Kai walks past; a hit dribbles 3 coins, once
  const Ph=toy('payphone',-17.5,0,33.8); sounds.length=0; place(-17.5,26,0); g.manualStep(0.2); place(-17.5,30.5,0); g.manualStep(0.3); const rang=sounds.includes('ring');
  faceToy(Ph,0.6); const k1=TS.log.coins; punch(Ph,2);
  check('Payphone: it rings as Kai walks past; hitting it dribbles out 3 coins, once', {rang, coins:TS.log.coins-k1}, rang && TS.log.coins-k1===3);
  // the radio: another track for 20 s, then back; never over the boss music
  const Rd=toy('radio',-20,0,33.6); g.music.play('backstreets'); faceToy(Rd,0.75); punch(Rd,1); const t1=g.music.track; g.manualStep(20.5); const t2=g.music.track;
  g.music.play('boss'); punch(Rd,1); const t3=g.music.track;
  check('Radio: a punch changes the music for 20 s, then it returns; it never changes the boss music', {t1, t2, t3}, t1!=='backstreets' && t2==='backstreets' && t3==='boss');
  // the lucky cat: hit the paw, it waves fast for 10 s, a coin pops out once
  const Ct=toy('cat',-25.5,0,30); faceToy(Ct,0.7); const k2=TS.log.coins; punch(Ct,1); const fast=Ct.fast>9; punch(Ct,1);
  check('Lucky cat: hit the paw and it waves faster for 10 s; a coin pops out, once', {fast, coins:TS.log.coins-k2}, fast && TS.log.coins-k2===1);
  // chimes ring and sway when touched
  const Ch=toy('chimes',-22,1.75,26); sounds.length=0; place(-22,26.2,0); g.manualStep(0.2);
  check('Chimes ring and sway when touched', {bell:sounds.includes('bell'), sway:Ch.sway>0}, sounds.includes('bell') && Ch.sway>0);
`];
jobs.trolley = [`${base}?area=lab&test&noextras`, String.raw`
  // two thugs in its path, the pier's north edge 6 m ahead: it bowls them over and stops at the edge
  const Tr=toy('trolley',-24,0,27.5); const t1=thug(-24,29.6), t2=thug(-24,31.2); t1.hp=t1.maxHp=10; t2.hp=t2.maxHp=10;
  place(-24,24.6,0,Math.PI); g.hold('KeyW',true); let jumped=false, rode=false, maxD=0;
  until(()=>{ if(!jumped && -b.z>26.2){ g.press('Space'); jumped=true; } if(P.state==='trolley') rode=true; if(Tr.ride) maxD=Tr.ride.dist; return rode && P.state!=='trolley'; },6); g.hold('KeyW',false); g.manualStep(0.3);
  check('Trolley: run and jump into it and it rolls the way Kai was running', {rode, rides:TS.log.rides}, rode && TS.log.rides===1);
  check('Trolley: it bowls over the two thugs in the way (1 damage, knocked down) and stops at the edge, tipping Kai out', {st:[t1.state,t2.state], dmg:[10-t1.hp,10-t2.hp], ride:TS.lastRide, tipped:Tr.tipped, kai:P.state, n:+(-b.z).toFixed(2)}, ['down','ko'].includes(t1.state) && ['down','ko'].includes(t2.state) && t1.hp===9 && t2.hp===9 && Tr.tipped && TS.lastRide.dist<12 && -b.z<34.2);
  gone([t1,t2]); g.manualStep(6.5);
  check('Trolley: back at its spot after it tipped (it resets)', {at:[+Tr.x.toFixed(2), +(-Tr.z).toFixed(2)], tipped:Tr.tipped}, !Tr.tipped && Math.abs(Tr.x+24)<0.01 && Math.abs(-Tr.z-27.5)<0.01);
  // Space jumps out; a full 12 m on open floor
  const T2=toy('trolley',-29,0,25); place(-29,22.1,0,Math.PI); g.hold('KeyW',true); jumped=false; let rode2=false;
  until(()=>{ if(!jumped && -b.z>23.7){ g.press('Space'); jumped=true; } if(P.state==='trolley') rode2=true; return rode2; },3); g.hold('KeyW',false); g.manualStep(0.6); T.dbg={pre:P.state, jp:null}; g.press('Space'); g.manualStep(1/60); T.dbg.jp=g.input.jumpPressed; T.dbg.mid=P.state; g.manualStep(1/60);
  check('Trolley: Space jumps out', {rode2, st:P.state, trolley:!!P.trolley, dbg:T.dbg}, rode2 && P.state==='air' && !P.trolley);
`];
const placed = (a) => String.raw`
  const cols=g.level.colliders, rows=[], bad=[];
  for (const T of TS.toys) {
    if (['cat','chimes','payphone'].includes(T.kind)) { rows.push([T.kind,'(mounted)']); continue; }
    const PH=await import('./src/game/physics.js'); const floor=PH.groundBelow(T.x, T.y+0.06, T.z, cols.filter(c=>c.tag!=='toy'), 0.05);
    if (Math.abs(floor-T.y)>0.08) bad.push(['floor', T.kind, T.e, T.n, floor]);
    // the camera rule: a tall toy never with walkable floor just north of it (at its level), unless a wall stands right behind it
    if (['vending','arcade','gong'].includes(T.kind)) {
      const back=T.collider.minZ;   // its north face (z decreases to the north)
      const wall=cols.some(c=>c.active && c.tag!=='toy' && c.maxZ>=back-0.35 && c.minZ<back && c.minX<T.collider.maxX-0.1 && c.maxX>T.collider.minX+0.1 && c.minY<=T.y+0.3 && c.maxY>=T.y+1.6);
      const north=[0.6,1.2].map(dz=>{ const z=back-dz; return cols.some(c=>c.active && c.tag!=='toy' && T.x>c.minX && T.x<c.maxX && z>c.minZ && z<c.maxZ && Math.abs(c.maxY-T.y)<0.35); });
      if (!wall && north.some(Boolean)) bad.push(['north', T.kind, T.e, T.n]);
    }
    rows.push([T.kind, T.e, T.n]);
  }
  check('Area ${a}: every toy stands on its floor, and no tall one has walkable floor just north of it (the camera rule) (${'$'}{rows.length} toys)', {rows, bad}, rows.length>0 && bad.length===0);
`;
for (const a of ['1', '2', '3']) jobs[`placed${a}`] = [`${base}?area=${a}&test&noextras&nohazards&noentrances`, placed(a)];
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(`tools/checks/f20/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${lib}; ${body}; return T.results;`, save: `tools/checks/f20/r-${name}.json` }]));
