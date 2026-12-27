import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a1/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const steps = String.raw`
const {g,tp,go,seal,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, out=[];
const attempt = (startE, firstKey, label) => {
  tp(startE,41,0, firstKey==='KeyD'?Math.PI/2:-Math.PI/2);
  let key=firstKey; g.hold(key,true);
  let t=0, mx=0, kicks=0, jumped=false, lastKickT=-1, log=[];
  g.hold('Space',true); g.press('Space');
  while(t<6){
    g.manualStep(1/60); t+=1/60;
    mx=Math.max(mx,b.y);
    const st=P.state;
    if (st==='air' && b.wall && t-lastKickT>0.2) {
      // kick: press jump, then steer toward the far wall
      g.press('Space'); lastKickT=t; kicks++;
      g.hold(key,false); key = b.wall.nx>0 ? 'KeyD' : 'KeyA'; g.hold(key,true);
      log.push((-b.z).toFixed(1)+'/'+b.y.toFixed(2)+(b.wall.nx>0?'W':'E'));
    }
    if ((st==='ground'||st==='land') && t>0.4) break;
  }
  ['KeyA','KeyD','Space'].forEach(k=>g.hold(k,false)); g.manualStep(0.8);
  const p=pos();
  out.push({label, kicks, max:+mx.toFixed(2), end:p, log:log.join(' ')});
  return p;
};
let p=attempt(28.0,'KeyD','start west, jump at Y6 first');
check('S7: wall-kick shaft Y5/Y6 to the top of Y5 (+6)', p, Math.abs(p.H-6)<0.05 || Math.abs(p.H-7.2)<0.05);
if (Math.abs(p.H-6)<0.05) { p=go(25.5,43); check('S7 collected', p, seal('S7')); }
else { p=attempt(28.6,'KeyA','start east, jump at Y5 first'); check('S7: second try from the east side', p, Math.abs(p.H-6)<0.05); }
return {results:T.results, out};
`;
writeFileSync('tools/checks/a1/shaft.json', JSON.stringify([{ url, wait: 11000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a1/shaft-1.json' }]));
