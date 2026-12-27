// Plan 31 (15 Dec 2026): the vertical wall run and the jumps off a wall. In the lab (its hand-picked walls) and Area 1.
// Writes climb.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,tp,check,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b;
const pops=[]; const hp=g.hud.popup.bind(g.hud); g.hud.popup=(x,...a)=>{pops.push(x); return hp(x,...a);};
const KEYS=['KeyW','KeyA','KeyS','KeyD','Space','KeyK'];
const keys=(ks,on)=>ks.forEach(k=>g.hold(k,on));
// stand at E, N, H facing yaw, hold 'hold', jump; onStep(t, log) may press keys; returns the log
const go=(E,N,Hh,hold,o={})=>{ keys(KEYS,false); P.hp=100; tp(E,N,Hh,o.yaw ?? 0); g.manualStep(0.3); pops.length=0;
  keys(hold,true); g.hold('Space',true); g.press('Space');
  const L={seen:[], up:false, upY0:null, maxY:b.y, y0:b.y, x0:b.x, z0:b.z, runs:0, hung:false};
  let t=0, last=null;
  while(t<(o.maxT||3)){ if(t>0.3) g.hold('Space',false); if(o.onStep) o.onStep(t,L); g.manualStep(1/60); t+=1/60; const s=P.state;
    if(s!==last){ L.seen.push(s); if(s==='wallRun') L.runs++; last=s; }
    if(s==='wallRun'&&P.wr&&P.wr.up){ L.up=true; if(L.upY0===null) L.upY0=b.y; }
    if(s==='hang'||s==='climbUp') L.hung=true;
    L.maxY=Math.max(L.maxY,b.y); if(t>0.5 && b.grounded && s!=='wallRun' && !o.noStop) break; }
  keys(KEYS,false); g.manualStep(o.settle ?? 0.3);
  return {...L, maxY:+L.maxY.toFixed(2), rise:+(L.maxY-L.y0).toFixed(2), E:+b.x.toFixed(2), N:+(-b.z).toFixed(2), H:+b.y.toFixed(2), st:P.state, pops:[...pops]}; };
`;
const jobs = [];
jobs.push({ url: `${base}?area=lab&test`, wait: 7000 }, { js: H, after: 50 }, { js: String.raw`${lib}
  // 1. jump at the tall tagged wall holding into it: he runs up it (about 2.2 m above where he touched)
  let r=go(-28,-1.45,1.2,['KeyW']);
  check('Climb: jump at a wall holding into it, he runs UP it (WALL CLIMB)', r, r.up && r.pops.includes('WALL CLIMB!'));
  check('Climb: he gets well above a plain jump (more than 2.5 m above the floor he left; a plain jump is 1.35 m)', r, r.rise>2.5);
  // 2. back flip: Space alone during the climb flies up and away from the wall
  let fl={}; r=go(-28,-1.45,1.2,['KeyW'],{onStep:(t,L)=>{ if(P.state==='wallRun'&&P.wr&&P.wr.up&&P.wr.t>0.2&&!fl.done){ g.hold('KeyW',false); g.hold('Space',false); g.manualStep(1/60); g.press('Space'); g.manualStep(1/60); fl={done:true, st:P.state, vy:+b.vy.toFixed(2), vz:+b.vz.toFixed(2)}; } }});
  check('Climb: Space during it is a back flip, up and away from the wall (WALL FLIP)', {fl, pops:r.pops}, fl.st==='air' && fl.vy>6 && fl.vz>5 && r.pops.includes('WALL FLIP!'));
  // 3. side leap: Space + right during the climb leaps east, along the wall
  let sl={}; r=go(-28,-1.45,1.2,['KeyW'],{onStep:(t,L)=>{ if(P.state==='wallRun'&&P.wr&&P.wr.up&&P.wr.t>0.2&&!sl.done){ g.hold('KeyW',false); g.hold('Space',false); g.hold('KeyD',true); g.manualStep(3/60); g.press('Space'); g.manualStep(1/60); sl={done:true, st:P.state, vx:+b.vx.toFixed(2), vy:+b.vy.toFixed(2), vz:+b.vz.toFixed(2)}; } }});
  check('Climb: right then Space (pressed 0.05 s apart) is a side leap east along the wall', sl, sl.st==='air' && sl.vx>4 && sl.vy>5 && sl.vz>1);
  sl={}; r=go(-22,-1.45,1.2,['KeyW'],{onStep:(t,L)=>{ if(P.state==='wallRun'&&P.wr&&P.wr.up&&P.wr.t>0.2&&!sl.done){ g.hold('KeyW',false); g.hold('Space',false); g.hold('KeyA',true); g.press('Space'); g.manualStep(1/60); sl={done:true, st:P.state, vx:+b.vx.toFixed(2)}; } }});
  check('Climb: left and Space together is a side leap west', sl, sl.st==='air' && sl.vx<-4);
  // 4. left or right without Space turns the climb into the sideways run
  let sw={}; r=go(-28,-1.45,1.2,['KeyW'],{onStep:(t,L)=>{ if(P.state==='wallRun'&&P.wr&&P.wr.up&&P.wr.t>0.2&&!sw.done){ g.hold('KeyW',false); g.hold('KeyD',true); sw={done:true}; } if(sw.done&&P.state==='wallRun'&&P.wr&&!P.wr.up&&P.wr.dir) sw.side=P.wr.dir; }});
  check('Climb: right during the climb turns it into the sideways run', sw, sw.side===-1);
  // 5. the alley: climb one wall, flip back onto the facing wall, climb that one too: higher than one climb
  let ch={first:null}; r=go(-24,5.4,0,['KeyW'],{maxT:4,onStep:(t,L)=>{
    if(P.state==='wallRun'&&P.wr&&P.wr.up&&P.wr.nz===1&&P.wr.t>0.3&&!ch.flipped){ ch.first=b.y; g.hold('KeyW',false); g.hold('Space',false); g.manualStep(1/60); g.press('Space'); g.hold('KeyS',true); ch.flipped=true; }
    if(ch.flipped&&P.state==='wallRun'&&P.wr&&P.wr.nz===-1) ch.second=true; }});
  check('Climb: alley climb: a back flip onto the facing wall starts a second climb, higher up', {ch, maxY:r.maxY, seen:r.seen}, ch.second && r.maxY>ch.first+0.8);
  // 6. the same wall twice in one jump: no
  let tw={}; r=go(-26,5.4,0,['KeyW'],{onStep:(t,L)=>{ if(P.state==='wallRun'&&P.wr&&!P.wr.up&&!P.wr.dir) tw.held=true; if(tw.held&&P.state==='air') tw.off=true; if(tw.off&&P.state==='wallRun') tw.again=true; }});
  check('Climb: the same wall does not take a second climb in the same jump', tw, tw.held && !tw.again);
  // 7. the old wall kick: Space as he touches the wall while rising
  tp(-24,-1.5,1.2,0); g.manualStep(0.2); pops.length=0; g.hold('KeyW',true); g.hold('Space',true); g.press('Space'); let wk=null, t=0;
  while(t<1.2){ g.manualStep(1/60); t+=1/60; if(P.state==='air'&&b.wall&&t>0.05&&!wk){ g.hold('Space',false); g.manualStep(1/60); g.press('Space'); g.manualStep(1/60); wk={st:P.state}; } }
  keys(KEYS,false); g.manualStep(1);
  check('Climb: Space right as he touches a wall (still rising) is the wall kick or the climb flip', {wk, pops:[...pops]}, pops.includes('WALL KICK!') || pops.includes('WALL FLIP!'));
  return T.results;`, save: 'tools/checks/f02/r-climb-lab.json' });
jobs.push({ url: `${base}?area=1&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: String.raw`${lib}
  // 8. Area 1: the tea shop front (3.8 m, a ledge a plain jump can't reach): climb it and grab the top
  T.quiet(); let r=go(9,0.45,0.15,['KeyW'],{maxT:3.5,noStop:true,settle:2.5});
  check('Climb (Area 1): run up the tea shop front and grab the top (a ledge a plain jump cannot reach)', r, r.hung && r.H>3.7);
  // 9. a crate stack / container: "almost anything" (the yard container, 2.6 m)
  T.quiet(); r=go(6.5,15.3,0.1,['KeyW'],{maxT:3,noStop:true,settle:2.5});
  check('Climb (Area 1): a container can be climbed too', {seen:r.seen, up:r.up, H:r.H}, r.up || r.hung);
  return T.results;`, save: 'tools/checks/f02/r-climb-a1.json' });
fs.writeFileSync('tools/checks/f02/climb.json', JSON.stringify(jobs));
