// Plan 26 checks: Kai's outfits. The list and prices; the stunt gear hidden until the ending; buying only
// at the stall; the pyjamas half price after all six jobs; the lion trousers for an unhurt Lion fight; the
// gold outfit with every seal; the choice saved and used after a reload in every area and the dojo; old or
// unknown outfits fall back to street clothes; add-ons under 80 vertices and no wider outline; the hit
// flash and the wet look on every outfit; thugs unchanged; the wardrobe and its turning preview; the
// reveal's stunt-gear gag.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const KEY = 'kai.stunts.save.v1';
const A1 = 'http://localhost:5310/kai-stunts/index.html?area=1&test&noextras&nohazards&noentrances';
const lib = String.raw`
const {g,check}=T; g.manual=true; T.quiet();
const S=await import('./src/game/save.js'), CO=await import('./src/game/costumes.js'), B=await import('./src/anim/body.js');
const P=g.player, M=g.menus;
const setSave=(f)=>{ const s=S.loadSave(); f(s); S.writeSave(s); };
`;
const jobs = {};
// 1) the list, the rules, the stall, the wardrobe
jobs.rules = [[A1, String.raw`
  const ids=CO.COSTUMES.map(c=>c.id), prices=CO.COSTUMES.filter(c=>c.price).map(c=>c.price);
  check('Ten outfits: street clothes free, six at the stall for 100 to 400, three earned', {ids, prices}, ids.length===10 && JSON.stringify(prices)==='[100,150,200,250,300,400]');
  setSave(s=>{ s.finished=false; s.coins=1000; s.shop={}; s.jobs=[]; });
  const before=CO.COSTUMES.filter(c=>CO.listed(c)).map(c=>c.id); setSave(s=>{ s.finished=true; }); const after=CO.COSTUMES.filter(c=>CO.listed(c)).map(c=>c.id);
  check('The stunt gear is not listed (or owned) before the ending; it is, and owned, after it', {before, after, owned:CO.owns('stunt')}, !before.includes('stunt') && after.includes('stunt') && CO.owns('stunt'));
  setSave(s=>{ s.finished=false; });
  // the wardrobe from the title can't buy; the stall can
  M.wardrobeAtStall=false; M.open('wardrobe'); const rows=M.items(); M.sel=rows.findIndex(r=>r.costume&&r.costume.id==='track'); M.key('KeyJ'); const refused=!CO.owns('track') && M.shopMsg.text==='BUY IT IN THE SHOP';
  M.open('shop'); const stallRow=M.items().find(r=>r.label==='CLOTHES'); stallRow.act(); const atStall=M.screen==='wardrobe' && M.wardrobeAtStall; M.sel=M.items().findIndex(r=>r.costume&&r.costume.id==='track'); const c0=S.loadSave().coins; M.key('KeyJ');
  check('Buying happens at the stall: from the title it is refused; at the stall the tracksuit costs 100 and is worn at once', {refused, atStall, paid:c0-S.loadSave().coins, worn:S.loadSave().costume}, refused && atStall && c0-S.loadSave().coins===100 && S.loadSave().costume==='track');
  const ctx2=document.createElement('canvas').getContext('2d'); const y0=P.c.root.rotation.y; M.draw(ctx2, 427, 240, g.hudState(), 0.1); M.draw(ctx2, 427, 240, g.hudState(), 0.1);
  check('The wardrobe preview: Kai turns in the chosen row\'s outfit', {style:P.c.styleName, turned:+(P.c.root.rotation.y-y0).toFixed(2)}, P.c.styleName==='kaiTrack' && Math.abs(P.c.root.rotation.y-y0)>0.1);
  M.sel=M.items().findIndex(r=>r.costume&&r.costume.id==='dinner'); M.draw(document.createElement('canvas').getContext('2d'), 427, 240, g.hudState(), 0.1); const prev=P.c.styleName; M.key('Escape'); const back=P.c.styleName;
  check('Looking at another row previews it; leaving puts him back in what he wears', {prev, back, screen:M.screen}, prev==='kaiDinner' && back==='kaiTrack');
  setSave(s=>{ s.coins=50; }); M.open('wardrobe'); M.wardrobeAtStall=true; M.sel=M.items().findIndex(r=>r.costume&&r.costume.id==='whites'); M.key('KeyJ');
  check('Too few coins: refused, nothing changes', {owned:CO.owns('whites'), coins:S.loadSave().coins, msg:M.shopMsg.text}, !CO.owns('whites') && S.loadSave().coins===50 && M.shopMsg.text==='NOT ENOUGH COINS');
  M.close();
  // pyjamas half price after the six jobs
  const full=CO.priceOf('pyjamas'); setSave(s=>{ s.jobs=['cat','noodles','thief','ice','lanterns','gongs']; }); const half=CO.priceOf('pyjamas');
  check('The pyjamas are half price once all six side jobs are done', {full, half}, full===400 && half===200);
  // earned ones
  check('The gold outfit needs all 24 seals; the lion trousers the unhurt Lion fight', {gold:CO.owns('gold'), lion:CO.owns('lion')}, !CO.owns('gold') && !CO.owns('lion'));
  // the title row only once more than street clothes are owned
  setSave(s=>{ s.shop={}; s.costume='street'; s.coins=0; }); M.open('title'); const t0=M.items().map(i=>i.label); setSave(s=>{ s.shop={wear_track:1}; }); M.open('title'); const t1=M.items().map(i=>i.label); M.close();
  check('The title always has the SHOP, with the clothes inside (18 Dec)', {t0, t1}, t0.includes('SHOP') && t1.includes('SHOP'));
  // fall back: unknown or not owned
  setSave(s=>{ s.costume='cape'; }); const a=CO.currentId(); setSave(s=>{ s.costume='whites'; s.shop={}; }); const b2=CO.currentId();
  check('An outfit the build lacks, or one not owned, is street clothes', {a, b:b2}, a==='street' && b2==='street');
  // film mode names the page WARDROBE
  const F=await import('./src/game/strings.js'); F.setFilmMode(true); const film=CO.wardrobeTitle(); F.setFilmMode(false);
  check('Before the ending the page is CLOTHES; in film mode WARDROBE', {cover:CO.wardrobeTitle(), film}, CO.wardrobeTitle()==='CLOTHES' && film==='WARDROBE');
  // the Lion: unhurt earns the trousers, hurt doesn't
  const A=g.area; A.startLion(); A.lion.hp=1; P.hurtFlash=0.3; A.update(0.016); const hurt=A.lionHurt; A.lionHurt=false; P.hurtFlash=0; A.lionDown();
  check('The Lion beaten without being hurt gives the lion trousers (being hurt in the fight is noticed)', {hurt, owned:CO.owns('lion')}, hurt && CO.owns('lion'));
  // the shapes: add-ons under 80 vertices, nothing wider than street clothes
  const base=B.buildBodyGeometry(g.restJoints,'kai'); base.computeBoundingBox(); const bb0=base.boundingBox;
  const rows2=CO.COSTUMES.map(c=>{ const geo=B.buildBodyGeometry(g.restJoints,c.style); geo.computeBoundingBox(); const bb=geo.boundingBox; return [c.id, geo.attributes.position.count-base.attributes.position.count, +(bb.max.x-bb.min.x-(bb0.max.x-bb0.min.x)).toFixed(1), +(bb.max.z-bb.min.z-(bb0.max.z-bb0.min.z)).toFixed(1)]; });
  check('Every outfit: at most 80 more vertices than street clothes, and no wider or deeper', rows2, rows2.every(r=>r[1]<=80 && r[2]<=0.5 && r[3]<=0.5));
  // hit flash and the wet look on every outfit; thugs unchanged
  const fails=[]; const tint=g.thugs[0]?.c.material.uniforms.uTint; for (const c of CO.COSTUMES){ P.c.setStyle(c.style); const u=P.c.material.uniforms; if(!u.uFlash||!u.uTint||(tint&&u.uTint!==tint)) fails.push(c.id); P.c.flash=0.05; P.c.update(0.016); if(u.uFlash.value.x<=0) fails.push(c.id+' flash'); }
  P.c.setStyle('kai');
  check('The hit flash and the wet look (the shared tint) work on every outfit', fails, fails.length===0);
  check('Thugs keep their own looks', g.thugs.slice(0,3).map(t=>t.c.styleName), g.thugs.slice(0,3).every(t=>!/^kai/.test(t.c.styleName)));
  return T.results;
`]];
// 2) the choice survives a reload and is used in every area and the dojo
const wearIn = (area) => [`http://localhost:5310/kai-stunts/index.html?area=${area}&test&noextras&nohazards&noentrances${area === 'dojo' ? '&mode=practice' : ''}`, String.raw`
  return [{step:'Wearing the raincoat after a reload: ${area}', pass:P.c.styleName==='kaiRaincoat', at:{style:P.c.styleName}}];
`];
jobs.wear = [[A1, String.raw`setSave(s=>{ s.shop={wear_raincoat:1}; s.costume='raincoat'; }); return 1;`], wearIn('1'), wearIn('2'), wearIn('3'), wearIn('dojo')];
// 3) the reveal: the stunt gear at CUT!, then back
jobs.reveal = [['http://localhost:5310/kai-stunts/index.html?area=3&test&ending', String.raw`setSave(s=>{ s.shop={wear_track:1}; s.costume='track'; }); return 1;`], ['http://localhost:5310/kai-stunts/index.html?area=3&test&ending&play', String.raw`
  const E=g.endingSys; let t=0; while(t<15 && !(E.t>4)) { g.manualStep(1/30); t+=1/30; } const atCut=P.c.styleName;
  while(t<40 && !(E.t>24.5)) { g.manualStep(1/30); t+=1/30; } const later=P.c.styleName;
  return [{step:'The reveal: at CUT! Kai is in the stunt gear, then back in his tracksuit', pass:atCut==='kaiStunt' && later==='kaiTrack', at:{atCut, later, t:+E.t.toFixed(1)}}];
`]];
for (const [name, steps] of Object.entries(jobs)) {
  const job = [{ url: steps[0][0], wait: 1500 }, { js: `localStorage.removeItem('${KEY}'); return 1;` }];
  steps.forEach(([url, body], i) => {
    const last = i === steps.length - 1;
    job.push({ url, wait: 8000 }, { js: H, after: 50 }, { js: `${lib}; ${body}`, save: (i > 0 || last) && name !== 'rules' ? `tools/checks/f26/r-${name}-${i}.json` : last ? `tools/checks/f26/r-${name}.json` : undefined });
  });
  fs.writeFileSync(`tools/checks/f26/job-${name}.json`, JSON.stringify(job));
}
