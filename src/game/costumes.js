// Plan 26: clothes for Kai. Looks only: no outfit changes how he plays. Each outfit is a body style
// (body.js: colours and at most one small add-on); the skeleton and every animation stay the same.
// - Street clothes are free; six are bought at Auntie Lan's stall (plan 25); the lion trousers come from
//   beating the Lion without being hurt (plan 23); the gold outfit from all 24 seals (plan 08); the stunt
//   gear from the ending (plan 01): it is never listed, shown or hinted at before it.
// - The pyjamas are half price once all six side jobs (plan 27) are done.
// - The choice is saved (save.costume) and used everywhere Kai is drawn, the dojo and the reveal included
//   (at "CUT!" he is in the stunt gear for a moment). An outfit the save owns but the build lacks falls back
//   to street clothes.
import { loadSave, writeSave, hasMove } from './save.js';
import { T } from './strings.js';

export const COSTUMES = [
  { id: 'street', name: 'STREET CLOTHES', style: 'kai', price: 0 },
  { id: 'track', name: 'RED TRACKSUIT', style: 'kaiTrack', price: 100 },
  { id: 'whites', name: 'KITCHEN WHITES', style: 'kaiWhites', price: 150 },
  { id: 'raincoat', name: 'DELIVERY RAINCOAT', style: 'kaiRaincoat', price: 200 },
  { id: 'tunic', name: 'KUNG FU TUNIC', style: 'kaiTunic', price: 250 },
  { id: 'dinner', name: 'WHITE DINNER JACKET', style: 'kaiDinner', price: 300 },
  { id: 'pyjamas', name: 'PYJAMAS AND SLIPPERS', style: 'kaiPyjamas', price: 400 },
  { id: 'lion', name: 'LION TROUSERS', style: 'kaiLion', earn: 'lion', how: 'BEAT THE LION UNHURT' },
  { id: 'gold', name: 'GOLD OUTFIT', style: 'kaiGold', earn: 'gold', how: 'ALL 24 SEALS' },
  { id: 'stunt', name: 'STUNT GEAR', style: 'kaiStunt', earn: 'ending', how: '' },
];
export const BOUGHT_KEY = (id) => `wear_${id}`;   // (in save.shop, next to the stall's items)

const find = (id) => COSTUMES.find((c) => c.id === id);
// listed at all: the stunt gear only once the game is finished
export function listed(c, s = loadSave()) { return c.earn !== 'ending' || !!s.finished; }
export function owns(id, s = loadSave()) {
  const c = find(id); if (!c) return false;
  if (c.id === 'street') return true;
  if (c.earn === 'lion') return !!(s.shop && s.shop.lionTrousers);
  if (c.earn === 'gold') return hasMove('gold');
  if (c.earn === 'ending') return !!s.finished;
  return !!(s.shop && s.shop[BOUGHT_KEY(id)]);
}
export function priceOf(id, s = loadSave()) {
  const c = find(id); if (!c || c.price == null || owns(id, s)) return null;
  if (id === 'pyjamas' && (s.jobs || []).length >= 6) return Math.round(c.price / 2);   // plan 27: all six jobs done
  return c.price;
}
export function buyCostume(id) {
  const s = loadSave(), p = priceOf(id, s);
  if (p == null || (s.coins || 0) < p) return false;
  s.coins -= p; s.shop = s.shop || {}; s.shop[BOUGHT_KEY(id)] = 1;
  writeSave(s);
  return true;
}
export function wear(id) {
  if (!owns(id)) return false;
  const s = loadSave(); s.costume = id; writeSave(s);
  return true;
}
// the style Kai is drawn in (an outfit not owned, or not in this build, is street clothes)
export function currentId(s = loadSave()) { const id = s.costume; return id && find(id) && owns(id, s) ? id : 'street'; }
export function styleFor(id) { const c = find(id); return c ? c.style : 'kai'; }
export function currentStyle() { return styleFor(currentId()); }
export function wardrobeTitle() { return T('CLOTHES', 'WARDROBE'); }
