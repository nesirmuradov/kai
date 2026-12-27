// Plan 23 checks: each mini-boss won with its stage trick and starting moves (Kai is placed, then plays
// the real moves), each lost and restarted from its door, and the missions moving on.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, A=g.area;
const place=(x,z,y,yaw=0)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:true,h:1.72}); P.setState('ground'); P.yaw=yaw; P.invuln=0; };
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const faceTo=(t)=>{ P.yaw=Math.atan2(t.b.x-b.x,t.b.z-b.z); };
const done=(id)=>{ const o=A.tracker.objectives.find(x=>x.id===id); while(!o.done) A.tracker.advanceObjective(id); };
`;
const jobs = {
  lion: String.raw`
    done('plaza'); A.missionDone('plaza'); for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; done('market'); A.missionDone('market');
    const L=A.lion;
    check('The Lion comes into the market after the trio (10 health, the boss bar, four fireworks crates)', {hp:L&&L.hp, bar:g.bossBar&&g.bossBar(), crates:L&&L.crates.length}, L && L.hp===10 && !!g.bossBar() && L.crates.length===4);
    place(25.5,-16,0.15); g.manualStep(1/60);
    check('The fight has its own camera zone, a little further back', {inList:g.level.zones.includes(A.lionZone), on:g.cam.zone===A.lionZone, dist:A.lionZone&&A.lionZone.cam.dist}, g.level.zones.includes(A.lionZone) && g.cam.zone===A.lionZone && A.lionZone.cam.dist>8.4);
    check('Mission: the gates stay shut until the Lion falls', {m:A.L.gates.market.unlocked, cur:A.current().id}, !A.L.gates.market.unlocked && A.current().id==='lion');
    // front hits bounce off its head
    place(L.b.x, L.b.z+1.2, 0.15, Math.PI); L.yaw=0; L.setState('circle'); L.cool=99; const hp0=L.hp; const r=L.takeHit(P,{dmg:1,punch:true});
    check('Hits from the front bounce off its head (BONK)', {r, hp:L.hp}, r==='blocked' && L.hp===hp0);
    // the trick: stand past a crate so its charge runs into it; hit it while its head is off
    P.invuln=1e9; let stuns=0, tries=0;
    while(L.alive && !L.dead && tries<8){ tries++;
      const k=L.crates.find(c=>!c.broken); if(!k) break;
      const dx=k.center.x-L.b.x, dz=k.center.z-L.b.z, l=Math.hypot(dx,dz)||1;
      place(k.center.x+dx/l*1.4, k.center.z+dz/l*1.4, 0.15); L.cool=0; L.inRange=1; L.setState('circle');
      const t=until(()=>L.state==='stunned',7); if(L.state!=='stunned') continue; stuns++;
      // up to it and hit it while the head is off
      const end=g.time+2.8; while(g.time<end && L.alive && !L.dead && L.state==='stunned'){ place(L.b.x-1.0,L.b.z,0.15,Math.PI/2); faceTo(L); g.press('KeyK'); g.manualStep(0.55); }
    }
    check('Won with the trick: charges into fireworks crates stun it and it falls to starting moves', {dead:!!L.dead, stuns, hp:L.hp}, !!L.dead && stuns>=1);
    check('After the Lion its camera zone is gone', {inList:g.level.zones.includes(A.lionZone)}, !g.level.zones.includes(A.lionZone));
    check('The costume splits and the mission moves on: gates open, C2 saved, the sentries come', {m:A.L.gates.market.unlocked, r:A.L.gates.ret.unlocked, cp:A.cpIndex, s:(A.groups.sentries||[]).length}, A.L.gates.market.unlocked && A.L.gates.ret.unlocked && A.cpIndex===1 && (A.groups.sentries||[]).length===3);
  `,
  lionlose: String.raw`
    done('plaza'); A.missionDone('plaza'); for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; done('market'); A.missionDone('market');
    const L=A.lion; L.hp=4; L.popped=2; const k2=L.crates[2]; k2.hp=0; g.breakables.breakIt(k2,{silent:true});
    const inMarket=()=>g.breakables.list.filter(o=>o.shape&&o.shape.fireworks&&!o.broken&&o.center.x>21&&o.center.x<30&&o.center.z>-25.5&&o.center.z<-16.5);
    const zones=()=>g.hazards.list.filter(Z=>Z.kind==='fireworks'&&Z.cx>21&&Z.cx<30&&Z.cz>-25.5&&Z.cz<-16.5).length;
    place(25,-19,0.15); P.hp=1; g.onPlayerDown(); g.manualStep(0.1);
    const spotOk=L.crates.every((c,i)=>c&&!c.broken&&Math.hypot(c.center.x-A.lionSpots[i][0], c.center.z+A.lionSpots[i][1])<0.3);
    check('Lost: Kai is back at the market door, the Lion at full health with four whole crates', {x:+b.x.toFixed(1), z:+b.z.toFixed(1), hp:L.hp, crates:L.crates.filter(c=>c&&!c.broken).length, popped:L.popped, kai:P.hp}, Math.abs(b.x-23.5)<0.5 && Math.abs(b.z+12.5)<0.5 && L.hp===10 && L.crates.filter(c=>c&&!c.broken).length===4 && L.popped===0 && P.hp===100);
    g.onPlayerDown(); g.manualStep(0.1);
    check('Restarts add no extra crates: the broken spot is refilled, four crates and four hazard spots in the market after two restarts', {standing:inMarket().length, zones:zones(), spotOk}, inMarket().length===4 && zones()===4 && spotOk);
  `,
  chef: String.raw`
    for (const id of ['dining','kitchen']) { done(id); }
    for(const t of g.thugs) if(t.def.group!=='wing'){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null;
    A.missionDone('kitchen'); const C=A.chef;
    check('The Head Chef comes after the kitchen pair (12 health, behind his counter); the cold store stays shut', {hp:C&&C.hp, part:C&&C.part, cold:A.L.gates.cold.unlocked}, C && C.hp===12 && C.part===1 && !A.L.gates.cold.unlocked);
    // part 1: plates in fans of three
    place(22,-1.5,0.15,Math.PI); P.invuln=0; P.hp=100; const n0=g.projectiles.log.thrown; until(()=>g.projectiles.log.thrown>=n0+3,4);
    check('Part 1: he throws plates in fans of three', {thrown:g.projectiles.log.thrown-n0}, g.projectiles.log.thrown-n0===3);
    g.manualStep(1.2);
    check('A plate that hits costs 8', {hp:P.hp}, P.hp<100 && (100-P.hp)%8===0);
    // 18 Dec (the user: "always stuck behind the counter and he pushes me out"): he jumps it himself, and nothing throws Kai out
    const front=()=>C.b.z>C.counter.maxZ, kz=()=>b.z<C.counter.minZ;
    P.invuln=1e9; let t0=g.time; until(()=>C.out && C.state!=='hop' && front(),5);
    check('After one fan he jumps the counter into the kitchen by himself', {s:+(g.time-t0).toFixed(1), z:+C.b.z.toFixed(2), y:+C.b.y.toFixed(2)}, front() && Math.abs(C.b.y-0.15)<0.05);
    place(C.b.x,C.b.z+1.1,0.15,Math.PI); C.yaw=0; C.setState('circle'); const r0=C.takeHit(P,{dmg:1,punch:true});
    check('Part 1: his wok blocks hits from the front', {r0}, r0==='blocked');
    // he really swings at a Kai who stands still (stopping just out of reach would make him harmless)
    place(22,0,0.15,Math.PI); C.setState('circle'); C.stockT=99; const ts=g.time; let sw=0, ls=''; while(g.time-ts<12){ P.hp=100; g.manualStep(1/30); if(C.state==='swingwind'&&ls!=='swingwind') sw++; ls=C.state; }
    check('Part 1: standing still next to him gets wok swings (2 or more in 12 s)', {sw}, sw>=2); C.stockT=8; P.hp=100;
    // Kai runs behind the counter: he follows over it, and Kai is never thrown back out (a break in the middle of it too)
    place(22,-1.4,0.15,Math.PI); Object.assign(C.b,{x:14,y:0.15,z:0,vx:0,vz:0}); g.hold('KeyW',true); let vaulted=false; for(let i=0;i<70;i++){ g.manualStep(1/60); if(P.state==='vault') vaulted=true; } g.hold('KeyW',false);
    check('The counter can be vaulted', {vaulted, z:+b.z.toFixed(2)}, vaulted && kz());
    let out=0; const followed=(()=>{ for(let i=0;i<60*9;i++){ g.manualStep(1/60); if(!kz()) out++; if(!front()&&C.state!=='hop') return true; } return false; })();
    C.setState('restock'); C.restockHits=0; C.t=0; for(let i=0;i<60*4;i++){ g.manualStep(1/60); if(!kz()) out++; }
    check('Kai behind the counter: the chef jumps in after him, and Kai is never pushed back out of there', {followed, framesOut:out, z:+b.z.toFixed(2)}, followed && out===0);
    place(22,-1.5,0.15,Math.PI); until(()=>front() && C.state!=='hop',8);
    check('Kai back in the kitchen: the chef comes out again', {z:+C.b.z.toFixed(2)}, front());
    C.stockT=0; until(()=>C.state==='restock',12);
    let hits=0; const bz=[]; for(let i=0;i<4 && C.state==='restock';i++){ place(C.b.x,C.b.z+1.0,0.15,Math.PI); faceTo(C); const h0=C.hp; g.press('KeyJ'); g.manualStep(0.5); if(C.hp<h0) hits++; bz.push(+Math.hypot(b.x-C.b.x,b.z-C.b.z).toFixed(2)); }
    check('Out of plates: up to 3 hits land, and Kai stays next to him', {hits, gap:bz}, hits>=1 && hits<=3 && bz.every(d=>d<2));
    // part 2 at 6 health: two woks and the spin; a spin that ends in steam stuns him
    C.hp=6; C.toPart2(); g.manualStep(0.3);
    check('Part 2 at 6 health: he comes out with two woks; front hits are blocked', {part:C.part, r:C.takeHit(P,{dmg:1,punch:true})}, C.part===2);
    const vent=g.hazards.list.find(z=>z.kind==='steam'); let steamed=0, tries=0;
    while(!C.sitting && tries<10){ tries++; P.hp=100;
      // Kai beside a vent, the chef 5 m away in line with it: his spin runs into the steam
      place(vent.cx, vent.cz+0.9, 0.15); Object.assign(C.b,{x:vent.cx, z:vent.cz+5.2, vx:0, vz:0}); C.yaw=Math.PI; C.cool=0; C.inRange=1; C.setState('circle');
      until(()=>C.state==='spin',3); place(vent.cx+1.6, vent.cz+0.9, 0.15); until(()=>C.state!=='spin',2);
      if(C.state==='stunned'){ steamed++; const end=g.time+1.9; while(g.time<end && !C.sitting){ place(C.b.x-0.9,C.b.z,0.15,Math.PI/2); faceTo(C); g.press('KeyK'); g.manualStep(0.5); } }
    }
    check('Won with the trick: his spins end in the steam, he is stunned and falls to starting moves', {sitting:!!C.sitting, steamed, hp:C.hp}, !!C.sitting && steamed>=1);
    check('The kitchen fight had its own camera zone, gone after', {z:!!A.chefZone, inList:g.level.zones.includes(A.chefZone)}, !!A.chefZone && A.chefZone.cam.dist>8.4 && !g.level.zones.includes(A.chefZone));
    check('He sits down in the pots: the counter is gone and the cold store opens', {cold:A.L.gates.cold.unlocked, counter:A.L.counter.collider.active, cur:A.current().id}, A.L.gates.cold.unlocked && !A.L.counter.collider.active);
  `,
  chefparry: String.raw`
    for (const id of ['dining','kitchen']) { done(id); }
    for(const t of g.thugs) if(t.def.group!=='wing'){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null;
    A.missionDone('kitchen'); const C=A.chef; place(22,-1.5,0.15,Math.PI); P.hp=100;
    const n0=g.projectiles.log.parried; let t=0; while(t<6 && g.projectiles.log.parried===n0){ const near=g.projectiles.list.some(p=>p.plate&&!p.back&&Math.hypot(p.mesh.position.x-b.x,p.mesh.position.z-b.z)<1.2); if(near){ g.press('KeyQ'); g.hold('KeyQ',false); } g.manualStep(1/60); t+=1/60; }
    const hp0=C.hp; g.manualStep(0.8);
    check('A plate can be parried back at him (it costs him 1)', {parried:g.projectiles.log.parried-n0, hp:C.hp, hp0}, g.projectiles.log.parried>n0 && C.hp<12);
    // finishing him from behind in part 2 (not open): his own fall, never the normal K.O. too
    let kos=0; const oko=g.onKO; g.onKO=(t,how)=>{ if(t===C) kos++; return oko(t,how); };
    C.hp=1; C.toPart2(); C.setState('circle'); C.cool=99; C.yaw=0; const r=C.takeHit({b:{x:C.b.x,z:C.b.z-1}},{dmg:1,punch:true}); g.manualStep(0.2); g.onKO=oko;
    check('Part 2 from behind (not open) lands; the last hit sits him down once, with no normal K.O. (no double mission step)', {r, sitting:!!C.sitting, kos, cold:A.L.gates.cold.unlocked}, r===true && !!C.sitting && kos===0 && A.L.gates.cold.unlocked);
  `,
  chefparry2: String.raw`
    for (const id of ['dining','kitchen']) { done(id); }
    for(const t of g.thugs) if(t.def.group!=='wing'){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null;
    A.missionDone('kitchen'); const C=A.chef; place(22,-1.5,0.15,Math.PI); P.hp=100; C.hp=9;
    // lost: back at the kitchen door, the chef whole again behind his counter
    P.hp=1; g.onPlayerDown(); g.manualStep(0.1);
    check('Lost: back at the kitchen door; the Head Chef at full health behind his counter', {x:+b.x.toFixed(1), z:+b.z.toFixed(1), hp:C.hp, part:C.part}, Math.abs(b.x-11.2)<0.5 && Math.abs(b.z)<0.5 && C.hp===12 && C.part===1 && !C.out && C.b.z<C.counter.minZ);
  `,
  hook: String.raw`
    // onto the hotel roof: the warning, then the pair and the crane
    place(-20,-20,7); until(()=>!!A.crane,4); const K=A.crane;
    check('Hook: the crane comes with the hotel pair (the boss bar shows 3 clamps)', {crane:!!K, bar:g.bossBar&&g.bossBar()}, !!K && g.bossBar() && g.bossBar().hp===3);
    for(const t of (A.groups.hotel||[])){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null;
    check('Generator two is caged until the crane falls', {can:A.L.generators.g2.canSmash()}, !A.L.generators.g2.canSmash());
    // a sweep: the line lights 0.9 s before; standing in its way costs 15, flat on the roof
    for(const k of g.level.smashables) if(k.bkind) k.drop='none';   // (build step 22: a breakable the sweep smashes can drop a tea cup at Kai's feet, +10, by chance)
    P.invuln=0; P.hp=100; K.state='wait'; K.t=0; K.sweeps=0; K.x=K.o.x0; const midX=(K.o.x0+K.o.x1)/2; place(midX,K.o.z,7);
    let litAt=null; while(K.state==='wait'){ if(litAt===null && K.line.material===K.lineLit) litAt=K.t; g.manualStep(1/60); b.vx=b.vz=0; }
    until(()=>K.state==='hang',3);
    check('Hook: the line lights 0.9 s before a sweep; in its way it costs 15, never off the roof', {litAt:+(litAt||0).toFixed(2), hp:P.hp, y:+b.y.toFixed(2)}, litAt!==null && litAt>=4.0 && P.hp===85 && Math.abs(b.y-7)<0.3);
    // three times: grab the hanging hook, ride it up, climb onto it, hit the clamp
    P.invuln=1e9; let rides=0, grabs=0;
    for(let k=0;k<9 && !K.done;k++){
      until(()=>K.state==='hang',12);
      if(K.state!=='hang') break;
      place(K.x, K.o.z+0.9, 7, Math.PI); g.manualStep(0.05); g.hold('KeyW',true); g.hold('Space',true); g.press('Space');
      let grabbed=false; for(let i=0;i<50;i++){ g.manualStep(1/60); if(P.state==='hang'||P.state==='climbUp'||b.ground===K.col){ grabbed=true; break; } }
      g.hold('Space',false);
      if(!grabbed){ g.hold('KeyW',false); continue; } grabs++;
      until(()=>K.state==='rise',1); until(()=>K.y>=K.o.armY-1.05 || K.state!=='rise',5);
      // climb up onto it (still holding toward it), then hit the clamp above
      until(()=>P.state!=='hang' && P.state!=='climbUp',3); g.hold('KeyW',false); g.manualStep(0.2);
      if(b.ground===K.col){ rides++; P.yaw=Math.PI; const c0=K.clampsLeft; for(let i=0;i<3 && K.clampsLeft===c0;i++){ g.press('KeyJ'); g.manualStep(0.5); } }
      // back down to the roof
      place(-21,-22,7); g.manualStep(0.3);
    }
    check('Hook: the hanging hook can be grabbed and ridden up; three clamps make it fall', {grabs, rides, clamps:K.clampsLeft, done:!!K.done}, !!K.done && rides>=3);
    check('The crane fight had its own camera zone, gone after', {z:!!A.hookZone, inList:g.level.zones.includes(A.hookZone)}, !!A.hookZone && A.hookZone.cam.dist>9.2 && !g.level.zones.includes(A.hookZone));
    check('The hook breaks the generator cage', {cage:A.L.g2cage.collider.active, can:A.L.generators.g2.canSmash()}, !A.L.g2cage.collider.active && A.L.generators.g2.canSmash());
    const h=A.hookman; place(h.b.x+0.9,h.b.z,7,-Math.PI/2); faceTo(h); P.invuln=0; g.press('KeyJ'); g.manualStep(0.6);
    check('Hook climbs down, hands up, and is out with one punch', {st:h.state, alive:h.alive}, h.state==='ko' || !h.alive);
  `,
  hooklose: String.raw`
    place(-20,-20,7); until(()=>!!A.crane,4); const K=A.crane; K.clampsLeft=1; K.clamps[0].broken=true; K.clamps[1].broken=true;
    const sp=g.level.spawn; place(sp.x, sp.z, sp.y); P.invuln=0; P.hp=100; const l0={...K.log}, legs=K.leg||0; let bar=false;
    for(let i=0;i<16*60;i++){ g.manualStep(1/60); if(g.bossBar&&g.bossBar()) bar=true; }
    check('Off the hotel roof the crane waits: 16 s on another roof, no sweep, no crate, no hit, no boss bar', {sweeps:K.log.sweeps-l0.sweeps, crates:K.log.crates-l0.crates, hits:K.log.hits-l0.hits, legs:(K.leg||0)-legs, bar, hp:P.hp}, K.log.crates===l0.crates && K.log.hits===l0.hits && (K.leg||0)===legs && !bar && P.hp===100);
    P.hp=1; g.onPlayerDown(); g.manualStep(0.1);
    check('Lost during the crane fight: the clamps are whole again (the fight starts over)', {left:K.clampsLeft, broken:K.clamps.filter(c=>c.broken).length}, K.clampsLeft===3 && K.clamps.every(c=>!c.broken));
  `,
};
// the camera watch during each fight: rays from the camera to Kai's head, chest, feet and both sides of the
// chest against every solid mesh in the scene (the level, the counter, the cage, the crane), but not the
// characters or see-through things; a frame counts as hidden when all five are blocked
const camLib = String.raw`
const THREE = await import('three');
const L=g.level, scene=P.c.root.parent, rc=new THREE.Raycaster(); const hidden=[]; let frames=0, skip=0;
const solid=()=>{ const roots=new Set([P.c.root, ...g.thugs.map(t=>t.c.root), ...(A.lion&&A.lion.runners||[]).map(t=>t.c.root)]); const out=[];
  scene.traverse(o=>{ if(!o.isMesh) return; for(let x=o;x;x=x.parent){ if(roots.has(x)||!x.visible) return; } const m=Array.isArray(o.material)?o.material[0]:o.material; if(m&&(m.transparent||m.opacity<1)) return; if(L.W&&L.W.mats&&L.W.mats.fence&&m===L.W.mats.fence.material) return; out.push(o); }); return out; };
const look=()=>{ if(skip>0){ skip--; return; } const cam=g.cam.cam; cam.updateMatrixWorld(); scene.updateMatrixWorld(true); const ms=solid(), cp=cam.position.clone(), by=[];
  for (const [dy,dx] of [[1.5,0],[0.95,0],[0.3,0],[1.0,-0.28],[1.0,0.28]]) { const to=new THREE.Vector3(b.x+dx,b.y+dy,b.z), d=to.clone().sub(cp), len=d.length(); rc.set(cp,d.normalize()); rc.near=0.05; rc.far=len-0.35; const h=rc.intersectObjects(ms,false)[0]; by.push(h?[h.point.x.toFixed(1),(-h.point.z).toFixed(1),h.point.y.toFixed(1)].join(','):null); }
  frames++; if(by.every(Boolean)) hidden.push({E:+b.x.toFixed(2),N:+(-b.z).toFixed(2),H:+b.y.toFixed(2),st:P.state,by:by[1]}); };
const stepW=(n)=>{ for(let i=0;i<n;i++){ g.manualStep(1/60); if(i%3===0) look(); } };
const tele=(x,z,y,yaw)=>{ place(x,z,y,yaw); g.cam.snap(b.x,b.y,b.z); skip=20; };
const walkTo=(x,z,maxT=4)=>{ let t=0; while(t<maxT){ const dx=x-b.x, dz=z-b.z; if(Math.hypot(dx,dz)<0.35) break; g.hold('KeyD',dx>0.2); g.hold('KeyA',dx<-0.2); g.hold('KeyS',dz>0.2); g.hold('KeyW',dz<-0.2); stepW(3); t+=3/60; } for(const k of ['KeyW','KeyA','KeyS','KeyD']) g.hold(k,false); };
`;
jobs.camlion = camLib + String.raw`
    done('plaza'); A.missionDone('plaza'); for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; done('market'); A.missionDone('market');
    P.invuln=1e9; tele(25.5,-15.5,0.15,Math.PI); stepW(60);
    for (const [x,z] of [[22.2,-18],[22.2,-24.6],[28.8,-24.6],[28.8,-18],[25.5,-21],[25.5,-16]]) walkTo(x,z);
    A.lion.stun(); stepW(90);
    check('Camera: Kai never hidden on any frame of the Lion fight ('+frames+' frames)', {n:hidden.length, at:hidden.slice(0,6)}, hidden.length===0 && frames>100);
  `;
jobs.camchef = camLib + String.raw`
    for (const id of ['dining','kitchen']) { done(id); }
    for(const t of g.thugs) if(t.def.group!=='wing'){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null;
    A.missionDone('kitchen'); const C=A.chef; P.invuln=1e9; tele(22,-1.5,0.15,Math.PI); stepW(60);
    for (const [x,z] of [[12,-3.2],[12,6],[27,6],[27,-3.2],[20,-3.6]]) walkTo(x,z,5);
    until(()=>C.out&&C.state!=='hop',9); tele(22,-2.6,0.15,Math.PI); g.hold('KeyW',true); stepW(60); g.hold('KeyW',false); walkTo(20.2,-6.6,2); walkTo(23.8,-6.6,2);
    C.hp=6; C.toPart2(); tele(20,-1,0.15,Math.PI); stepW(30); for (const [x,z] of [[14,-1],[14,4],[26,4]]) walkTo(x,z,5);
    check('Camera: Kai never hidden on any frame of the Head Chef fight, behind the counter too ('+frames+' frames)', {n:hidden.length, at:hidden.slice(0,6)}, hidden.length===0 && frames>100);
  `;
jobs.camhook = camLib + String.raw`
    tele(-20,-19,7,Math.PI); until(()=>!!A.crane,4); const K=A.crane; for(const t of (A.groups.hotel||[])){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; P.invuln=1e9;
    for (const [x,z] of [[-26,-17],[-26,-25],[-13,-25],[-13,-17],[-20,-21]]) walkTo(x,z,5);
    for(let k=0;k<3;k++){ until(()=>K.state==='hang',12); tele(K.x,K.o.z+0.9,7,Math.PI); g.hold('KeyW',true); g.press('Space'); stepW(50); until(()=>K.state==='rise',1); let n=0; while(K.state==='rise'&&n<300){ stepW(3); n+=3; if(P.state!=='hang'&&P.state!=='climbUp') g.hold('KeyW',false); } g.hold('KeyW',false); stepW(30); tele(-20,-19,7,Math.PI); }
    check('Camera: Kai never hidden on any frame of the crane fight, riding the hook too ('+frames+' frames)', {n:hidden.length, at:hidden.slice(0,6)}, hidden.length===0 && frames>100);
  `;
const urls = { lion: 'area=1&test&noextras', lionlose: 'area=1&test&noextras', chef: 'area=2&test&noextras', chefparry: 'area=2&test&noextras', chefparry2: 'area=2&test&noextras', camlion: 'area=1&test&noextras', camchef: 'area=2&test&noextras', camhook: 'area=3&test&noextras&nohazards', hook: 'area=3&test&noextras&nohazards', hooklose: 'area=3&test&noextras&nohazards' };   // (build step 18: no hazards for Hook: where they are in their cycle depends on load time, and one could land just before a sweep)
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f23/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?${urls[name]}`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f23/r-${name}.json` }]));
