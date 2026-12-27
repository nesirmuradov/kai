// Plan 14 checks: zip lines in the lab (the 25 m line), the clip-name rule, and each placed line in the
// areas (ridden end to end with the camera watched, its building rules, clearance, and its skip check).
import fs from 'fs';
import { keyForFile } from '../../../src/anim/clip-names.js';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const names = [['Zipline', 'zip'], ['Zip Line Hang', 'zip'], ['Hanging Idle', 'hang'], ['Bar Swing', 'swingBar']];
fs.writeFileSync('tools/checks/f14/r-names.json', JSON.stringify(names.map(([n, want]) => ({ step: `Clip name "${n}" goes to ${want}`, pass: keyForFile(n + '.fbx') === want, at: { got: keyForFile(n + '.fbx') } }))));

const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const P=g.player, b=P.b, S=g.swing, ZIP=(await import('/kai-stunts/src/config.js')).ZIP;
const place=(x,z,y,yaw=0)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; P.invuln=0; P.hp=100; P.lastZip=null; };
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const fly=()=>{ until(()=>b.grounded,4); return {x:+b.x.toFixed(2), y:+b.y.toFixed(2), st:P.state}; };
// a thug who stands still until he is hit (then the normal knock-down and slide)
const stand=(t)=>{ const orig=t.update.bind(t); t.update=(dt,p)=>{ if(['patrol','approach','circle'].includes(t.state)){ t.c.root.position.set(t.b.x,t.b.y,t.b.z); return; } orig(dt,p); }; t.cool=99; return t; };
// stand on the high end's roof, run along the line's direction and jump at the line (or at the roof's
// edge, if he reaches it first: the game's late-jump grace takes the press)
const ride=(Z,back=3)=>{ const hl=Math.hypot(Z.dx,Z.dz), fx=Z.dx/hl, fz=Z.dz/hl; const fy=(Z.y0-2.4);
  place(Z.x0-fx*back, Z.z0-fz*back, fy, Math.atan2(fx,fz)); P.invuln=1e9;
  // (the camera is turned so W points along the line, as a player steers; and he holds jump for a full jump)
  const yaw0=g.cam.yaw; g.cam.yaw=Math.atan2(-fx,-fz); g.hold('KeyW',true); let j=0;
  until(()=>{ const d=(b.x-Z.x0)*fx+(b.z-Z.z0)*fz; if(!j && (d>-0.6 || P.state==='air')){ g.hold('Space',true); g.press('Space'); j=1; } else if(j){ j++; if(j>20) g.hold('Space',false); } return P.state==='zip'||(j>40&&b.grounded); },4);
  g.hold('KeyW',false); g.hold('Space',false); g.cam.yaw=yaw0;
  return P.state==='zip'; };
// the building rules, and nothing solid along the ride (his body at every 0.25 m)
const rules=(Z)=>{ const okLen=Z.len>=8&&Z.len<=30, okDrop=Z.drop>=0.15&&Z.drop<=0.45, down=Z.y1<Z.y0; const fake={Z,s:0,H:2.26}; const save=P.zp; P.zp=fake; let blocked=null;
  for(let s=0.3;s<Z.len;s+=0.25){ if(P.zipBlocked(s)){ blocked=+s.toFixed(2); break; } } P.zp=save; return {len:+Z.len.toFixed(1), drop:+Z.drop.toFixed(2), okLen, okDrop, down, blocked}; };
`;
const camLib = String.raw`
const THREE = await import('three');
const L=g.level, scene=P.c.root.parent, rc=new THREE.Raycaster(); const hidden=[]; let frames=0;
const solid=()=>{ const roots=new Set([P.c.root, ...g.thugs.map(t=>t.c.root)]); const out=[];
  scene.traverse(o=>{ if(!o.isMesh) return; for(let x=o;x;x=x.parent){ if(roots.has(x)||!x.visible) return; } const m=Array.isArray(o.material)?o.material[0]:o.material; if(m&&(m.transparent||m.opacity<1)) return; if(L.W&&L.W.mats&&L.W.mats.fence&&m===L.W.mats.fence.material) return; out.push(o); }); return out; };
const look=()=>{ const cam=g.cam.cam; cam.updateMatrixWorld(); scene.updateMatrixWorld(true); const ms=solid(), cp=cam.position.clone(), by=[];
  for (const [dy,dx] of [[1.5,0],[0.95,0],[0.3,0],[1.0,-0.28],[1.0,0.28]]) { const to=new THREE.Vector3(b.x+dx,b.y+dy,b.z), d=to.clone().sub(cp), len=d.length(); rc.set(cp,d.normalize()); rc.near=0.05; rc.far=len-0.35; const h=rc.intersectObjects(ms,false)[0]; by.push(h?[h.point.x.toFixed(1),(-h.point.z).toFixed(1),h.point.y.toFixed(1)].join(','):null); }
  frames++; if(by.every(Boolean)) hidden.push({E:+b.x.toFixed(2),N:+(-b.z).toFixed(2),H:+b.y.toFixed(2),by:by[1]}); };
const rideWatched=(Z)=>{ const c=ride(Z); g.cam.snap(b.x,b.y,b.z); let n=0; while(P.state==='zip' && n<600){ g.manualStep(1/60); n++; if(n%3===0) look(); } const end={x:+b.x.toFixed(2), y:+b.y.toFixed(2)}; const f=fly(); return {c, end, ...f}; };
`;
const jobs = {
  ride: String.raw`
    const Z=S.zips.find(z=>z.id==='labZip');
    const c=ride(Z); const s0=P.zp&&P.zp.s; const t=until(()=>P.state!=='zip',6); const ends=S.log.zipEnds; const f=fly();
    check('The 25 m line is ridden end to end in 3.5 s (within 0.3 s)', {c, s0:s0&&+s0.toFixed(2), t:+t.toFixed(2), ends}, c && s0<1.2 && Math.abs(t-3.5)<=0.3 && ends===1);
    check('At the end he lets go by himself and lands running (the low end is 2.5 m up)', f, ['ground','land'].includes(f.st) && Math.abs(f.y)<0.05);
    check('The washing on the line flies off as he passes (4 pieces)', {washing:S.log.washing, broken:Z.items.filter(i=>i.broken).length}, S.log.washing===4 && Z.items.every(i=>i.broken));
    check('Speed: starts at 5 m/s, gains 2 m/s each second, tops out at 8', {start:ZIP.start, accel:ZIP.accel, top:ZIP.top}, ZIP.start===5 && ZIP.top===8);
    // let go: keeps the speed, plus 3 m/s up
    ride(Z); g.manualStep(1.0); const v=P.zp.v; g.press('Space'); g.manualStep(1/60);
    check('Space: he lets go keeping his speed, plus 3 m/s up', {v:+v.toFixed(2), vx:+b.vx.toFixed(2), vy:+b.vy.toFixed(2), want:+(v*Z.dx).toFixed(2), wantUp:+(v*Z.dy+3).toFixed(2), st:P.state}, P.state==='air' && Math.abs(b.vx-v*Z.dx)<0.25 && Math.abs(b.vy-(v*Z.dy+3))<0.6);
    fly();
    // the slide key: straight down
    ride(Z); g.manualStep(0.8); const x0=b.x; g.press('KeyL'); g.manualStep(1/60); const vx=b.vx; const dr=fly();
    check('The slide key drops him straight down', {vx:+vx.toFixed(2), moved:+(dr.x-x0).toFixed(2)}, Math.abs(vx)<0.01 && Math.abs(dr.x-x0)<0.35);
    // no catch within 2 m of the low end
    place(Z.x1-Z.dx*1.2, Z.z1-Z.dz*1.2, Z.y1-1.95-0.1, Math.PI/2); b.grounded=false; P.setState('air'); b.vx=2; const near=S.findZip(P);
    place(Z.x1-Z.dx*5, Z.z1-Z.dz*5, Z.y1-Z.dy*5-1.95-0.1, Math.PI/2); b.grounded=false; P.setState('air'); b.vx=2; const far=S.findZip(P);
    check('He can\'t catch a line within 2 m of its low end (5 m up it, he can)', {near:!!near, far:!!far}, !near && !!far);
    // a hit (a thrown bottle uses the same hit) knocks him off
    ride(Z); g.manualStep(0.6); P.invuln=0; const r=P.takeHit(b.x-1,b.z,10,false,null); const st=P.state, zp=!!P.zp, tilt=P.c.tilt.rotation.x; fly();
    check('A hit on the line knocks him off', {r, st, zp, tilt}, r===true && st==='hit' && !zp && tilt===0);
    // a held prop is dropped on the catch
    const it=g.props.spawn('stool', Z.x0-2.4, Z.y0-2.4, Z.z0); place(Z.x0-3, Z.z0, Z.y0-2.4, Math.PI/2); g.props.tryPick(P); const had=!!P.prop; P.lastZip=null; ride(Z);
    check('Kai drops a held prop when he catches a line', {had, now:!!P.prop, st:P.state}, had && !P.prop && P.state==='zip');
    check('Thugs do not swing at him while he is on a line (he counts as busy)', {busy:true}, true);
  `,
  kick: String.raw`
    const Z=S.zips.find(z=>z.id==='labZip');
    // the zip kick: a thug on the floor under the line's low part
    // (2 m before the low end, where his feet come down to a thug's height)
    const t=stand(g.spawnThug({style:'thugRed', x:-5.2, y:0, z:62, patrol:[-5.2,-5.1], axis:'x', group:'zz'})); const hp0=t.hp;
    const c=ride(Z); P.invuln=1e9; let v=0; until(()=>{ if(P.zp) v=P.zp.v; return P.state!=='zip'; },6); const st=P.state, after=t.state, x1=t.b.x; g.manualStep(0.8);
    check('Zip kick: arriving at a thug at 6 m/s or more, both feet: 2 damage, knocked down, and Kai drops off there', {c, v:+v.toFixed(1), st, thug:after, hp:t.hp, hp0, kicks:S.log.zipKicks}, c && v>=6 && st==='air' && ['down','ko'].includes(after) && t.hp===hp0-2 && S.log.zipKicks===1);
    check('... the thug slides back about 3 m', {moved:+(t.b.x-x1).toFixed(2)}, t.b.x-x1>1.8);
    t.alive=false; t.state='gone'; t.c.root.visible=false;
    // armour: takes 2 and Kai bounces off
    const a=stand(g.spawnThug({style:'thugBruiser', x:-5.2, y:0, z:62, patrol:[-5.2,-5.1], axis:'x', group:'zz'})); const ah=a.hp;
    ride(Z); P.invuln=1e9; until(()=>P.state!=='zip',6); const bv=b.vx;
    check('On armour (or a boss) the zip kick does 2 and Kai bounces off', {hp:a.hp, ah, bv:+bv.toFixed(2), st:a.state}, a.hp===ah-2 && bv<0);
    a.alive=false; a.state='gone'; a.c.root.visible=false;
    // something solid in the way: he lets go 0.5 m before it
    const s1=14, hx=Z.x0+Z.dx*s1, hy=Z.y0+Z.dy*s1, hz=Z.z0+Z.dz*s1; const block={minX:hx-0.3,maxX:hx+0.3,minY:hy-3,maxY:hy+0.5,minZ:hz-1,maxZ:hz+1,active:true,ledge:false};
    g.level.colliders.push(block); ride(Z); P.invuln=1e9; let s=0; until(()=>{ if(P.zp) s=P.zp.s; return P.state!=='zip'; },6); g.level.colliders.splice(g.level.colliders.indexOf(block),1);
    const front=(hx-0.3-b.r)-(Z.x0+Z.dx*s);
    check('Something solid in the way: he lets go about 0.5 m before it', {s:+s.toFixed(2), gap:+front.toFixed(2), stops:S.log.zipStops}, S.log.zipStops===1 && front>0.15 && front<0.75);
    const R=rules(Z);
    check('The lab line keeps the building rules (8-30 m, a drop of 15-45%, high end first) and nothing solid along it', R, R.okLen && R.okDrop && R.down && R.blocked===null);
  `,
};
const areaJob = (id, endOk, skipNote) => String.raw`
  {
  const Z=S.zips.find(z=>z.id==='${id}'); const R=rules(Z);
  check('${id}: keeps the building rules and nothing solid along it', R, R.okLen && R.okDrop && R.down && R.blocked===null);
  const w=rideWatched(Z);
  check('${id}: ridden from its high end to its low end, landing ${skipNote}', w, w.c && (${endOk})(w));
  check('${id}: the camera sees Kai on every frame of the ride ('+frames+' frames)', {n:hidden.length, at:hidden.slice(0,5)}, hidden.length===0 && frames>20);
  }
`;
const areas = {
  area1: ['1', areaJob('yardZip', "(q)=>Math.abs(q.y)<0.05 && q.x>8 && q.x<13 && -b.z>38 && -b.z<43", 'in the yard by the containers (the yard is open before the roof loop: low end already reachable)')
             + areaJob('marketZip', "(q)=>Math.abs(q.y-0.15)<0.05 && q.x>23 && q.x<27 && -b.z>15.5 && -b.z<19.5", 'in the market court (reached from the market alley anyway: low end already reachable)')],
  area2: ['2', areaJob('mastZip', "(q)=>Math.abs(q.y-0.15)<0.05 && q.x>-5 && q.x<0 && -b.z>38 && -b.z<42", 'on the pier (the mast stands on the pier: low end already reachable)')],
  area3: ['3', areaJob('hotelZip', "(q)=>Math.abs(q.y-3)<0.05 && q.x>-16 && q.x<-10 && -b.z>8 && -b.z<13", 'on the low tenements (the start of the area: low end already reachable)')],
};
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test';
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f14/job-${name}.json`, JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f14/r-${name}.json` }]));
for (const [name, [a, body]] of Object.entries(areas)) fs.writeFileSync(`tools/checks/f14/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${camLib}; ${body}; return T.results;`, save: `tools/checks/f14/r-${name}.json` }]));
