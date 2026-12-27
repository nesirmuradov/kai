// Plan 25, part two: Auntie Lan's stall. Coins buy things (seals unlock moves: they never mix).
// Nothing here is needed to finish the game. What's bought is saved at once in save.shop (id -> times bought),
// never refunded. The clothes (plan 26) join this list later.
// Effects, each read where it applies:
// - hp: +20 health each time (three times): COMBAT.playerHp itself grows, so every heal and refill follows it.
// - toughHands: a prop lasts 2 more hits (props.js, when it's picked up).
// - coinPull: coins fly to Kai from 3 m (coins.js, already reading save.shop.coinPull).
// - longCombo: the combo timer lasts 1 s longer (main.js, game.combo).
// - thermos: each area starts with 20 health above the bar, used up first (player.extra).
import { COMBAT } from '../config.js';
import { loadSave, writeSave } from './save.js';

export const BASE_HP = 100;
export const STOCK = [
  { id: 'hp', name: 'BIGGER HEALTH', note: '+20 HEALTH, UP TO 3 TIMES', prices: [150, 300, 450] },
  { id: 'toughHands', name: 'TOUGH HANDS', note: 'PROPS LAST 2 MORE HITS', prices: [200] },
  { id: 'coinPull', name: 'COIN PULL', note: 'COINS FLY TO YOU FROM 3 M', prices: [150] },
  { id: 'longCombo', name: 'LONG COMBO', note: 'THE COMBO WAITS 1 S LONGER', prices: [250] },
  { id: 'thermos', name: 'THERMOS', note: '+20 HEALTH AT EACH AREA START', prices: [200] },
];
export const SHOPFX = { hp: 20, tough: 2, combo: 1, thermos: 20 };

export function owned(id, s = loadSave()) { const v = s.shop?.[id]; return v === true ? 1 : Math.max(0, Math.floor(Number(v) || 0)); }
export function maxed(id, s = loadSave()) { const it = STOCK.find((x) => x.id === id); return !it || owned(id, s) >= it.prices.length; }
export function priceOf(id, s = loadSave()) { const it = STOCK.find((x) => x.id === id); return it && !maxed(id, s) ? it.prices[owned(id, s)] : null; }
// buy one: false (and nothing changes) when it's sold out or the coins don't reach
export function buy(id) {
  const s = loadSave(), p = priceOf(id, s);
  if (p == null || (s.coins || 0) < p) return false;
  s.coins -= p;
  s.shop = s.shop || {};
  s.shop[id] = owned(id, s) + 1;
  writeSave(s);
  applyShop(s);
  return true;
}
// what the bought things change on the shared numbers (at boot, after a buy, and when an area starts)
export function applyShop(s = loadSave()) { COMBAT.playerHp = BASE_HP + SHOPFX.hp * owned('hp', s); return COMBAT.playerHp; }
export function toughBonus() { return owned('toughHands') ? SHOPFX.tough : 0; }
export function comboBonus() { return owned('longCombo') ? SHOPFX.combo : 0; }
export function thermosHp() { return owned('thermos') ? SHOPFX.thermos : 0; }
