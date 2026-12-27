// 18 Dec 2026, the user's keys: slide SHIFT / L, punch J / left click, kick K / right click (both held too), guard Q,
// talk / use / pick up E; R, V and 1 to 4 do nothing. Real key and mouse events, so the listeners are tested as well.
import fs from 'node:fs';
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&noextras&allmoves';
const js = String.raw`
const g=__kai,P=g.player,b=P.b; g.manual=true; const R=[]; const check=(step,at,pass)=>R.push({step,pass:!!pass,at});
const cv=document.querySelector('canvas');
const key=(c,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:c,bubbles:true,cancelable:true}));
const mouse=(n,down)=>(down?cv:window).dispatchEvent(new MouseEvent(down?'mousedown':'mouseup',{button:n,bubbles:true,cancelable:true}));
const put=(c,down)=>c==='LEFT'?mouse(0,down):c==='RIGHT'?mouse(2,down):key(c,down);
const ALL=['KeyQ','KeyE','KeyU','KeyI','KeyF','KeyC','KeyJ','KeyK','KeyL','ShiftLeft','ShiftRight','Space','KeyD','LEFT','RIGHT'];
const clear=()=>{ for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } for(const c of ALL) put(c,false); g.token=null; if(P.prop) g.props.drop(P); Object.assign(b,{x:-12,y:0,z:3,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.c.play('loco',{fade:0}); P.yaw=Math.PI/2; P.hp=100; P.invuln=99; g.manualStep(0.8); };
// what a tap or a hold of one input does: the states and clips seen
const go=(c,hold=0.05,secs=0.5,first)=>{ clear(); if(first) first(); const st=new Set(), cl=[]; put(c,true); let el=0; while(el<secs){ g.manualStep(1/60); el+=1/60; if(el>hold) put(c,false); st.add(P.state); if(cl.at(-1)!==P.c.current) cl.push(P.c.current); } put(c,false); return {st:[...st],cl}; };
const run=()=>{ key('KeyD',true); g.manualStep(0.6); };
for(const c of ['KeyJ','LEFT']){ const r=go(c); check(c+': a tap is one punch', r, r.cl.includes('jab1') && !r.cl.includes('jab2')); const h=go(c,2.4,2.6); check(c+' held: the punches keep coming, one, two, flurry', h, ['jab1','jab2','jab3'].every(m=>h.cl.includes(m))); }
for(const c of ['KeyK','RIGHT']){ const r=go(c); check(c+': a tap is a kick', r, r.cl.includes('leg1')); const h=go(c,1.4,1.6); check(c+' held: the hurricane kick', h, h.st.includes('spin'));
  clear(); key('Space',true); g.manualStep(0.2); put(c,true); let bi=false; for(let i=0;i<60;i++){ g.manualStep(1/60); if(P.c.current==='bicycleKick') bi=true; } put(c,false); key('Space',false); for(let i=0;i<180&&P.state!=='ground';i++) g.manualStep(1/60); check(c+' held in a jump: the bicycle kick', {bi}, bi); }
{ const r=go('LEFT',0.05,0.5,()=>{ key('Space',true); g.manualStep(0.25); }); check('LEFT in a jump: the flying punch', r, r.cl.includes('flyPunch')); }
for(const c of ['ShiftLeft','ShiftRight','KeyL']){ const r=go(c,0.1,0.4,run); check(c+' slides', r, r.st.includes('slide')); }
{ const r=go('KeyQ',0.4,0.4); check('Q guards', r, r.st.includes('guard')); }
for(const c of ['KeyU','KeyE','KeyF','KeyI','KeyC']){ const r=go(c,0.3,0.4,c==='KeyC'?run:null); check(c+' does nothing on its own now', r, !r.st.includes('guard') && !r.st.includes('attack') && !r.st.includes('slide')); }
clear(); const it=g.props.spawn('bat',b.x+0.5,0,b.z); g.manualStep(0.1); put('KeyJ',true); g.manualStep(0.1); put('KeyJ',false); const byJ=!!P.prop; g.manualStep(0.9); const cue=g.hudState().useAt; const errs=[]; const onErr=(e)=>errs.push(String(e.message)); window.addEventListener('error',onErr); await new Promise(r=>setTimeout(r,400)); window.removeEventListener('error',onErr); check('The E is drawn without stopping the screen', {cue,errs:errs.slice(0,2)}, cue && !errs.length); put('KeyE',true); g.manualStep(0.1); put('KeyE',false); const byE=P.prop===it; g.manualStep(0.5); const after=g.hudState().useAt;
check('A bat by his feet: J only punches, the E shows over it, E picks it up, then the E is gone', {byJ,cue,byE,after}, !byJ && cue && byE && !after);
put('KeyE',true); g.manualStep(0.3); put('KeyE',false); check('E again throws it (the move is known here)', {held:!!P.prop, st:it.state}, !P.prop);
clear(); const L0=JSON.stringify(g.pipe.look), x0=b.x; for(const c of ['KeyR','KeyR','KeyV','Digit1','Digit2','Digit3','Digit4']){ key(c,true); key(c,false); } g.manualStep(0.2);
check('R, V and 1 to 4 do nothing', {same:L0===JSON.stringify(g.pipe.look), moved:b.x-x0}, L0===JSON.stringify(g.pipe.look) && Math.abs(b.x-x0)<0.01);
clear(); put('LEFT',true); window.dispatchEvent(new Event('blur')); g.manualStep(0.6); check('Leaving the window lets go of a held button', {held:g.input.punchHeld}, !g.input.punchHeld); put('LEFT',false);
return R;`;
// the words: no page or line still names an old key
const words = String.raw`
const R=[]; const check=(step,at,pass)=>R.push({step,pass:!!pass,at}); const bad=[];
for(const f of ['menus','hud','movelist','save','dojo-runtime','jobs','banter','story','kinds','strings','rooftops-runtime','area-runtime','train-runtime','chase-runtime','props']){ const t=await (await fetch('src/game/'+f+'.js')).text(); for(const l of t.split('\n')){ const c=l.replace(/\/\/.*$/,''); if(/\(Q\)|Q OR I|U OR E|OR F\)|E GUARD|PRESS J|PRESS R|TAP GUARD|R TWICE|1 2 3 4|keys: \['U'|keys: 'U |J BY ONE|\bJ (BUY|WEAR)/.test(c)) bad.push(f+': '+c.trim().slice(0,90)); } }
check('No page or line names an old key', bad, !bad.length); return R;`;
fs.writeFileSync('tools/checks/fkeys/keys.json', JSON.stringify([{ url, wait: 9000 }, { js: 'for(let i=0;i<400&&!(window.__kai&&__kai.ready&&__kai.started);i++) await new Promise(r=>setTimeout(r,50)); return 1' }, { js, save: 'tools/checks/fkeys/r-keys.json' }, { js: words, save: 'tools/checks/fkeys/r-words.json' }]));
