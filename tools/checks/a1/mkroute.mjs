// builds route.json: the main route of answer.md section 5, step by step
import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync(new URL('./helpers.js', import.meta.url), 'utf8');
const url = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const steps = String.raw`
const {g,tp,run,walk,go,check,pos,quiet}=T; g.manual=true; quiet();
// walks: A -> road, road -> plaza fight -> (4,-3), road -> X02 beside the fruit stall
let p=T.pos();
// build/features step 0: the area now starts at the west end (E -36.5, N -5); this row starts from the old start A
tp(-0.9,-1.3,0.15); p=go(-1,-3.2,3); check('A -> road at E -1 (walk -0.15)', p, Math.abs(p.H)<0.05 && p.N<-2.3);
p=go(-26,-6,8); check('Road -> M1 plaza fight space at (-26,-6)', p, Math.abs(p.E+26)<0.4 && Math.abs(p.H)<0.05);
p=go(-20,-5.2,4); p=go(4,-5.2,8); p=go(4,-3,2); check('M1 -> back east to (4,-3)', p, Math.abs(p.E-4)<0.4 && Math.abs(p.H)<0.05);
p=go(2.4,-2.6,2); p=go(2.0,-1.7,2); check('Road -> X02 pavement beside the fruit stall (step +0.15)', p, Math.abs(p.H-0.15)<0.05);
// 1 fruit stall from the west: hop onto the step crate, then onto the stall
tp(0.2,-1.7,0.15, Math.PI/2);
p=run(['KeyD'],{jumpWhen:(q)=>q.E>1.0, maxT:2, release:(q)=>q.H>0.8&&q.E>2.3});
check('X02 -> X17 from west: replaced by two hops. X02 -> step crate (jump +0.7)', p, Math.abs(p.H-0.85)<0.05);
p=run(['KeyD'],{jumpWhen:(q,t)=>t>0.05, maxT:2, release:(q)=>q.E>3.6});
check('step crate -> X17 fruit stall (jump +0.6)', p, Math.abs(p.H-1.45)<0.05);
// 2 stall -> awning (jump north at E 4.5) -> bounce -> tea-shop roof
tp(4.5,-1.7,1.45, 0);
p=run(['KeyW'],{jumpWhen:(q,t)=>t>0.02, maxT:3, stopWhen:(q,j,t)=>t>0.6&&(q.st==='ground'||q.st==='land')});
check('X17 -> X16 awning (+0.85) -> bounce -> X13 roof (+1.45)', p, Math.abs(p.H-3.75)<0.05);
// 3 roof -> M2 catwalk (walk north between hut and AC)
tp(6.4,3.0,3.75);
p=walk(['KeyW'],1.4);
check('X13 -> M2 catwalk (walk +0.15)', p, Math.abs(p.H-3.9)<0.05 && p.N>7);
// 4 M2 -> M3 east at N 11
tp(7.5,11,3.9);
p=walk(['KeyD'],2.1);
check('M2 -> M3 catwalk east', p, Math.abs(p.H-3.9)<0.05 && p.E>16);
// 5 M3 -> M4 deck (drop)
tp(18.2,10.8,3.9, Math.PI/2);
p=walk(['KeyD'],0.45);
check('M3 -> M4 unloading deck (drop -1.85)', p, Math.abs(p.H-2.05)<0.05);
// 6 M4 -> market floor
p=walk(['KeyD'],0.5);
check('M4 -> M1 market floor (drop -1.9)', p, Math.abs(p.H-0.15)<0.05 && p.E>21);
// (23,11) -> C2
tp(23,11,0.15,Math.PI); p=go(24,20,4); check('(23,11) -> C2 market checkpoint spot (walk)', p, Math.abs(p.N-20)<0.4 && Math.abs(p.H-0.15)<0.05);
return T.results;
`;
const jobs = [
  { url, wait: 11000 },
  { js: H.replace("'installed';", "return 'installed';"), after: 100 },
  { js: steps, save: 'tools/checks/a1/route-1.json' },
];
writeFileSync(new URL('./route.json', import.meta.url), JSON.stringify(jobs));
