// Enemies pillar: the page-side helpers shared by the audit and the checks (damage meter, move counter,
// top-ups, the run() wrapper for the mash, still and answer bots).
export const lib = String.raw`
const g=window.__kai; g.manual=true; const A=g.area, L=g.level, P=g.player, b=P.b, OUT={};
// damage meter: every hurt Kai takes, put down to the enemy and its state at that moment
let D=null; const hurtOrig=P.takeHit.bind(P);
// damage from hazards and thrown things is filed by its source, not put down to the nearest enemy
let CTX=null; const wrapCtx=(o,k,tag)=>{ if(!o||!o[k]) return; const f=o[k].bind(o); o[k]=(...a)=>{ const c0=CTX; CTX=typeof tag==='function'?tag(...a):tag; try{ return f(...a); } finally{ CTX=c0; } }; };
wrapCtx(g.projectiles,'update','thrown'); wrapCtx(g.hazards,'hurtKai',(Z)=>'hazard:'+((Z&&Z.kind)||'blast'));
P.takeHit=(fx,fz,dmg,heavy,src)=>{ const hp0=P.hp, r=hurtOrig(fx,fz,dmg,heavy,src); if(D && P.hp<hp0 && CTX){ D.byMove[CTX]=(D.byMove[CTX]||0)+(hp0-P.hp); D.total+=hp0-P.hp; D.n++; return r; } if(D && P.hp<hp0){ let who=src; if(!who||!who.state){ let bd=1e9; for(const t of g.thugs){ if(!t.alive) continue; const d=Math.hypot(t.b.x-fx,t.b.z-fz); if(d<bd){bd=d;who=t;} } } const k=(who&&(who.name||who.def&&who.def.name)||'?')+':'+(who&&who.state||'?'); D.byMove[k]=(D.byMove[k]||0)+(hp0-P.hp); D.total+=hp0-P.hp; D.n++; if(who&&who.shock&&D.shock.length<8) D.shock.push([P.state, +(b.y-who.shock.y).toFixed(2), +(Math.hypot(b.x-who.shock.x,b.z-who.shock.z)).toFixed(2), +who.shock.t.toFixed(2), b.grounded]); } if(D && r==='parry') D.parries++; if(D && r==='guard') D.guarded++; return r; };
// move counter: every state a watched enemy enters
const moves=(list)=>{ const M={}; for(const t of list){ if(t.__audited) continue; t.__audited=true; const o=t.setState.bind(t); t.setState=(s)=>{ if(t.__M) t.__M[s]=(t.__M[s]||0)+1; return o(s); }; } for(const t of list) t.__M=M; return M; };
const keep=()=>{ if(P.hp<40) P.hp=100; if(P.state==='ko'){ P.hp=100; } };
const settle=(s=1.2)=>{ for(let i=0;i<s*30;i++){ keep(); g.manualStep(1/30);} };
const at=(x,y,z)=>{ Object.assign(b,{x,y,z,vx:0,vy:0,vz:0}); P.setState('ground'); P.hp=100; g.cam.snap(x,y,z); };
const fresh=()=>{ BOT.log.hits=BOT.log.landed=BOT.log.blocked=0; BOT.log.byTarget={}; };
// one run: 'mash' (the bot) or 'still' (do nothing for sec)
const run=(name, mode, list, sec, opts={})=>{
  D={total:0,n:0,byMove:{},parries:0,guarded:0,shock:[]}; const M=moves(list); fresh();
  let t=0;
  if(mode==='answer'){ const r=ANSWER.fight(sec,()=>g.thugs.filter(x=>(list.includes(x)||x.def.helper)&&x.alive),opts,()=>keep()); t=r.t; OUT[name+' '+mode]={t, won:r.left===0, hurt:D.total, hurtN:D.n, parries:D.parries, byMove:D.byMove, shock:D.shock, bossMoves:M, end:{kai:[+b.x.toFixed(1),+b.y.toFixed(1),+b.z.toFixed(1),P.state], boss:list.map(x=>[+x.b.x.toFixed(1),+x.b.z.toFixed(1),x.state,x.hp,x.court])}}; }
  else if(mode==='mash'){ const r=BOT.fight(sec,(x)=>list.includes(x),()=>{ keep(); }); t=r.t; OUT[name+' '+mode]={t, won:r.left===0, kaiHits:r.hits, landed:r.landed, blocked:r.blocked, hurt:D.total, hurtN:D.n, hurtPerMin:+(D.total/Math.max(t,0.1)*60).toFixed(0), byMove:D.byMove, bossMoves:M}; }
  else { while(t<sec){ keep(); g.manualStep(1/30); t+=1/30; } OUT[name+' '+mode]={t:+t.toFixed(1), hurt:D.total, hurtN:D.n, hurtPerMin:+(D.total/sec*60).toFixed(0), byMove:D.byMove, bossMoves:M, bossHp:list.map(x=>x.hp)}; }
  D=null; return OUT[name+' '+mode];
};
`;
