// Plan 24 checks (Area 3): the rain starts on the lift and is full at the boss intro, drawn only on the lift
// and the deck; the camera dips on the ride; lightning exactly twice, at the two phase changes; wet clothes;
// slides 15% further on the wet deck; a restart in the fight brings the rain back at full; after the final
// blow the rain is gone in 4 s, full morning in 12 s, lamps off, the sun on the right, nothing hurts Kai, and
// Mei asks for the tin after 60 s; 60 fps on the deck in full rain with Leung and his two helpers.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const url = 'http://localhost:5310/kai-stunts/index.html?area=3&test&noextras&nohazards&noentrances';
const body = String.raw`
const {g,check}=T; g.manual=true; T.quiet(); g.token=null;
const P=g.player, b=P.b, A=g.area, L=A.L, W=g.weather;
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const place=(e,n,h,yaw=Math.PI)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.yaw=yaw; };
// at C5, before the lift: no rain drawn
A.gensDone=()=>true; A.gauntletDone(); place(0,39.4,12,Math.PI); g.manualStep(0.3);
const before={rain:W.rain, shown:W.streakMesh.visible};
// onto the lift and up (it starts when Kai boards)
const C=L.lift; const top=C.collider; place((top.minX+top.maxX)/2, -(top.minZ+top.maxZ)/2, top.maxY, Math.PI); g.manualStep(0.1);
let firstRain=null, maxDip=0, shownOnLift=false, el=0, y0=top.maxY;
until(()=>{ el+=1/60; if(firstRain===null && W.rain>0) firstRain={y:+C.collider.maxY.toFixed(2), rose:+(C.collider.maxY-y0).toFixed(2)}; maxDip=Math.max(maxDip, g.cam.pitchAdd||0); if(W.streakMesh.visible) shownOnLift=true; Object.assign(b,{x:(C.collider.minX+C.collider.maxX)/2, z:-(-(C.collider.minZ+C.collider.maxZ)/2)}); return g.dyn.phaseOf(C)==='holdEnd'; },20);
check('No rain before the lift; the first drops come as the lift starts to rise, and they are drawn on the lift', {before, firstRain, shownOnLift}, before.rain===0 && !before.shown && firstRain && firstRain.rose<0.6 && shownOnLift);
check('The camera dips 8 degrees on the ride up', {maxDip}, maxDip===8);
// step into the court: the boss intro; the rain is full by then
place(0,49.5,16.5,Math.PI); until(()=>A.duel==='fight',3); g.manualStep(0.2);
check('The rain is full by the time Leung\'s name shows', {duel:A.duel, rain:+W.rain.toFixed(3), bar:g.bossBar&&g.bossBar()&&g.bossBar().name}, A.duel==='fight' && W.rain>0.99);
// wet clothes on Kai and Leung
let kc=null, lc=null; P.c.root.traverse(o=>{ if(!kc && o.material&&o.material.uniforms?.uColor&&o.userData.dry) kc=[o.userData.dry.r, o.material.uniforms.uColor.value.r]; }); A.leung.c.root.traverse(o=>{ if(!lc && o.material&&o.material.uniforms?.uColor&&o.userData.dry) lc=[o.userData.dry.r, o.material.uniforms.uColor.value.r]; });
check('Kai and Leung look wet (slightly darker)', {kc, lc}, kc && lc && kc[1]<kc[0] && lc[1]<lc[0]);
// slides go 15% further on the wet deck
const slide=(wet)=>{ W.rain=wet?1:0; W.want=W.rain; place(-8,52,16.5,Math.PI/2); Object.assign(b,{vx:7.4,vz:0}); P.startSlide(); const x0=b.x; until(()=>P.state!=='slide',3); return b.x-x0; };
const A_lg=A.leung, keepUpd=A_lg.update; A_lg.update=()=>{}; const dry=slide(false), wet=slide(true); A_lg.update=keepUpd; W.rain=1; W.want=1;
check('Slides go 15% further on the wet deck (the only rule change)', {dry:+dry.toFixed(2), wet:+wet.toFixed(2), ratio:+(wet/dry).toFixed(3)}, wet/dry>1.1 && wet/dry<1.2);
// lightning: exactly twice, at the two phase changes
const Lg=A.leung; const bolts0=W.bolts; let flashes=0; const flashT=[];
{ const l0=W.lightning.bind(W); W.lightning=()=>{ flashes++; flashT.push([+g.time.toFixed(2), Lg.phase]); return l0(); }; }
const step=(s)=>{ const n=Math.round(s*60); for(let i=0;i<n;i++) g.manualStep(1/60); };
P.invuln=1e9; place(0,52,16.5,Math.PI);
step(1.0); const ph1=Lg.phase;
Lg.hp=Math.floor(Lg.maxHp*0.62); until(()=>Lg.phase===2,3); step(0.3); const ph2=Lg.phase;
// 60 fps in full rain with Leung and his two helpers
g.manual=false; await new Promise(r=>setTimeout(r,2600)); const fps=+g.fps.toFixed(1), helpers=Lg.helpers.filter(h=>h.alive&&h.state!=='gone').length; g.manual=true;
step(1.0); Lg.hp=Math.floor(Lg.maxHp*0.3); until(()=>Lg.phase===3,3); step(0.3); const ph3=Lg.phase; step(1.5);
check('Lightning fires exactly twice, at the two phase changes', {bolts:W.bolts-bolts0, flashes, flashT, phases:[ph1,ph2,ph3]}, W.bolts-bolts0===2 && flashes===2 && flashT[0][1]===2 && flashT[1][1]===3 && ph2===2 && ph3===3);
check('60 fps holds on the deck in full rain with Leung and two helpers (rain streaks and splashes: one mesh each, within 700 vertices)', {fps, helpers, rain:W.rain, verts:W.streakMesh.geometry.attributes.position.count+W.splashMesh.geometry.attributes.position.count}, fps>55 && helpers===2 && W.rain>0.99 && W.streakMesh.geometry.attributes.position.count+W.splashMesh.geometry.attributes.position.count<=700);
// a restart during the fight: the rain back at full (not the drizzle)
W.rain=0.3; P.invuln=0; P.hp=1; P.takeHit(Lg.b.x,Lg.b.z,50,true,null); g.manualStep(0.3);
check('A restart during the fight brings the rain back at full', {rain:W.rain, duel:A.duel}, W.rain===1 && A.duel==='waiting');
// back up and win: the final blow
place(0,49.5,16.5,Math.PI); until(()=>A.duel==='fight',3); P.invuln=1e9; Lg.hp=1; Lg.takeHit(P,{dmg:5, heavy:true}); until(()=>A.duel==='won',2);
const t0=g.time; let rainGone=null, morning=null;
until(()=>{ if(rainGone===null && W.rain===0) rainGone=+(g.time-t0).toFixed(2); if(morning===null && W.sun>=1) morning=+(g.time-t0).toFixed(2); return morning!==null; },14);
check('After the final blow the rain is gone within 4 s and it is full morning at 12 s', {rainGone, morning, sun:W.sun}, rainGone!==null && rainGone<=4.05 && morning!==null && Math.abs(morning-12)<0.1);
// lamps off, the sun on the right, warmer light
const cam=g.cam.cam; const sp=W.sunMesh.position.clone().project(cam);
check('Morning: the neon and lamps are off, the sun is up on the right of the screen, the light warmer', {lampsOff:W.log.lampsOff, of:W.emissive.length, sunX:+sp.x.toFixed(2), sunUp:W.sunMesh.visible, sunWorldX:+W.sunMesh.position.x.toFixed(1)}, W.log.lampsOff===W.emissive.length && W.emissive.length>0 && W.sunMesh.visible && W.sunMesh.position.x>40 && sp.x>0.2);
check('After the final blow nothing can hurt Kai, and the tin waits', {hit:P.takeHit(b.x+1,b.z,30,true,null), reel:!!A.reel, got:A.reel&&A.reel.got}, P.takeHit(b.x+1,b.z,30,true,null)===false && A.reel && !A.reel.got);
// the tin left waiting 60 s: Mei asks for it
const msgs=[]; const r0=A.radio.bind(A); A.radio=(w,t,d)=>{ msgs.push(w+': '+t); return r0(w,t,d); };
until(()=>msgs.some(m=>/THE TIN/.test(m)),50);
check('If the tin waits 60 s, Mei says: KAI? THE TIN.', {msgs, after:+(g.time-t0).toFixed(1)}, msgs.includes('MEI: KAI? THE TIN.') && g.time-t0>=60);
return T.results;`;
fs.writeFileSync('tools/checks/f24/job-weather.json', JSON.stringify([{ url, wait: 8000 }, { js: H, after: 50 }, { js: `localStorage.removeItem('kai.stunts.save.v1'); ${body}`, save: 'tools/checks/f24/r-weather.json' }]));
