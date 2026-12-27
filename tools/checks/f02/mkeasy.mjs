// 15 Dec (the user: "as easy as jumping on the wall and moving along it with the controls, like Prince of Persia"):
// the easy wall run in the lab: no run-up, grab then steer, turn round, let go. Writes easy.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test';
const js = String.raw`
const {g,tp,check,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b;
const pops=[]; const hp=g.hud.popup.bind(g.hud); g.hud.popup=(x,...a)=>{pops.push(x); return hp(x,...a);};
const keys=(ks,on)=>ks.forEach(k=>g.hold(k,on));
// (dir +1 runs along (-nz, nx): on this south-facing wall that's west, so D (east) is -1)
const KEYS=['KeyW','KeyA','KeyS','KeyD','Space'];
// stand still at E, N on the 1.2 m block, hold 'hold' keys, jump; onStep(t) may change keys; returns the log
const run=(E,N,hold,o={})=>{ keys(KEYS,false); tp(E,N,1.2,Math.PI/2); g.manualStep(0.3); pops.length=0;
  keys(hold,true); g.hold('Space',true); g.press('Space');
  let t=0, seen=[], last=null, dirs=[], x0=b.x, maxY=b.y, grabT=null;
  while(t<(o.maxT||3)){ if(t>0.35) g.hold('Space',false); if(o.onStep) o.onStep(t); g.manualStep(1/60); t+=1/60; const s=P.state;
    if(s!==last){ seen.push(s); last=s; } if(s==='wallRun' && P.wr){ const d=P.wr.dir; if(dirs[dirs.length-1]!==d) dirs.push(d); if(d===0 && grabT===null) grabT=t; } maxY=Math.max(maxY,b.y);
    if(t>0.4 && b.grounded && s!=='wallRun') break; }
  keys(KEYS,false); g.manualStep(0.3);
  return {seen, dirs, grabT:grabT===null?null:+grabT.toFixed(2), E:+b.x.toFixed(2), H:+b.y.toFixed(2), dE:+(b.x-x0).toFixed(2), maxY:+maxY.toFixed(2), pops:[...pops]}; };
// 1. no run-up: standing at the block's end, hold right and into the wall, jump: he runs the gap
let r=run(-27.4,-1.45,['KeyD','KeyW']);
check('Easy wall run: from a standstill (no run-up), jump holding along the wall: he runs across the 6 m gap', r, r.seen.includes('wallRun') && r.dirs[0]===-1 && r.E>-20 && Math.abs(r.H-1.2)<0.05);
// 2. straight at the wall: he grabs it at the top of the jump, then D runs him east across the gap
r=run(-27.4,-1.45,['KeyW'],{onStep:(t)=>{ if(P.state==='wallRun' && P.wr && P.wr.dir===0 && P.wr.t>0.1){ g.hold('KeyW',false); g.hold('KeyD',true); } }});
check('Easy wall run: jump straight at the wall, he grabs it (no WALL RUN yet), then right runs him along it', r, r.dirs[0]===0 && r.dirs.includes(-1) && r.pops.filter(x=>x==='WALL RUN!').length===1 && r.dE>4);
// 3. the other way mid-run: run east, then hold left (16 Dec: no turning round)
r=run(-27.4,-1.45,['KeyD','KeyW'],{onStep:(t)=>{ if(P.state==='wallRun' && P.wr && P.wr.dir===-1 && P.wr.t>0.3){ g.hold('KeyD',false); g.hold('KeyA',true); } }});
// (16 Dec, changed on purpose, the user: "when wall running, character should only run one side, if I press the opposite direction, it shouldnt turn the other way around")
check('Easy wall run: holding the other way mid-run does NOT turn him round (he keeps running east)', r, r.dirs[0]===-1 && !r.dirs.includes(1));
check('Easy wall run: holding the other way gains no height', r, r.maxY<1.2+1.6);
// 4. grab and do nothing: he slides a little, then lets go (no run, no WALL RUN popup)
r=run(-27.4,-1.45,['KeyW'],{onStep:(t)=>{ if(P.state==='wallRun' && P.wr && P.wr.dir===0) g.hold('KeyW',false); }});
check('Easy wall run: grab and let go of the keys: he drops off after a moment', r, r.dirs.length===1 && r.dirs[0]===0 && !r.pops.includes('WALL RUN!'));
// 5. holding away from the wall: no grab, no run
r=run(-27.4,-1.45,['KeyS']);
check('Easy wall run: holding away from the wall does nothing', r, !r.seen.includes('wallRun'));
// 6. no keys at all: a plain jump beside the wall stays a plain jump
r=run(-27.4,-1.45,[]);
check('Easy wall run: a plain jump with no keys does not stick to the wall', r, !r.seen.includes('wallRun'));
// 7. the grab from a grab: Space jumps off away from the wall
let js={}; r=run(-27.4,-1.45,['KeyW'],{onStep:(t)=>{ if(P.state==='wallRun' && P.wr && P.wr.dir===0 && P.wr.t>0.1 && !js.done){ g.hold('KeyW',false); g.hold('Space',false); g.manualStep(1/60); g.press('Space'); g.manualStep(1/60); js={done:true, st:P.state, vy:+b.vy.toFixed(2), vz:+b.vz.toFixed(2)}; } }});
check('Easy wall run: from a grab, Space jumps off, up and away', js, js.st==='air' && js.vy>5 && js.vz>4);
`;
const jobs = [{ url, wait: 7000 }, { js: H, after: 50 }, { js: `${js}; return T.results;`, save: 'tools/checks/f02/r-easy.json' }, { js: 'return 1', after: 100 }];
fs.writeFileSync('tools/checks/f02/easy.json', JSON.stringify(jobs));
