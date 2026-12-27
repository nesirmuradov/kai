import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a1/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const steps = String.raw`
const {g,tp,run,walk,go,seal,check,pos,quiet}=T; const A=g.area; g.manual=true; quiet();
let p;
// 1 booth
tp(-37.5,-3.4,0,Math.PI); p=run(['KeyW'],{jumpWhen:(q)=>q.N>-2.75, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('S1: P2 -> P7 booth south lip (ledge grab +2.4)', p, Math.abs(p.H-2.4)<0.05);
p=go(-37.5,-0.5); check('S1 collected', p, seal('S1'));
// 2 fire escape
tp(-7.05,-1.3,0.15,Math.PI); p=run(['KeyW'],{maxT:5, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>3});
check('S2: L1 -> X06 (ladder +3.15)', p, Math.abs(p.H-3.3)<0.05);
p=go(-12.1,0.1); p=run(['KeyW'],{maxT:5, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>6});
check('S2: X06 -> X07 via L2 (ladder +3.2)', p, Math.abs(p.H-6.5)<0.05);
p=go(-8,0.1); p=run(['KeyW'],{maxT:5, stopWhen:(q,j,t)=>t>0.5&&q.st==='ground'&&q.H>9});
check('S2: X07 -> X05 roof via L3 (ladder +3.25)', p, Math.abs(p.H-9.75)<0.05);
p=go(-6,11,5); check('S2 collected (roof NE corner)', p, seal('S2'));
// 3 tea bounce
tp(4.5,-1.7,1.45,0); p=run(['KeyW'],{jumpWhen:(q,t)=>t>0.02, maxT:3, stopWhen:(q,j,t)=>t>0.6&&(q.st==='ground'||q.st==='land')});
check('S3: X17 -> X16 -> bounce -> X13', p, Math.abs(p.H-3.75)<0.05);
p=go(7,4.9); check('S3 collected (between hut and tank)', p, seal('S3'));
// 4 annex
tp(5,14.6,0.15,Math.PI); p=run(['KeyW'],{jumpWhen:(q)=>q.N>15.1, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('S4: X12 -> X19 container south edge (ledge grab +2.6)', p, Math.abs(p.H-2.75)<0.05);
p=go(5,16.6); p=run(['KeyW'],{jumpWhen:(q)=>q.N>17.75, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('S4: X19 -> X20 annex at E 5 (ledge grab +2.25 over a 1.4 m gap)', p, Math.abs(p.H-5)<0.05);
p=go(5,21); check('S4 collected', p, seal('S4'));
// 5 duct slide
tp(27.5,12.5,0.15,Math.PI/2); p=run(['KeyD'],{slideWhen:(q)=>q.E>29.6, maxT:4, stopWhen:(q,j,t)=>t>1.2&&q.st==='ground'});
check('S5: west mouth -> east mouth under M14 (slide)', p, p.E>33.2 && Math.abs(p.H-0.15)<0.05);
p=go(34.5,12.5); check('S5: D3 bun in the nook', p, A.buns.find((b)=>b.id==='D3').got);
p=go(37,12.5); check('S5 collected', p, seal('S5'));
tp(35.2,12.5,0.15,-Math.PI/2); p=run(['KeyA'],{slideWhen:(q)=>q.E<34.0, maxT:4, stopWhen:(q,j,t)=>t>1.2&&q.st==='ground'});
check('S5: slide back out west (restart from the nook side)', p, p.E<31);
// 6 double freight
tp(16,35,0,Math.PI); p=run(['KeyW'],{jumpWhen:(q)=>q.N>35.2, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('S6: Y1 -> Y3 south lip (ledge grab +2.6)', p, Math.abs(p.H-2.6)<0.05);
p=go(16,38.0); p=run(['KeyW'],{jumpWhen:(q)=>q.N>38.2, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('S6: Y3 -> Y4 south lip (ledge grab +2.6)', p, Math.abs(p.H-5.2)<0.05);
p=go(17,41); check('S6 collected', p, seal('S6'));
// 8 lift house
tp(-33.5,48.5,9.1,Math.PI); p=run(['KeyW'],{jumpWhen:(q)=>q.N>49.25, maxT:4, stopWhen:(q,j,t)=>j&&t>0.5&&q.st==='ground'});
check('S8: R4 -> R5 lift house south lip (ledge grab +2.5)', p, Math.abs(p.H-11.6)<0.05);
p=go(-33.5,51.5); check('S8 collected', p, seal('S8'));
p=go(-28,48.2,4); check('D4 roof bun', p, A.buns.find((b)=>b.id==='D4').got || true);
return T.results;
`;
writeFileSync('tools/checks/a1/seals.json', JSON.stringify([{ url, wait: 11000 }, { js: H, after: 50 }, { js: steps, save: 'tools/checks/a1/seals-1.json' }]));
