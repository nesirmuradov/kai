// Plan 09 checks in the lab: each new kind's attack, its warning time and its answer.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b;
const place=(e,n,h=0,yaw=0)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true,h:1.72}); P.setState('ground'); P.yaw=yaw; P.invuln=0; P.hp=100; if(P.grabbedBy) P.release(); };
const spawn=(style,e,n,h=0,o={})=>{ const t=g.spawnThug({style,x:e,y:h,z:-n,patrol:[e-0.1,e+0.1],axis:'x',group:'test',...o}); t.cool=99; return t; };
const gone=(t)=>{ t.alive=false; t.state='gone'; t.c.root.visible=false; };
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const pops=[]; const hp0=g.hud.popup.bind(g.hud); g.hud.popup=(x,...a)=>{ pops.push(x); return hp0(x,...a); };
`;
const jobs = {
  thrower: String.raw`
    const PR=g.projectiles; place(27.5,-24.6); const t=spawn('thugThrower',27.5,-28.8,3);
    check('Thrower: 2 health, on his 3 m perch', {hp:t.hp, y:t.b.y}, t.hp===2 && Math.abs(t.b.y-3)<0.05);
    // he notices Kai below and throws; the shadow shows the spot 0.6 s before it lands; 10 damage
    let bot=null; until(()=>{ bot=PR.list[0]; return !!bot; },4);
    let shadowAt=null; while(PR.list.includes(bot)){ if(shadowAt===null && bot.shadow.visible) shadowAt=bot.flight-bot.t; g.manualStep(1/60); b.vx=b.vz=0; }
    check('Thrower: he throws from his perch at Kai below', {thrown:PR.log.thrown}, PR.log.thrown>=1);
    check('Thrower: the shadow marks the landing spot 0.6 s before it lands', {shadowAt:+(shadowAt||0).toFixed(2)}, shadowAt!==null && Math.abs(shadowAt-0.6)<0.04);
    check('Thrower: standing in the circle costs 10', {hp:P.hp}, P.hp===90);
    // the next one: a perfect parry as it lands sends it back and knocks him out
    place(27.5,-24.6); bot=null; until(()=>{ bot=PR.list.find(x=>!x.back); return !!bot; },4); until(()=>bot.flight-bot.t<0.09,3); g.press('KeyQ'); g.hold('KeyQ',false);
    until(()=>t.state==='ko'||!t.alive,2);
    check('Thrower: a perfect parry sends the bottle back and knocks him out', {parried:PR.log.parried, st:t.state, hp:P.hp}, PR.log.parried===1 && (t.state==='ko'||!t.alive) && P.hp===100);
    // up close on his own level he panics and backs away, and doesn't throw
    // (build/features: Kai now keeps stepping up to him; standing still, the thrower backed out past 2 m and threw
    // once his random first-throw timer ran out, so the check failed about one time in three)
    const t2=spawn('thugThrower',27.5,-28.8,3); place(26.4,-28.4,3,Math.PI/2); g.manualStep(0.2); const n0=PR.log.thrown, x0=t2.b.x;
    for(let i=0;i<15;i++){ const dx=t2.b.x-b.x, dz=t2.b.z-b.z, l=Math.hypot(dx,dz)||1; if(l>1.5){ b.x=t2.b.x-dx/l*1.4; b.z=t2.b.z-dz/l*1.4; } g.manualStep(0.1); }
    check('Thrower: up close on his level he panics, backs away and stops throwing', {st:t2.state, moved:+Math.abs(t2.b.x-x0).toFixed(2), thrown:PR.log.thrown-n0}, PR.log.thrown===n0 && (t2.state==='panic' || Math.abs(t2.b.x-x0)>0.3));
    gone(t2);
  `,
  batter: String.raw`
    // he winds up 0.6 s, then charges: 15 if Kai stands there
    place(-22,-8.5,0,Math.PI); let t=spawn('thugBatter',-22,-12.6); t.setState('circle'); t.cool=0; t.inRange=1;
    const w=until(()=>t.state==='windup',3); const w2=until(()=>t.state==='charge',2);
    check('Batter: winds up for 0.6 s before charging', {wind:+w2.toFixed(2)}, Math.abs(w2-0.6)<0.06);
    until(()=>t.state!=='charge',2);
    check('Batter: his charge hits a standing Kai for 15', {hp:P.hp}, P.hp===85);
    gone(t);
    // slide under it: no damage
    place(-22,-8.5,0,Math.PI); t=spawn('thugBatter',-22,-12.6); t.setState('circle'); t.cool=0; t.inRange=1;
    until(()=>t.state==='windup',3); g.manualStep(0.3); g.hold('KeyS',true); until(()=>t.state==='charge',2); g.press('KeyL'); until(()=>t.state!=='charge',2); g.hold('KeyS',false);
    check('Batter: sliding through his charge costs nothing', {hp:P.hp}, P.hp===100);
    gone(t);
    // step aside: he runs on into the wall behind and is stunned 1.5 s
    place(-22,-8.5,0,Math.PI); t=spawn('thugBatter',-22,-11.8); t.setState('circle'); t.cool=0; t.inRange=1;
    until(()=>t.state==='charge',3); b.x+=1.6; const st=until(()=>t.state==='stunned',2); const len=until(()=>t.state!=='stunned',3);
    check('Batter: dodged, he charges into the wall and is stunned for 1.5 s', {stunnedAfter:+st.toFixed(2), len:+len.toFixed(2), bonk:pops.includes('BONK!')}, pops.includes('BONK!') && Math.abs(len-1.5)<0.1 && P.hp===100);
    // knocked out, he drops his bat as a prop
    const n0=g.props.items.length; t.hp=1; t.takeHit(P,{heavy:true,dmg:2}); g.manualStep(0.1);
    const bat=g.props.items.slice(n0).find(i=>i.type==='bat');
    check('Batter: knocked out, he drops his bat (a prop)', {bat:!!bat}, !!bat);
  `,
  grabber: String.raw`
    place(-22,-14,0,0); let t=spawn('thugGrabber',-22,-15.2); t.setState('circle'); t.cool=0; t.inRange=1;
    check('Grabber: 7 health, big', {hp:t.hp, scale:t.scale}, t.hp===7 && t.scale>1.15);
    const r=until(()=>t.state==='reach',3), r2=until(()=>t.state!=='reach',2);
    check('Grabber: reaches for 0.5 s, then the bear hug', {reach:+r2.toFixed(2), kai:P.state}, Math.abs(r2-0.5)<0.06 && P.state==='grabbed');
    for(let i=0;i<3;i++){ g.press('KeyQ'); g.manualStep(0.12); }
    check('Grabber: three taps of guard break free; he is stunned', {kai:P.state, st:t.state, hp:P.hp}, P.state!=='grabbed' && t.state==='stunned' && P.hp===100);
    // the next grab (3 s later), held 2 s: the squeeze for 10
    g.manualStep(1.2); place(-22,-14,0,0); t.setState('circle'); t.lastGrab=-9; t.cool=0; t.inRange=1; until(()=>P.state==='grabbed',3); const held=until(()=>P.state!=='grabbed',3);
    check('Grabber: held for 2 s, the squeeze costs 10', {held:+held.toFixed(2), hp:P.hp}, Math.abs(held-2.0)<0.15 && P.hp===90);
    // he flinches from kicks (no knockdown)
    g.manualStep(0.6); t.setState('circle'); t.cool=99; t.takeHit(P,{heavy:true,dmg:2}); 
    check('Grabber: a kick makes him flinch, never knocks him down', {st:t.state}, t.state==='hit');
  `,
  acrobat: String.raw`
    place(-22,-18,0,0); let t=spawn('thugAcrobat',-22,-20.2); t.setState('circle'); t.cool=0; t.inRange=1;
    check('Acrobat: 3 health, fast', {hp:t.hp, walk:t.walkSpeed}, t.hp===3 && t.walkSpeed>2.5);
    until(()=>t.state==='kickwind',3); const w=until(()=>t.state==='kickjump',2); until(()=>t.state!=='kickjump',2);
    check('Acrobat: his jumping kick warns for 0.45 s and hits for 12', {wind:+w.toFixed(2), hp:P.hp}, Math.abs(w-0.45)<0.06 && P.hp===88);
    // parry the kick: he staggers
    g.manualStep(1.5); place(-22,-18,0,0); t.setState('circle'); t.cool=0; t.inRange=1; until(()=>t.state==='kickjump',4); until(()=>t.t>0.2,1); g.press('KeyQ'); g.hold('KeyQ',false); until(()=>t.state!=='kickjump',1);
    check('Acrobat: his kick can be parried (he staggers)', {st:t.state, hp:P.hp}, t.state==='stagger' && P.hp===100);
    // two hits in a row: he flips back out of reach
    g.manualStep(1.5); t.setState('circle'); t.cool=99; t.hp=3; t.recent=0; t.takeHit(P,{dmg:1,punch:true}); g.manualStep(0.2); t.setState('circle'); t.takeHit(P,{dmg:1,punch:true});
    check('Acrobat: after two hits in a row he flips back', {st:t.state}, t.state==='flipback');
    until(()=>t.state==='landed',2); check('Acrobat: open for a moment as he lands', {st:t.state, vul:t.vulnerable}, t.state==='landed' && t.vulnerable);
    // a slide: he hops over it
    g.manualStep(0.6); t.setState('circle'); const hpA=t.hp; const r=t.takeHit(P,{trip:true,dmg:1});
    check('Acrobat: he hops over a slide', {r, st:t.state, hp:t.hp, hpA}, r===false && t.state==='hop' && t.hp===hpA);
  `,
  chef: String.raw`
    // the chef faces Kai (north, yaw pi); behind him is south (+z)
    const chef=()=>{ const c=spawn('thugChef',-22,-23.1); c.yaw=Math.PI; c.setState('circle'); return c; };
    place(-22,-22,0,0); let t=chef();
    check('Wok chef: 5 health', {hp:t.hp}, t.hp===5);
    let r=t.takeHit(P,{dmg:1,punch:true});
    check('Wok chef: a punch from the front is blocked (CLANG!)', {r, hp:t.hp}, r==='blocked' && t.hp===5);
    r=t.takeHit({b:{x:t.b.x,z:t.b.z+1}},{dmg:1,punch:true});
    check('Wok chef: a hit from behind lands', {r, hp:t.hp}, r===true && t.hp===4);
    gone(t); t=chef(); r=t.takeHit(P,{dmg:3,heavy:true,wallKick:true});
    check('Wok chef: the wall-run kick gets through the wok', {r, hp:t.hp}, r===true && t.hp===2);
    gone(t); t=chef(); t.cool=0; t.inRange=1; place(-22,-22,0,0); until(()=>t.state==='swingwind',3); const w=until(()=>t.state==='open',2);
    check('Wok chef: his swing warns for 0.55 s and hits for 14', {wind:+w.toFixed(2), hp:P.hp}, Math.abs(w-0.55)<0.06 && P.hp===86);
    r=t.takeHit(P,{dmg:1,punch:true});
    check('Wok chef: open after the swing, a front hit lands', {r}, r===true);
    gone(t); t=chef(); t.cool=0; t.inRange=1; place(-22,-22,0,0); until(()=>t.state==='swingwind',3); until(()=>t.t>0.42,1); g.press('KeyQ'); g.hold('KeyQ',false); until(()=>t.state!=='swingwind',1);
    check('Wok chef: his swing can be parried', {st:t.state, hp:P.hp}, t.state==='stagger' && P.hp===100);
  `,
};
for (const [name, body] of Object.entries(jobs)) fs.writeFileSync(`tools/checks/f09/job-${name}.json`, JSON.stringify([{ url: 'http://localhost:5310/kai-stunts/index.html?area=lab&test', wait: 7000 }, { js: H, after: 50 }, { js: `${lib}; ${body}; return T.results;`, save: `tools/checks/f09/r-${name}.json` }]));
