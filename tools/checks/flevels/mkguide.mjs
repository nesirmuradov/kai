// Levels pillar checks, part 2: the guide (the arrow and the gold cone) leads along the route, not through walls.
// Area 1: the relay on the roofs and the way down to the Bruiser. Area 3: the way up to the generators.
// Writes job-guide-*.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; const A=g.area, b=g.player.b;
// a goal is a spot a player can stand on (a floor, or the street, right under it), or the foot of a ledge he climbs
// (a top 0 to 2.5 m above it within 1.2 m), or the edge of a roof he drops from (a floor up to 1.6 m below)
const standable=(p)=>p.y<0.3 || g.level.colliders.some(c=>c.active!==false && c.maxY-p.y>-1.6 && c.maxY-p.y<2.5 && p.x>c.minX-1.2 && p.x<c.maxX+1.2 && p.z>c.minZ-1.2 && p.z<c.maxZ+1.2);
const goalAt=(e,n,h)=>{ tp(e,n,h); A.update(1/60); quiet(); A.update(1/60); const t=A.goal; return t?{x:+t.x.toFixed(1),y:+t.y.toFixed(1),z:+t.z.toFixed(1)}:null; };
// walk the trail points in order: at each, the goal must be a standable spot at most 6.5 m above him and 26 m away
const walk=(pts, end)=>{ const bad=[]; let lastGoal=null;
  for(const [e,n,h] of pts){ const t=goalAt(e,n,h); lastGoal=t; if(!t){ bad.push({at:[e,n,h],t}); continue; }
    const up=t.y-h, d=Math.hypot(t.x-e,t.z+n); if(up>6.5 || d>26 || !standable(t)) bad.push({at:[e,n,h],t,up:+up.toFixed(1),d:+d.toFixed(1)}); }
  return {bad, lastGoal}; };
`;
const jobs = {
  a1: [`${base}?area=1&test&noextras&nohazards&noentrances`, String.raw`
    quiet(); const tr=A.tracker; for(const [id,n] of [['plaza',2],['market',3],['lion',1],['sentries',3]]) tr.advanceObjective(id,n);
    check('Area 1 set up: the objective is the relay', {cur:A.current().id}, A.current().id==='relay');
    const before=goalAt(24,30,0);
    check('Relay, from the yard: the goal is the next spot along the route, not the relay 10 m up', before, before && before.y<1 && Math.hypot(before.x-24,before.z+30)<16);
    const pts=[[24,28.6,0],[12,29.5,0],[0,30,0],[-9,31.5,0],[-14,36,6.4],[-21.5,36,6.4],[-24,37.2,6.4],[-30,37.2,6.4],[-29,46,9.1],[-29,48,9.1],[-20,48,9.1],[-16,49,11.3],[-16,47.6,11.3],[-15,43,10.4]];
    const w=walk(pts);
    check('Relay: at every point of the roof route the goal is a floor at most 6.5 m up and 26 m on (no straight line through walls)', {bad:w.bad.slice(0,4)}, w.bad.length===0);
    check('Relay: at the end of the route the goal is the relay itself', w.lastGoal, w.lastGoal && Math.abs(w.lastGoal.x+16)<0.3 && Math.abs(w.lastGoal.y-10.4)<0.3);
    // smash it: the objective moves on to the Bruiser while Kai stands on the roof
    A.relaySmashed(); quiet(); const onRoof=goalAt(-15,43,10.4);
    check('Bruiser, Kai still on the roof: the goal is the top of the ladder that just dropped (not empty)', onRoof, onRoof && Math.abs(onRoof.x+12.7)<0.3 && Math.abs(onRoof.y-10.4)<0.3);
    const down=goalAt(-11,40,0);
    check('Bruiser, Kai down in the yard: the goal is the Bruiser (or his spot)', down, down && down.y<2 && Math.hypot(down.x-1,down.z+40)<8);
  `],
  a3: [`${base}?area=3&test&noextras&nohazards&noentrances`, String.raw`
    quiet(); for(const k in (A.groups||{})) for(const t of A.groups[k]) { t.alive=false; }
    const start=goalAt(4.5,-3,0);
    check('Area 3 start: the goal is the tenement route, not a generator 8 m up', start, start && start.y<4 && Math.hypot(start.x-4.5,start.z+3)<14);
    const pts=[[4.5,-3,0],[4.5,-0.5,0],[4.5,3.5,3],[4.5,10,3],[10,10,3],[16.5,12,3],[16.5,15,4.2],[16.5,22,4.2],[16.5,25,6.8],[15,28,6.8],[14,30.5,6.8]];
    const w=walk(pts);
    check('Generators: at every point of the route up the goal is a floor at most 6.5 m up and 26 m on', {bad:w.bad.slice(0,4)}, w.bad.length===0);
    check('Generators: near the first one the goal is the generator itself', w.lastGoal, w.lastGoal && Math.abs(w.lastGoal.x-14)<0.4 && Math.abs(w.lastGoal.z+31)<0.4);
  `],
};
for (const [name, [url, body]] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/flevels/job-guide-${name}.json`, JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js: `${lib}; try { ${body} } catch(e) { T.results.push({step:'guide error: '+e.message, pass:false}); } return T.results;`, save: `tools/checks/flevels/r-guide-${name}.json` }]));
