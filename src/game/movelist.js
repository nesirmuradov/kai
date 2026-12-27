// Every move, in one list (18 Dec 2026): the MOVES page, the tutorial and the CONTROLS page all read it.
// keys: the key caps shown, in order; how: one or two short lines; demo: what Kai does on the page (studio.js):
//   steps  the moves he plays, one after another: { m: move, key: index of the cap that lights, hop: height (m), dash: metres,
//          hold: seconds (for a loop), rate, foe: what the other man does when it lands ('hit', 'heavy', 'down', 'none') }
//   foe    his own steps instead (a punch to guard against)
import { MOVE_LADDER } from './save.js';

export const MOVES = [
  { id: 'run', name: 'RUN', keys: ['WASD'], how: 'THE ARROW KEYS WORK TOO.', demo: { solo: true, steps: [{ m: 'loco', speed: 5.2, key: 0, hold: 2.2 }] } },
  { id: 'jump', name: 'JUMP', keys: ['SPACE'], how: 'HOLD IT TO JUMP HIGHER.', demo: { solo: true, steps: [{ m: 'jumpAir', key: 0, hop: 1.3 }] } },
  { id: 'climb', name: 'WALLS AND LEDGES', keys: ['SPACE', 'WASD'], how: 'JUMP AT A WALL AND KEEP RUNNING. LADDERS, LEDGES, BARS AND ROPES WORK THE SAME WAY.', demo: { solo: true, steps: [{ m: 'wallClimb', key: 0, hold: 1.1, rise: 1.4 }, { m: 'fall', hop: 0, drop: 1.4 }] } },
  { id: 'punch', name: 'PUNCH COMBO', keys: ['J', 'J', 'J'], how: 'OR LEFT CLICK. TAP, OR HOLD TO KEEP PUNCHING. PUNCHES NEVER FLOOR HIM.', demo: { steps: [{ m: 'jab1', key: 0 }, { m: 'jab2', key: 1 }, { m: 'jab3', key: 2 }] } },
  { id: 'kick', name: 'KICK COMBO', keys: ['K', 'K', 'K'], how: 'OR RIGHT CLICK. THE THIRD KICK PUTS HIM DOWN.', demo: { steps: [{ m: 'leg1', key: 0 }, { m: 'leg2', key: 1 }, { m: 'leg3', key: 2, foe: 'down' }] } },
  { id: 'mix', name: 'MIX THEM', keys: ['J', 'K', 'J', 'K', 'J', 'K'], how: 'PUNCHES AND KICKS JOIN UP IN ANY ORDER.', demo: { steps: [{ m: 'jab1', key: 0 }, { m: 'leg1', key: 1 }, { m: 'jab2', key: 2 }, { m: 'leg2', key: 3 }, { m: 'jab3', key: 4 }, { m: 'leg3', key: 5, foe: 'down' }] } },
  { id: 'jumpPunch', name: 'FLYING PUNCH', keys: ['SPACE', 'J'], how: 'JUMP, THEN PUNCH.', demo: { gap: 2.3, steps: [{ m: 'jumpAir', key: 0, hop: 0.9, part: 0.45 }, { m: 'flyPunch', key: 1, from: 0.9, dash: 1.25, rate: 1.25, foe: 'heavy' }, { m: 'flyPunchLand', rate: 1.4 }] } },
  { id: 'jumpKick', name: 'JUMP KICK', keys: ['SPACE', 'K'], how: 'JUMP, THEN TAP KICK. IT KNOCKS HIM DOWN.', demo: { gap: 2.3, steps: [{ m: 'jumpAir', key: 0, hop: 0.9, part: 0.45 }, { m: 'airKick', key: 1, from: 0.9, dash: 1.0, foe: 'down' }, { m: 'airKickLand', rate: 1.35 }] } },
  { id: 'bicycle', name: 'BICYCLE KICK', keys: ['SPACE', 'HOLD K'], how: 'JUMP, THEN HOLD KICK TO FLY ON, ONE LEG AFTER THE OTHER.', demo: { gap: 2.2, steps: [{ m: 'jumpAir', key: 0, hop: 0.9, part: 0.45 }, { m: 'bicycleKick', key: 1, from: 0.6, dash: 1.1, hold: 0.8, foe: 'down' }] } },
  { id: 'slide', name: 'SLIDE', keys: ['WASD', 'SHIFT'], how: 'OR L. RUN, THEN SLIDE: UNDER LOW THINGS, OR INTO HIS LEGS.', demo: { gap: 2.5, steps: [{ m: 'slide', key: 1, dash: 1.9, foe: 'down', at: 0.35 }] } },
  { id: 'guard', name: 'GUARD AND PARRY', keys: ['Q'], how: 'HOLD IT TO GUARD. PRESS IT JUST AS HE HITS AND HE IS WIDE OPEN.', demo: { foe: [{ m: 'thugPunch' }], steps: [{ m: 'idle', hold: 0.15 }, { m: 'blockRaise', key: 0, hold: 0.9 }] } },
  { id: 'item', name: 'FIGHT WITH THINGS', keys: ['E', 'J', 'J', 'J'], how: 'E PICKS UP A BAT, A STOOL OR A POLE. PUNCH TO SWING IT.', demo: { bat: true, steps: [{ m: 'idle', key: 0, hold: 0.6, foe: 'none' }, { m: 'swing1', key: 1 }, { m: 'swing2', key: 2 }, { m: 'swing3', key: 3, foe: 'heavy' }] } },
  { id: 'talk', name: 'TALK AND USE', keys: ['E'], how: 'BY ANYONE WITH A "!" OVER THEIR HEAD.', demo: { who: 'auntie', steps: [{ m: 'idle', key: 0, hold: 2, foe: 'none' }] } },
  // the moves the seals teach (save.js MOVE_LADDER has their counts)
  { id: 'riseKick', name: 'RISING KICK', keys: ['J', 'J', 'J', 'K'], how: 'LAND ALL THREE PUNCHES AND KICK HIM INTO THE AIR. THEN JUMP AND KEEP PUNCHING.', demo: { steps: [{ m: 'jab1', key: 0 }, { m: 'jab2', key: 1 }, { m: 'jab3', key: 2 }, { m: 'riseKick', key: 3, foe: 'down' }] } },
  { id: 'throw', name: 'THROW', keys: ['E'], how: 'THROWS WHAT YOU ARE HOLDING.', demo: { bat: true, steps: [{ m: 'punch', key: 0, throws: true, foe: 'heavy' }] } },
  { id: 'pound', name: 'GROUND POUND', keys: ['SPACE', 'SHIFT'], how: 'OR L. JUMP, THEN SLIDE: EVERYONE CLOSE BY GOES DOWN.', demo: { gap: 1.5, steps: [{ m: 'jumpAir', key: 0, hop: 1.2, part: 0.5 }, { m: 'fall', key: 1, from: 1.2, hop: 0, drop: 1.2, quick: true, foe: 'down' }, { m: 'landHard' }] } },
  { id: 'spinKick', name: 'HURRICANE KICK', keys: ['HOLD K'], how: 'KEEP HOLDING KICK: HITS EVERYONE AROUND YOU.', demo: { steps: [{ m: 'leg1', key: 0 }, { m: 'spinKick', key: 0, hold: 0.5, foe: 'down' }] } },
  { id: 'counter', name: 'COUNTER THROW', keys: ['Q', 'J'], how: 'RIGHT AFTER A PERFECT PARRY.', demo: { foe: [{ m: 'thugPunch' }], steps: [{ m: 'blockRaise', key: 0, hold: 0.55 }, { m: 'throwEnemy', key: 1, foe: 'down' }] } },
  { id: 'secondWind', name: 'SECOND WIND', keys: [], how: 'ONCE IN EVERY AREA: BEATEN, YOU GET BACK UP.', demo: { solo: true, steps: [{ m: 'getUp' }] } },
  { id: 'gold', name: 'GOLD OUTFIT', keys: [], how: 'ALL 24 SEALS.', demo: { solo: true, gold: true, steps: [{ m: 'flip', hop: 1.4 }] } },
];
export const sealsFor = (id) => MOVE_LADDER.find((m) => m.id === id)?.seals || 0;

// the first time Area 1 starts: five short lessons
export const LESSONS = [
  { title: 'GETTING AROUND', moves: ['run', 'jump', 'climb'] },
  { title: 'PUNCHES AND KICKS', moves: ['punch', 'kick', 'mix'] },
  { title: 'FROM THE AIR', moves: ['jumpPunch', 'jumpKick', 'bicycle'] },
  { title: 'STAY ON YOUR FEET', moves: ['guard', 'slide'] },
  { title: 'USE WHAT IS AROUND YOU', moves: ['item', 'talk'], note: 'THE GOLD ARROW SHOWS THE WAY. ALL MOVES ARE IN THE ESC MENU.' },
];
