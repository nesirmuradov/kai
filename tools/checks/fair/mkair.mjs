// 18 Dec 2026, the user: "different animation when jump punch and jump kick and jump kick hold. Jump kick stays the same."
import fs from 'node:fs';
const url = 'http://localhost:5310/kai-stunts/index.html?area=lab&test&noextras&allmoves&baked0';
const js = String.raw`
const g=__kai,P=g.player,b=P.b; g.manual=true; const R=[]; const check=(step,at,pass)=>R.push({step,pass:!!pass,at});
for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } g.token=null; g.spawnThug=((f)=>(...a)=>f(...a))(g.spawnThug);
const reset=()=>{ for(const t of g.thugs){ t.alive=false; t.state='gone'; t.c.root.visible=false; } for(const k of ['KeyK','KeyJ','Space','KeyD']) g.hold(k,false); g.token=null; Object.assign(b,{x:-12,y:0,z:3,vx:0,vy:0,vz:0,grounded:true}); P.setState('ground'); P.c.play('loco',{fade:0}); P.yaw=Math.PI/2; P.hp=100; P.invuln=99; g.manualStep(0.3); };
const thug=(d=2.2,hp=20)=>{ const t=g.spawnThug({style:'thugRed',x:b.x+d,y:0,z:b.z,patrol:[0,0.1],axis:'x',group:'fair'}); t.cool=999; t.hp=t.maxHp=hp; t.yaw=-Math.PI/2; return t; };
const go=(key,hold,t,secs=2.2,late=0.25)=>{ const tr=[]; const seen=new Set(), states=new Set(); let maxY=0, over=false, lands=null, downAt=null; g.hold('Space',true); g.press('Space'); g.manualStep(late); g.hold(key,true); g.press(key); let el=0; while(el<secs){ g.manualStep(1/60); el+=1/60; if(el>hold) g.hold(key,false); if(el>0.3) g.hold('Space',false); seen.add(P.c.current); if(Math.round(el*60)%4===0&&el<1.3) tr.push([+b.y.toFixed(2),+b.vy.toFixed(1),P.c.current[0]].join('/')); states.add(P.state); maxY=Math.max(maxY,b.y); if(t&&t.state==='down') downAt=downAt??+el.toFixed(2); if(b.grounded&&lands==null&&el>0.1) lands={t:+el.toFixed(2),st:P.state,x:+b.x.toFixed(2)}; } return {clips:[...seen],states:[...states],dmg:t?+(t.maxHp-t.hp).toFixed(2):null,downAt,st:t&&t.state,lands,end:P.state,tr:tr.join(' ')}; };
check('The new clip is read (the file holds an empty animation beside the real one)', {tracks:g.lib.clips.bicycleKick&&g.lib.clips.bicycleKick.tracks.length, dur:g.lib.clips.bicycleKick&&g.lib.clips.bicycleKick.duration}, g.lib.clips.bicycleKick && g.lib.clips.bicycleKick.tracks.length>15);
reset(); let t=thug(); let r=go('KeyJ',0.05,t); check('Jump, J: the flying punch, 2 damage, he stays up, Kai lands on his feet', r, r.clips.includes('flyPunch') && r.clips.includes('flyPunchLand') && !r.clips.includes('airKick') && r.dmg===2 && r.downAt==null && r.end==='ground');
reset(); t=thug(); r=go('KeyK',0.05,t); check('Jump, tap K: the same jump kick as before (3, knocked down, Kai lands on his back)', r, r.clips.includes('airKick') && r.clips.includes('airKickLand') && !r.clips.includes('bicycleKick') && r.dmg===3 && r.downAt!=null);
reset(); t=thug(); r=go('KeyK',3,t); check('Jump, hold K: the bicycle kick, four kicks (3 in all), the last one knocks him down, Kai lands on his feet', r, r.clips.includes('bicycleKick') && !r.clips.includes('airKickLand') && r.dmg===3 && r.downAt!=null && r.end==='ground');
check('... and K still held on the floor starts nothing', {end:r.end, clips:r.clips}, !r.clips.some(c=>/^leg|spin/.test(c)));
reset(); r=go('KeyK',3,null,2.4); check('Nobody there: he flies on for about a second, then comes down', r, r.lands && r.lands.t>0.8 && r.lands.t<1.9 && r.lands.x<-12+9);
reset(); r=go('KeyK',0.35,null,2.2); check('Let go early: the kicks stop', r, r.clips.includes('bicycleKick') && r.lands && r.lands.t<1.3);
reset(); r=go('KeyJ',0.05,null,2); check('Jump, J with nobody there still works and lands', r, r.clips.includes('flyPunch') && r.end==='ground');
reset(); t=thug(); t.hp=1; r=go('KeyJ',0.05,t); check('A thug with 1 health left is beaten by the flying punch', r, t.hp<=0);
reset(); t=thug(1.2); r=go('KeyJ',0.05,t); check('Up close: the punch still lands and Kai does not end inside him', {...r, gap:+Math.hypot(t.b.x-b.x,t.b.z-b.z).toFixed(2)}, r.dmg===2 && Math.hypot(t.b.x-b.x,t.b.z-b.z)>0.55);
reset(); g.props.spawn('bat',b.x+0.3,0,b.z); g.manualStep(0.2); g.props.tryPick(P); g.manualStep(0.5); t=thug(2.2,30); r=go('KeyJ',0.05,t); check('Holding a bat, the flying punch swings the bat', {...r, prop:!!P.prop}, r.clips.includes('flyPunch') && r.dmg>=2);
// 18 Dec, the user: "Jump + K hold should be intuitive. Right now, it takes a few times": every timing must work
const tryAt=(off,hold)=>{ reset(); g.hold('KeyK',false); const seen=new Set(); let el=-0.3, j=false, k=false; while(el<1.8){ if(!j&&el>=0){ g.hold('Space',true); g.press('Space'); j=true; } if(!k&&el>=off){ g.hold('KeyK',true); g.press('KeyK'); k=true; } if(el>off+hold) g.hold('KeyK',false); if(el>0.35) g.hold('Space',false); g.manualStep(1/60); el+=1/60; seen.add(P.c.current); } return [...seen]; };
const offs=[-0.15,-0.1,-0.05,0,0.03,0.06,0.1,0.15,0.2,0.3,0.4,0.5,0.6], missH=offs.filter(o=>!tryAt(o,0.7).includes('bicycleKick')), missT=offs.filter(o=>o>=0.03).filter(o=>{ const s=tryAt(o,0.08); return !s.includes('airKick')||s.includes('bicycleKick'); });
check('Hold K: the bicycle kick comes whenever K goes down, from 0.15 s before the jump to 0.6 s after', {missed:missH}, missH.length===0);
check('Tap K at any of those moments in the jump: still the jump kick', {missed:missT}, missT.length===0);
{ const s=tryAt(-0.28,1.2); check('K held since well before the jump: it comes near the top', s, s.includes('bicycleKick')); }
return R;`;
fs.writeFileSync(new URL('./air.json', import.meta.url), JSON.stringify([{ url, wait: 9000 }, { js, save: 'tools/checks/fair/r-air.json' }]));
