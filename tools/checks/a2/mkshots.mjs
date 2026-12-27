import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync('tools/checks/a2/helpers.js', 'utf8').replace("'installed';", "return 'installed';");
const url = 'http://localhost:5310/kai-stunts/index.html?baked&area=2&test&noextras&nohazards&noentrances';
const pre = `const {g,tp,run,quiet}=T; const A=g.area, L=A.L; g.manual=true; const W=-Math.PI/2,E=Math.PI/2,Nn=Math.PI,S=0;
const done=(id,n)=>A.tracker.advanceObjective(id,n); const koAll=(grp)=>{ for(const t of (A.groups[grp]||[])) if(t.alive) t.takeHit(g.player,{dmg:99,heavy:true}); g.manualStep(3.6); };
const settle=(s)=>{ g.manualStep(s); g.cam.dist=g.cam.zone?.cam.dist||8.4; g.cam.pitch=g.cam.zone?.cam.pitch||39; g.cam.snap(g.player.b.x,g.player.b.y,g.player.b.z); g.manualStep(0.05); };`;
const J = (name, js, wait = 600) => [{ url, wait: 9500 }, { js: H, after: 50 }, { js: pre + js + "; g.manual=true; return 'ok';", after: wait }, { out: `tools/checks/a2/shot-${name}.png` }];
const jobs = [
  ...J('start', "settle(1.2);"),
  ...J('dining', "tp(-6,-5,0.15,Nn); settle(2.5); g.press('KeyJ');"),
  ...J('kitchen', "koAll('dining'); tp(16,-2.5,0.15,Nn); settle(2.0); g.press('KeyK'); g.manualStep(0.25);"),
  ...J('cold', "quiet(); A.openGate('cold',null); g.manualStep(2.5); tp(23,7.0,0.15,Nn); settle(0.2); run(['KeyW'],{slideWhen:(q)=>q.N>8.7, maxT:0.62, stopWhen:()=>false, settle:0});"),
  ...J('bay', "koAll('dining'); tp(19,0,0.15); koAll('kitchen'); g.manualStep(2.5); tp(20,22.5,0.15,Nn); settle(1.5); g.press('KeyJ'); g.manualStep(0.2);"),
  ...J('crane', "quiet(); const C=L.crane; C.clock=5.0; g.manualStep(1/60); tp((C.collider.minX+C.collider.maxX)/2,28,5.6,W); g.player.b.y=5.6; settle(0.4);"),
  ...J('cage', "quiet(); A.wing.c.root.visible=true; A.wing.state='caged'; for(const k of ['freight','service']) A.openGate(k,null); done('dining',2);done('kitchen',2);done('bay',3);done('fuse',1);done('hall',2); A.groups.hall=[]; tp(-19.9,28.4,5.6,W); settle(0.6); g.press('KeyJ'); g.manualStep(0.18);"),
  ...J('cagefree', "quiet(); A.wing.c.root.visible=true; A.wing.state='caged'; for(const k of ['freight','service']) A.openGate(k,null); done('dining',2);done('kitchen',2);done('bay',3);done('fuse',1);done('hall',2); A.groups.hall=[]; tp(-20.45,29,5.6,W); settle(0.4); g.press('KeyJ'); g.manualStep(0.45); g.press('KeyJ'); g.manualStep(3.3);"),
  ...J('boss', "quiet(); for(const k of ['freight','service']) A.openGate(k,null); done('dining',2);done('kitchen',2);done('bay',3);done('fuse',1);done('hall',2); A.groups.hall=[]; A.lockSmashed(); L.lock.broken=true; L.lock.mesh.visible=false; g.manualStep(3); tp(-11,14.5,0.15,Nn); settle(2.2); g.press('KeyJ'); g.manualStep(0.25);"),
  ...J('pier', "quiet(); for(const k of ['freight','service','pier']) A.openGate(k,null); g.manualStep(2.5); tp(-8,38,0.15,E); settle(0.6);"),
  ...J('exit', "quiet(); for(const k of ['pier']) A.openGate(k,null); g.manualStep(2.5); tp(4.5,41.2,0.15,Nn); settle(0.6);"),
  ...J('boat', "quiet(); tp(-22.5,38.2,0.15,Nn); settle(0.6);"),
  ...J('hall', "quiet(); for(const k of ['freight','service']) A.openGate(k,null); g.manualStep(2.5); tp(-12,17,0.15,Nn); settle(0.6);"),
  ...J('shaft', "quiet(); tp(-24.7,12,0.15,Nn); settle(0.6);"),
];
writeFileSync('tools/checks/a2/shots.json', JSON.stringify(jobs));
