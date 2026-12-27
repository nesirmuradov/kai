import { readFileSync, writeFileSync } from 'node:fs';
const H = readFileSync(new URL('./helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&baked';
const X = readFileSync(new URL('./mklab.mjs', import.meta.url), 'utf8').match(/const X = String.raw`([\s\S]*?)`;/)[1];
const J = [];
const load = (u = base) => J.push({ url: u, wait: 7000 }, { js: H, after: 50 }, { js: X, after: 50 });
const shot = (js, name, after = 400) => J.push({ js, after }, { out: `tools/checks/s2/${name}.png` });
// crane mid-ride
load();
shot(`const {g,tp,st,off}=T; off(); const cr=g.level.crane; g.dyn.resetPlatform(cr); tp(26.2,11.5,1.0,-Math.PI/2); T.run(['KeyA'],{jumpWhen:(q)=>q.E<25.5,maxT:2,settle:0.3}); st(4.2); g.cam.snap(g.player.b.x,g.player.b.y,g.player.b.z); st(0.4); return T.pos();`, 'crane');
// lift near the top
shot(`const {g,tp,st}=T; const lf=g.level.lift; g.dyn.resetPlatform(lf); tp(16,17.6,1.0,Math.PI); T.run(['KeyW'],{jumpWhen:(q)=>q.N>18.55,maxT:2,settle:0.3}); st(3.6); return T.pos();`, 'lift');
// planks: one fallen, one shaking
shot(`const {g,tp,st}=T; tp(-12,11.3,1.0,Math.PI); g.hold('KeyW',true); st(1.05); g.hold('KeyW',false); st(0.35); return g.level.planksList.map(k=>k.state);`, 'planks');
// water ring-out
load();
shot(`const {g,tp,st}=T; const red=T.th('red'); T.off([red]); T.place(red,-23,33.2,0,Math.PI); tp(-23,32.0,0,Math.PI); red.setState('circle'); red.cool=9; g.press('KeyK'); st(0.62); return [red.state, red.b.y];`, 'ringout-water', 200);
// knockdown clip on the Bruiser
load();
shot(`const {g,tp,st}=T; const br=T.th('bruiser'); T.off([br]); tp(0,0,0,Math.PI); T.place(br,0,1.2,0,0); br.setState('circle'); br.cool=99; g.press('KeyK'); st(1.25); return br.state;`, 'knockdown');
// prop swing
load();
shot(`const {g,tp,st}=T; const red=T.th('red'); T.off([red]); red.hp=red.maxHp=99; tp(2.2,1.4,0,Math.PI); T.place(red,2.2,6,0,0); red.cool=99; g.press('KeyE'); st(0.5); T.place(red,g.player.b.x,-g.player.b.z+1.7,0,0); red.setState('circle'); st(0.05); g.press('KeyJ'); st(0.2); return !!g.player.prop;`, 'prop', 200);
// guard pose
shot(`const {g,st}=T; st(1.5); g.hold('KeyQ',true); st(0.5); return g.player.state;`, 'guard');
// parry
load();
shot(`const {g,tp,st}=T; const red=T.th('red'); T.off([red]); tp(0,0,0,Math.PI); T.place(red,0,1.3,0,0); red.setState('circle'); red.cool=0.3; const s=g.moves.thugPunch.strikes[0]; T.until(()=>red.state==='attack'&&red.c.time>=s.t-0.15,6); g.press('KeyQ'); g.hold('KeyQ',false); T.until(()=>red.struck,1); g.manualStep(0.12); return red.state;`, 'parry', 100);
// Leung close up, then phase 2 shockwave
load(base.replace('area=lab', 'area=lab&boss&bosshp=9'));
shot(`const {g,tp,st}=T; const B=g.thugs.find(t=>t.isLeung); for(const t of g.thugs) if(!t.isLeung){t.alive=false;t.state='gone';t.c.root.visible=false;} g.player.invuln=99; tp(0,54.5,0,Math.PI); T.place(B,0,56.2,0,0); B.setState('circle'); B.cool=99; st(0.6); g.cam.dist=5.2; return B.state;`, 'leung', 400);
shot(`const {g,tp,st}=T; const B=g.thugs.find(t=>t.isLeung); g.cam.dist=8.4; B.takeHit(g.player,{dmg:3}); st(1.6); T.until(()=>B.phase===2,3); T.until(()=>B.state==='circle',3); for(const h of B.helpers){h.cool=99;} tp(-4.5,56,0,Math.PI); T.place(B,1.5,57,0,-Math.PI/2); B.cool=0; T.until(()=>B.state==='leap',4); T.until(()=>!!B.shock && B.shock.t>0.22,2); return [B.phase, B.helpers.length];`, 'leung-wave', 100);
writeFileSync(new URL('./shots.json', import.meta.url), JSON.stringify(J));
