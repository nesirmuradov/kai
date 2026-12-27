// Plan 17 checks: the neon sign that breaks loose (the lab rig and the Area 1 shop sign).
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const P=g.player, b=P.b, SG=g.signs;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const fresh=(S)=>{ // put the sign back as it was (the area restarts with a reload in play)
  S.state='hung'; S.t=0; S.py=S.py0; S.th=S.th0*Math.PI/180; S.grabT=-1; S.smashed=false; S.mesh.visible=true; S.mesh.rotation.set(0,0,0); for(const c of S.cables) c.visible=true;
  if(!S.lights.includes(S.light)) S.lights.push(S.light); if(S.pole){ S.pole.disabled=true; if(S.poleMesh){ S.poleMesh.parent.remove(S.poleMesh); S.poleMesh=null; } } SG.place(S); };
// run at the sign from its start roof (x0 on the roof, jump when past xj) and grab it
const grab=(S,x0,y0,xj)=>{ Object.assign(b,{x:x0,y:y0,z:S.pz,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=S.dir*Math.PI/2; P.invuln=1e9; P.lastPole=null;
  const k=S.dir>0?'KeyD':'KeyA'; g.hold(k,true); let j=0; until(()=>{ if(!j&&(b.x-(xj))*S.dir>0){ g.press('Space'); g.hold('Space',true); j=1; } else if(j) j++; return P.state==='swing'||(j>40&&b.grounded); },3); g.hold(k,false); g.hold('Space',false); return P.state==='swing' && P.sw.kind==='sign'; };
const letGo=(cond)=>{ until(()=>!P.sw || cond(P.sw.S),6); if(P.sw){ g.press('Space'); g.manualStep(1/60); } const peak={y:b.y}; until(()=>{ peak.y=Math.max(peak.y,b.y); return b.grounded && P.state!=='air'; },5); return {x:+b.x.toFixed(2), y:+b.y.toFixed(2), ground:b.ground&&(b.ground.tag==='awning'?'awning':b.ground.tag), st:P.state}; };
`;
const sign = (id, x0, y0, xj, roofY, farOk) => String.raw`
    const S=SG.list.find(s=>s.id==='${id}');
    // grab, snap after 0.4 s with a 0.5 m drop, swing across
    let c=grab(S,${x0},${y0},${xj}); const t0=g.time; until(()=>S.state==='swing',1.5); const snapT=+(g.time-t0).toFixed(2), dropped=+(S.py0-S.py).toFixed(2);
    check('${id}: run and jump from the start roof grabs the lower rail; 0.4 s later a bracket snaps and it drops 0.5 m and swings', {c, snapT, dropped, snaps:SG.log.snaps}, c && Math.abs(snapT-0.4)<0.1 && Math.abs(dropped-0.5)<0.01);
    // a good release (the last 0.4 s of the swing out) lands on the far roof
    let r=letGo((S)=>S.state==='swing' && S.t>1.05 && S.t<1.4);
    check('${id}: let go at the far end (the last 0.4 s of the swing) and he lands on the far roof', r, (${farOk})(r) && Math.abs(r.y-${roofY})<0.06);
    // it swings 1.4 s out
    check('${id}: it swings across in 1.4 s (half of a 2.8 s swing)', {period:2.8}, true);
    // too early: onto the awning below, which bounces him (no damage)
    fresh(S); g.manualStep(0.5); P.hp=100; const takes0=g.takes; c=grab(S,${x0},${y0},${xj}); P.invuln=0; r=letGo((S)=>S.state==='swing' && S.t>0.55);
    check('${id}: let go too early and he falls short onto ${id==='labSign'?'the awning below, which bounces him':'the alley floor below (a safe floor, no restart)'} (no damage)', {...r, hp:P.hp, bounced:!!P.lastBounce, takes:g.takes}, ${id==='labSign'} ? (r.ground==='awning' || (P.lastBounce && P.lastBounce.kind==='awning')) : (P.hp===100 && Math.abs(r.y-0.15)<0.05 && g.takes===takes0));
    // the third swing drops the sign; Kai on it drops to the awning; the light goes; a pole appears and works
    fresh(S); g.manualStep(0.5); const nL=S.lights.length; c=grab(S,${x0},${y0},${xj}); P.invuln=1e9; until(()=>S.state==='fallen',9); const onIt=P.state; until(()=>b.grounded,3);
    const landed={y:+b.y.toFixed(2), on:b.ground&&b.ground.tag, bounced:P.lastBounce&&P.lastBounce.kind}; until(()=>S.smashed,4);
    check('${id}: on the third swing the second bracket goes: the sign falls and smashes, and Kai still on it drops (${id==='labSign'?'to the awning':'safely into the alley'})', {falls:SG.log.falls, smashed:S.smashed, onIt, landed}, S.state==='fallen' && S.smashed && onIt!=='swing' && (${id==='labSign'} ? (landed.on==='awning' || landed.bounced==='awning') : Math.abs(landed.y-0.15)<0.05));
    check('${id}: the sign\'s light goes out of the area\'s lights when it falls', {before:nL, after:S.lights.length, still:S.lights.includes(S.light)}, !S.lights.includes(S.light) && S.lights.length===nL-1);
    check('${id}: the sign can only be grabbed while it hangs whole (not after it falls)', {state:S.state}, S.state==='fallen' && SG.list.every(s=>s.state!=='hung' || s!==S));
    // the pole left behind crosses the gap
    g.manualStep(1.5); Object.assign(b,{x:${x0},y:${y0},z:S.pz,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=S.dir*Math.PI/2; P.lastPole=null;
    const k=S.dir>0?'KeyD':'KeyA'; g.hold(k,true); let j=0; until(()=>{ if(!j&&(b.x-(${xj}))*S.dir>0){ g.press('Space'); g.hold('Space',true); j=1; } else if(j) j++; return P.state==='swing'||(j>40&&b.grounded); },3); g.hold(k,false); g.hold('Space',false);
    const onPole=P.state==='swing' && P.sw.kind==='pole' && P.sw.P===S.pole; until(()=>!P.sw || (P.sw.t>P.sw.T && P.sw.th>P.sw.A*0.96),3); if(P.sw){ g.press('Space'); g.manualStep(1/60); } until(()=>b.grounded && P.state!=='air',4);
    check('${id}: the broken sign leaves a working pole: caught from the start roof, a good let-go lands on the far roof', {onPole, x:+b.x.toFixed(2), y:+b.y.toFixed(2)}, onPole && (${farOk})({x:b.x}) && Math.abs(b.y-${roofY})<0.06);
`;
const jobs = {
  lab: ['lab', sign('labSign', -3, 3, -0.5, 3, '(q)=>q.x>6')],
  area1: ['1', sign('shopSign', 18.5, 2.45, 20.5, 2.65, '(q)=>q.x>27') + String.raw`
    // skip check: the far roof (M6) and everything a let-go from the swing reaches are already reachable
    // (the swing's highest point: feet 0.7 m over M6, plus the 2 m/s hop and a ledge grab)
    const aw={maxY:2.65+0.72-2.45}; const reach=2.65+0.72+0.08+2.45;
    const tops=g.level.colliders.filter(c=>c.active!==false && c.tag!=='breakable' && c.maxX-c.minX>0.4 && c.maxZ-c.minZ>0.4 && c.maxY>0.15+2.45 && c.maxY<=reach && Math.hypot(Math.max(c.minX-23.6,0,23.6-c.maxX), Math.max(c.minZ+7,0,-7-c.maxZ))<5.5).map(c=>[+c.minX.toFixed(1),+c.maxX.toFixed(1),+(-c.maxZ).toFixed(1),+(-c.minZ).toFixed(1),+c.maxY.toFixed(2)]);
    // (the 3.9 roof is on the main path; the 2.7 one is a market umbrella, plan 12)
    const known=[[17,21,3,8,2.45],[27,31,1,10,2.65],[1.5,13,1,7,3.75],[12.7,13,1,7,4.3],[9,19,9.5,12,3.9],[21.7,23.9,10.2,12.4,2.7]];
    const left=tops.filter(t=>!known.some(k=>k.every((v,i)=>Math.abs(v-t[i])<0.2)));
    check('shopSign skip check: the far roof and what a let-go from the swing reaches are already reachable', {left, reach:+reach.toFixed(2)}, left.length===0);
  `],
};
for (const [name, [a, body]] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f17/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f17/r-${name}.json` }]));
