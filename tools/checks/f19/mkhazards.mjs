// Plan 19 checks: each hazard in the lab (warning, damage, effect on a thug), the fireworks chain, and
// the placement rules in the three areas. Writes job-*.json.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const lib = String.raw`
const {g,tp,check,pos,quiet}=T; g.manual=true; quiet();
const P=g.player, b=P.b, HZ=g.hazards;
const place=(e,n,h=0,yaw=Math.PI/2)=>{ Object.assign(b,{x:e,y:h,z:-n,vx:0,vy:0,vz:0,grounded:true,h:1.72}); P.setState('ground'); P.yaw=yaw; P.invuln=0; P.hp=100; };
const spawn=(style,e,n,o={})=>{ const t=g.spawnThug({style,x:e,y:0,z:-n,patrol:[e-0.1,e+0.1],axis:'x',group:'test',...o}); t.cool=99; return t; };
const gone=(t)=>{ t.alive=false; t.state='gone'; t.c.root.visible=false; };
const until=(f,max=5)=>{ let t=0; while(t<max && !f()){ g.manualStep(1/60); t+=1/60; } return t; };
const Z=(k)=>HZ.list.find(z=>z.kind===k);
`;
const jobs = {
  timed: String.raw`
    // steam: hiss 0.5 s, then blow: 8 and a push; not again within 0.8 s
    const st=Z('steam'); st.t=4.0; place(st.cx,-st.cz);
    let hissAt=null, blowAt=null, hp0=P.hp, x0=b.x, z0=b.z, t=0;
    while(t<2.5){ g.manualStep(1/60); t+=1/60; if(hissAt===null && st.phase==='hiss') hissAt=t; if(blowAt===null && st.phase==='blow') blowAt=t; if(blowAt!==null && P.hp<hp0) break; }
    check('Steam: it hisses 0.5 s before it blows', {hissAt:+(hissAt||0).toFixed(2), blowAt:+(blowAt||0).toFixed(2)}, hissAt!==null && blowAt!==null && Math.abs((blowAt-hissAt)-0.5)<0.05);
    check('Steam: the blow costs 8', {hp:P.hp}, P.hp===92);
    g.manualStep(0.5); const pushed=Math.hypot(b.x-x0,b.z-z0);
    check('Steam: and pushes him back about 2 m', {pushed:+pushed.toFixed(2)}, pushed>1.2 && pushed<3.5);
    // a thug in the steam is stunned 1 s
    st.t=4.0; place(st.cx-9,-st.cz); const th=spawn('thugRed',st.cx,-st.cz); until(()=>st.phase==='hiss',3); until(()=>st.phase==='blow',3); g.manualStep(0.1);   // Kai out of his range, so he stays on the vent
    check('Steam: a thug in it is stunned', {st:th.state}, th.state==='stagger'); gone(th);
    // the spark puddle: flickers and buzzes 0.5 s before it comes on, then 12
    const sp=Z('spark'); sp.t=1.2+0.5; place(sp.cx,-sp.cz); let warnSeen=false; t=0; hp0=P.hp;
    while(t<3 && P.hp===hp0){ g.manualStep(1/60); t+=1/60; if(!sp.on && sp.live.visible) warnSeen=true; }
    check('Live puddle: it flickers before it comes on, then costs 12 (and holds him in the hit)', {warnSeen, hp:P.hp, st:P.state}, warnSeen && P.hp===88 && P.state==='hit');
    // re-hit guard: standing on it while on, no second hit inside 0.8 s
    const hp1=P.hp; g.manualStep(0.5);
    check('Live puddle: the same hazard cannot hurt him again inside 0.8 s', {hp:P.hp, hp1}, P.hp===hp1);
    // a thug on it when it's on is stunned
    place(sp.cx-9,-sp.cz); const th2=spawn('thugRed',sp.cx,-sp.cz); until(()=>sp.on,4); g.manualStep(0.05);
    check('Live puddle: a thug on it is stunned', {st:th2.state}, th2.state==='stagger' || th2.state==='hit'); gone(th2);
    // no hazard does more than 15 in one hit
    const H=(await import('./src/game/hazards.js')).HAZ;
    check('No hazard hits for more than 15 (fire ticks 5 every half second)', {steam:H.steam.dmg, spark:H.spark.dmg, crate:H.crate.dmg, fw:H.fireworks.dmg}, Math.max(H.steam.dmg,H.spark.dmg,H.crate.dmg,H.fireworks.dmg)<=15);
  `,
  floors: String.raw`
    // ice: speeding up takes four times longer
    const ice=Z('ice'); place(ice.x0+0.3,-ice.cz); g.hold('KeyD',true); g.manualStep(0.33); const vIce=Math.hypot(b.vx,b.vz); g.hold('KeyD',false);
    place(-12,-28); g.hold('KeyD',true); g.manualStep(0.33); const vFloor=Math.hypot(b.vx,b.vz); g.hold('KeyD',false); g.manualStep(0.5);
    check('Ice: speeding up takes about four times longer', {vIce:+vIce.toFixed(2), vFloor:+vFloor.toFixed(2)}, vIce<vFloor*0.4);
    // stopping too: he skids on
    place(ice.x0+0.3,-ice.cz); b.vx=5; g.manualStep(0.3); const vSkid=Math.abs(b.vx);
    check('Ice: stopping takes longer too (he skids)', {vSkid:+vSkid.toFixed(2)}, vSkid>2.5);
    // a running thug slips and falls
    place(-5.6,-26); const th=spawn('thugRed',ice.x1-0.4,-(ice.z0+0.6)); th.setState('approach'); until(()=>th.state==='down'||th.state==='getup',2.5);
    check('Ice: a thug running onto it slips and falls (a free knockdown)', {st:th.state, slips:HZ.log.slips}, HZ.log.slips>=1); gone(th);
    // oil: like ice, and a firework sets it burning 4 s at 10 a second
    const oil=Z('oil'); place(oil.cx,-oil.cz); g.hold('KeyD',true); g.manualStep(0.33); const vOil=Math.hypot(b.vx,b.vz); g.hold('KeyD',false);
    check('Oil: slippery like ice', {vOil:+vOil.toFixed(2)}, vOil<vFloor*0.4);
    place(oil.cx,-oil.cz); P.invuln=0; HZ.ignite(oil); const hp0=P.hp; g.manualStep(1.2);
    check('Oil set alight burns 10 a second (in two ticks of 5)', {lost:hp0-P.hp, burning:oil.burnT>0}, hp0-P.hp===10);
    g.manualStep(3.5); check('Oil: the fire goes out after 4 s', {burnT:+oil.burnT.toFixed(2), fire:oil.fire.visible}, oil.burnT<=0 && !oil.fire.visible);
    // a stove: a thug knocked into it is stunned and hops away
    const sv=Z('stove'); place(sv.cx-1.6,-sv.cz); const t2=spawn('thugRed',sv.cx-0.7,-sv.cz); t2.setState('circle'); t2.takeHit(P,{dmg:1}); t2.b.vx=4; g.manualStep(0.4);
    check('Hot stove: a thug knocked into it is stunned and hops away', {st:t2.state, stuns:HZ.log.stoveStuns}, HZ.log.stoveStuns>=1); gone(t2);
  `,
  fireworks: String.raw`
    // a chain of three goes off in order
    const fw=HZ.list.filter(z=>z.kind==='fireworks').sort((a,c)=>a.cx-c.cx); place(fw[0].cx-1.0,-fw[0].cz);
    g.press('KeyJ'); g.manualStep(0.45);
    check('Fireworks: a hit lights the fuse instead of breaking it', {fuse:+(fw[0].crate.fuse||0).toFixed(2), broken:fw[0].crate.broken}, fw[0].crate.fuse>0 && fw[0].crate.fuse<1.2 && !fw[0].crate.broken);
    P.invuln=1e9; const pops=HZ.log.pops; const t0=g.time; const times=[]; let t=0;
    while(t<6 && times.length<3){ g.manualStep(1/60); t+=1/60; while(times.length<pops.length) times.push(+(g.time-t0).toFixed(2)); }
    const order=pops.map(s=>fw.findIndex(z=>z.crate===s));
    check('Fireworks: a chain of three goes off in order, each after its own 1.2 s fuse', {times, order}, times.length===3 && order.join()==='0,1,2' && times[1]-times[0]>1.1 && times[2]-times[1]>1.1);
    // the pop: 10 and a knockdown within 2.5 m
    P.invuln=0; P.hp=100; const H=(await import('./src/game/hazards.js')).HAZ; place(-3,-28); const s=g.breakables.addRuntime('fireworks',-1.8,0,28,{drop:'none',noCount:true}); s.haz={}; const th=spawn('thugRed',-1.4,-27.2); th.setState('circle');
    HZ.lightFuse(s); g.manualStep(1.3);
    check('Fireworks: the pop costs 10 within 2.5 m and knocks a thug down', {hp:P.hp, thug:th.state}, P.hp===90 && ['down','ko','getup'].includes(th.state)); gone(th);
    // a falling crate: the shadow grows 0.9 s, then 15 in a 1.2 m circle; the crate is a breakable after
    place(-6,-26.5); P.invuln=0; P.hp=100; const n0=g.breakables.list.length; const f=HZ.dropCrate(b.x,0,b.z); let shadowGrew=f.sh.scale.x<0.3; const land=until(()=>!HZ.falling.includes(f),2);
    check('Falling crate: the shadow grows for 0.9 s, then 15', {land:+land.toFixed(2), grew:shadowGrew, hp:P.hp}, Math.abs(land-0.9)<0.05 && shadowGrew && P.hp===85);
    check('Falling crate: it stays as a breakable crate', {added:g.breakables.list.length-n0, kind:g.breakables.list[g.breakables.list.length-1].bkind}, g.breakables.list.length-n0===1);
  `,
  areas: String.raw`
    // the rules in the three areas are checked from the placed lists (this job loads each area)
    return T.results;
  `,
};
const areaJs = (a) => String.raw`
  const tr=(await import('./src/game/trails.js')).TRAILS['${a}'];
  const near=[]; for(const Zz of HZ.list){ for(const cp of g.level.checkpoints){ if(!['fireworks','stove','crates'].includes(Zz.kind) && Math.hypot(cp.x-Zz.cx,cp.z-Zz.cz)<4) near.push([Zz.kind,cp.id]); } }
  check('Area ${a}: hazards are placed, none within 4 m of a checkpoint', {kinds:HZ.list.map(z=>z.kind), near}, HZ.list.length>=3 && near.length===0);
  // timed hazards on the main path leave a gap of at least 1.5 s (steam rests 2.5 s, sparks are off 2 s)
  const H=(await import('./src/game/hazards.js')).HAZ; const onPath=[];
  for(const Zz of HZ.list){ if(!['steam','spark'].includes(Zz.kind)) continue; for(const line of tr) for(let i=0;i<line.length-1;i++){ const [e0,n0,h0]=line[i],[e1,n1,h1]=line[i+1]; for(let u=0;u<=1;u+=0.05){ const x=e0+(e1-e0)*u, z=-(n0+(n1-n0)*u), y=h0+(h1-h0)*u; if(x>Zz.x0-0.4&&x<Zz.x1+0.4&&z>Zz.z0-0.4&&z<Zz.z1+0.4&&Math.abs(y-Zz.y)<0.6){ onPath.push(Zz.kind); u=2; } } } }
  check('Area ${a}: every timed hazard on the main path leaves a 1.5 s gap to cross safely', {onPath, steamRest:H.steam.rest, sparkOff:H.spark.off}, H.steam.rest>=1.5 && H.spark.off>=1.5);
`;
const files = {};
for (const k of ['timed', 'floors', 'fireworks']) files[k] = [{ url: 'http://localhost:5310/kai-stunts/index.html?area=lab&test', wait: 7000 }, { js: H, after: 50 }, { js: `${lib}; ${jobs[k]}; return T.results;`, save: `tools/checks/f19/r-${k}.json` }];
for (const a of ['1', '2', '3']) files['area' + a] = [{ url: `http://localhost:5310/kai-stunts/index.html?area=${a}&test&noextras`, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${areaJs(a)}; return T.results;`, save: `tools/checks/f19/r-area${a}.json` }];
for (const [name, list] of Object.entries(files)) fs.writeFileSync(`tools/checks/f19/job-${name}.json`, JSON.stringify(list));
