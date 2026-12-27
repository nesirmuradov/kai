// 15 Dec 2026: the see-through round Kai (src/ps1/material.js) and the edge fences (src/world/edges.js). Writes see.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const body = (area) => String.raw`
const {g,tp,check}=T; g.manual=true; T.quiet();
const P=g.player, b=P.b;
const world=[]; g.level.group.traverse(o=>{ if(o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.uSee) world.push(o.material.uniforms.uSee.value); });
const kai=P.c.root; let kaiSee=[]; kai.traverse(o=>{ if(o.isMesh&&o.material&&o.material.uniforms&&o.material.uniforms.uSee) kaiSee.push(o.material.uniforms.uSee.value); });
check('Area ${area}: every world surface takes part in the see-through', {n:world.length, off:world.filter(v=>v!==1).length}, world.length>10 && world.every(v=>v===1));
check('Area ${area}: Kai himself never does', {n:kaiSee.length, on:kaiSee.filter(v=>v!==0).length}, kaiSee.every(v=>v===0));
await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
const u=g.level.group.children.find(m=>m.material&&m.material.uniforms&&m.material.uniforms.uSeeOn).material.uniforms;
// (16 Dec) things made outside the map builder join in too (the sweep in main.js, about once a second); characters never
g.seeSweepT=0; await new Promise(r=>setTimeout(r,1300));
let sc=null; P.c.root.traverseAncestors(o=>{ if(o.isScene) sc=o; });
const outside=[], chars=[]; sc.traverse(o=>{ if(!o.isMesh||!o.material||!o.material.uniforms||!o.material.uniforms.uSee) return; let ch=false; for(let q=o;q;q=q.parent) if(q.userData&&q.userData.character) ch=true; if(ch) chars.push(o.material.uniforms.uSee.value); else if(o.material.uniforms.uFogOn.value===1 && !g.level.group.getObjectById(o.id)) outside.push(o.material.uniforms.uSee.value); });
check('Area ${area}: toys, signs, props and other things outside the map builder fade too (16 Dec)', {n:outside.length, off:outside.filter(v=>v!==1).length}, outside.length>5 && outside.every(v=>v===1));
check('Area ${area}: no character ever fades (Kai, thugs, friends)', {n:chars.length, on:chars.filter(v=>v!==0).length}, chars.length>=3 && chars.every(v=>v===0));
check('Area ${area}: the see-through follows Kai (on, at his chest)', {on:u.uSeeOn.value, kai:[+u.uSeeKai.value.x.toFixed(2),+u.uSeeKai.value.y.toFixed(2)], b:[+b.x.toFixed(2),+(b.y+1).toFixed(2)]}, u.uSeeOn.value===1 && Math.abs(u.uSeeKai.value.x-b.x)<0.01 && Math.abs(u.uSeeKai.value.y-b.y-1)<0.01);
`;
const jobs = [];
for (const a of ['1', '2', '3']) jobs.push({ url: `${base}?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${body(a)}; return T.results;`, save: `tools/checks/fsee/r-see-${a}.json` });
// ?nosee: off
jobs.push({ url: `${base}?area=1&test&noextras&nosee`, wait: 8000 }, { js: H, after: 50 }, { js: String.raw`const {g,check}=T; await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
  const u=g.level.group.children.find(m=>m.material&&m.material.uniforms&&m.material.uniforms.uSeeOn).material.uniforms;
  check('?nosee switches the see-through off', {on:u.uSeeOn.value}, u.uSeeOn.value===0); return T.results;`, save: 'tools/checks/fsee/r-see-off.json' });
// the south edges: a fence in front of each invisible stop, and the stop still stops him
jobs.push({ url: `${base}?area=1&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: String.raw`const {g,tp,check}=T; g.manual=true; T.quiet(); const P=g.player,b=P.b;
  tp(4,-10.3,0.15,Math.PI); g.hold('KeyS',true); g.hold('Space',true); g.press('Space'); g.manualStep(1.2); g.hold('KeyS',false); g.hold('Space',false); g.manualStep(0.8);
  check('Area 1: the south edge still stops him (jumping south at the fence)', {N:+(-b.z).toFixed(2), H:+b.y.toFixed(2)}, -b.z>-11.25);
  return T.results;`, save: 'tools/checks/fsee/r-see-edge1.json' });
jobs.push({ url: `${base}?area=2&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: String.raw`const {g,tp,check}=T; g.manual=true; T.quiet(); const P=g.player,b=P.b;
  tp(0,-19.8,0.05,Math.PI); g.hold('KeyS',true); g.hold('Space',true); g.press('Space'); g.manualStep(1.2); g.hold('KeyS',false); g.hold('Space',false); g.manualStep(0.8);
  check('Area 2: the south edge still stops him (jumping south at the new fence)', {N:+(-b.z).toFixed(2)}, -b.z>-21.05);
  return T.results;`, save: 'tools/checks/fsee/r-see-edge2.json' });
fs.writeFileSync('tools/checks/fsee/see.json', JSON.stringify(jobs));
