// Checks of the car chase (?area=chase), "Under the bridge, then over it". Writes job-*.json; results r-*.json.
//   run: a clean run, its time, the gap, the camera, the words  - rules: standing still, the car, restarts, the crossing
//   geo: the cars' turned outlines against every wall, parked cars, coins, floors, widths  - walls: no way out  - fps
import fs from 'fs';
import { BASE } from './base.mjs';
const dir = decodeURIComponent(new URL('.', import.meta.url).pathname), url = BASE + 'index.html?area=chase&test';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,check}=T; g.manual=true;
const P=g.player, b=P.b, A=g.area, L=g.level, K=['KeyW','KeyA','KeyS','KeyD','Space','KeyL'];
const CA=await import('./src/world/districts/chase.js'), Str=await import('./src/game/strings.js'), CH=CA.CHASE;
const at=()=>({E:+b.x.toFixed(2),N:+(-b.z).toFixed(2),H:+b.y.toFixed(2),st:P.state});
const rel=()=>{ for(const k of K) g.hold(k,false); }, stepN=(n)=>{ for(let i=0;i<n;i++) g.manualStep(1/60); };
// every line the game asks to show (the page doesn't draw while a job runs, so the lines are caught where they are said)
const said=new Set(); const note=(t)=>{ if(t) said.add(Str.shown?Str.shown(String(t)):String(t)); };
for(const k of ['say','popup','banner']){ const f=g.hud[k].bind(g.hud); g.hud[k]=(t,...r)=>{ note(t); return f(t,...r); }; } { const f=A.say.bind(A); A.say=(t,...r)=>{ note(t); return f(t,...r); }; }
const stillOn=(n)=>{ for(let i=0;i<n;i++){ b.vx=b.vz=0; g.manualStep(1/60); } };
// put him at s on the course (off: metres to the right of the way he runs), the car 9 m behind
const place=(s,off=0)=>{ rel(); const p=CA.courseAt(s); Object.assign(b,{x:p.x-p.tz*off,y:p.y+0.05,z:p.z+p.tx*off,vx:0,vy:0,vz:0,grounded:true,h:1.72}); P.setState('ground'); P.invuln=0; P.hp=100; A.finishing=false; for(const q of A.barriers) q.failed=q.passed=false; for(const l of A.lunges) l.beaten=false; A.cartHit=A.barrelHit=false; A.resetCar(); A.resetMovers(); A.s=s; A.sCar=s-9; A.placeCar(); g.cam.snap(b.x,b.y,b.z); };
// robot players, keys only. o.hold: only the direction keys, down the middle of the course (nothing else, ever).
// o.react: how long after a thing shows he answers it (s). o.miss: every n-th barrier he forgets.
const robot=(maxT=140,o={})=>{ let t=0, slides=0, jumps=0, lungeT=0, pressed=new Set(), lastHits=A.log.hits, hitAt=[], deaths=0; const tk0=g.takes; A.minGap=Infinity; const react=o.react??0.25;
  const key=(k)=>{ if(k==='Space') g.hold('Space',true); g.press(k); if(k==='KeyL') slides++; else jumps++; };
  while(t<maxT && !g.clear){
    const s=A.s, off=A.off; let want=0, look=2.4;
    if(!o.hold){
      const nb=A.barriers.find(q=>q.s>s-0.6 && !q.passed && !q.failed && A.inLane(q)), idx=nb?A.barriers.indexOf(nb):-1, skip=o.miss && idx%o.miss===o.miss-1;
      if(o.outside && s>158 && s<186) want = s<183 ? 5.4 : 0;
      if(nb && !skip){ const d=nb.s-s;
        if(nb.kind==='weave' && d<9) want=-nb.side*1.45;
        if(nb.kind==='drop' && nb.state!=='wait' && nb.t>react) want = nb.piece===nb.pieces[0] ? 1.4 : -1.4;
        if(P.state==='ground' && !pressed.has(nb)){ if(nb.kind==='hop' && d<2.6){ key('Space'); pressed.add(nb); } if(nb.kind==='slide' && d<2.8){ key('KeyL'); pressed.add(nb); } } }
      const L=A.lunging; if(L && L.state!=='back'){ if(L.state==='warn'?L.t>react:true) want=-L.side*1.75; }
      const ks=A.barrels.list.filter(k=>!k.gone && k.e>b.x-0.3 && k.e<b.x+9); if(ks.length){ const e0=Math.min(...ks.map(k=>k.e)), w=ks.filter(k=>k.e<e0+1); if(w.length<4){ let best=0,bd=-1; for(let q=-2;q<=2;q+=0.1){ const dd=Math.min(...w.map(k=>Math.abs(k.n-(6-q)))); if(dd>bd+0.01){bd=dd;best=q;} } want=best; } else { want=0; if(P.state==='ground' && e0-b.x<2.6 && e0-b.x>1.0) key('Space'); } }
      const ct=A.cart; if(ct.state==='go' && P.state==='ground' && 147.4-s<2.6 && 147.4-s>0.6 && Math.abs(ct.e-b.x-0)<1.9) key('Space');
      if(b.x>CH.truck.e0-2.2 && b.x<CH.truck.e0 && P.state==='ground' && -b.z<9) key('Space');
      if(b.x>CH.truck.e0 && b.x<CH.truck.ledge+0.2 && P.state==='ground' && b.y>0.8){ g.hold('Space',false); g.manualStep(1/60); key('Space'); }
    }
    const a=CA.courseAt(s+look), tx=a.x-a.tz*want, tz=a.z+a.tx*want, dx=tx-b.x, dz=tz-b.z, m=Math.max(Math.abs(dx),Math.abs(dz)), th=0.22*m;
    g.hold('KeyD',dx>th); g.hold('KeyA',dx<-th); g.hold('KeyW',dz<-th); g.hold('KeyS',dz>th);
    g.hold('Space',false);
    g.manualStep(1/60); t+=1/60; note(A.objectiveLine()); if(A.log.hits!==lastHits){ lastHits=A.log.hits; hitAt.push([+t.toFixed(1),+A.s.toFixed(0)]); }
    if(g.takes-tk0>deaths){ deaths=g.takes-tk0; if(o.firstDeath===undefined) o.firstDeath=+t.toFixed(1); if(o.stopDead) break; }
    if(o.each) o.each(t); if(o.stopS && A.s>o.stopS) break;
  }
  rel(); return {t:+t.toFixed(1), s:+A.s.toFixed(1), ...at(), minGap:+A.minGap.toFixed(2), minGapAt:+A.minGapAt.toFixed(0), hp:P.hp, deaths, firstDeath:o.firstDeath, hits:A.log.hits, hitAt, movers:A.log.moverHits, through:A.log.through, clean:A.log.clean, dodges:A.log.dodges+'/'+A.log.lunges, clear:!!g.clear, slides, jumps, smashed:A.log.smashed}; };
// the camera's clear line to his head: blocked if a drawn solid cuts it
const C=g.cam.cam, blockedBy=()=>{ const o=C.position, t={x:b.x,y:b.y+1.4,z:b.z}, d={x:t.x-o.x,y:t.y-o.y,z:t.z-o.z};
  for(const c of L.colliders){ if(c.active===false || !c.faces || (o.x>c.minX&&o.x<c.maxX&&o.y>c.minY&&o.y<c.maxY&&o.z>c.minZ&&o.z<c.maxZ)) continue; let t0=0.02,t1=0.97,ok=true;
    for(const [q,mn,mx] of [['x',c.minX,c.maxX],['y',c.minY,c.maxY],['z',c.minZ,c.maxZ]]){ const da=d[q], oa=o[q]; if(Math.abs(da)<1e-6){ if(oa<mn||oa>mx){ok=false;break;} continue; } let u0=(mn-oa)/da,u1=(mx-oa)/da; if(u0>u1)[u0,u1]=[u1,u0]; t0=Math.max(t0,u0); t1=Math.min(t1,u1); if(t0>t1){ok=false;break;} }
    if(ok) return [c.minX,c.minY,-c.maxZ,c.maxX,c.maxY,-c.minZ].map(v=>+v.toFixed(1)); } return null; };
// two flat outlines (lists of corners) overlap?
const sat=(p,q)=>{ for(const R of [p,q]) for(let i=0;i<R.length;i++){ const a=R[i], c=R[(i+1)%R.length], nx=c[1]-a[1], nz=a[0]-c[0]; const pr=(S)=>{ const v=S.map(k=>k[0]*nx+k[1]*nz); return [Math.min(...v),Math.max(...v)]; }; const [a0,a1]=pr(p),[b0,b1]=pr(q); if(a1<=b0+1e-6||b1<=a0+1e-6) return false; } return true; };
const rect=(x0,x1,z0,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
`;
const jobs = {
  run: String.raw`
    place(0); let prev=A.s, n=0, samples=0; const jumps=[], blocked=[], tr=[]; let top=0;
    const r=robot(150,{each:()=>{ n++; if(Math.abs(A.s-prev)>3 && A.s<340) jumps.push([prev,A.s]); prev=A.s; if(P.state==='ground') top=Math.max(top,Math.hypot(b.vx,b.vz)); if(n%6===0 && !g.clear){ samples++; const k=blockedBy(); if(k) blocked.push({s:+A.s.toFixed(1),...at(),by:k}); } if(n%60===0) tr.push(Math.round(A.s)+':'+A.gap.toFixed(1)); }});
    check('A skilled run (0.25 s to react) finishes in 55 to 75 s; the par is 15 to 35% over it', {...r, par:78}, r.clear && r.t>=55 && r.t<=75 && 78/r.t>1.15 && 78/r.t<1.35);
    check('A skilled run is clean or nearly so: no knockout, at most one hit', {hits:r.hitAt, movers:r.movers, hp:r.hp, gapAlongTheWay:tr.join(' ')}, r.deaths===0 && r.hitAt.length+r.movers<=1);
    check('He sprints: 6.3 m/s or more on the flat (5.0 before)', {top:+top.toFixed(2), boost:A.runBoost}, top>=6.3);
    check('All four lunges are dodged, and the near miss at the crossing counts', {dodges:r.dodges, clean:r.clean}, A.log.dodges===4 && r.clean>=18);
    check('His place on the course never jumps (under the bridge and over it never mix up)', {jumps}, jumps.length===0);
    check('All five later checkpoints in order, each at its height (the deck: 6 m)', A.log.cps, A.log.cps.slice(-5).map(c=>c.i).join()==='1,2,3,4,5' && A.log.cps.slice(-5).every(c=>c.i===4?c.H>5.5:c.H<0.6));
    check('The crossing car, the fruit cart, the sign and both barrel waves happened', A.log, A.log.crossing>=1 && A.log.cart>=1 && A.log.barrels===2 && A.log.drops>=1);
    check('The car crashes into the truck', {smashed:r.smashed, crashed:A.crashed}, r.smashed>=10 && A.crashed);
    check('The camera always sees him (a clear line every 0.1 s)', {samples, n:blocked.length, blocked:blocked.slice(0,6)}, samples>400 && blocked.length<=6);
    check('The clear card: on to Area 2, no seals', g.clear, g.clear && g.clear.next==='2' && g.clear.total===0 && g.dragons.length===0 && g.hudState().noSeals===true);
    A.called=0; A.start(); for(const v of [g.clear.title,g.clear.sub,g.clear.reelLine,g.clear.nextLine]) note(v);
    const bad=[...said].filter(x=>Str.bannedWord(x)); check('No film words in any line; the radio is Mei', {lines:said.size, bad, all:[...said]}, said.size>12 && bad.length===0 && [...said].some(x=>x.startsWith('MEI:')));
    check('Coins were there to collect', {laid:g.coins.trailCount, got:g.coins.got}, g.coins.trailCount>40 && g.coins.got>25);
  `,
  hold: String.raw`
    // only the direction key, down the middle, nothing else: he must be caught again and again ...
    place(0); const o={hold:true}, r=robot(260,o);
    check('Holding only the direction key: badly hurt within 15 s, knocked out by 18 s', {firstDeath:o.firstDeath, hitsIn15s:r.hitAt.filter(h=>h[0]<=15).length, first:r.hitAt.slice(0,5)}, r.hitAt.filter(h=>h[0]<=15).length>=3 && o.firstDeath<=18);
    // ... but never stuck: each thing lets him through once the car has had him, and he gets to the end
    const most={}; for(const [t,s] of r.hitAt){ const k=Math.round(s/4)*4; most[k]=(most[k]||0)+1; }
    check('... yet he is never stuck: every barrier lets him through, no place stops him more than twice, and he gets to the restaurant', {t:r.t, hits:r.hitAt.length, deaths:r.deaths, through:r.through, most:Math.max(...Object.values(most)), clear:r.clear}, r.clear && Math.max(...Object.values(most))<=2 && r.through>=12);
  `,
  each: String.raw`
    // each barrier on its own, by one who never slides and never jumps: how long till he's past it, and what it cost
    const out=[]; for(const q of A.barriers){ if(q.outside) continue; place(Math.max(0.5,q.s-9)); A.grace=0; A.noMovers=true; for(const l of A.lunges) l.state='done'; const h0=A.log.hits; let t=0; const i0=A.barriers.indexOf(q);
      while(t<9 && A.s<q.s+2.5){ const a=CA.courseAt(A.s+2.4), dx=a.x-b.x, dz=a.z-b.z; g.hold('KeyD',dx>0.4); g.hold('KeyA',dx<-0.4); g.hold('KeyW',dz<-0.4); g.hold('KeyS',dz>0.4); g.manualStep(1/60); t+=1/60; } rel(); out.push({kind:q.kind,s:q.s,t:+t.toFixed(1),past:A.s>=q.s+2.5,hits:A.log.hits-h0}); }
    check('Every barrier, never sliding or jumping: past it within 6 s, caught once on the way (a falling sign may miss him)', out, out.length>=14 && out.every(x=>x.past && x.t<6 && (x.hits===1 || x.kind==='drop')));
    // after a knockout at a barrier: he starts again and that barrier is down, the rest stand
    const q=A.barriers.find(x=>x.kind==='slide' && x.s>78 && x.s<80); place(70); A.cpIndex=0; P.hp=5; g.hold('KeyD',true); let t=0; const tk=g.takes; while(t<9 && g.takes===tk){ g.manualStep(1/60); t+=1/60; } rel();
    check('Knocked out at a barrier: back at the checkpoint with that barrier gone and the others standing', {t:+t.toFixed(1), s:+A.s.toFixed(1), gone:q.pieces.every(p=>p.broken), first:A.barriers[0].pieces.every(p=>!p.broken)}, g.takes>tk && A.s<3 && q.pieces.every(p=>p.broken) && A.barriers[0].pieces.every(p=>!p.broken && p.collider.active && p.mesh.visible));
  `,
  people: String.raw`
    // players between the two: slower, and forgetting things
    place(0); const r=robot(200,{react:0.45,miss:5});
    check('A middling player (0.45 s, misses every 5th thing) gets there with a few hits and at most one knockout', r, r.clear && r.deaths<=1 && r.hitAt.length>=1 && r.hitAt.length<=7 && r.t<100);
    if(g.clear){ g.clear=null; g.frozen=false; A.done=false; g.menus.close(); } A.cpIndex=0; place(0); const r2=robot(200,{outside:true});
    check('The outside line on Lantern Row works too', r2, r2.clear && r2.deaths===0 && r2.hitAt.length<=2);
  `,
  rules: String.raw`
    A.autoOff=true; place(3); A.grace=0; let t=0, h0=A.log.hits; while(t<6 && A.log.hits===h0){ b.vx=b.vz=0; g.manualStep(1/60); t+=1/60; }
    check('Standing still: hit within 3 s (30), and the car falls back', {t:+t.toFixed(2), hp:P.hp}, A.log.hits===h0+1 && P.hp===70 && t<3); let far=0; for(let i=0;i<90;i++){ g.manualStep(1/60); far=Math.max(far,A.gap); } check('... it stays behind him for a second', {far:+far.toFixed(1)}, far>1.2);
    const b0=A.log.hits; place(20); A.barriers[0].passed=true; g.hold('KeyA',true); t=0; while(t<5 && A.log.hits===b0){ g.manualStep(1/60); t+=1/60; } g.hold('KeyA',false);
    check('Running back at the car: it catches him', {t:+t.toFixed(2)}, A.log.hits>b0 && t<4);
    place(36); A.grace=999; g.hold('KeyA',true); stepN(200); g.hold('KeyA',false); check('He can never get behind the car', {E:+b.x.toFixed(1), car:+A.pose.x.toFixed(1)}, b.x>A.pose.x-3.5);
    // every checkpoint: the car well back on the right level, a safe second, then a clean run on
    for(let i=0;i<CH.cps.length;i++){ place(CH.cps[i][0]+2); A.autoOff=true; A.cpIndex=i; g.onPlayerDown(); const q=at(), gap=A.gap, c=A.cps[i], ev=()=>A.log.hits+A.log.moverHits, e0=ev(), carY=A.pose.y, poseOk=!L.colliders.some(k=>k.tag==='wall'&&A.carTouches(k,A.pose,0));
      const solid=A.barriers.filter(x=>x.s>CH.cps[i][0]&&x.s<CH.cps[i][0]+5).length; stillOn(60); const e1=ev(), r=robot(8,{}), e2=ev(); if(g.clear){ g.clear=null; g.frozen=false; A.done=false; A.finishing=false; g.menus.close(); }
      check('Restart at '+c.label+': the car 7 m back on the right level, nothing within 5 m ahead, a safe second standing still, and the run on is clean', {q, gap:+gap.toFixed(2), carY:+carY.toFixed(2), solid, hurt1s:e1-e0, hurtAfter:e2-e1, where:[r.hitAt,A.log.at], reached:r.s}, Math.hypot(q.E-c.x,-q.N-c.z)<0.3 && Math.abs(q.H-c.y)<0.3 && gap>6.5 && gap<8.5 && solid===0 && e1===e0 && e2===e1 && r.s>CH.cps[i][0]+25 && Math.abs(carY-c.y)<3.4 && poseOk); }
    // a lunge: one who stays put on his side is hit; the warning is as long as it says
    A.autoOff=false; A.cpIndex=0; place(57.5,0.9); A.barriers.filter(x=>x.s<60).forEach(x=>{ x.passed=true; }); A.grace=0; A.noMovers=true; t=0; let w=0, h1=A.log.hits; while(t<5 && A.log.hits===h1 && A.s<78){ const a=CA.courseAt(A.s+2.4); g.hold('KeyD',true); g.hold('KeyW',-b.z<54.9); g.hold('KeyS',-b.z>55.3); g.manualStep(1/60); t+=1/60; if(A.lunging&&A.lunging.state==='warn') w+=1/60; } rel();
    check('A lunge: staying on his side he is hit; the warning lasts 0.9 s', {warn:+w.toFixed(2), hit:A.log.hits-h1}, A.log.hits===h1+1 && w>=0.9);
    // the crossing car
    A.noMovers=false; A.cpIndex=0; place(76); A.grace=999; A.autoOff=true; Object.assign(b,{x:98,z:-56}); A.s=76; const m0=A.log.moverHits; let k=0; while(k++<260 && A.log.moverHits===m0){ Object.assign(b,{vx:0,vz:0}); g.manualStep(1/60); }
    check('Standing on the crossing: its car hits him once (15)', {hp:P.hp}, A.log.moverHits===m0+1 && P.hp===85);
    A.cpIndex=3; A.s=220; A.grace=999; Object.assign(b,{x:75,y:0.05,z:-58,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); stepN(30); const q1={s:+A.s.toFixed(1),cp:A.cpIndex}; A.cpIndex=0; A.s=62; Object.assign(b,{x:75,y:6.05,z:-58,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); stepN(30); const q2={s:+A.s.toFixed(1),cp:A.cpIndex};
    check('The two levels of the bridge never mix: no progress and no checkpoint on the wrong one', {q1,q2}, q1.s<222 && q1.cp===3 && q2.s<70 && q2.cp===0);
  `,
  warn: String.raw`
    // how long each thing can be seen (its middle on the picture, inside the edges) before he reaches it at the sprint; the moving ones: from their sound and line
    const C2=g.cam.cam, V=(await import('./src/setup.js')).THREE.Vector3, seen={}, out=[]; place(0); const r=robot(120,{each:(t)=>{ C2.updateMatrixWorld(); for(const q of A.barriers){ if(q.outside) continue; const k=q.kind+' '+q.s, e=seen[k]||(seen[k]={}); const p=q.pieces[q.kind==='drop'?(q.piece===q.pieces[1]?1:0):Math.floor(q.pieces.length/2)].center, v=new V(p.x,p.y,p.z).project(C2); const vis=(q.kind==='drop'?q.state!=='wait':(v.z<1&&Math.abs(v.x)<0.97&&Math.abs(v.y)<0.93)); if(A.s<q.s-0.75){ if(!vis) e.from=undefined; else if(e.from===undefined) e.from=t; } if(e.at===undefined && A.s>=q.s-0.75) e.at=t; }
      for(const [k,o,S0] of [['crossing car',A.cross,91],['cart',A.cart,146.4]]){ const e=seen[k]||(seen[k]={}); if(e.from===undefined&&o.state==='warn') e.from=t; if(e.at===undefined&&A.s>=S0) e.at=t; } { const e=seen.barrels||(seen.barrels={}); if(e.from===undefined&&A.barrels.state==='warn') e.from=t; if(e.at===undefined&&A.barrels.list.some(q=>Math.abs(q.e-b.x)<1)) e.at=t; }
      const l=A.lunging; if(l){ const e=seen['lunge '+l.s]||(seen['lunge '+l.s]={}); if(e.from===undefined) e.from=t; if(e.at===undefined&&l.state==='surge'&&A.gap<0.4) e.at=t; } }});
    for(const [k,e] of Object.entries(seen)) out.push([k, e.from===undefined||e.at===undefined?null:+(e.at-e.from).toFixed(2)]);
    check('Fair warning: everything is seen (or heard, for what moves) at least 0.7 s before it matters, at full sprint', out, out.length>=20 && out.every(x=>x[1]!==null && x[1]>=0.7));
    const S=[...A.barriers.filter(q=>!q.outside).map(q=>q.s),...CH.lunges.map(x=>x+9),92,147,308,316,349].sort((a,b2)=>a-b2), gaps=S.slice(1).map((v,i)=>+((v-S[i])/6.2).toFixed(1)); check('Something to answer every 2 to 3 s (never more than 4.2 s without)', {n:S.length, longest:Math.max(...gaps), mean:+(gaps.reduce((a,v)=>a+v,0)/gaps.length).toFixed(1)}, S.length>=22 && Math.max(...gaps)<=4.2);
  `,
  geo: String.raw`
    // everything solid that the hunting car must never touch: buildings, the bridge, side walls, strips (drawn or not), the truck, parked cars
    const skip=new Set([L.carCol,L.car2Col,L.backWall,...L.smashables.map(s=>s.collider)]), isFloor=(c)=>c.tag==='step'||c.maxY<=0.02;
    const solid=L.colliders.filter(c=>!skip.has(c) && !isFloor(c) && c.active!==false);
    // (the invisible caps over the steps start above the car's wheels: they stand over the side walls, so they count too)
    const end=CH.len-(147-CH.truck.e0)-0.06; let n=0, near=1e9, nearAt=0; const bad=[], turn=[]; let y0=null, maxTurn=0;
    for(let s=-9; s<=end; s+=0.1){ n++; for(const off of (CH.lunges.some(q=>s>q-8&&s<q+CH.lungeLen+6)?[0,-CH.lungeOff,CH.lungeOff]:[0])){ const p=CA.carPose(s,off), o=CA.carCorners(p);
      if(off===0 && y0!==null){ const d=Math.abs(Math.atan2(Math.sin(p.yaw-y0),Math.cos(p.yaw-y0))); if(d>maxTurn){maxTurn=d;turn[0]=+s.toFixed(1);} } if(off===0) y0=p.yaw;
      for(const c of solid){ if(c.tag==='deck' && p.y>1) continue; if(c.minY>=p.y+CH.car.h-0.02 || c.maxY<=p.y+0.25) continue; if(sat(o,rect(c.minX,c.maxX,c.minZ,c.maxZ))) bad.push({s:+s.toFixed(1),E:+p.x.toFixed(1),N:+(-p.z).toFixed(1),by:[c.minX,c.maxX,-c.maxZ,-c.minZ,c.minY,c.maxY].map(v=>+v.toFixed(1)),tag:c.tag});
        else if(s<end-3) for(const q of o){ const d=Math.hypot(Math.max(c.minX-q[0],0,q[0]-c.maxX),Math.max(c.minZ-q[1],0,q[1]-c.maxZ)); if(d<near){near=d;nearAt=+s.toFixed(1);} } } 
      for(const [a,b2,c2,d2] of L.parked) if(p.y<2 && sat(o,rect(a,b2,-d2,-c2))) bad.push({s,parked:[a,b2,c2,d2]}); } }
    check('The hunting car, its turned outline every 0.1 m of the course and 1 m to either side where it lunges: never in a wall, a building, a side strip, the bridge or a parked car', {poses:n, walls:solid.length, overlaps:bad.length, bad:bad.slice(0,5), nearest:+near.toFixed(2), nearestAt:nearAt}, n>3400 && solid.length>60 && bad.length===0);
    check('The car turns smoothly: never more than 5 degrees in 0.1 m', {max:+(maxTurn*57.3).toFixed(2), at:turn[0]}, maxTurn*57.3<5);
    // the crossing car, its whole way
    const X=CH.crossing, bx=[]; let m=0; for(let q=X.from; q<=X.to+0.001; q+=0.1){ m++; const o=rect(X.e-CH.car.halfW,X.e+CH.car.halfW,-q-CH.car.halfL,-q+CH.car.halfL); for(const c of solid){ if(c.minY>=CH.car.h||c.maxY<=0.1) continue; if(!c.faces && c.maxZ>-60.9 && c.minZ<-60.2 && c.minX>=95.9 && c.maxX<=100.1) continue; /* (the stop for Kai in the garage's mouth) */ if(!c.faces && c.maxZ<=-52.5 && c.minZ>=-53.3) continue; if(sat(o,rect(c.minX,c.maxX,c.minZ,c.maxZ))) bx.push({n:+q.toFixed(1),by:[c.minX,c.maxX,-c.maxZ,-c.minZ]}); } for(const p of L.parked) if(sat(o,rect(p[0],p[1],-p[3],-p[2]))) bx.push({n:q,parked:p}); }
    check('The crossing car, every 0.1 m from its side street into the garage: never in a wall, and it ends inside, clear of the shutter and the back wall', {poses:m, bad:bx.slice(0,4), rear:+(X.to-CH.car.halfL).toFixed(2), nose:+(X.to+CH.car.halfL).toFixed(2)}, m>190 && bx.length===0 && X.to-CH.car.halfL>X.door+0.1 && X.to+CH.car.halfL<70.5);
    // ... played for real, it and the hunting car never meet
    place(60); A.cpIndex=0; A.grace=0; let near2=1e9; const rr=robot(14,{stopS:112, each:()=>{ const o=CA.carCorners(A.pose), k=L.car2Col; near2=Math.min(near2,sat(o,rect(k.minX,k.maxX,k.minZ,k.maxZ))?-1:Math.hypot(Math.max(k.minX-A.pose.x,0,A.pose.x-k.maxX),Math.max(k.minZ-A.pose.z,0,A.pose.z-k.maxZ))); }});
    check('The two cars never touch; the shutter is down behind the second', {near:+near2.toFixed(1), door:A.cross.door, state:A.cross.state}, near2>2 && A.cross.door===0);
    // parked cars against walls and each other
    const pb=[]; L.parked.forEach((p,i)=>{ const r=rect(p[0]+0.01,p[1]-0.01,-p[3]+0.01,-p[2]-0.01); for(const c of solid) if(c.faces && c.maxY>0.2 && c.minY<1.4 && sat(r,rect(c.minX,c.maxX,c.minZ,c.maxZ))) pb.push({p,by:[c.minX,c.maxX,-c.maxZ,-c.minZ]}); L.parked.forEach((q,j)=>{ if(j>i && sat(r,rect(q[0],q[1],-q[3],-q[2]))) pb.push({p,q}); }); });
    check('Parked cars, vans and minibuses: none in a wall or in another', {parked:L.parked.length, bad:pb}, L.parked.length>=10 && pb.length===0);
    // coins: none in a solid
    const ci=g.coins.coins.filter(c=>L.colliders.some(k=>k.active&&k!==L.carCol&&c.x>k.minX&&c.x<k.maxX&&c.z>k.minZ&&c.z<k.maxZ&&c.y>k.minY&&c.y<k.maxY-0.02)).map(c=>[+c.x.toFixed(1),+(-c.z).toFixed(1),+c.y.toFixed(1)]);
    check('No coin inside anything', {coins:g.coins.coins.length, ci}, ci.length===0);
    // floors and running widths, measured: sideways from the course line to the first solid, every metre of each straight leg
    const open=(x,y,z,r)=>!L.colliders.some(c=>c.active!==false && !skip.has(c) && c.maxY>y+0.4 && c.minY<y+1.5 && x+r>c.minX && x-r<c.maxX && z+r>c.minZ && z-r<c.maxZ);
    const legs={A:[2,100],B:[124,144],C:[166,184],D:[219,266],steps:[207,214],E:[308,334]}, W={}, holes=[];
    for(const [k,[s0,s1]] of Object.entries(legs)){ let lo=1e9,hi=0,sum=0,c=0; for(let s=s0;s<=s1;s+=1){ const p=CA.courseAt(s); if(k==='A'&&p.x>68&&p.x<102) continue; let w=0; for(const d of [1,-1]){ let o=0; while(o<14 && open(p.x-p.tz*d*(o+0.05),p.y,p.z+p.tx*d*(o+0.05),0.02)) o+=0.05; w+=o; } lo=Math.min(lo,w); hi=Math.max(hi,w); sum+=w; c++; } W[k]={min:+lo.toFixed(1),max:+hi.toFixed(1),mean:+(sum/c).toFixed(1)}; }
    check('Running width: 4.5 to 5 m on every leg, 6 m on the steps', W, Object.entries(W).every(([k,w])=>w.min>=4.5 && w.max<=(k==='steps'?6.1:5)));
    const top=(x,y,z)=>Math.max(-9,...L.colliders.filter(c=>c.active!==false&&!skip.has(c)&&x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ&&c.maxY<=y+0.8).map(c=>c.maxY));
    for(let s=-8;s<CH.len;s+=1){ const p=CA.courseAt(s); for(let o=-7;o<=7;o+=0.5){ const x=p.x-p.tz*o,z=p.z+p.tx*o; let free=true; for(let q=0;q<=Math.abs(o);q+=0.25) if(!open(p.x-p.tz*Math.sign(o)*q,p.y,p.z+p.tx*Math.sign(o)*q,0.02)){free=false;break;} if(free && top(x,p.y,z)<p.y-0.7) holes.push([+x.toFixed(1),+(-z).toFixed(1),p.y]); } }
    check('A floor under every place he can reach along the course', {holes:holes.slice(0,8)}, holes.length===0);
    // nothing tall south of where he runs, on the streets that run east or west
    const tallS=[]; for(const c of L.colliders) if(c.faces && c.maxY>1.15 && c.minY<3 && c.tag!=='step' && !skip.has(c)){ for(const [e0,e1,n] of [[-4,70,53.6],[81,95,53.6],[101,124,53.6],[60,152,3.6],[84,111,101.6]]) if(c.maxX>e0+0.1&&c.minX<e1-0.1&&-c.minZ<=n+0.01&&-c.minZ>n-6) tallS.push([c.minX,c.maxX,-c.maxZ,-c.minZ,c.maxY].map(v=>+v.toFixed(1))); }
    check('Nothing tall within 6 m south of the streets he runs along (the camera rule)', {tallS:tallS.slice(0,5)}, tallS.length===0);
    check('The points for the story are there', L.storyRefs, ['carStart','kaiStart','truck','finish','restaurantDoor'].every(k=>L.storyRefs[k]&&['x','y','z'].every(q=>Number.isFinite(L.storyRefs[k][q]))));
  `,
  walls: String.raw`
    A.noMovers=true; A.autoOff=true;
    const push=(s,off,keys)=>{ place(s,off); for(const q of A.barriers) q.passed=true; A.grace=999; A.sCar=-60; A.placeCar(); keys.forEach(k=>g.hold(k,true)); let t=0, w={n0:1e9,n1:-1e9,e0:1e9,e1:-1e9}; while(t<3){ if(P.state==='ground'||P.state==='land') g.press('Space'); g.hold('Space',true); g.manualStep(1/60); t+=1/60; w.n0=Math.min(w.n0,-b.z); w.n1=Math.max(w.n1,-b.z); w.e0=Math.min(w.e0,b.x); w.e1=Math.max(w.e1,b.x); } rel(); stepN(40); return {...at(),...w}; };
    for(const [name,s,off,keys,ok] of [['Market Street, north',36,-1,['KeyW'],(p)=>p.n1<58.5],['Market Street, south',36,1,['KeyS'],(p)=>p.n0>53.5],['the side street',92,1,['KeyS'],(p)=>p.n0>52.9],['the open garage',92,-1,['KeyW'],(p)=>p.n1<60.5],['Fruit Street, west',126,-1,['KeyA'],(p)=>p.e0>117.5],['Fruit Street, east',126,1,['KeyD'],(p)=>p.e1<122.5],['the first corner, outside',111,1,['KeyS','KeyD'],(p)=>p.e1<124.4&&p.n0>51.6],['the second corner, outside',158,3,['KeyW','KeyD'],(p)=>p.e1<124.4&&p.n1<113.4],['Lantern Row, south',174,-1,['KeyS'],(p)=>p.n0>101.5],['the third corner, round the pipe',190,-1,['KeyS','KeyD'],(p)=>p.n0>96.9],['off the deck, east',250,-1,['KeyD'],(p)=>p.e1<77.6&&p.H>5.5],['off the deck, west',250,1,['KeyA'],(p)=>p.e0>72.4&&p.H>5.5],['off the steps',272,-1,['KeyD'],(p)=>p.e1<78.1],['Harbour Road, south',320,1,['KeyS'],(p)=>p.n0>3.5],['Harbour Road, north',320,-1,['KeyW'],(p)=>p.n1<8.5],['round the truck, south',346,1,['KeyS','KeyD'],(p)=>p.n0>1.7],['Harbour Road, west',296,0,['KeyA'],(p)=>p.e0>69.5]]){ const r=push(s,off,keys); check('No way out: '+name, r, ok(r) && r.H>-0.2); }
  `,
};
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`${dir}job-${name}.json`, JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `${dir}r-${name}.json` }]));
// the cost of a frame, against Areas 1 to 3: real frames, and the time the renderer itself takes (one job, one browser)
const cost = String.raw`const g=window.__kai; g.manual=true; g.frozen=true; const R=g.pipe.renderer, gl=R.getContext(); const A=g.area; if(A&&A.autoOff!==undefined||A) A.autoOff=true; let calls=0, tris=0; { const f=R.render.bind(R); R.render=(...a)=>{ f(...a); if(R.info.render.calls>calls){ calls=R.info.render.calls; tris=R.info.render.triangles; } }; }
  const px=new Uint8Array(4); const cam=g.cam.cam; let sc=g.player.c.root; while(sc.parent) sc=sc.parent; const t0=performance.now(); for(let i=0;i<120;i++){ g.pipe.render(sc,cam,i/60); gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px); } const ms=(performance.now()-t0)/120;
  let fr=0; const f0=performance.now(); await new Promise(r=>{ const k=()=>{ fr++; performance.now()-f0<2000?requestAnimationFrame(k):r(); }; requestAnimationFrame(k); }); return {area:new URLSearchParams(location.search).get('area'), ms:+ms.toFixed(2), fps:+(fr/2).toFixed(0), calls, tris, verts:g.counts.verts, bake:g.counts.bake};`;
fs.writeFileSync(`${dir}job-cost.json`, JSON.stringify(['1', '2', '3', 'chase'].flatMap((a) => [{ url: `${BASE}index.html?area=${a}&test`, wait: 8000 }, { js: cost, save: `${dir}cost-${a}.json` }])));
