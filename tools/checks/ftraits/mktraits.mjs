// 16 Dec 2026: thug traits (thug.js TRAITS): guard thugs block through a combo, dodge thugs side-step. Writes traits.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,tp,check}=T; g.manual=true; T.quiet(); const P=g.player, b=P.b;
g.thugs.forEach(t=>{ t.alive=false; t.state='gone'; t.c.root.visible=false; });
const spawn=(def)=>{ const t=g.spawnThug({ x:b.x, y:b.y, z:b.z-1.3, patrol:[b.x-0.5,b.x+0.5], axis:'x', group:'test', ...def }); t.setState('circle'); t.yaw=Math.PI*0; t.cool=99; return t; };
const face=(t)=>{ t.yaw=Math.atan2(b.x-t.b.x, b.z-t.b.z); P.yaw=Math.atan2(t.b.x-b.x, t.b.z-b.z); };
const hitWith=(t,o)=>{ P.hitSet=new Set(); face(t); const p={x:t.b.x, y:t.b.y+1.2, z:t.b.z}; return g.strikeAt(p, P, o); };
`;
const jobs = [];
// the mix in each area (counted as each group spawns: spawn them all through the spawner's rule)
for (const a of ['1', '2', '3']) jobs.push({ url: `${base}?area=${a}&test&noextras&traits`, wait: 8000 }, { js: H, after: 50 }, { js: String.raw`const {g,check}=T;
  const defs=(g.level.thugDefs||[]).filter(d=>!d.name&&!d.boss);
  // what the spawner would make of each (a fresh count)
  g.plainSpawned=0; g.redSpawned=0; const made=defs.map(d=>{ const t=g.spawnThug(d); const r=[t.def.style,t.trait]; t.alive=false; t.state='gone'; t.c.root.visible=false; return r; });
  const guard=made.filter(m=>m[1]==='guard').length, dodge=made.filter(m=>m[1]==='dodge').length, plain=made.filter(m=>!m[1]).length;
  check('Area ${a}: the plain thugs are mixed: guards, dodgers and plain ones', {guard,dodge,plain,made}, guard>=3 && dodge>=1 && plain>=2);
  check('Area ${a}: every dodger wears the yellow look (thugQuick)', made.filter(m=>m[1]==='dodge'), made.filter(m=>m[1]==='dodge').every(m=>m[0]==='thugQuick'));
  return T.results;`, save: `tools/checks/ftraits/r-mix-${a}.json` });
jobs.push({ url: `${base}?area=1&test&noextras&traits`, wait: 8000 }, { js: H, after: 50 }, { js: String.raw`${lib}
  // a guard thug: five front punches in a quick combo are all blocked (17 Dec, changed on purpose: punches never break it)
  let t=spawn({style:'thugSuit', trait:'guard'}); g.manualStep(0.1); const hp0=t.hp; const res=[];
  for(let i=0;i<5;i++){ const pre=t.hp; hitWith(t,{punch:true,dmg:1,radius:0.6}); res.push(t.hp<pre?'hit':'blocked'); g.manualStep(0.3); }
  check('Guard: every front punch in a combo is blocked; punches never break his guard', {res, st:t.state}, res.every(r=>r==='blocked') && t.state!=='stagger');
  t.alive=false; t.state='gone'; t.c.root.visible=false;
  t=spawn({style:'thugSuit', trait:'guard'}); g.manualStep(0.1); let pre=t.hp; hitWith(t,{heavy:true,dmg:2,radius:0.6});
  check('Guard: a kick gets through', {hp:t.hp, pre}, t.hp<pre);
  t.alive=false; t.state='gone'; t.c.root.visible=false;
  t=spawn({style:'thugSuit', trait:'guard'}); g.manualStep(0.1); pre=t.hp; P.hitSet=new Set(); t.yaw=Math.atan2(t.b.x-b.x, t.b.z-b.z); g.strikeAt({x:t.b.x,y:t.b.y+1.2,z:t.b.z}, P, {punch:true,dmg:1,radius:0.6});
  check('Guard: a punch from behind gets through', {hp:t.hp, pre}, t.hp<pre);
  t.alive=false; t.state='gone'; t.c.root.visible=false;
  // a dodge thug: over 20 tries, he slips some punches, never a slide, and is winded after two in a row
  let dodged=0, tries=0, slideDodged=0, winded=false;
  for(let i=0;i<20;i++){ t=spawn({style:'thugQuick', trait:'dodge'}); g.manualStep(0.05); const pre=t.hp; hitWith(t,{punch:true,dmg:1,radius:0.6}); tries++; if(t.hp===pre && t.dodgeT>0) dodged++; t.alive=false; t.state='gone'; t.c.root.visible=false; }
  for(let i=0;i<10;i++){ t=spawn({style:'thugQuick', trait:'dodge'}); g.manualStep(0.05); const pre=t.hp; hitWith(t,{trip:true,dmg:1,radius:0.7}); if(t.hp===pre) slideDodged++; t.alive=false; t.state='gone'; t.c.root.visible=false; }
  check('Dodge: he slips about 60% of front punches (between 5 and 18 of 20)', {dodged, tries}, dodged>=5 && dodged<=18);
  check('Dodge: a slide always catches him', {slideDodged}, slideDodged===0);
  t=spawn({style:'thugQuick', trait:'dodge'}); g.manualStep(0.05); t.rng=()=>0;   // (he always tries)
  let n=0; for(let i=0;i<4;i++){ const pre=t.hp; hitWith(t,{punch:true,dmg:1,radius:0.6}); if(t.hp===pre) n++; let k=0; while(t.dodgeT>0&&k<60){ g.manualStep(1/60); k++; } g.manualStep(0.5); if(t.state==='stagger') winded=true; }
  check('Dodge: after two dodges in a row he is out of breath (a flinch) and the next punch lands', {n, winded, dodgeCool:+t.dodgeCool.toFixed(2)}, n===2 && winded);
  t.alive=false; t.state='gone'; t.c.root.visible=false;
  // (17 Dec) a dodge is followed by a counter-jab that hurts Kai if he stays in reach
  t=spawn({style:'thugQuick', trait:'dodge'}); g.manualStep(0.05); t.rng=()=>0; P.hp=100; P.invuln=0; const hp1=P.hp; hitWith(t,{punch:true,dmg:1,radius:0.6}); let k=0; while(k<60){ g.manualStep(1/60); k++; }
  check('Dodge: after a dodge he counter-jabs (Kai in reach loses health)', {hp1, hp:P.hp, jab:t.jabT}, P.hp<hp1);
  g.plainSpawned=9; g.redSpawned=1; const actor=g.spawnThug({style:'thugRed', x:b.x, y:b.y, z:b.z-3, patrol:[b.x,b.x], axis:'x', group:'job'});
  check('Scripted actors (the thief, Wing, Hook) never get a trait: only the map\'s own thugs do', {trait:actor.trait, style:actor.def.style}, !actor.trait && actor.def.style==='thugRed');
  return T.results;`, save: 'tools/checks/ftraits/r-fight.json' });
jobs.push({ url: `${base}?area=1&test&noextras&traits&notraits`, wait: 8000 }, { js: H, after: 50 }, { js: String.raw`const {g,check}=T; const defs=(g.level.thugDefs||[]).filter(d=>!d.name&&!d.boss);
  const made=defs.map(d=>{ const t=g.spawnThug(d); const r=t.trait; t.alive=false; t.state='gone'; t.c.root.visible=false; return r; });
  check('?notraits: no thug gets a trait', made, made.every(m=>!m)); return T.results;`, save: 'tools/checks/ftraits/r-off.json' });
fs.writeFileSync('tools/checks/ftraits/traits.json', JSON.stringify(jobs));
