import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a1/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const steps = String.raw`
const {g,tp,run,check,pos,quiet}=T; g.manual=true; quiet(); const out=[];
// before M2: try to hop from the annex roof (H 5) onto the shut return gate M21 (H 6) and into the yard
for (const [e,n,keys,jw] of [[11.2,21.5,['KeyW','KeyD'],(q)=>q.N>22.4], [11.6,20.5,['KeyW'],(q)=>q.N>22.5], [10.5,22.6,['KeyD'],(q)=>q.E>11.6], [11.0,22.0,['KeyW','KeyD'],(q)=>q.E>11.5]]) {
  tp(e,n,5,0); let mx=0; const p=run(keys,{jumpWhen:jw, maxT:3, stopWhen:(q,j,t)=>{mx=Math.max(mx,q.H); return j&&t>1.2&&(q.st==='ground'||q.st==='land');}});
  out.push({start:[e,n], end:p, mx:+mx.toFixed(2)});
}
const leaked = out.some(o=>o.end.N>23.3 || o.end.H>5.5);
check('No early yard: annex roof -> shut return gate M21 is blocked', out, !leaked);
return T.results;
`;
writeFileSync('tools/checks/a1/leak.json', JSON.stringify([{ url, wait: 11000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a1/leak-1.json' }]));
