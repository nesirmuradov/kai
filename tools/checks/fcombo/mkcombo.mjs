// 18 Dec 2026 (the user): punch and kick in three stages (J, J, J / K, K, K), mixed in any order; punches and the first two
// kicks never knock an enemy down, only the third kick does. Real key presses.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`const {g,tp,check}=T; g.manual=true; T.quiet(); const P=g.player,b=P.b;
const KEY={J:'KeyJ',K:'KeyK'};
const clear=()=>g.thugs.forEach(t=>{ t.alive=false; t.state='gone'; t.c.root.visible=false; });
// one combo on one enemy: press each key when 'when' says (gap: s between presses), and log every move, every state of his
const run=(keys,o={})=>{ clear(); P.hp=100; P.invuln=99; P.prop=null; tp(-12,-3,0,Math.PI/2); g.manualStep(0.7);
  const t=o.none?null:g.spawnThug({style:'thugRed',x:b.x+(o.d||1.1),y:b.y,z:b.z,patrol:[b.x,b.x+1],axis:'x',group:'c',hp:o.hp||40,...(o.def||{})}); if(t){ t.setState('circle'); t.cool=99; t.yaw=-Math.PI/2; }
  g.manualStep(0.05); const moves=[], st=[], ev=[]; let i=0, next=0, T0=0, last=null, held=0, hits=0; const hp0=t&&t.hp;
  while(T0<(o.T||3.2)){ const k=keys[i]; if(k&&T0>=next){ g.press(KEY[k]); i++; next=T0+(Array.isArray(o.gap)?o.gap[i-1]:o.gap??0.3); } const was=t&&t.hp; g.manualStep(1/60); T0+=1/60;
    const m=P.state==='attack'?P.move:null; if(m&&(m!==last||P.t<0.02&&last===m&&moves.at(-1)&&moves.at(-1).t<T0-0.1)) moves.push({m,t:+T0.toFixed(2)}); last=m;
    if(t){ if(st.at(-1)!==t.state) st.push(t.state); if(t.hp<was){ hits++; ev.push([+T0.toFixed(2),P.move,t.state]); } } }
  return {moves:moves.map(x=>x.m), at:moves.map(x=>x.t), st, hits, dmg:t?hp0-t.hp:0, hp:t&&t.hp, ev, end:P.state}; };`;
const body = String.raw`
let r=run('J'); check('One J: stage one only', r, r.moves.join()==='jab1' && r.end==='ground');
r=run('JJ'); check('J, J: stage one, then stage two', r, r.moves.join()==='jab1,jab2');
r=run('JJJ'); check('J, J, J: the three stages, the third a flurry of four; he is hurt 3 in all and never goes down', r, r.moves.join()==='jab1,jab2,jab3' && r.hits>=5 && Math.abs(r.dmg-3)<0.6 && !r.st.includes('down') && !r.st.includes('ko'));
r=run('JJJ',{hp:4}); check('J, J, J on a plain thug with his own 4 health: he is still on his feet', r, !r.st.includes('down') && !r.st.includes('ko') && r.hp>0);
r=run('JJJJJJJJJ',{T:6,gap:0.35}); check('Mashing J (nine): round and round the three punches, and he never goes down', r, r.moves.length>=7 && r.moves.every(m=>/^jab/.test(m)) && !r.st.includes('down'));
r=run('K'); check('One K: stage one only, he stays up', r, r.moves.join()==='leg1' && r.end==='ground' && !r.st.includes('down'));
r=run('KK'); check('K, K: stages one and two, he stays up', r, r.moves.join()==='leg1,leg2' && r.hits===2 && !r.st.includes('down'));
r=run('KKK'); check('K, K, K: the third kick, and only it, knocks him down', r, r.moves.join()==='leg1,leg2,leg3' && r.st.includes('down') && r.ev.slice(0,2).every(e=>e[2]!=='down') && r.ev.at(-1)[1]==='leg3');
r=run('KKK',{hp:4}); check('K, K, K on a plain thug (4 health): the third kick finishes him', r, r.st.includes('ko') && r.ev.at(-1)[1]==='leg3');
r=run('JKJKJK',{T:4.5}); check('Mixed J, K, J, K, J, K: all six stages in one combo, down only at the last', r, r.moves.join()==='jab1,leg1,jab2,leg2,jab3,leg3' && r.st.includes('down') && r.ev.at(-1)[1]==='leg3' && r.ev.slice(0,-1).every(e=>e[2]!=='down'));
r=run('JJKKK',{T:4}); check('Mixed J, J, K, K, K', r, r.moves.join()==='jab1,jab2,leg1,leg2,leg3' && r.st.includes('down'));
r=run('KKJJJ',{T:4}); check('Mixed K, K, J, J, J: no knockdown without the third kick', r, r.moves.join()==='leg1,leg2,jab1,jab2,jab3' && !r.st.includes('down'));
r=run('JJK',{gap:0.08}); check('Quick taps (0.08 s apart) all count: J, J, K', r, r.moves.join()==='jab1,jab2,leg1');
r=run('JJJ',{gap:[0.62,0.62],T:3.5}); check('A slow rhythm (0.62 s between) still goes on with the combo', r, r.moves.join()==='jab1,jab2,jab3');
r=run('JJ',{gap:1.4,T:4}); check('After a real pause the combo starts again at stage one', r, r.moves.join()==='jab1,jab1');
r=run('JJJ',{none:true}); check('With nobody there the three punches still play', r, r.moves.join()==='jab1,jab2,jab3');
r=run('JJJJJ',{def:{style:'thugBruiser'},T:4.5}); check('A bruiser: punches never put him down either', r, !r.st.includes('down'));
r=run('JJJ',{def:{style:'thugSuit',trait:'guard'}}); const g1=r; r=run('K',{def:{style:'thugSuit',trait:'guard'}}); check('A guard thug: punches bounce off, a first-stage kick gets through', {punch:g1.dmg,kick:r.dmg}, g1.dmg===0 && r.dmg===1);
// the circling thug's legs
{ clear(); tp(-12,-3,0,Math.PI/2); g.manualStep(0.3); const t=g.spawnThug({style:'thugRed',x:b.x+3,y:0,z:b.z,patrol:[b.x+3,b.x+4],axis:'x',group:'c'}); check('Circling thugs use the Strafe Left and Right clips', {L:t.gait.strafe&&+t.gait.strafe.L.speed.toFixed(2),R:t.gait.strafe&&+t.gait.strafe.R.speed.toFixed(2)}, !!t.gait.strafe); clear(); }
return T.results;`;
fs.writeFileSync('tools/checks/fcombo/combo.json', JSON.stringify([
  { url: 'http://localhost:5310/kai-stunts/index.html?area=lab&test&noextras', wait: 9000 }, { js: H, after: 50 }, { js: lib + body, save: 'tools/checks/fcombo/r-combo.json' },
  { url: 'http://localhost:5310/kai-stunts/index.html?area=lab&test&noextras&allmoves', wait: 8000 }, { js: H, after: 50 }, { js: lib + String.raw`
    let r=run('JJJK',{T:3.4}); check('With the rising kick learned: J, J, J, K launches him', r, r.moves.at(-1)==='riseKick' && r.st.includes('launched'));
    r=run('JJK'); check('... and J, J, K is now free for mixing (punch, punch, kick)', r, r.moves.join()==='jab1,jab2,leg1' && !r.st.includes('launched'));
    clear(); tp(-12,-3,0,Math.PI/2); g.manualStep(0.6); g.hold('KeyK',true); g.press('KeyK'); let spin=false,turn=0,y0=P.yaw; for(let i=0;i<80;i++){ g.manualStep(1/60); if(P.state==='spin'){ spin=true; turn=Math.max(turn,Math.abs(P.yaw-y0)); } } g.hold('KeyK',false);
    check('Hold K: the Hurricane Kick clip spins him itself (the game adds no second spin)', {spin,turn:+turn.toFixed(2)}, spin && turn<0.1);
    return T.results;`, save: 'tools/checks/fcombo/r-moves.json' },
]));
