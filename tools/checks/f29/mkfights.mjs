// Build step 30 checks: every fight in the game, played by a bot with keys only (tools/checks/f29/bot.js).
// The bot walks up to the nearest enemy and punches and kicks (circling round after blocks); it never
// teleports during a fight, never calls takeHit and never changes an enemy. Between fights it's moved to the
// next fight's start (travel is the route checks' job) and its health is topped up (dying is a balance
// question; this set asks whether plain attacks beat every fight). Each fight passes when it's won within its
// time and at least a quarter of Kai's hits land. Everything else is on (no &noextras, &nohazards, &noentrances).
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const BOT = fs.readFileSync(new URL('./bot.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const g=window.__kai; g.manual=true; const A=g.area, L=g.level, P=g.player, b=P.b, R=[];   // (no T.quiet(): it would remove the groups already waiting)
let hurt=0; const keep=()=>{ if(P.hp<60){ hurt+=60-P.hp; P.hp=100; } };
const settle=(s=1.2)=>{ for(let i=0;i<s*30;i++){ keep(); g.manualStep(1/30);} };
const report=(name, r, maxT)=>{ const share=r.hits?r.landed/r.hits:0; R.push({step:'Keys only: '+name+' is beaten in time, and a quarter of the hits land', pass: r.left===0 && r.t<maxT && share>=0.25, at:{t:r.t, left:r.left, hits:r.hits, landed:r.landed, blocked:r.blocked, hurt}}); hurt=0; };
const done=(id, name)=>{ settle(1.2); const o=A.tracker.objectives.find(x=>x.id===id); R.push({step:'The mission moves on after '+name+' (objective '+id+' done)', pass: !!(o && o.done), at:{id, done: o && o.done}}); };
const fresh=()=>{ BOT.log.hits=BOT.log.landed=BOT.log.blocked=0; };
const at=(x,y,z)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0}); P.setState('ground'); P.hp=100; g.cam.snap(x,y,z); };
const group=(id, maxT=75)=>{
  const defs=(L.thugDefs||[]).filter(d=>d.group===id); if(!defs.length) return;
  const cx=defs.reduce((a,d)=>a+d.x,0)/defs.length, cz=defs.reduce((a,d)=>a+d.z,0)/defs.length, cy=Math.min(...defs.map(d=>d.y||0));
  at(cx, cy, cz+2.5); settle(1.5);
  if(!A.groups[id] && A.spawnGroup) A.spawnGroup(id);
  settle(0.5); fresh();
  const r=BOT.fight(maxT, (t)=>t.def.group===id, keep); report(id, r, maxT);
  if (A.tracker.objectives.some(x=>x.id===id)) done(id, 'the '+id+' fight');
};
`;
const jobs = {
  area1: [`${base}?area=1&test`, String.raw`
    group('plaza'); group('market');
    A.startLion(); settle(0.5); fresh(); const lion=A.lion; at(lion.b.x, lion.b.y, lion.b.z+3); settle(0.3); report('the Lion', BOT.fight(150, (t)=>t===lion, keep), 150); done('lion', 'the Lion');
    group('sentries');
    { const o=A.tracker.objectives.find(x=>x.id==='relay'); if(o && !o.done && A.tracker.advanceObjective) A.tracker.advanceObjective('relay'); }   // (the relay is a climb, the route checks' job)
    group('bruiser', 120);
  `],
  area2: [`${base}?area=2&test`, String.raw`
    group('dining'); group('kitchen');
    settle(1); const chef=A.chef; if(chef){ at(chef.b.x, 0.15, -4.2); settle(0.3); fresh(); report('the Head Chef', BOT.fight(150, (t)=>t===chef, keep), 150); done('headchef', 'the Head Chef'); }
    group('bay'); group('hall');
    A.lockSmashed(); settle(1); fresh(); const bs=A.bosses||[]; if(bs.length){ at(bs[0].b.x, bs[0].b.y, bs[0].b.z+3); settle(0.3); report('the Twin Suits and the Iron Vest', BOT.fight(180, (t)=>bs.includes(t), keep), 180); done('boss', 'the Twin Suits and the Iron Vest'); }
  `],
  chase: [`${base}?area=chase&test&play`, String.raw`
    // the car must not stop when Kai stops fleeing: held keys only, the car's own position measured
    // the car's speed (m/s) while the keys are held, up to the moment it hits or bumps him (a hit sets it back)
    const hold=(keys, sec)=>{ for(const k of keys) g.hold(k,true); let t=0, adv=0, seen=0, z=A.sCar, n0=A.log.hits+A.log.bumps; while(t<sec){ g.manualStep(1/30); t+=1/30; if(A.log.hits+A.log.bumps!==n0) break; adv+=A.sCar-z; seen+=1/30; z=A.sCar; } for(const k of keys) g.hold(k,false); return +(seen>0.2?adv/seen:0).toFixed(2); };
    const measure=(keys)=>{ g.player.respawn(); hold(['KeyD'], 1.3); return hold(keys, 0.8); };   // (the car set back to 9 m before each)
    const run=measure(['KeyD']), back=measure(['KeyA']), side=measure(['KeyW']);   // (18 Dec: the new chase starts running east)
    R.push({step:'The chase: running back at the car or sideways, it keeps coming at full speed (4 m/s or more); running away, it keeps his pace (a sprint now: 4.5 to 8 m/s)', pass: back>=4 && side>=4 && run>=4.5 && run<=8, at:{back, side, run}});
  `],
  area3: [`${base}?area=3&test&noending`, String.raw`
    for (const id of ['tenement','balcony','scaffold','hotel','terrace']) group(id);
    if (A.spawnLeung) A.spawnLeung(); if (A.startFight) A.startFight(); settle(1); fresh();
    const boss=A.boss||g.thugs.find(t=>t.isLeung); if(boss){ at(boss.b.x, boss.b.y, boss.b.z+3); settle(0.3); report('Master Leung', BOT.fight(240, (t)=>t.isLeung || t.def.helper, keep), 240); done('leung', 'Master Leung'); }
  `],
};
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(new URL(`./job-${name}.json`, import.meta.url), JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js: BOT, after: 50 }, { js: `${lib}; try { ${body} } catch(e) { R.push({step:'audit error: '+e.message, pass:false}); } return R;`, save: `tools/checks/f29/r-${name}.json` }]));
