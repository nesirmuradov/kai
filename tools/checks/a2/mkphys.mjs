// Area 2 physical risks: slides, grabs, the shaft, the canopy bounce, both crane hand-offs, pilings.
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a2/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=2&test&noextras&nohazards&noentrances';
const steps = String.raw`
const {g,tp,run,walk,go,seal,check,pos,quiet}=T; const A=g.area; g.manual=true; quiet(); T.watch();
for (const k of ['cold','service','freight','pier']) A.openGate(k,null);
g.manualStep(2.5);
let p; const W=-Math.PI/2, E=Math.PI/2, Nn=Math.PI, S=0;
const gnd=(q,j,t)=>j&&t>0.5&&(q.st==='ground');
// --- slides
tp(23,7.0,0.15,Nn); p=run(['KeyW'],{slideWhen:(q)=>q.N>8.7, maxT:3, stopWhen:(q,j,t)=>t>1.0&&q.st==='ground'});
check('C4: slide under pipe A (1.2 m gap)', p, p.N>10.9 && Math.abs(p.H-0.15)<0.05);
p=run(['KeyW'],{slideWhen:(q)=>q.N>14.2, maxT:3, stopWhen:(q,j,t)=>t>1.0&&q.st==='ground'});
check('C5: run and slide under pipe B', p, p.N>16.4 && Math.abs(p.H-0.15)<0.05);
// --- seal 2: K5 then the hood lip
tp(14,2.4,0.15,Nn); p=run(['KeyW'],{jumpWhen:(q)=>q.N>2.85, maxT:3, stopWhen:gnd, release:(q)=>q.N>3.9});
check('S2: kitchen floor -> K5 (jump +0.85)', p, Math.abs(p.H-1)<0.05);
p=run(['KeyW'],{jumpWhen:(q)=>q.N>4.5, maxT:4, stopWhen:gnd});
check('S2: K5 -> K7 hood south lip (ledge grab +2.35)', p, Math.abs(p.H-3.35)<0.05);
p=go(14,6.5); check('S2 collected', p, seal('S2'));
// --- seal 3: B9 east lip, B10 south lip, then B10 -> R2 across W7
tp(12.4,24,0.15,W); p=run(['KeyA'],{jumpWhen:(q)=>q.E<11.75, maxT:4, stopWhen:gnd});
check('S3: bay floor -> B9 east lip (ledge grab +2.65)', p, Math.abs(p.H-2.8)<0.05);
p=go(10,25.0); p=run(['KeyW'],{jumpWhen:(q)=>q.N>25.2, maxT:4, stopWhen:gnd});
check('S3: B9 -> B10 south lip (ledge grab +2.8)', p, Math.abs(p.H-5.6)<0.05);
p=go(10,29); check('S3 collected', p, seal('S3'));
p=go(6.8,28); p=run(['KeyA'],{jumpWhen:(q)=>q.E<6.6, maxT:3, stopWhen:gnd});
check('Alt ascent: B10 -> R2 across W7 at N 28 (jump, gap 0.4)', p, Math.abs(p.H-5.6)<0.05 && p.E<5.6);
// --- seal 4: W16 and W17
tp(2,12.6,0.15,Nn); p=run(['KeyW'],{jumpWhen:(q)=>q.N>13.2, maxT:4, stopWhen:gnd});
check('S4/main: W1 -> W16 south lip (ledge grab +2.6)', p, Math.abs(p.H-2.75)<0.05);
p=go(2,17.0); p=run(['KeyW'],{jumpWhen:(q)=>q.N>17.2, maxT:4, stopWhen:gnd});
check('S4/main: W16 -> W17 south lip (ledge grab +2.85)', p, Math.abs(p.H-5.6)<0.05);
p=go(3,19.5); check('S4 collected', p, seal('S4'));
p=go(2,24); p=go(-0.5,28);
check('Main: W17 -> R1 -> R2 at (-0.5, 28)', p, Math.abs(p.H-5.6)<0.05 && Math.abs(p.N-28)<0.3);
// --- the crane: wait for the start of the east hold, jump on, ride, jump off at the west stop
const C=A.L.crane, dyn=g.dyn;
const until=(fn,max)=>{ let t=0; while(t<max && !fn()){ g.manualStep(1/60); t+=1/60; } return t; };
until(()=>dyn.phaseOf(C)==='back',20); until(()=>dyn.phaseOf(C)==='holdStart',10);
check('Crane at the east stop: R3 east lip 1.5 m from R2 west lip', {minX:C.collider.minX,maxX:C.collider.maxX}, Math.abs(C.collider.maxX-(-2.5))<0.01);
p=run(['KeyA'],{jumpWhen:(q)=>q.E<-0.7, maxT:2, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground', settle:0.05});
const onCrane=()=>g.player.b.ground===C.collider;
check('Hand-off 1: R2 -> R3 at the east stop (jump, gap 1.5)', {p, on:onCrane(), ph:dyn.phaseOf(C)}, onCrane() && Math.abs(p.H-5.6)<0.05);
let grounded=true, frames=0;
while(dyn.phaseOf(C)!=='holdEnd' && frames<900){ g.manualStep(1/60); frames++; if(!onCrane()) grounded=false; }
p=pos();
check('Ride R3 east -> west stop, carried every frame', {p, grounded, frames, minX:C.collider.minX}, grounded && Math.abs(C.collider.minX-(-17.5))<0.01);
p=run(['KeyA'],{jumpWhen:(q)=>q.E<C.collider.minX+0.45, maxT:2.5, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground'});
check('Hand-off 2: R3 -> R4 at the west stop (jump, gap 1.5)', p, Math.abs(p.H-5.6)<0.05 && p.E<-19 && p.E>-26);
// and back again: R4 -> R3 at the west stop, ride east, R3 -> R2
until(()=>dyn.phaseOf(C)==='holdEnd',20); tp(-19.6,28,5.6,E); until(()=>dyn.phaseOf(C)==='holdEnd',20);
p=run(['KeyD'],{jumpWhen:(q)=>q.E>-19.4, maxT:2, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground', settle:0.05});
check('Return: R4 -> R3 at the west stop', {p,on:onCrane()}, onCrane());
until(()=>dyn.phaseOf(C)==='holdStart',12);
p=run(['KeyD'],{jumpWhen:(q)=>q.E>C.collider.maxX-0.45, maxT:2.5, stopWhen:(q,j,t)=>j&&t>0.3&&q.st==='ground'});
check('Return: R3 -> R2 at the east stop', p, Math.abs(p.H-5.6)<0.05 && p.E>-1);
// --- L1 drop (ladders cannot be climbed down from the top: a 5.45 m drop)
tp(-20,26.6,5.6,S); p=walk(['KeyS'],0.8); g.manualStep(1.2); p=pos();
check('R4 -> W1 below L1 (drop -5.45, ladders are up-only)', p, Math.abs(p.H-0.15)<0.05);
// --- seal 1 alcove: break the chairs
tp(-16,2.3,0.15,Nn); g.press('KeyJ'); g.manualStep(0.7); g.press('KeyJ'); g.manualStep(0.9);
tp(-16.6,2.3,0.15,Nn); g.press('KeyK'); g.manualStep(1.0);
const chairs=A.L.smashables.filter(s=>s.center.z>-4&&s.center.z<-3&&s.center.x<-14.9&&s.center.x>-17.1);
check('S1: chairs D12-D13 broken', chairs.map(c=>c.broken), chairs.length===2 && chairs.every(c=>c.broken));
p=go(-16.5,4.5); p=go(-17,6); check('S1 collected (alcove)', p, seal('S1'));
// --- seal 6: boat, canopy bounce, wheelhouse
tp(-19.5,38.5,0.15,W); p=run(['KeyA'],{jumpWhen:(q)=>q.E<-19.6, maxT:3, stopWhen:gnd, release:(q)=>q.E<-21.6});
check('S6: pier -> P8 boat (jump, gap 1)', p, Math.abs(p.H-0.15)<0.05 && p.E<-21);
p=go(-24,37.3);
p=run(['KeyW'],{jumpWhen:(q)=>q.N>37.7, maxT:4, stopWhen:(q,j,t)=>j&&t>0.8&&q.st==='ground'});
check('S6: deck -> P9 canvas (+1) -> bounce -> P10 wheelhouse (+2, gap 0.5)', p, Math.abs(p.H-3.15)<0.05);
p=go(-24,43); check('S6 collected', p, seal('S6'));
p=go(-22.3,43.4); p=walk(['KeyD'],0.5); g.manualStep(0.8); p=pos();
check('S6 return: drop east to the boat side strip', p, Math.abs(p.H-0.15)<0.05 && p.E>-22.1);
tp(-21.5,43.5,0.15,E); p=run(['KeyD'],{jumpWhen:(q)=>q.E>-21.4, maxT:3, stopWhen:gnd});
check('S6 return: side strip -> timber at N 43 (jump, gap 1)', p, Math.abs(p.H-0.15)<0.05 && p.E>-20);
// --- seal 7: crane base lip, L2, jib
tp(15,36.3,0.15,Nn); p=run(['KeyW'],{jumpWhen:(q)=>q.N>36.55, maxT:4, stopWhen:gnd});
check('S7: pier -> P11 south lip (ledge grab +2.5)', p, Math.abs(p.H-2.65)<0.05);
p=go(15,40.3); p=run(['KeyW'],{maxT:6, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>7});
check('S7: P11 -> P12 via L2 (ladder +5)', p, Math.abs(p.H-7.65)<0.05);
p=go(15,43); p=go(22.5,43); check('S7 collected (jib)', p, seal('S7'));
// --- seal 8: pilings
tp(-10.5,46.4,0.15,Nn); p=walk(['KeyW'],0.5); g.manualStep(0.6); p=pos();
check('S8: pier -> P14 (drop -0.95)', p, Math.abs(p.H+0.8)<0.05);
p=go(-10.5,49.4); p=walk(['KeyW'],0.5); g.manualStep(0.6); p=pos();
check('S8: P14 -> P15 (drop -0.95)', p, Math.abs(p.H+1.75)<0.05);
p=go(-10.5,52); check('S8 collected', p, seal('S8'));
tp(-10.5,50.9,-1.75,S); p=run(['KeyS'],{jumpWhen:(q)=>q.N<50.4, maxT:3, stopWhen:gnd});
check('S8 return: P15 -> P14 (jump +0.95)', p, Math.abs(p.H+0.8)<0.05);
tp(-10.5,47.9,-0.8,S); p=run(['KeyS'],{jumpWhen:(q)=>q.N<47.45, maxT:3, stopWhen:gnd});
check('S8 return: P14 -> P21 (jump +0.95)', p, Math.abs(p.H-0.15)<0.05);
check('Camera: Kai never hidden on any frame of these routes ('+T.watchFrames()+' frames)', {n:T.hidden.length, at:T.hidden.slice(0,12)}, T.hidden.length===0);
return T.results;
`;
const shaft = String.raw`
const {g,tp,go,seal,check,pos,quiet}=T; g.manual=true; quiet(); T.watch();
const P=g.player, b=P.b, out=[];
const attempt = (startE, firstKey, label) => {
  tp(startE,15,0.15, firstKey==='KeyD'?Math.PI/2:-Math.PI/2);
  let key=firstKey; g.hold(key,true);
  let t=0, mx=0, kicks=0, lastKickT=-1, log=[];
  g.hold('Space',true); g.press('Space');
  while(t<7){
    g.manualStep(1/60); t+=1/60;
    mx=Math.max(mx,b.y);
    const st=P.state;
    if (st==='air' && b.wall && t-lastKickT>0.2) {
      g.press('Space'); lastKickT=t; kicks++;
      g.hold(key,false); key = b.wall.nx>0 ? 'KeyD' : 'KeyA'; g.hold(key,true);
      log.push(b.y.toFixed(2)+(b.wall.nx>0?'W':'E'));
    }
    if ((st==='ground'||st==='land') && t>0.4) break;
  }
  ['KeyA','KeyD','Space'].forEach(k=>g.hold(k,false)); g.manualStep(0.8);
  const p=pos();
  out.push({label, kicks, max:+mx.toFixed(2), end:p, log:log.join(' ')});
  return p;
};
// walk in: hall -> (-19.5, 9.5) -> (-24.7, 9.5) -> shaft
tp(-12,9.5,0.15,-Math.PI/2); let p=go(-19.5,9.5); p=go(-24.7,9.5); p=go(-24.7,12);
check('S5: hall -> (-19.5, 9.5) -> (-24.7, 9.5) -> into the shaft', p, Math.abs(p.E+24.7)<0.3 && Math.abs(p.N-12)<0.3);
p=attempt(-24.0,'KeyA','start east, jump at W18 first');
let ok=Math.abs(p.H-7)<0.05 || Math.abs(p.H-8)<0.05;
check('S5: wall kicks W18 <-> W19 (+6.85 in a 2.6 m shaft)', {p, out:out[0]}, ok);
if(!ok){ p=attempt(-25.4,'KeyD','start west, jump at W19 first'); ok=Math.abs(p.H-7)<0.05 || Math.abs(p.H-8)<0.05; check('S5: second try from the west side', {p,out:out[1]}, ok); }
if (Math.abs(p.H-8)<0.05) { p=go(-22.2,19.6); g.manualStep(0.5); p=pos(); }
p=go(-27,15); p=go(-27,20); p=go(-25,20); check('S5: W18 -> W20 at E -27, seal collected', p, seal('S5'));
check('Camera: Kai never hidden on any frame of the shaft ('+T.watchFrames()+' frames)', {n:T.hidden.length, at:T.hidden.slice(0,12)}, T.hidden.length===0);
return {results:T.results, out};
`;
writeFileSync('tools/checks/a2/phys.json', JSON.stringify([
  { url, wait: 10000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a2/phys-1.json' },
  { url, wait: 10000 }, { js: H, after: 50 }, { js: shaft, save: 'tools/checks/a2/phys-2.json' },
]));
