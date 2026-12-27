// Plan 18 in the areas: each mover works, and its lane keeps clear of checkpoints and doors.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, D=g.dyn, W=g.level.W;
const place=(e,n,y=0)=>{ Object.assign(b,{x:e,y,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.invuln=0; P.hp=100; };   // map numbers: E, N, H
const sweep=(p)=>{ const B=p.baseBounds, m=p.motion; const o0=m.travel!=null?Math.min(0,m.travel):-Math.abs(m.amp||0), o1=m.travel!=null?Math.max(0,m.travel):Math.abs(m.amp||0);
  return { x0:B.minX+(m.axis==='x'?o0:0), x1:B.maxX+(m.axis==='x'?o1:0), z0:B.minZ+(m.axis==='z'?o0:0), z1:B.maxZ+(m.axis==='z'?o1:0) }; };
const laneClear=(p)=>{ const s=sweep(p), bad=[]; for(const cp of W.checkpoints){ if(cp.x>s.x0-2&&cp.x<s.x1+2&&cp.z>s.z0-2&&cp.z<s.z1+2) bad.push('checkpoint '+cp.id); } for(const sc of Object.values(W.shortcuts||{})){ const c=sc.collider||sc.entry?.collider; if(c && c.maxX>s.x0-1&&c.minX<s.x1+1&&c.maxZ>s.z0-1&&c.minZ<s.z1+1) bad.push('gate '+sc.id); } return bad; };
`;
const files = {
  '1': String.raw`
    const tr=W.platforms.find(p=>p.hurt);
    check('Area 1: the delivery tricycle is there and hurts, with a bell', {hurt:tr&&tr.hurt, bell:tr&&tr.bell}, !!tr && tr.hurt===10 && tr.bell===1.5);
    check('Area 1: its lane keeps clear of checkpoints and gates', laneClear(tr), laneClear(tr).length===0);
    D.resetPlatform(tr); const mid=(tr.baseBounds.minZ+tr.baseBounds.maxZ)/2; place(20,-mid,0); const h0=D.log.hurts, b0=D.log.bells; let t=0; while(t<8 && D.log.hurts===h0){ g.manualStep(1/60); t+=1/60; }
    check('Area 1: standing in its lane, Kai hears the bell, then is hit (10) and thrown aside', {bells:D.log.bells-b0, hurts:D.log.hurts-h0, hp:P.hp}, D.log.bells>b0 && D.log.hurts>h0 && P.hp===90);
    // the main path along the street (N -5.2) is never touched by it
    D.resetPlatform(tr); place(8,-5.2,0); let touched=false; t=0; while(t<14){ g.manualStep(1/60); t+=1/60; b.x=8+(t*2)%28; b.z=5.2; if(D.log.hurts>h0+1) touched=true; }
    check('Area 1: walking the street at N -5.2 the tricycle never touches Kai', {touched}, !touched);
  `,
  '2': String.raw`
    const fk=W.platforms.find(p=>p.push), forks=W.platforms.find(p=>p.motion.axis==='y'&&p.motion.startOnBoard&&p.motion.travel===2.5), sam=W.platforms.find(p=>p.motion.axis==='z'&&p.motion.travel===-4.5);
    check('Area 2: the forklift, the fork lift and the sampan are there; the belt too', {fk:!!fk, forks:!!forks, sam:!!sam, belts:(W.belts||[]).length}, !!fk && !!forks && !!sam && W.belts.length===1);
    for (const p of [fk,forks,sam]) check('Area 2: a mover lane keeps clear of checkpoints and gates', laneClear(p), laneClear(p).length===0);
    // forklift pushes
    D.resetPlatform(fk); const fz=-(fk.baseBounds.minZ+fk.baseBounds.maxZ)/2; place(17.5,fz,0.15); const x0=b.x; let t=0, inside=false; while(t<5){ g.manualStep(1/60); t+=1/60; const c=fk.collider; const cx=Math.max(c.minX,Math.min(b.x,c.maxX)), cz=Math.max(c.minZ,Math.min(b.z,c.maxZ)); if((b.x-cx)**2+(b.z-cz)**2<(b.r-0.03)**2) inside=true; }
    check('Area 2: the forklift pushes Kai along the bay, never through him', {moved:+(b.x-x0).toFixed(2), inside}, b.x-x0>1.5 && !inside);
    // the forks lift him to the side stack's top
    D.resetPlatform(forks); const c=forks.collider; place((c.minX+c.maxX)/2,-(c.minZ+c.maxZ)/2,c.maxY); g.manualStep(4.5);
    check('Area 2: standing on the forks lifts Kai 2.5 m (to the side stack, 2.8 m)', {H:+b.y.toFixed(2)}, Math.abs(b.y-2.8)<0.08);
    g.hold('KeyA',true); g.manualStep(0.6); g.hold('KeyA',false); g.manualStep(0.4);
    check('Area 2: and he can step off onto the side stack', {H:+b.y.toFixed(2), E:+b.x.toFixed(2)}, Math.abs(b.y-2.8)<0.06 && b.x<11.2);
    // the belt
    place(-12,29.75,0.45); g.manualStep(0.1); const bx=b.x; g.manualStep(2);
    check('Area 2: the warehouse belt carries Kai east at 2 m/s', {moved:+(b.x-bx).toFixed(2)}, Math.abs((b.x-bx)-4)<0.3);
    // the sampan: ride out to the buoy and back
    D.resetPlatform(sam); const sc=sam.collider; place((sc.minX+sc.maxX)/2,-(sc.minZ+sc.maxZ)/2+0.2,0.15); const n0=-b.z; g.manualStep(3.2+4.6);
    const nFar=-b.z, onBoat=b.y>0.1; g.manualStep(3.6+4.6);
    check('Area 2: the sampan carries Kai out to the buoy (4.5 m) and back, dry', {out:+(nFar-n0).toFixed(2), back:+(-b.z-n0).toFixed(2), H:+b.y.toFixed(2), onBoat}, nFar-n0>4 && Math.abs(-b.z-n0)<0.3 && onBoat && b.y>0.1);
  `,
  '3': String.raw`
    const tl=W.platforms.find(p=>p.motion.startOnBoard && p.motion.axis==='x');
    check('Area 3: the laundry trolley is there', {t:!!tl}, !!tl);
    check('Area 3: its lane keeps clear of checkpoints and gates', laneClear(tl), laneClear(tl).length===0);
    D.resetPlatform(tl); place(11.4,5,3); g.manualStep(0.2); g.hold('KeyD',true); g.manualStep(0.35); g.hold('KeyD',false); g.manualStep(0.2);
    const on=b.ground===tl.collider; g.manualStep(4.2);
    check('Area 3: stepping on, the trolley carries Kai across the gap to the balcony', {on, E:+b.x.toFixed(2), H:+b.y.toFixed(2)}, on && b.x>22 && Math.abs(b.y-3)<0.1);
    g.hold('KeyD',true); g.manualStep(0.6); g.hold('KeyD',false); g.manualStep(0.3);
    check('Area 3: and he steps off onto the balcony roof', {E:+b.x.toFixed(2), H:+b.y.toFixed(2)}, b.x>24 && Math.abs(b.y-3)<0.06);
  `,
};
for (const [a, body] of Object.entries(files)) fs.writeFileSync(`tools/checks/f18/job-area${a}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f18/r-area${a}.json` }]));
