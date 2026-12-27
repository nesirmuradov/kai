import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a3/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=3&test&noextras&nohazards&noentrances';
const js = String.raw`
const {g,tp,pos}=T; const A=g.area; g.manual=true; A.updateEncounters=()=>{}; A.spawnLeung=()=>{};
const out=[];
for (const jw of [-25.6,-25.9,-26.3]) {
tp(-25,22,7,-Math.PI/2); g.hold('KeyA',true); let j=false, log=[];
for(let i=0;i<120;i++){ const q=pos(); if(!j && q.E<jw){ g.hold('Space',true); g.press('Space'); j=true; } g.manualStep(1/60); const r=pos(); if(j) log.push([r.E,r.H,r.st,+g.player.b.vx.toFixed(1)].join(' ')); }
g.hold('KeyA',false); g.hold('Space',false);
out.push({jw, log:log.filter((x,i)=>i%3===0).slice(0,30)});
}
return out;`;
writeFileSync('tools/checks/a3/dbg.json', JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js, save: 'tools/checks/a3/dbg-1.json' }]));
