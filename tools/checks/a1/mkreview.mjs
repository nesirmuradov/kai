// builds review.json (Neon review round 1 checks, items 2, 3, 5, 6, 8) and audio.json (items 1 and 4)
//   node tools/checks/a1/mkreview.mjs && node tools/shot.mjs 1280 720 tools/checks/a1/review.json
//   node <scratch copy of shot.mjs with --autoplay-policy=no-user-gesture-required> 1280 720 tools/checks/a1/audio.json
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync(new URL('./helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const steps = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const {THREE}=await import('/kai-stunts/src/setup.js');
const W=g.level.W, names=new Map(Object.entries(W.groupMeshes||{}).map(([k,v])=>[v,k]));
const ray=new THREE.Raycaster();
const vis=(o)=>{for(let q=o;q;q=q.parent) if(!q.visible) return false; return true;};
const groupOf=(o)=>{for(let q=o;q;q=q.parent) if(names.has(q)) return names.get(q); return 'static';};
// how many of 3 points on Kai (feet, chest, head) the level hides from the camera
const occl=(e,n,h)=>{
  tp(e,n,h); g.manualStep(0.6);
  const b=g.player.b, cam=g.cam.cam; cam.updateMatrixWorld();
  let blocked=0; const by=new Set();
  for (const dy of [0.3,1.0,1.55]) {
    const p=new THREE.Vector3(b.x,b.y+dy,b.z), o=cam.position.clone(), d=p.clone().sub(o), L=d.length();
    ray.set(o,d.normalize()); ray.far=L-0.35;
    const hits=ray.intersectObject(W.group,true).filter(x=>vis(x.object));
    if (hits.length) { blocked++; by.add(groupOf(hits[0].object)); }
  }
  return {at:pos(), blocked, by:[...by]};
};
// visible level vertices inside a game-space box
const vertsIn=(x0,x1,y0,y1,z0,z1)=>{
  let n=0; const v=new THREE.Vector3();
  W.group.traverse((m)=>{ if(!m.isMesh||!vis(m)) return; const a=m.geometry.attributes.position; m.updateMatrixWorld();
    for(let i=0;i<a.count;i++){ v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld); if(v.x>x0&&v.x<x1&&v.y>y0&&v.y<y1&&v.z>z0&&v.z<z1) n++; } });
  return n;
};
// 2: Kai stays visible along the M3 catwalk and on the floor strip behind X18
const cat=[]; for (let e=9.5;e<=18.5;e+=1) for (const n of [9.8,11,11.8]) cat.push(occl(e,n,3.9));
const catBad=cat.filter(r=>r.blocked===3);
check('Item 2: Kai never fully hidden on the M3 catwalk (E 9.5-18.5, N 9.8-11.8)', {bad:catBad.slice(0,4), n:cat.length}, catBad.length===0 && cat.every(r=>Math.abs(r.at.H-3.9)<0.05));
const fl=[]; for (let e=12.5;e<=18.5;e+=1) for (const n of [9.3,10.5,11.7,13,14.5]) fl.push(occl(e,n,0.2));
const flBad=fl.filter(r=>r.blocked===3);
check('Item 2: Kai never fully hidden on the floor behind X18 (E 12.5-18.5, N 9.3-14.5)', {bad:flBad.slice(0,4), n:fl.length}, flBad.length===0);
// outside the hide rectangle: X18 must not pop back in front of Kai (floor N 15-20, the M4 deck)
const out=[]; for (let e=12;e<=19;e+=1) for (const n of [15.5,16.5,17.5,18.5,19.5]) out.push(occl(e,n,0.2));
for (const n of [9.8,10.8,11.8]) out.push(occl(20,n,2.05));
const outBad=out.filter(r=>r.blocked===3&&r.by.includes('cornerX18'));
check('Item 2: X18 never fully hides Kai just outside its cutaway (floor N 15.5-19.5, M4 deck)', {bad:outBad.slice(0,4), n:out.length}, outBad.length===0);
const front=occl(15,-3,0);
check('Item 2: X18 still drawn while Kai is on the street in front of it', front, W.groupMeshes.cornerX18 ? W.groupMeshes.cornerX18.visible : false);
// 5: lift house R5
const r5=[]; for (const e of [-35.5,-34.5,-33.5,-32.5]) r5.push(occl(e,53.5,9.1));
const r5Bad=r5.filter(r=>r.blocked===3);
check('Item 5: Kai never fully hidden on the R4 strip behind R5 (N 53.5)', {bad:r5Bad, all:r5.map(r=>r.blocked)}, r5Bad.length===0);
const onTop=occl(-33.5,51.5,11.6);
check('Item 5: R5 still drawn while Kai stands on top of it (S8)', onTop, W.groupMeshes.liftR5 ? W.groupMeshes.liftR5.visible : false);
// 6: floating quads
g.area.openGate('ret'); g.manualStep(3);
tp(13.5,18,0.15); g.manualStep(0.4);
const m22=vertsIn(12.1,14.9,4.5,6.1,-23.05,-22.9);
check('Item 6: no window quad hanging in the open M22 passage', {verts:m22}, m22===0);
tp(-16,45.2,0); g.manualStep(0.4);
const r7=vertsIn(-18.5,-12.5,3,8.5,-40.85,-40.7);
check('Item 6: R7 south windows hide with roof R7', {r7hidden:!W.groupMeshes.roofR7.visible, verts:r7}, !W.groupMeshes.roofR7.visible && r7===0);
tp(-1.4,22.5,0.15); g.manualStep(0.4);
const sh=vertsIn(-3.5,0.7,0.2,2.4,-18.25,-17.85);   // above the floor grid (H 0.15)
check('Item 6: shed door and lamp hide with the shed', {shedHidden:!W.groupMeshes.shed.visible, verts:sh}, !W.groupMeshes.shed.visible && sh===0);
// 3: slides into the M14 duct never trap Kai (east in, west out, and stopped under it)
const slideRun=(x0,dir,xs,secs)=>{
  tp(x0,12.5,0.15, dir>0?Math.PI/2:-Math.PI/2); const key=dir>0?'KeyD':'KeyA';
  g.hold(key,true); let t=0, slid=false;
  while(t<secs){ const b=g.player.b; if(!slid && (dir>0?b.x>=xs:b.x<=xs)){ g.press('KeyL'); slid=true; } g.manualStep(1/60); t+=1/60; }
  g.hold(key,false); g.manualStep(0.4); return {xs, slid, ...pos()};
};
const east=[]; for (let xs=26.5;xs<=31;xs+=0.25) east.push(slideRun(24.5,1,xs,4.5));
const under=(r)=>r.E>30.9&&r.E<33.1;
const eBad=east.filter(r=>r.slid&&(r.st==='slide'||under(r)));   // a run that never reached its slide point (stopped at the duct face) is not a sample
const eThrough=east.filter(r=>r.E>=33.1).length;
check('Item 3: slides started E 26.5-31 heading east never end stuck under the duct', {bad:eBad.slice(0,4), n:east.length, through:eThrough, xs282:east.find(r=>Math.abs(r.xs-28.25)<0.01)}, eBad.length===0 && eThrough>0);
const west=[]; for (let xs=36.5;xs>=33.25;xs-=0.25) west.push(slideRun(38.5,-1,xs,4.5));
const wBad=west.filter(r=>r.slid&&(r.st==='slide'||under(r)));
const wThrough=west.filter(r=>r.E<=30.9).length;
check('Item 3: slides started E 33.25-36.5 heading west never end stuck under the duct', {bad:wBad.slice(0,4), n:west.length, through:wThrough}, wBad.length===0 && wThrough>0);
// stopped dead under the duct facing a side wall: steering west gets Kai out
const stuck=[];
for (const yaw of [0, Math.PI]) {
  const p=g.player; Object.assign(p.b,{x:32,y:0.15,z:-12.5,vx:0,vy:0,vz:0,h:0.95,grounded:true}); p.setState('slide'); p.t=2; p.yaw=yaw;
  g.manualStep(1/60); const start=pos();
  g.hold('KeyA',true); g.manualStep(4); g.hold('KeyA',false); g.manualStep(0.5); stuck.push({yaw, start, ...pos()});
}
check('Item 3: stopped under the duct facing a wall, holding west crawls out and stands', stuck, stuck.every(r=>r.start.st==='slide'&&under(r.start)&&r.st!=='slide'&&r.E<30.8));
// open-floor slide (no ceiling) keeps its old length: compared with the pre-fix value in the report
tp(-28,-6,0,Math.PI/2); g.hold('KeyD',true); g.manualStep(0.5); const sx=g.player.b.x; g.press('KeyL'); g.manualStep(1.0); const slideAt=g.player.b.x; g.hold('KeyD',false);
check('Open-floor slide distance (plaza, info)', {from:+sx.toFixed(3), to:+slideAt.toFixed(3), d:+(slideAt-sx).toFixed(3)}, true);
// 8: every hud toast fits between Kai's health bar (ends x 102) and the screen centre at 427 wide
const {textWidth}=await import('/kai-stunts/src/game/font.js');
const src=await (await fetch('/kai-stunts/src/game/area-runtime.js')).text();
const strs=new Set();
for (const line of src.split('\n').filter(l=>l.includes('hud.say('))) for (const m of line.matchAll(/'([A-Z][^']*)'/g)) strs.add(m[1]);
for (const l of ['START','MARKET','YARD GATE']) strs.add('SLATE SAVED: '+l);
const widths=[...strs].map(s=>({s, w:textWidth(s)}));
const tooWide=widths.filter(x=>427/2 - x.w/2 < 104);
check('Item 8: every area toast clears the health bar at 427x240', {tooWide, widest:widths.sort((a,b)=>b.w-a.w)[0]}, tooWide.length===0);
return T.results;
`;
writeFileSync(new URL('./review.json', import.meta.url), JSON.stringify([
  { url: base + '?area=1&test&noextras&nohazards&noentrances', wait: 11000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a1/review-1.json' },
]));

// items 1 and 4: needs a Chrome that lets audio run without a real click
const key = (c) => `window.dispatchEvent(new KeyboardEvent('keydown',{code:'${c}'})); window.dispatchEvent(new KeyboardEvent('keyup',{code:'${c}'}));`;
const audio = String.raw`
const g=window.__kai, R=[], st=()=>({muted:g.audio.muted, ctx:g.audio.ctx?g.audio.ctx.state:null, track:g.music.cur?g.music.cur.key:null, gain:g.music.out?+g.music.out.gain.value.toFixed(3):null, started:!!g.started});
const wait=(ms)=>new Promise(r=>setTimeout(r,ms));
const chk=(step,at,pass)=>R.push({step,pass:!!pass,at});
for (let i=0;i<40&&!g.ready;i++) await wait(250);
${key('KeyM')} await wait(1500);
let s=st(); chk('Item 4: M on the title screen mutes (no title music starts)', s, s.muted && s.track===null && s.ctx!=='running');
${key('KeyW')} await wait(1500);
s=st(); chk('Item 4: a later key on the muted title stays silent', s, s.muted && s.track===null && s.ctx!=='running');
${key('KeyM')} await wait(2500);
s=st(); chk('Item 4: M again turns sound on and the title track plays', s, !s.muted && s.track==='title' && s.ctx==='running');
${key('Space')} await wait(3000);
s=st(); chk('Game starts: backstreets plays', s, s.started && s.track==='backstreets' && s.ctx==='running' && s.gain>0);
${key('KeyM')} await wait(800);
s=st(); chk('Item 1: M in play suspends the audio', s, s.muted && s.ctx==='suspended' && s.gain===0);
${key('KeyW')} await wait(800); ${key('Space')} await wait(800); ${key('KeyJ')} await wait(800);
s=st(); chk('Item 1: W, Space and J while muted keep it silent', s, s.muted && s.ctx==='suspended' && s.gain===0);
${key('KeyM')} await wait(1500);
s=st(); chk('Item 1: M again brings the music back', s, !s.muted && s.ctx==='running' && s.gain>0.2 && s.track==='backstreets');
return R;
`;
writeFileSync(new URL('./audio.json', import.meta.url), JSON.stringify([
  { url: base + '?area=1', wait: 11000 }, { js: audio, save: 'tools/checks/a1/audio-1.json' },
  { url: base + '?test', wait: 9000 },
  { js: `const g=window.__kai; return {muted:g.audio.muted, ctx:g.audio.ctx, track:g.music.cur};`, save: 'tools/checks/a1/audio-2.json' },
]));
console.log('wrote review.json and audio.json');

// screenshots of the reviewer's spots, after the fixes
const shot = (name, js) => [{ js: js, after: 400 }, { out: 'tools/checks/a1/rv-' + name + '.png' }];
const tpJs = (e, n, h, extra = '') => `const g=window.__kai; g.manual=true; T.quiet(); ${extra} T.tp(${e},${n},${h}); g.manualStep(0.8); return 'ok';`;
writeFileSync(new URL('./review-shots.json', import.meta.url), JSON.stringify([
  { url: base + '?area=1&test&noextras&nohazards&noentrances', wait: 11000 }, { js: H, after: 50 },
  ...shot('catwalk-x18', tpJs(15, 11, 3.9)),
  ...shot('floor-x18', tpJs(14, 10.5, 0.2)),
  ...shot('behind-r5', tpJs(-33.5, 53.5, 9.1)),
  ...shot('r5-top', tpJs(-33.5, 51.5, 11.6)),
  ...shot('behind-r7', tpJs(-16, 45.2, 0)),
  ...shot('shed', tpJs(-1.4, 22.5, 0.15)),
  ...shot('m22-window', `const g=window.__kai; g.manual=true; g.area.openGate('ret'); g.manualStep(2.5); T.tp(13.5,18,0.15); g.manualStep(0.3); g.area.g.hud.say('MARKET AND ALLEY GATES OPEN'); g.manualStep(0.2); return 'ok';`),
  ...shot('slide-duct', `const g=window.__kai; g.manual=true; T.tp(24.5,12.5,0.15,Math.PI/2); g.hold('KeyD',true); let t=0,s=false; while(t<4.5){ if(!s&&g.player.b.x>=28.2){g.press('KeyL');s=true;} g.manualStep(1/60); t+=1/60; if(s&&g.player.b.x>32&&g.player.b.x<32.3) break; } g.hold('KeyD',false); return T.pos();`),
]));
console.log('wrote review-shots.json');
