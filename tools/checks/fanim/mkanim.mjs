// 18 Dec 2026 (the user: "Check them frame by frame"): what the film (tools/checks/film.mjs) measured, kept as checks.
// Every frame: hands on the bar or rope, no snaps, never standing up in the air, feet on the floor at a landing. Also on
// the baked clips the online build uses (?baked).
import fs from 'fs';
import { execFileSync } from 'child_process';
const jobs = [], dir = 'tools/checks/fanim/tmp'; fs.mkdirSync(dir, { recursive: true });
const asserts = {
  flip: `const air=R.filter(q=>q.st==='air'), land=R.filter(q=>q.st==='land'); const inv=air.findIndex(q=>q.upY<-0.8), stand=air.filter((q,i)=>i>inv&&q.upY>0.9&&q.y>1.2);
    check(L+'Back flip: he turns right over, once, and is not standing upright in the air afterwards (above 1.2 m)', {frames:air.length, inverted:inv, standing:stand.length}, inv>0 && stand.length===0);
    check(L+'Back flip: he faces the wall all the way (no turning round in the middle)', {yaw:[air[0].yaw,air.at(-1).yaw]}, air.every(q=>Math.abs(Math.abs(q.yaw)-3.14)<0.05));
    check(L+'Back flip: he lands on his feet on the floor, in the clip\\'s own landing', {clip:land[0]&&land[0].clip, feet:land.slice(0,20).map(q=>q.feetY)}, land.length>3 && land[0].clip==='wallBackFlipLand' && land.every(q=>q.feetY<0.3));`,
  bar: `const sw=R.filter(q=>q.st==='swing'), g=sw.slice(14).map(q=>q.grip), up=sw.filter(q=>q.hips[1]>2.4+0.1), st=Math.max(...R.slice(1).map(q=>q.hipStep));
    check(L+'Bar: the hands stay on the bar, every frame after the catch', {worst:Math.max(...g), n:g.length}, g.length>100 && Math.max(...g)<0.01);
    check(L+'Bar: he hangs: the hips never come up over the bar (he used to stand up beside it)', {frames:up.length}, up.length===0);
    check(L+'Bar: no snaps: the hips never move more than 0.25 m in a frame', {worst:st}, st<0.25);`,
  barfront: `const st=Math.max(...R.slice(1).map(q=>q.hipStep)), land=R.filter(q=>q.st==='land');
    check(L+'Bar: letting go at the front plays the clip\\'s own let-go, without a snap', {worst:st, clips:[...new Set(R.map(q=>q.clip))]}, st<0.3 && R.some(q=>q.clip==='swingBarOff'));`,
  rope: `const sw=R.filter(q=>q.st==='swing'), g=sw.slice(14).map(q=>q.grip), st=Math.max(...R.slice(1).map(q=>q.hipStep));
    check(L+'Rope: the hands stay on the rope, no snaps', {worst:Math.max(...g), n:g.length, step:st}, g.length>=3 && Math.max(...g)<0.01 && st<0.33);`,
};
for (const baked of [false, true]) for (const m of Object.keys(asserts)) {
  if (baked && m === 'rope') continue;
  execFileSync('node', ['tools/checks/film.mjs', m, dir, 'x']);
  const j = JSON.parse(fs.readFileSync(`${dir}/x-${m}.json`, 'utf8')).filter((x) => !x.out && !x.save);
  j[0].url += (baked ? '&baked' : '') ; j.forEach((x) => { if (x.after === 45) x.after = 1; });
  j.push({ js: `const R=F.rows, check=T.check, L='${baked ? '(baked clips) ' : ''}'; ${asserts[m]} return T.results;`, save: `tools/checks/fanim/r-${m}${baked ? '-baked' : ''}.json` });
  jobs.push(...j);
}
// a plain heavy landing (it used to lift him 2 m and drop him again)
jobs.push({ url: 'http://localhost:5310/kai-stunts/index.html?area=lab&test', wait: 8000 }, { js: fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8'), after: 50 }, { js: `const THREE=await import('three'); const {g,tp,check}=T; g.manual=true; T.quiet(); const P=g.player,b=P.b; tp(-10,-3,0,0); Object.assign(b,{y:5,grounded:false}); P.setState('air'); P.peakFall=0; let w=0,n=0; for(let i=0;i<90;i++){ g.manualStep(1/60); if(P.state==='land'){ n++; w=Math.max(w,Math.min(P.c.boneWorld('LeftFoot',new THREE.Vector3()).y,P.c.boneWorld('RightFoot',new THREE.Vector3()).y)-b.y); } }
  check('A heavy landing from 5 m: his feet are on the floor the whole time', {frames:n, highest:+w.toFixed(2), clip:P.c.current}, n>5 && w<0.25); return T.results;`, save: 'tools/checks/fanim/r-land.json' });
fs.rmSync(dir, { recursive: true, force: true });
fs.writeFileSync('tools/checks/fanim/anim.json', JSON.stringify(jobs));
