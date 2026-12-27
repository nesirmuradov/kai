// The scripted-moment tool in the lab: a good press, a bad press, no press, the camera fallback,
// the 0.6 s cut rule, thugs waiting, no damage, and leaving with speed. Writes moment.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test';
const js = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, M=g.moments;
const runLane=(pressAt)=>{ tp(14.5,-5.5,0,Math.PI/2); g.manualStep(0.2); g.hold('KeyD',true); let pressed=false, started=false, t=0, over=false, minScale=1, shot=false;
  while(t<6){ if(!pressed && pressAt!==null && b.x>=pressAt){ g.press('Space'); pressed=true; }
    g.manualStep(1/60); t+=1/60; if(M.active){ started=true; minScale=Math.min(minScale,g.timeScale); if(g.cam.override) shot=true; }
    if(started && !M.active && !over){ over=true; break; } if(!started && b.x>24) break; if(!started && t>3.5) break; }
  const endState=P.state; g.manualStep(0.15); const vx1=b.vx;
  g.manualStep(0.6); g.hold('KeyD',false); g.manualStep(0.6);
  return {started, over, minScale, shot, endState, vx1:+vx1.toFixed(2), x:+b.x.toFixed(2), y:+b.y.toFixed(2), st:P.state, hp:P.hp}; };
// good press on the strip (E 20 .. 21.2)
P.hp=100; let r=runLane(20.4); const good=M.log[M.log.length-1];
check('Moment: a good press on the strip at a run plays the moment', r, r.started && r.over && good && good.id==='labVault' && !good.bad);
check('Moment: Kai clears the 1.8 m wall and lands on the far side in control', r, r.x>24.5 && Math.abs(r.y)<0.05 && ['ground','land'].includes(r.st) && r.hp===100);
check('Moment: slow motion in the middle (time at half speed)', r, r.minScale<=0.55);
check('Moment: its own camera shot is used (clear line of sight)', {shot:r.shot, log:good}, r.shot && good.shots===1 && !good.fellBack);
check('Moment: holding the same direction keeps him going after it ends', r, r.vx1>3);
check('Moment: the camera is the normal one again afterwards', {o:g.cam.override}, g.cam.override===null && g.timeScale===1);
// bad press, 0.4 m before the strip
P.hp=100; r=runLane(19.65); const bad=M.log[M.log.length-1];
check('Moment: a press within 0.6 m of the strip still plays it, flagged bad', {r, bad}, r.started && bad.bad);
check('Moment: a bad press ends in a stumble (heavy landing, -10 health)', r, r.hp===90 && r.x>24);
// no press
P.hp=100; const n0=M.played; r=runLane(null);
check('Moment: no press, nothing happens (he stops at the wall)', {r, played:M.played-n0}, M.played===n0 && r.x<22.6);
// a press too early (well before the strip) is a normal jump
const n1=M.played; r=runLane(17.0);
check('Moment: a press far from the strip is a normal jump, no moment', {r, played:M.played-n1}, M.played===n1);
// walking pace: no moment
tp(18.5,-5.5,0,Math.PI/2); g.manualStep(0.3); const n2=M.played; g.press('Space'); g.manualStep(0.05); g.hold('KeyD',true); g.manualStep(0.4); g.hold('KeyD',false); g.manualStep(1);
check('Moment: from a standstill the strip does nothing (needs 4 m/s)', {played:M.played-n2}, M.played===n2);
// can't be hurt; thugs near it wait
tp(19,-5.5,0,Math.PI/2); g.manualStep(0.2);
const th=g.spawnThug({style:'thugRed',x:21,y:0,z:-3.5+0,patrol:[20,22],axis:'x',group:'test'}); g.manualStep(0.1);
const thx=th.b.x, thz=th.b.z;
const S=(await import('./src/game/lab-runtime.js')).labVault({x:19,y:0,z:5.5}, g.level.lab.moment);
M.play(S); g.manualStep(0.3); const hurt=P.takeHit(th.b.x, th.b.z, 12, false, th); const moved=Math.hypot(th.b.x-thx, th.b.z-thz);
while(M.active) g.manualStep(1/60);
check('Moment: Kai cannot be hurt during it', {hurt, hp:P.hp}, hurt===false);
check('Moment: a thug within 10 m waits where he is', {moved:+moved.toFixed(3)}, moved<0.01);
th.alive=false; th.state='gone'; th.c.root.visible=false;
// camera fallback: a shot from behind the wall looks through it
tp(19,-5.5,0,Math.PI/2); g.manualStep(0.2);
const S2={...S, id:'fallbackTest', cam:[{t:0.1,pos:[25,1.0,5.5],look:[19,1.0,5.5]}]};
let any=false; M.play(S2); while(M.active){ g.manualStep(1/60); if(g.cam.override) any=true; }
const fb=M.log[M.log.length-1];
check('Moment: a shot whose line is blocked falls back to the normal camera', {any, fb}, !any && fb.fellBack && fb.shots===0);
// the 0.6 s rule
const plan=M.planShots({duration:2, cam:[{t:0,pos:[20,3,12],look:[20,1,5]},{t:0.3,pos:[22,3,12],look:[22,1,5]},{t:0.9,pos:[24,3,12],look:[24,1,5]},{t:1.6,pos:[26,3,12],look:[26,1,5]}]});
check('Moment: no camera cut lasts under 0.6 s (short shots are merged or dropped)', plan, plan.shots.length===2 && plan.shots[0].t===0 && plan.shots[1].t===0.9);
`;
const jobs = [{ url, wait: 7000 }, { js: H, after: 50 }, { js: `${js}; return T.results;`, save: 'tools/checks/f00/r-s0-moment.json' }, { js: 'return 1', after: 100 }];
fs.writeFileSync('tools/checks/f00/moment.json', JSON.stringify(jobs));
