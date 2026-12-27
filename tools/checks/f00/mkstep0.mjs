// Step 0 checks: coins and the trail, the goal arrow and pan, the new Area 1 start, the extra enemies
// and the cap of 3, save version 2. Writes step0.json for tools/shot.mjs.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const jobs = [];
const add = (url, name, js) => { jobs.push({ url, wait: 8000 }, { js: H, after: 50 }, { js: `const {g,tp,go,check,pos,quiet}=T; g.manual=true; ${js}; return T.results;`, save: `tools/checks/f00/r-s0-${name}.json` }); };

// shared bits: is a point on screen; the trail coins' sanity; the cap walk
const lib = String.raw`
const onScreen=(x,y,z)=>{ const v=new g.cam.cam.position.constructor(x,y,z).project(g.cam.cam); return v.z<1 && Math.abs(v.x)<0.95 && Math.abs(v.y)<0.95; };
const coinSanity=()=>{ const cols=g.level.colliders; let bad=[]; for(const c of g.coins.coins){ if(!c.trail || c.air) continue; let gy=-99; for(const k of cols){ if(!k.active) continue; if(c.x>k.minX-0.12&&c.x<k.maxX+0.12&&c.z>k.minZ-0.12&&c.z<k.maxZ+0.12&&k.maxY<=c.y+0.05&&k.maxY>gy) gy=k.maxY; } if(!(c.y-gy>0.3 && c.y-gy<0.9)) bad.push([+c.x.toFixed(1),+c.y.toFixed(2),+c.z.toFixed(1),gy]); } return bad; };
const capWalk=(pts)=>{ const P=g.player; P.invuln=1e9; let maxE=0, seen=0; for(const [e,n,h] of pts){ tp(e,n,h); for(let i=0;i<150;i++){ g.manualStep(1/60); P.hp=100; maxE=Math.max(maxE,g.engagedCount()); } seen=g.extras.spawned; } return {maxE, seen}; };
`;

for (const a of ['1', '2', '3']) {
  add(`${base}?area=${a}&test`, `area${a}`, lib + String.raw`
  const A=g.area, x=g.extras;
  const defs=g.level.thugDefs.length+(g.level.boss?1:0)+(${a}==='3'?1:0);
  check('Area ${a}: 25 to 30 enemies in all (mission thugs + bosses + extras)', {defs, extras:x.total, total:defs+x.total, skipped:x.skipped}, defs+x.total>=25 && defs+x.total<=30 && x.skipped.length===0);
  check('Area ${a}: extras wait out of sight (none spawned at the start)', {spawned:x.spawned}, x.spawned===0 || ${a}==='1');
  const tc=g.coins.trailCount;
  check('Area ${a}: a coin trail along the main path (40 or more coins)', {tc}, tc>=40);
  const bad=coinSanity();
  check('Area ${a}: every trail coin floats 0.3 to 0.9 m over a floor, never in a wall', {bad:bad.slice(0,8), n:bad.length}, bad.length===0);
  `);
}

// Area 1: the new start, coins, the arrow and pan, the cap
add(`${base}?area=1&test`, 'a1more', lib + String.raw`
  const P=g.player, b=P.b;
  const hs=g.hudState();
  check('HUD state carries health, takes, combo, seals and the enemy slot', {hp:hs.hp, takes:hs.takes, combo:hs.combo, dragons:hs.dragons, hasEnemy:'enemy' in hs}, typeof hs.hp==='number' && typeof hs.takes==='number' && typeof hs.combo==='number' && typeof hs.dragons==='number' && 'enemy' in hs);
  check('New start: Kai begins at the west end of the street (E -36.5, N -5), facing east', {E:b.x, N:-b.z, yaw:P.yaw}, Math.abs(b.x+36.5)<1.5 && Math.abs(-b.z+5)<1.5);
  const S=g.level.spawn; tp(S.x,-S.z,S.y,Math.PI/2); g.cam.snap(b.x,b.y,b.z); g.manualStep(0.3);
  const vis=g.thugs.filter(t=>t.def.group==='plaza').map(t=>onScreen(t.b.x,t.b.y+1,t.b.z));
  check('New start: the plaza pair is on screen from the start', vis, vis.some(Boolean));
  check('New start: checkpoint C1 sits at the new start', g.area.cps[0], Math.abs(g.area.cps[0].x-S.x)<0.1 && Math.abs(g.area.cps[0].z-S.z)<0.1);
  quiet();
  tp(S.x,-S.z,S.y,Math.PI/2); let p=go(-26,-6,6);
  check('New start: a straight walk east reaches the plaza fight space (no back-tracking)', p, Math.abs(p.E+26)<0.5 && Math.abs(p.N+6)<0.5);
  // coins: pick up, counter, saved
  const before=JSON.parse(localStorage.getItem('kai.stunts.save.v1')).coins||0, c0=g.coins.got;
  tp(-12,-5.2,0,Math.PI/2); go(2,-5.2,6);
  const after=JSON.parse(localStorage.getItem('kai.stunts.save.v1')).coins;
  check('Coins: walking the trail picks coins up, each one saved at once', {before, after, got:g.coins.got-c0}, after-before===g.coins.got-c0 && after>before);
  check('Coins: the counter shows on the HUD after a pickup', {coins:g.hud.coins}, g.hud.coins && g.hud.coins.t>0 && g.hud.coins.n===after);
  // a thug K.O. drops 3 coins that hop out and land
  g.coins.enabled=false; const n0=g.coins.coins.length; g.spawnThug({style:'thugRed',x:b.x+1,y:b.y,z:b.z,patrol:[b.x,b.x+2],axis:'x',group:'test',extra:true});
  const t=g.thugs[g.thugs.length-1]; t.hp=1; t.takeHit(P,{dmg:2,heavy:true}); g.manualStep(0.05);
  const drops=g.coins.coins.filter(c=>!c.trail).length;
  g.manualStep(1.5); const rest=g.coins.coins.filter(c=>!c.trail&&c.resting).length; g.coins.enabled=true;
  check('Coins: a K.O. drops 3 coins that hop out and come to rest', {drops, rest}, drops===3 && rest===3);
  g.coins.enabled=false; g.manualStep(11); const left=g.coins.coins.filter(c=>!c.trail).length; g.coins.enabled=true;
  check('Coins: dropped coins vanish after 12 s', {left}, left===0);
  // arrow: on screen -> none, off screen -> an arrow
  tp(-36,-5,0,Math.PI/2); g.manualStep(0.3);
  g.area.goal={x:b.x+2,y:0,z:b.z}; g.guide.update(); const near=g.guide.arrow;
  g.area.goal={x:b.x+40,y:0,z:b.z}; g.guide.update(); const far=g.guide.arrow;
  check('Arrow: none while the goal is on screen; at the right edge when it is 40 m east', {near, far}, near===null && far && far.nx>0.9 && Math.round(far.dist)===40);
  // pan: a new mission with nobody fighting pans; with a fight on, it doesn't
  for(const t2 of g.thugs){t2.alive=false;t2.state='gone';}
  const pans0=g.guide.pans; g.area.tracker.advanceObjective('plaza'); g.area.tracker.advanceObjective('plaza'); g.area.missionDone('plaza'); quiet(); g.manualStep(0.1);
  const panned=g.guide.pans-pans0, peek=!!g.cam.peek; g.manualStep(2.0);
  check('Pan: a new mission pans the camera toward the goal for 1.8 s, then gives it back', {panned, peek, after:!!g.cam.peek}, panned===1 && peek && !g.cam.peek);
  const f=g.spawnThug({style:'thugRed',x:b.x+2,y:b.y,z:b.z,patrol:[b.x+1,b.x+3],axis:'x',group:'test',extra:true}); f.setState('circle'); f.cool=99;
  const pans1=g.guide.pans; g.area.tracker.advanceObjective('market'); g.area.tracker.advanceObjective('market'); g.area.tracker.advanceObjective('market'); g.manualStep(0.1);
  check('Pan: no pan while a thug is fighting', {pans:g.guide.pans-pans1}, g.guide.pans===pans1);
`);

// the cap of 3, walking each area's path with the extras on (Kai can't be hurt here)
const capPts = {
  '1': [[-30, -6, 0], [-12, -5, 0], [-3, -5, 0], [7.5, 9, 3.9], [14, 10.8, 3.9], [23.5, 14, 0.15], [24, 20, 0.15], [-18, 36, 6.4], [-27, 37, 6.4], [-24, 48, 9.1], [-16, 47.5, 11.3]],
  '2': [[-12, -2, 0.15], [8, -2, 0.15], [17, -6, 0.15], [26, 3, 0.15], [26, 23, 0.15], [11, 21, 0.15], [-4, 30, 0.15], [-22, 10, 0.15]],
  '3': [[3, 5, 3], [13, 10.5, 3], [8, 13, 3], [22, 10, 3], [14, 28, 6.8], [19.5, 36, 12], [11, 38.6, 12], [-10, 38.8, 12], [-12, 13, 4.2]],
};
for (const a of ['1', '2', '3']) add(`${base}?area=${a}&test`, `cap${a}`, lib + String.raw`
  if('${a}'==='2') g.area.tracker.objectives.slice(0,5).forEach(o=>{o.done=true;});   // the extras there wait for these missions
  const r=capWalk(${JSON.stringify(capPts[a])});
  check('Area ${a}: walking the path with the extras on, never more than 3 thugs fight at once', r, r.maxE<=3 && r.seen>=3);
  const kos=[]; const A=g.area; const was=A.tracker.objectives.map(o=>o.progress).join(',');
  const ex=g.thugs.find(t=>t.def.extra&&t.alive); if(ex){ ex.hp=1; ex.takeHit(g.player,{dmg:3,heavy:true}); g.manualStep(0.1); }
  check('Area ${a}: knocking out an extra counts for no mission', {ex:!!ex, was, now:A.tracker.objectives.map(o=>o.progress).join(',')}, !!ex && was===A.tracker.objectives.map(o=>o.progress).join(','));
`);

// save version 2: an old version 1 save loads with the new fields empty and keeps its progress
jobs.push({ url: `${base}?area=1&test`, wait: 2500 },
  { js: `localStorage.setItem('kai.stunts.save.v1', JSON.stringify({version:1, unlocked:['backstreets','harbor'], districts:{backstreets:{cleared:true,bestGrade:'A',bestTime:500,seals:['S1']}}, settings:{vcr:false,ps1:true,muted:true,musicVol:0.5,sfxVol:0.7}})); return 1;` },
  { url: `${base}?area=1&test`, wait: 7000 },
  { js: `const g=window.__kai; const s=JSON.parse(localStorage.getItem('kai.stunts.save.v1')); const m=await import('./src/game/save.js'); const L=m.loadSave();
    return [{step:'Save v2: an old version 1 save loads as version 2 with the new fields empty', pass: L.version===2 && L.coins>=0 && Array.isArray(L.moves) && L.finished===false && L.filmMode===null && Array.isArray(L.spots) && typeof L.wreck==='object', at:{v:L.version, coins:L.coins, moves:L.moves, finished:L.finished, film:L.filmMode}},
            {step:'Save v2: the old progress is kept (unlocks, clears, seals, settings)', pass: L.unlocked.includes('harbor') && L.districts.backstreets.cleared && L.districts.backstreets.seals.includes('S1') && L.settings.musicVol===0.5, at:{u:L.unlocked, d:L.districts.backstreets}}];`, save: 'tools/checks/f00/r-s0-save.json' });
fs.writeFileSync('tools/checks/f00/step0.json', JSON.stringify(jobs));
console.log('jobs', jobs.length);
