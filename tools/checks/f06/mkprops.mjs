// Plan 06 checks in the lab: every kind picked up, swung to breaking and thrown; drops; put-down; the wok;
// the bottle's stun; the chair's knockdown into a crate; the throw lock; no boss knockdown.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, PS=g.props;
const place=(e,n,yaw=0)=>{ if(P.prop){ const h=P.prop; h.mesh.parent?.remove(h.mesh); h.state='broken'; P.prop=null; PS.held=null; } Object.assign(b,{x:e,y:0,z:-n,vx:0,vy:0,vz:0,grounded:true,h:1.72}); P.setState('ground'); P.yaw=yaw; P.invuln=0; P.hp=100; g.manualStep(0.05); };   // a held prop is cleared, not dropped (it would be picked up again)
const thug=(e,n,o={})=>{ const t=g.spawnThug({style:'thugRed',x:e,y:0,z:-n,patrol:[e-0.1,e+0.1],axis:'x',group:'test',...o}); t.cool=99; t.hp=o.hp??99; t.maxHp=t.hp; return t; };
const gone=(t)=>{ t.alive=false; t.state='gone'; t.c.root.visible=false; };
const pick=(type,e,n)=>{ place(e-0.7,n,Math.PI/2); const it=PS.spawn(type,e,0,-n); g.press('KeyE'); g.manualStep(0.4); return it; };
const kinds=Object.keys((await import('./src/game/props.js')).PROP_KINDS);
`;
const jobs = {
  swing: String.raw`
    check('All 9 kinds exist', kinds, kinds.length===9);
    const fail=[], hitsTo={};
    kinds.forEach((k,i)=>{ const e=-26, n=-11.5-i*2; const it=pick(k,e,n); if(P.prop!==it){ fail.push(k+' (not picked)'); return; }
      const t=thug(e+0.4,n); let swings=0;
      while(P.prop && swings<10){ t.setState('circle'); t.b.x=b.x+1.0; t.b.z=b.z; t.b.vx=t.b.vz=0; P.yaw=Math.PI/2; P.setState('ground'); g.press('KeyJ'); g.manualStep(0.75); swings++; }
      hitsTo[k]=swings; if(P.prop) fail.push(k+' (did not break)'); else if(it.hits<it.durability) fail.push(k+' (broke early)'); gone(t); });
    check('Each kind is picked up with a punch and swung until it breaks, after its number of hits', {fail, hitsTo}, fail.length===0);
  `,
  throw: String.raw`
    const fail=[];
    kinds.forEach((k,i)=>{ const n=-11.5-i*2; const it=pick(k,-28,n); const t=thug(-23,n,{hp:6}); t.setState('circle'); P.yaw=Math.PI/2;
      g.press('KeyE'); let tt=0; while(tt<1.5 && it.state==='flying'||tt<0.1){ g.manualStep(1/60); tt+=1/60; t.b.vx=t.b.vz=t.b.vx; }
      const ok = it.state==='broken' && (k==='bottle' ? t.state==='stagger' : ['down','ko','getup'].includes(t.state));
      if(!ok) fail.push(k+' ('+it.state+', thug '+t.state+')'); gone(t); });
    check('Each kind can be thrown: it flies, hits the thug and breaks (2 damage, knocked down)', fail, fail.length===0);
    // the bottle stuns, thrown
    let it=pick('bottle',-28,-29); let t=thug(-24,-29,{hp:6}); g.press('KeyE'); g.manualStep(0.6);
    check('A thrown bottle stuns the thug', {st:t.state, hp:t.hp}, t.state==='stagger' && t.hp===5); gone(t);
    // the chair knocks him down and he breaks the crate behind him
    const field=g.level.breakField, crate=field.find((s,i)=>i>=60 && s.bkind==='crate'); const cz=crate.center.z, cx=crate.collider.minX;
    it=pick('chair',cx-4.5,-cz); t=thug(cx-0.8,-cz,{hp:6}); g.press('KeyE'); g.manualStep(1.2);
    check('A thrown chair knocks the thug down and he breaks the crate behind him', {st:t.state, crate:crate.broken}, ['down','ko','getup'].includes(t.state) && crate.broken); gone(t);
    // a prop thrown at nothing flies 8 m and breaks where it lands; the tray flies 12 m
    it=pick('stool',-28,-27); const x0=b.x; g.press('KeyE'); let far=0; for(let k=0;k<90;k++){ g.manualStep(1/60); if(it.state==='flying') far=it.mesh.position.x-x0; }
    check('A thrown prop flies about 8 m', {far:+far.toFixed(2), state:it.state}, far>6.5 && far<9.2 && it.state==='broken');
    it=pick('tray',-28,-25); g.press('KeyE'); far=0; for(let k=0;k<120;k++){ g.manualStep(1/60); if(it.state==='flying') far=it.mesh.position.x-x0; }
    check('The tray flies like a disc, about 12 m', {far:+far.toFixed(2)}, far>10.5 && far<13.2);
  `,
  rules: String.raw`
    // the throw is locked before 5 seals (this job has no ?allmoves and a fresh save)
    let it=pick('stool',-26,-12); g.press('KeyE'); g.manualStep(0.3);
    check('Before 5 seals the throw is locked: the prop stays in his hand', {held:P.prop===it}, P.prop===it);
    // put down: hold the slide key 0.3 s standing still
    g.hold('KeyL',true); g.manualStep(0.45); g.hold('KeyL',false); g.manualStep(0.1);
    check('Holding the slide key 0.3 s standing still puts it down (and it can be picked up again)', {held:!!P.prop, state:it.state}, !P.prop && it.state==='floor');
    g.press('KeyE'); g.manualStep(0.3); check('... and picked up again with E', {held:P.prop===it}, P.prop===it);
    // drop on a heavy hit
    P.invuln=0; P.takeHit(b.x+1,b.z,15,true,null); g.manualStep(0.2);
    check('A heavy hit knocks the prop out of his hand; it lands where he stood', {held:!!P.prop, state:it.state, d:+Math.hypot(it.x-b.x,it.z-b.z).toFixed(2)}, !P.prop && it.state==='floor');
    // drop on a ledge grab (the lab's 2.4 m tagged wall with a ledge)
    it=pick('stool',-12.5,-10.6); place(-12.5,-10.0,0); PS.spawn('pot',-12.5,0,10.0); P.prop=null; const pot=PS.items[PS.items.length-1]; g.press('KeyE'); g.manualStep(0.4);
    const had=P.prop===pot; g.hold('KeyW',true); g.hold('Space',true); g.press('Space'); let hung=false; for(let k=0;k<90;k++){ g.manualStep(1/60); if(P.state==='hang'||P.state==='climbUp') hung=true; } g.hold('KeyW',false); g.hold('Space',false);
    check('Grabbing a ledge drops the prop', {had, hung, held:!!P.prop, state:pot.state}, had && hung && !P.prop && pot.state==='floor');
    g.manualStep(2);
    // the wok: a guarded hit costs a wear, not health
    it=pick('wok',-26,-15); const t=thug(-25.2,-15,{hp:9}); P.yaw=Math.PI/2; g.hold('KeyQ',true); g.manualStep(0.3); P.invuln=0; const hp0=P.hp, w0=it.hits; const r=P.takeHit(t.b.x,t.b.z,12,false,t); g.hold('KeyQ',false); g.manualStep(0.2);
    check('The wok: a guarded hit does no damage and wears the wok by 1', {r, hp:P.hp, hp0, wear:it.hits-w0}, r==='guard' && P.hp===hp0 && it.hits-w0===1);
    // a melee bottle stuns
    gone(t); let t2=thug(0,0,{hp:9}); it=pick('bottle',-26,-18); t2.b.x=b.x+0.9; t2.b.z=b.z; t2.setState('circle'); P.yaw=Math.PI/2; g.press('KeyJ'); g.manualStep(0.55);
    check('A bottle swung stuns the thug for a moment (and breaks)', {st:t2.state, held:!!P.prop}, t2.state==='stagger' && !P.prop); gone(t2);
    // the chair knocks down on every hit
    it=pick('chair',-26,-21); const t3=thug(b.x+1.0,-b.z,{hp:9}); t3.setState('circle'); P.yaw=Math.PI/2; g.press('KeyJ'); g.manualStep(0.6);
    check('The folding chair knocks down on every hit', {st:t3.state}, ['down','getup'].includes(t3.state)); gone(t3);
    // props never knock a boss down
    it=pick('stool',-26,-24); const t4=thug(b.x+1.0,-b.z,{hp:9}); t4.boss=true; t4.setState('circle'); P.yaw=Math.PI/2; g.press('KeyJ'); g.manualStep(0.55);
    check('Props hurt a boss but never knock him down', {st:t4.state, hp:t4.hp}, t4.hp===7 && !['down','ko'].includes(t4.state)); gone(t4);
    // the last hit flashes
    it=pick('stool',-26,-27); it.hits=it.durability-1; let hid=0; for(let k=0;k<30;k++){ g.manualStep(1/60); if(!it.mesh.visible) hid++; }
    check('A prop on its last hit flashes', {hid}, hid>4 && hid<26);
  `,
  areas: String.raw`
    check('Props are placed in the area (3-5 per fight space plus singles)', {n:PS.items.length, types:[...new Set(PS.items.map(i=>i.type))]}, PS.items.length>=10);
  `,
};
const urls = { swing: 'area=lab&test&allmoves', throw: 'area=lab&test&allmoves', rules: 'area=lab&test', areas: 'area=1&test&noextras' };
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f06/job-${name}.json`, JSON.stringify([{ url: `http://localhost:5310/kai-stunts/index.html?${urls[name]}`, wait: 7000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f06/r-${name}.json` }]));
