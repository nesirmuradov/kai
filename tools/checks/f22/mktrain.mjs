// Plan 22 checks: the train top. Writes job-*.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const url = 'http://localhost:5310/kai-stunts/index.html?area=train&test';
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, A=g.area, SC=A.sc;
const place=(x,z=0,y=0)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:true,h:1.72}); P.setState('ground'); P.invuln=0; P.hp=100; g.cam.snap(x,y,z); };
const clearHaz=()=>{ for(const h of SC.hazards) h.x=-200; A.events.length=0; g.manualStep(1/60); };
const until=(f,max=8)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const killAll=()=>{ for(const t of g.thugs) if(t.alive && t.state!=='ko'){ t.hp=1; t.takeHit(P,{heavy:true,dmg:5}); } g.manualStep(0.1); };
`;
const jobs = {
  hazards: String.raw`
    // standing still under a gantry: 12 damage, flat on the roof, never off the train
    clearHaz(); place(6,0); A.lastHazardAt=-9; const h=A.hazard('gantry'); const w0=A.log.warnings; let warnedAt=null, warnLight=false;
    const tt=until(()=>{ if(A.log.warnings>w0 && warnedAt===null){ warnedAt=(h.x-b.x)/SC.speed; } if(A.warnT>0) warnLight=true; return h.x<b.x-1; });
    check('Gantry: a bell and the red light 1.2 s before it reaches Kai', {warnedAt:+(warnedAt||0).toFixed(2), warnLight}, warnedAt!==null && Math.abs(warnedAt-1.2)<0.1 && warnLight);
    check('Gantry: standing still under it costs 12 and never throws Kai off', {hp:P.hp, y:+b.y.toFixed(2), z:+b.z.toFixed(2), st:P.state}, P.hp===88 && Math.abs(b.y)<0.05 && Math.abs(b.z)<1.4);
    // sliding under it costs nothing
    g.manualStep(1.2); clearHaz(); place(3,0); A.lastHazardAt=-9; const h2=A.hazard('gantry'); g.hold('KeyD',true);
    until(()=>(h2.x-b.x)/SC.speed<0.35); g.press('KeyL'); const hp0=P.hp; until(()=>h2.x<b.x-1,3); g.hold('KeyD',false); g.manualStep(0.6);
    check('Gantry: sliding under it costs no health', {hp:P.hp, hp0, hits:A.log.gantryHits}, P.hp===hp0);
    // the hanging sign: jump over it free, stand still and it hits for 8
    clearHaz(); place(6,0); A.lastHazardAt=-9; const s1=A.hazard('sign'); until(()=>s1.x<b.x-1);
    check('Sign: standing still, it hits for 8', {hp:P.hp}, P.hp===92);
    g.manualStep(1.2); clearHaz(); place(6,0); A.lastHazardAt=-9; const s2=A.hazard('sign'); until(()=>(s2.x-b.x)/SC.speed<0.28); g.hold('Space',true); g.press('Space'); const hp1=P.hp; until(()=>s2.x<b.x-1,3); g.hold('Space',false); g.manualStep(0.8);
    check('Sign: jumping over it costs nothing', {hp:P.hp, hp1}, P.hp===hp1);
    // never two within 1.5 s; never while Kai is over a gap
    clearHaz(); place(6,0); A.lastHazardAt=-9; A.hazard('gantry'); const n0=SC.hazards.filter(h=>h.x>0).length; A.hazard('gantry'); const n1=SC.hazards.filter(h=>h.x>0).length;
    check('Hazards: a second one asked for within 1.5 s waits', {n0, n1, queued:A.events.length}, n1===n0 && A.events.length>=1);
    clearHaz(); place(12.75,0,-0.5); b.grounded=false; A.lastHazardAt=-9; const before=SC.hazards.length; A.hazard('gantry'); const after=SC.hazards.length;
    check('Hazards: none starts while Kai is over a gap (it waits until he lands)', {before, after}, after===before);
    // thugs: about 70% duck, the rest are knocked down
    clearHaz(); place(2,0); let ducks0=A.log.ducks, hits0=A.log.thugHits; const ts=[]; for(let i=0;i<10;i++){ const t=g.spawnThug({style:'thugRed',x:4+i*0.9,y:0,z:0,patrol:[3,13],axis:'x',group:'test'}); t.cool=99; t.setState('circle'); ts.push(t); }
    for(let k=0;k<4;k++){ A.lastHazardAt=-9; const hz=A.hazard('gantry'); hz.x=16; until(()=>hz.x<1); for(const t of ts){ if(t.alive){ t.hp=4; t.setState('circle'); t.b.vx=t.b.vz=0; } } g.manualStep(1.5); }
    const ducks=A.log.ducks-ducks0, hits=A.log.thugHits-hits0;
    check('Gantry and thugs: most duck in time (about 70%), the rest are knocked down', {ducks, hits, pct:Math.round(100*ducks/Math.max(1,ducks+hits))}, ducks+hits>=30 && ducks/(ducks+hits)>0.5 && ducks/(ducks+hits)<0.88);
    for(const t of ts){ t.alive=false; t.state='gone'; t.c.root.visible=false; }
  `,
  ring: String.raw`
    clearHaz(); place(5,0); const t=g.spawnThug({style:'thugRed',x:6,y:0,z:0.9,patrol:[5,7],axis:'x',group:'test'}); t.cool=99; g.manualStep(0.1);
    let kos=0; const ko=g.onKO; g.onKO=(x,how)=>{ if(x===t) kos++; return ko(x,how); };
    t.takeHit({b:{x:6,z:-0.5}},{heavy:true,dmg:1,knock:9}); until(()=>!t.alive,3);
    check('A thug knocked off the side is rung out, counted once', {ringOut:t.ringOut, kos, alive:t.alive}, t.ringOut==='edge' && kos===1);
    // checkpoints: restart from each, and the scenery doesn't pop
    for(let i=0;i<3;i++){ A.cpIndex=i; place(40,0); const p0=SC.pieces.map(p=>p.x); g.onPlayerDown(); const before=SC.pieces[0].x; g.manualStep(1/60); const jump=Math.abs(SC.pieces[0].x-before);
      check('Restart from checkpoint '+(i+1)+': Kai is back there and the scenery keeps moving (no pop)', {x:+b.x.toFixed(2), cp:A.cps[i].x, jump:+jump.toFixed(3)}, Math.abs(b.x-A.cps[i].x)<0.2 && Math.abs(jump-SC.speed/60)<0.05); }
    // a fall into a car gap: back to the checkpoint, one more knockdown
    A.cpIndex=0; place(12.75,0,0.2); b.y=-0.1; b.grounded=false; const k0=g.takes; until(()=>g.takes>k0,3);
    check('A fall between the cars: back to the last checkpoint, one knockdown counted', {takes:g.takes-k0, x:+b.x.toFixed(2)}, g.takes-k0===1 && Math.abs(b.x-A.cps[0].x)<0.3);
  `,
  ride: String.raw`
    // the whole ride, car by car: every car's events, the second train, the tunnel, the brake, the jump
    P.invuln=1e9; let maxE=0, dark=0, stopped=false, threw=false;
    const tick=(s)=>{ const n=Math.round(s*60); for(let i=0;i<n;i++){ g.manualStep(1/60); P.hp=100; maxE=Math.max(maxE,g.engagedCount()); if(A.dark>0) dark=Math.max(dark,A.dark); if(A.train2&&A.train2.stopped) stopped=true; if(A.t2thug && g.projectiles.log.thrown>0) threw=true; } };
    const cars=[2,15,28.5,46,56,70];
    // on the wagon the thrower is left alone until the other train pulls away, so it can be seen ducking back in
    for(let i=0;i<6;i++){ place(cars[i],0, 0); if(i===3){ b.y=-0.9; tick(12); for(const t of g.thugs) if(t!==A.t2thug && t.alive && t.state!=='ko'){ t.hp=1; t.takeHit(P,{heavy:true,dmg:5}); } tick(1); } else { tick(7); killAll(); tick(1.5); killAll(); tick(0.5); } }
    check('Ride: every car brings its enemies (2, 1, 2, 2, 1 = 8 in all)', {spawned:A.log.spawned, groups:Object.fromEntries(Object.entries(A.groups).map(([k,v])=>[k,v.length]))}, A.log.spawned===8);
    check('Ride: never more than 2 fight at once', {maxE}, maxE<=2);
    check('Ride: the second train stops level; its thrower throws bottles, then ducks back in before it leaves', {stopped, threw, ducked:!!A.log.duckedIn}, stopped && threw && A.log.duckedIn);
    check('Ride: the tunnel goes dark', {dark:+dark.toFixed(2)}, dark>1.5);
    // the grabber down: the train brakes beside the tower; the hut roof is there to jump to
    tick(0.5); const ph=A.phase; tick(5.5);
    check('Ride: the engine cleared, the train brakes to a stop beside the tower', {phase0:ph, phase:A.phase, speed:SC.speed, hut:A.L.hutCol.active}, A.phase==='jump' && SC.speed===0 && A.L.hutCol.active);
    const hx=A.tower.x, hutX=A.L.train.hut.x0;
    check('Ride: the tower stops exactly at the lift hut mark', {towerX:+hx.toFixed(2), hutX}, Math.abs(hx-hutX)<0.3);
    place(78.6,0,0.9); g.manualStep(0.2); g.hold('KeyD',true); g.manualStep(0.12); g.hold('Space',true); g.press('Space'); tick(1.2); g.hold('KeyD',false); g.hold('Space',false); tick(0.5);
    check('Ride: the jump onto the lift hut roof ends the scene, next stop Area 3', {clear:g.clear&&{title:g.clear.title,next:g.clear.next}, x:+b.x.toFixed(2), y:+b.y.toFixed(2)}, !!g.clear && g.clear.next==='3');
  `,
  fps: String.raw`
    g.manual=false; P.invuln=1e9; await new Promise(r=>setTimeout(r,600));
    A.lastHazardAt=-9; A.hazard('gantry'); A.secondTrain();
    const f0=performance.now(); let frames=0; await new Promise(r=>{ const tick=()=>{ frames++; if(performance.now()-f0<2500) requestAnimationFrame(tick); else r(); }; requestAnimationFrame(tick); });
    check('60 fps with the city, a gantry and the second train moving', {fps:+(frames/2.5).toFixed(1), verts:g.counts.verts}, frames/2.5>55 && g.counts.verts<40000);
  `,
};
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f22/job-${name}.json`, JSON.stringify([{ url, wait: 7000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f22/r-${name}.json` }]));
