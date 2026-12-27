// Plan 03 checks: placement in the areas, every kind in the lab (punch, slide, thrown thug), the rules,
// drops, 10 at once at 60 fps, the wreckage meter. Writes break.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const jobs = [];
const files = {};
const add = (url, name, js, wait = 8000) => (files[name] = []).push({ url, wait }, { js: H, after: 50 }, { js: `const {g,tp,check,pos,quiet}=T; g.manual=true; quiet(); const P=g.player, b=P.b, B=g.breakables; ${js}; return T.results;`, save: `tools/checks/f03/r-${name}.json` });

const placement = (a) => String.raw`
  const L=B.list.filter(s=>!s.hanging), cols=g.level.colliders, W=g.level.W;   // (build/features plan 14: washing hangs on zip lines, not on a floor)
  const NC=B.list.filter(s=>!s.hanging || s.spot).length;   // (plan 15: the daredevil spots' own breakables count too)
  check('Area ${a}: 100 to 120 breakables (with the daredevil spots\' own)', {n:NC}, NC>=100 && NC<=120);
  const tr=(await import('./src/game/trails.js')).TRAILS['${a}']; const segs=[]; for(const line of tr) for(let i=0;i<line.length-1;i++) segs.push([line[i],line[i+1]]);
  const dseg=(x,z,y)=>{ let d=1e9; for(const [p,q] of segs){ if(y<Math.min(p[2],q[2])-0.5||y>Math.max(p[2],q[2])+2.5) continue; const ax=p[0],az=-p[1],bx=q[0],bz=-q[1],dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz,u=l2?Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/l2)):0; d=Math.min(d,Math.hypot(x-ax-dx*u,z-az-dz*u)); } return d; };
  const nearRoute=L.filter(s=>s.shape.solid && dseg(s.center.x,s.center.z,s.collider.minY)<1.55).map(s=>[s.bkind,+s.center.x.toFixed(1),+(-s.center.z).toFixed(1)]);
  check('Area ${a}: big (blocking) breakables stay 1.6 m off the main path', nearRoute, nearRoute.length===0);
  const bad=[]; for(const s of L){ const c=s.collider; let top=-1e9; for(const k of cols){ if(!k.active||k.tag==='breakable') continue; const x=s.center.x, z=s.center.z; if(x>k.minX&&x<k.maxX&&z>k.minZ&&z<k.maxZ&&k.maxY<=c.minY+0.05&&k.maxY>top) top=k.maxY; } if(Math.abs(top-c.minY)>0.05) bad.push([s.bkind,+s.center.x.toFixed(1),+(-s.center.z).toFixed(1),+c.minY.toFixed(2),top]); }
  check('Area ${a}: every breakable stands on a floor', bad.slice(0,6), bad.length===0);
  const tall=L.filter(s=>s.size.y>1.21).map(s=>s.bkind);
  check('Area ${a}: none taller than 1.2 m (camera rule, ledge heights)', tall, tall.length===0);
  const clash=[]; for(const s of L){ for(const Ld of W.ladders) if(Math.hypot(Ld.x-s.center.x,Ld.z-s.center.z)<1.5) clash.push(['ladder',s.bkind]); for(const cp of W.checkpoints) if(Math.hypot(cp.x-s.center.x,cp.z-s.center.z)<1.7) clash.push(['checkpoint',s.bkind]); for(const sc of Object.values(W.shortcuts||{})){ const c=sc.collider||sc.entry?.collider; if(c && s.center.x>c.minX-1.5&&s.center.x<c.maxX+1.5&&s.center.z>c.minZ-1.5&&s.center.z<c.maxZ+1.5) clash.push(['gate',sc.id,s.bkind]); } }
  check('Area ${a}: none near a ladder, gate or checkpoint', clash.slice(0,6), clash.length===0);
  // plan 32 (15 Dec): set dressing, not scatter
  const D=L.filter(s=>s.dressed), loose=L.filter(s=>!s.dressed && !s.spot).map(s=>[s.bkind,+s.center.x.toFixed(1),+(-s.center.z).toFixed(1)]);
  check('Area ${a} (plan 32): at least 90 things are dressed in sets; the few others are hand-placed ones', {dressed:D.length, others:loose.length, list:loose.slice(0,8)}, D.length>=90 && loose.length<=12);
  const far=D.filter(s=>s.dressed.by!=='table').map(s=>{ const d=s.dressed, ax=(d.face==='pz'||d.face==='nz'); const gap=ax ? Math.abs(s.center.z-d.wallZ)-s.size.z/2 : Math.abs(s.center.x-d.wallX)-s.size.x/2; return [s.bkind,+gap.toFixed(2),d.lane]; }).filter(([k,gap,lane])=>gap>0.15+lane+0.05);
  check('Area ${a} (plan 32): each set thing stands against its wall or rim (within 0.15 m; a stall row keeps its 0.9 m lane)', far.slice(0,6), far.length===0);
  const sets={}; D.forEach(s=>{ (sets[s.dressed.set]=sets[s.dressed.set]||[]).push(s); });
  check('Area ${a} (plan 32): things come in groups (most sets have 2 or more)', {sets:Object.keys(sets).length, multi:Object.values(sets).filter(v=>v.length>1).length}, Object.values(sets).filter(v=>v.length>1).length >= Object.keys(sets).length*0.6);
`;
for (const a of ['1', '2', '3']) add(`${base}?area=${a}&test&noextras`, `place${a}`, placement(a));

// the lab: every kind by punch, slide and thrown thug
add(`${base}?area=lab&test`, 'lab', String.raw`
  const KK=(await import('./src/game/breakables.js')).KINDS; const F=g.level.breakField, kinds=Object.keys(KK).filter(k=>!KK[k].fireworks && !KK[k].dojo);   // (build step 26: plan 28's training dummy is the dojo's, not a street kind)
  check('Lab: the test field has all 30 kinds, three times', {n:F.length, kinds:kinds.length}, F.length===90 && kinds.length===30);
  const stopKai=()=>{ g.hold('KeyD',false); b.vx=b.vz=0; P.setState('ground'); g.manualStep(0.25); };
  // punch (big things take two)
  const punchFail=[];
  kinds.forEach((k,i)=>{ const s=F[i], c=s.collider; tp(c.minX-0.5,-s.center.z,0,Math.PI/2); g.manualStep(0.1);
    g.press('KeyJ'); g.manualStep(0.6); const after1=s.broken, dent=s.dented; if(!s.broken){ g.press('KeyJ'); g.manualStep(0.6); } if(!s.broken){ g.press('KeyJ'); g.manualStep(0.6); }
    if(!s.broken) punchFail.push(k); else if(s.shape.solid && after1) punchFail.push(k+' (broke in one)'); else if(s.shape.solid && !dent) punchFail.push(k+' (no dent)'); });
  check('Lab: each of the 30 kinds breaks from punches (small in 1, big in 2 with a dent first)', punchFail, punchFail.length===0);
  // slide
  const slideFail=[];
  kinds.forEach((k,i)=>{ const s=F[30+i], c=s.collider; if(s.broken){ slideFail.push(k+' (already broken)'); return; } tp(c.minX-3.2,-s.center.z,0,Math.PI/2); g.manualStep(0.1); g.hold('KeyD',true); g.manualStep(0.45); g.press('KeyL'); let t=0; while(t<1.4 && !s.broken){ g.manualStep(1/60); t+=1/60; } stopKai(); if(!s.broken) slideFail.push(k); });
  check('Lab: each of the 30 kinds breaks from a slide', slideFail, slideFail.length===0);
  // thrown thug
  const throwFail=[], dmg=[];
  kinds.forEach((k,i)=>{ const s=F[60+i], c=s.collider; if(s.broken){ throwFail.push(k+' (already broken)'); return; } const z=s.center.z;
    const t=g.spawnThug({style:'thugRed',x:c.minX-0.55,y:0,z,patrol:[c.minX-1,c.minX],axis:'x',group:'test'}); t.cool=99; tp(c.minX-1.6,-z,0,Math.PI/2); g.manualStep(0.05);
    const hp0=t.hp; t.takeHit(P,{heavy:true,dmg:1}); let tt=0; while(tt<1.0 && !s.broken){ g.manualStep(1/60); tt+=1/60; } t.b.vx=t.b.vz=0; g.manualStep(0.1);
    if(!s.broken) throwFail.push(k); else dmg.push(hp0-t.hp); t.alive=false; t.state='gone'; t.c.root.visible=false; });
  check('Lab: each of the 30 kinds breaks when a thug is knocked into it', throwFail, throwFail.length===0);
  check('Lab: a thug knocked into a breakable takes 1 more damage (2 in all from a 1-damage kick)', {dmg:[...new Set(dmg)]}, dmg.length>0 && dmg.every(d=>d===2));
`);

// the rules: run-through, blocking, at most 6 a step, drops (Area 1, real breakables)
add(`${base}?area=1&test&noextras`, 'rules', String.raw`
  const L=B.list; const small=L.filter(s=>!s.shape.solid), big=L.filter(s=>s.shape.solid);
  // run straight through a small one without slowing
  // (plan 32, 15 Dec, changed on purpose: things now stand against walls, so pick the first small one with a clear run past it)
  const cols=g.level.colliders, clearRun=(s)=>{ const c=s.collider, y=c.minY; return !cols.some(k=>k.active!==false && k.tag!=='breakable' && k.maxY>y+0.1 && k.minY<y+1.7 && k.maxX>c.minX-3.4 && k.minX<c.maxX+1.2 && k.maxZ>s.center.z-0.5 && k.minZ<s.center.z+0.5); };
  const s1=small.find(s=>s.collider.minY<0.2 && s.collider.minY>-0.05 && clearRun(s)); const c1=s1.collider;
  tp(c1.minX-3,-s1.center.z,s1.collider.minY,Math.PI/2); g.manualStep(0.05); g.hold('KeyD',true); let t=0, v0=0, vmin=9; while(t<1.6){ g.manualStep(1/60); t+=1/60; const v=Math.hypot(b.vx,b.vz); if(b.x>c1.minX-1.2 && b.x<c1.maxX+0.6) vmin=Math.min(vmin,v); if(s1.broken && !v0) v0=v; } g.hold('KeyD',false); g.manualStep(0.4);
  // (build step 28, the user's rule, changed on purpose: running into a small thing no longer breaks it; it's shoved aside)
  check('Rules: running into a small thing shoves it aside without breaking it or slowing Kai', {kind:s1.bkind, broken:s1.broken, shoved:+(s1.shoved||0).toFixed(2), vmin:+vmin.toFixed(2)}, !s1.broken && (s1.shoved||0)>0.2 && vmin>4.3);
  // ...and a punch breaks it
  { const c=s1.collider; tp(c.minX-0.55,-s1.center.z,c.minY,Math.PI/2); P.hitSet&&P.hitSet.clear(); g.strikeAt({x:s1.center.x,y:s1.center.y,z:s1.center.z},P,{punch:true,dmg:1}); g.manualStep(0.1); check('Rules: a punch breaks it', {broken:s1.broken}, s1.broken); }
  // a big one blocks until broken
  const s2=big[0]; const c2=s2.collider; const side=(c2.minX-1.6);
  tp(side,-s2.center.z,c2.minY,Math.PI/2); g.manualStep(0.05); g.hold('KeyD',true); g.manualStep(1.2); g.hold('KeyD',false); g.manualStep(0.3);
  check('Rules: a big thing blocks Kai until it is broken', {kind:s2.bkind, broken:s2.broken, x:+b.x.toFixed(2), wall:+c2.minX.toFixed(2)}, !s2.broken && b.x<c2.minX);
  // at most 6 a step
  const ten=small.filter(s=>!s.broken).slice(0,10); const n0=B.broken; for(const s of ten) B.hit(s,{full:true}); const now=B.broken-n0; g.manualStep(1/60); const next=B.broken-n0;
  check('Rules: 10 hits at once: 6 break this step, the other 4 the next', {now, next}, now===6 && next===10);
  // drops: forced kinds
  const d1=small.find(s=>!s.broken); d1.drop='coins'; const c0=g.coins.coins.filter(c=>!c.trail).length; g.coins.enabled=false; B.hit(d1,{full:true}); g.manualStep(0.05); const coinsOut=g.coins.coins.filter(c=>!c.trail).length-c0; g.coins.enabled=true;
  check('Drops: a coin drop throws out 1 to 3 coins', {coinsOut}, coinsOut>=1 && coinsOut<=3);
  const d2=small.find(s=>!s.broken); d2.drop='cup'; B.hit(d2,{full:true}); g.manualStep(0.05); const cup=B.items.find(it=>it.kind==='cup');
  P.hp=50; tp(cup.x,-cup.z,cup.y,0); g.manualStep(0.2);
  check('Drops: a tea cup appears and heals 10', {cup:!!cup, hp:P.hp}, !!cup && P.hp===60);
  // the odds over many breaks
  const st=B.stats, tot=st.coins+st.cups+st.buns+st.none;
  const S=(await import('./src/game/breakables.js')); let none=0, coins=0, cups=0, buns=0; const fake={center:{x:0,y:0,z:0},collider:{minY:0},drop:null};
  const sys={ g:{ coins:{ drop(){ coins++; } } }, stats:{coins:0,cups:0,buns:0,none:0}, addItem(k){ if(k==='cup') cups++; else buns++; } };
  for(let i=0;i<4000;i++){ const r0=sys.stats.none; S.BreakableSystem.prototype.dropFor.call(sys,fake); if(sys.stats.none>r0) none++; }
  check('Drops: the odds over 4,000 breaks are about 60% nothing, 30% coins, 8% tea, 2% buns', {none:none/40, coins:coins/40, cups:cups/40, buns:buns/40}, Math.abs(none/40-60)<3 && Math.abs(coins/40-30)<3 && Math.abs(cups/40-8)<1.6 && Math.abs(buns/40-2)<0.9);
`);

// 10 breaking at once at 60 fps (real time), then the wreckage meter on the clear card
add(`${base}?area=1&test&noextras`, 'fps', String.raw`
  g.manual=false; await new Promise(r=>setTimeout(r,1200));
  const L=B.list.filter(s=>!s.broken).slice(0,10); for(const s of L) B.hit(s,{full:true});
  const f0=performance.now(); let frames=0, worst=0, last=performance.now(); await new Promise(r=>{ const tick=()=>{ const n=performance.now(); worst=Math.max(worst,n-last); last=n; frames++; if(n-f0<2000) requestAnimationFrame(tick); else r(); }; requestAnimationFrame(tick); });
  const fps=frames/2;
  check('Area 1 with 112 breakables: 60 fps with 10 breaking at once', {fps:+fps.toFixed(1), worstFrameMs:+worst.toFixed(1), broken:L.filter(s=>s.broken).length, total:B.total}, fps>55 && L.every(s=>s.broken));
  g.manual=true;
  // wreckage: break a third, clear the area, read the card and the save
  const all=B.list.filter(s=>!s.broken); for(const s of all.slice(0,Math.round(B.total/3))) { s.hp=0; B.breakIt(s,{silent:true}); }
  const pct=B.pct; g.area.tracker.objectives.forEach(o=>o.done=true); g.area.finish(); g.manualStep(0.1); await new Promise(r=>setTimeout(r,700));
  const sv=JSON.parse(localStorage.getItem('kai.stunts.save.v1'));
  check('Wreckage: the clear card shows WRECKAGE n% and the best is saved', {pct, clear:g.clear&&g.clear.wreck, saved:sv.wreck}, g.clear && g.clear.wreck===pct && sv.wreck['1']===pct && pct>30);
  const lines=[]; g.textLog.lines=new Set(); await new Promise(r=>setTimeout(r,500)); const seen=[...g.textLog.lines].filter(x=>/WRECKAGE|PROPS/.test(x)); g.textLog.lines=null;
  check('Wreckage: the line is drawn on the card', seen, seen.length>0);
`, 9000);
for (const [name, list] of Object.entries(files)) fs.writeFileSync(`tools/checks/f03/job-${name}.json`, JSON.stringify(list));
