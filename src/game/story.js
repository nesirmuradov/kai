// The story, scene by scene (18 Dec 2026), played by cutscene.js. One thread through all of it:
// the Red Fist pull Uncle Wing out of his tea shop and split up the three red tins with the street's deeds (Area 1 start);
// Kai wins the first tin from the Iron Vest, and their black car comes for him (Area 1 end, the chase); it ends at the Golden
// Dragon, where Wing is locked up (chase end, Area 2 start); past the Head Chef and the Twins, Wing is free, and the last tin is
// with Leung on top of the neon tower (Area 2 end); the night train takes Kai there (the train); Leung (Area 3); the ending.
// Every boss has his own scene, big or small (the user: "Each mini boss, boss fight should have a proper cutscene").
// Jokes that run through it: the oranges, the vest (his mother made it), the parking, the soup, the ticket, the tea.
// Mei is only ever a voice on the radio. No line may give the twist away (strings.js BANNED; tools/checks/fstory tests every line).
//
// A scene is written as a list, in order: shot(...), say(who, text, o), run(S => ...), wait(sec). The times work themselves out.
//   say: o.act what the speaker does (acting.js; default 'talk'), o.by who he is in the cast, o.more extra seconds
const W2 = Math.PI / 2, N = Math.PI, SOUTH = 0;
const shot = (pos, look, o = {}) => ({ k: 'shot', pos, look, ...o });
const say = (who, text, o = {}) => ({ k: 'say', who, text, ...o });
const run = (f) => ({ k: 'run', f });
const wait = (sec) => ({ k: 'wait', sec });
const ID = { KAI: 'kai', MEI: 'kai', LEUNG: 'leung', 'UNCLE WING': 'wing' };
export function scene(id, o, list) {
  const D = { id, shots: [], lines: [], beats: [], ...o }; let t = o.lead ?? 0.5;
  for (const q of list) {
    if (q.k === 'shot') D.shots.push({ ...q, t: D.shots.length ? t : 0 });
    else if (q.k === 'run') D.beats.push({ t, do: q.f });
    else if (q.k === 'wait') t += q.sec;
    else { const sec = Math.max(1.5, q.text.length / 34 + 1.1) + (q.more || 0); D.lines.push({ t, who: q.who, text: q.text, sec, id: q.by ?? ID[q.who], act: q.act }); t += sec + (q.gap ?? 0.2); }
  }
  D.len = t + (o.tail ?? 0.5);
  return D;
}

export const STORY = {
  // ---------------------------------------------------------------- AREA 1
  // the tea shop; then Kai, by the cinema
  '1:start': () => scene('1:start', {
    card: { text: 'HONG KONG', sub: 'NOVEMBER 1999', t: 0.5, sec: 2.4 },
    cast(S) {
      S.kai(-44, 0, 5, W2);
      S.actor('leung', 'bossLeung', 6.3, 0.15, 3.4, N, 'behind');
      S.actor('wing', 'wing', 6.3, 0.15, 1.5, SOUTH, 'held');
      S.actor('r1', 'thugRed', 5.45, 0.15, 1.42, 0.15, 'grip'); S.actor('r2', 'thugRed', 7.15, 0.15, 1.42, -0.15, 'gripR');
      S.actor('r3', 'thugSuit', 8.5, 0.15, 2.5, -2.2, 'hold'); S.tin('r3');
      S.actor('r4', 'thugQuick', 4.4, 0.15, 4.0, -2.0, 'taste'); S.prop('r4', S.ball(0.07, 0xff8a1a));
      S.tin('leung');
      S.light(6.0, 2.6, 4.6, [1, 0.8, 0.6], 0.55, 6); S.light(-35, 2.4, 7.6, [1, 0.85, 0.65], 1.3, 6);
    },
  }, [
    shot([-2, 5.2, 11], [5.4, 1.6, -0.5], { to: { pos: [1.2, 3.2, 8.6], look: [6.2, 1.2, 0] }, fov: 46 }), wait(2.8),
    shot([8.1, 1.75, 6.0], [6.1, 1.35, 2.0], { to: { pos: [7.8, 1.7, 5.7] }, fov: 38 }),
    say('LEUNG', 'THREE RED TINS, OLD MAN. THE DEEDS TO THE WHOLE STREET.', { act: 'show' }),
    shot([6.9, 1.35, 3.9], [6.25, 1.5, 1.5], { fov: 36 }),
    say('UNCLE WING', 'THIS STREET IS NOT FOR SALE.', { act: 'shake' }),
    say('UNCLE WING', 'THE ORANGES ARE. HE HAS HAD TWO.', { act: 'held' }),
    shot([2.5, 1.5, 4.9], [4.4, 1.45, 4.0], { fov: 42 }),
    run((S) => { S.act('r4', 'scared'); S.sound('pop'); }), wait(0.5),
    say('RED FIST', '...SORRY.', { by: 'r4', act: 'bow' }),
    shot([5.2, 1.6, 5.8], [6.3, 1.45, 3.0], { fov: 38 }),
    run((S) => S.face('leung', -0.5)),
    say('LEUNG', 'PAY THE MAN. THEN BRING HIM ALONG.', { act: 'shake' }),
    shot([3.2, 1.5, 5.6], [8.2, 1.1, 1.6], { to: { look: [11, 1.1, 2.4] }, fov: 42 }),
    run((S) => { S.walk('leung', [[9.5, 3.2], [17, 4]], 1.7); S.walk('r3', [[10.5, 3.0], [18, 3.4]], 1.7); }), wait(0.5),
    run((S) => { S.walk('r1', [[6.2, 2.6], [16, 3.2]], 1.6); S.walk('r2', [[8, 2.0], [17, 2.4]], 1.6); S.walk('wing', [[7.2, 2.1], [16.5, 2.8]], 1.6); S.walk('r4', [[7.6, 3.9], [17, 4.6]], 2.0); }), wait(1.7),
    shot([-31.4, 1.5, 7.4], [-36.5, 1.15, 5], { fov: 38 }),
    run((S) => S.walk('kai', [[-36.5, 5]], 5.8)), wait(1.2), run((S) => S.sound('land')),
    say('KAI', 'UNCLE WING!', { act: 'ask' }),
    shot([-34.9, 1.55, 6.9], [-36.4, 1.4, 5], { to: { pos: [-35.1, 1.5, 6.6] }, fov: 36 }),
    run((S) => S.face('kai', 0.9)),
    say('MEI', 'KAI, IT IS MEI! THEY SPLIT THE TINS UP. THE FIRST ONE IS STILL HERE.'),
    say('MEI', 'A MAN IN AN IRON VEST HAS IT, IN THE YARD PAST THE MARKET.'),
    say('KAI', 'AN IRON VEST? IN THIS HEAT?', { act: 'shrug' }),
    say('KAI', 'FINE. I WILL IRON HIM OUT.', { act: 'palm' }),
  ]),
  // the Lion, caught with its head off
  '1:lion': (g) => scene('1:lion', {
    keep: (o) => g.area.lion && o === g.area.lion.c.root,
    cast(S) { S.kai(25.5, 0.15, -15.4, N); S.go = false; S.light(25.5, 3, -18.6, [1, 0.85, 0.6], 1.5, 8); },
    world(S, dt) { const L = g.area.lion; if (!L) return; if (!S.go) L.t = 0; if (L.state === 'intro') L.update(dt, g.player); L.c.update(dt); },
    after() { const L = g.area.lion; if (L && L.state === 'intro') L.t = 9; },   // (skipped: the head goes on at once)
  }, [
    shot([28.2, 1.7, -17.6], [25.6, 1.15, -22], { to: { pos: [27.6, 1.6, -18.1] }, fov: 42 }), wait(0.6),
    say('FRONT MAN', 'WHY AM I ALWAYS THE FRONT?', {}),
    say('BACK MAN', 'BECAUSE I AM SHY.', {}),
    shot([24.3, 1.6, -17.6], [25.5, 1.35, -15.4], { fov: 36 }),
    say('KAI', 'DO YOU TWO NEED A MINUTE?', { act: 'think' }),
    shot([27.2, 1.7, -18.0], [25.5, 1.35, -22], { fov: 42 }),
    say('FRONT MAN', '...HOW LONG HAS HE BEEN THERE?', {}),
    run((S) => { S.go = true; S.sound('taunt'); }),
    say('BACK MAN', 'HEAD ON! HEAD ON!', {}),
    shot([25.5, 1.5, -12.6], [25.5, 1.5, -22], { to: { pos: [25.5, 1.7, -13.4] }, fov: 44 }),
    run((S) => { S.act('kai', 'nose'); S.shake = 0.2; }), wait(1.5),
  ]),
  // the Iron Vest, down in the yard; Kai hears every word from the roof
  '1:vest': (g) => { const b = g.player.b; return scene('1:vest', {
    cast(S) {
      S.rest('kai', 'lookdown', 0); S.people.kai.yaw = 0.5;
      S.actor('vest', 'thugBruiser', 0.6, 0, -40, SOUTH, 'cross', 1.18);
      S.actor('r', 'thugRed', -1.3, 0, -39.6, 1.1, 'stand'); S.actor('s', 'thugSuit', 2.5, 0, -40.2, -0.5, 'cross');
      S.light(0.4, 3, -36.6, [1, 0.8, 0.55], 1.7, 8); S.light(b.x + 0.8, b.y + 2.4, b.z + 2.2, [1, 0.85, 0.65], 1.4, 5);
    },
  }, [
    shot([1.4, 1.5, -35.2], [0.4, 1.25, -40], { to: { pos: [1.0, 1.5, -35.9] }, fov: 42 }), wait(0.5),
    say('RED FIST', 'BOSS, WHAT IF HE PUNCHES YOU?', { by: 'r', act: 'ask' }),
    shot([-0.4, 1.25, -37.2], [0.6, 1.5, -40], { fov: 38 }),
    say('IRON VEST', 'IRON.', { by: 'vest', act: 'knock' }),
    shot([1.5, 1.55, -38.2], [-1.0, 1.4, -39.7], { fov: 40 }),
    say('RED FIST', 'AND IF HE KICKS YOU IN THE LEGS?', { by: 'r', act: 'talk' }),
    shot([0.0, 1.35, -37.0], [0.6, 1.4, -40], { fov: 36 }),
    run((S) => S.act('vest', 'lookdown')), wait(1.2),
    say('IRON VEST', '...COTTON.', { by: 'vest', act: 'lookdown' }),
    say('IRON VEST', 'NOBODY TELLS HIM.', { by: 'vest', act: 'point' }),
    shot([b.x + 1.2, b.y + 1.15, b.z + 2.5], [b.x, b.y + 1.25, b.z], { fov: 40 }),
    say('KAI', 'I CAN HEAR YOU FROM UP HERE!', { act: 'ask' }), wait(0.2),
  ]); },
  '1:vestEnd': () => scene('1:vestEnd', {
    cast(S) { S.kai(1.9, 0, -42.6, -2.2); S.actor('vest', 'thugBruiser', 0.4, 0, -43.6, 0.95, 'kneel', 1.18); S.light(1.4, 2.8, -40.2, [1, 0.8, 0.55], 1.7, 7); },
  }, [
    shot([3.0, 1.5, -39.6], [1.0, 1.0, -43.2], { to: { pos: [2.6, 1.45, -40] }, fov: 40 }), wait(0.5),
    say('IRON VEST', 'MY MOTHER MADE THIS VEST.', { by: 'vest', act: 'kneeltalk' }),
    say('KAI', 'IT IS A VERY GOOD VEST.', { act: 'nod' }),
    shot([1.9, 1.35, -40.9], [0.4, 1.1, -43.6], { fov: 38 }),
    say('IRON VEST', 'REALLY?', { by: 'vest', act: 'kneeltalk' }),
    shot([0.6, 1.5, -41.0], [1.9, 1.4, -42.6], { fov: 36 }),
    say('KAI', 'THE STITCHING HELD. YOU DID NOT.', { act: 'shrug' }),
    shot([3.0, 1.5, -39.9], [0.9, 0.8, -43.4], { fov: 42 }),
    run((S) => { S.rest('vest', 'knockdown', 0.1); S.sound('land'); }), wait(1.3),
    say('MEI', 'GET THE TIN, AND COME OUT BY THE HARBOUR GATE!'),
  ]),
  // the first tin, and a pair of headlights
  '1:end': () => { const b = { x: 3, z: -59 }; return scene('1:end', {
    cast(S) { S.kai(b.x, undefined, b.z + 1.2, 0.35); S.rest('kai', 'hold', 0); S.tin('kai'); S.light(b.x + 1.2, 2.6, b.z + 3.4, [1, 0.85, 0.6], 1.5, 7); },
    world(S, dt) { if (S.black && S.black.position.z > b.z + 7) S.black.position.z -= 3.2 * dt; },
  }, [
    shot([b.x + 1.3, 1.7, b.z + 4.6], [b.x, 1.25, b.z + 1.2], { to: { pos: [b.x + 1.0, 1.65, b.z + 4.0] }, fov: 38 }),
    say('KAI', 'ONE TIN DOWN, TWO TO GO.', { act: 'show' }),
    run((S) => { S.sound('horn'); S.black = S.car(b.x - 0.6, 0, b.z + 17, N); S.light(b.x - 0.6, 1, b.z + 13, [1, 0.95, 0.75], 2.2, 12); }),
    shot([b.x + 0.7, 1.5, b.z - 0.6], [b.x - 0.4, 1.0, b.z + 9], { fov: 48 }),
    say('MEI', 'KAI, THAT BLACK CAR DOES NOT LOOK LOST.'),
    shot([b.x + 1.1, 1.65, b.z + 3.6], [b.x, 1.35, b.z + 1.2], { fov: 34 }),
    say('KAI', 'MAYBE IT WANTS TO PARK.', { act: 'shrug' }),
    run((S) => { S.sound('horn'); S.shake = 0.15; S.act('kai', 'scared'); }), wait(0.9),
    run((S) => S.walk('kai', [[b.x - 3, b.z + 1.6]], 5.6)),
  ]); },
  // ---------------------------------------------------------------- THE CHASE
  'chase:start': (g) => { const R = g.level.storyRefs; if (!R) return null; const k = R.kaiStart; return scene('chase:start', {
    cast(S) { S.kai(k.x, k.y, k.z, -W2); S.light(k.x + 1.5, 2.6, k.z + 2.6, [1, 0.85, 0.6], 1.4, 7); },
  }, [
    shot([k.x + 2.6, 1.5, k.z + 1.4], [k.x - 5, 0.9, k.z], { to: { pos: [k.x + 2.2, 1.45, k.z + 1.3] }, fov: 42 }),
    run((S) => S.sound('horn')),
    say('MEI', 'RUN! UNDER THE BRIDGE, AND DO NOT STOP!'),
    shot([k.x + 2.4, 1.6, k.z + 2.6], [k.x, 1.3, k.z], { fov: 36 }),
    run((S) => S.face('kai', 0.5)),
    say('KAI', 'WHAT ABOUT RED LIGHTS?', { act: 'ask' }),
    say('MEI', 'KAI!', { act: 'scared' }),
    run((S) => { S.sound('horn'); S.walk('kai', [[k.x + 7, k.z]], 5.8); }), wait(0.8),
  ]); },
  'chase:end': (g) => { const R = g.level.storyRefs; if (!R) return null; const f = R.finish, d = R.restaurantDoor; return scene('chase:end', {
    cast(S) { S.kai(f.x, 0, f.z, -W2); S.light(f.x + 0.6, 2.6, f.z + 2.8, [1, 0.8, 0.6], 1.2, 8); },
  }, [
    shot([f.x + 1.6, 1.7, f.z + 3.4], [f.x - 2.6, 1.15, f.z - 0.6], { to: { pos: [f.x + 1.3, 1.7, f.z + 3.1] }, fov: 46 }),
    run((S) => S.act('kai', 'dust')), wait(1.6),
    say('KAI', 'NICE PARKING.', { act: 'nod' }),
    shot([f.x - 1.2, 1.5, f.z + 4.2], [f.x + 1.3, 1.9, f.z - 4], { to: { pos: [f.x - 0.9, 1.45, f.z + 3.8], look: [f.x + 1.5, 2.1, f.z - 4] }, fov: 46 }),
    run((S) => S.face('kai', N * 0.85)),
    say('MEI', 'LOOK WHERE YOU ARE! THE GOLDEN DRAGON. THEY HAVE WING IN THERE.'),
    say('KAI', 'GOOD. RUNNING MAKES ME HUNGRY.', { act: 'hips' }),
    run((S) => S.walk('kai', [[d.x, f.z - 3.5]], 1.9)), wait(1.3),
  ]); },
  // ---------------------------------------------------------------- AREA 2
  '2:start': () => scene('2:start', {
    cast(S) {
      S.kai(3, 0.15, 9.8, N); S.actor('a', 'thugRed', 1.5, 0.15, 3.5, -2.6, 'think'); S.actor('b', 'thugSuit', 4.4, 0.15, 3.3, 2.5, 'cross');
      S.light(3, 2.8, 6.5, [1, 0.86, 0.6], 1.5, 8);
    },
  }, [
    shot([7.4, 3.4, 10.6], [2.6, 1.0, 3], { to: { pos: [6.2, 2.5, 10.2] }, fov: 44 }),
    run((S) => S.walk('kai', [[3, 8]], 1.5)), wait(1.4),
    run((S) => { S.face('a', 0.3); S.face('b', -0.3); S.rest('a', 'hips'); }),
    say('RED FIST', 'WE ARE CLOSED.', { by: 'a', act: 'point' }),
    shot([2.0, 1.6, 4.9], [3.05, 1.3, 7.9], { fov: 36 }),
    say('KAI', 'THE SIGN SAYS OPEN.', { act: 'talk' }),
    shot([3.4, 1.6, 6.6], [3.0, 1.3, 3.3], { fov: 42 }),
    run((S) => { S.face('b', -2.8); S.act('b', 'lookup'); }), wait(1.1), run((S) => S.face('b', -0.5)),
    say('ENFORCER', 'HE IS RIGHT. IT DOES.', { by: 'b', act: 'shrug' }),
    run((S) => S.face('a', 1.3)),
    say('RED FIST', 'WHOSE SIDE ARE YOU ON?', { by: 'a', act: 'ask' }),
    shot([5.8, 1.9, 9.6], [2.8, 1.1, 4.6], { fov: 44 }),
    run((S) => { S.face('a', 0.3); S.rest('a', 'guard'); S.rest('b', 'guard'); S.rest('kai', 'guard'); S.sound('swing'); }), wait(0.9),
  ]),
  // the Head Chef and his soup
  '2:chef': () => scene('2:chef', {
    cast(S) {
      S.kai(21.4, 0.15, -1.4, N); S.actor('chef', 'thugChef', 22, 0.15, -5.75, SOUTH, 'stir', 1.4);
      const pot = S.mesh(S.pot(0.34, 0.42, 0x8a9098)); pot.position.set(22.15, 1.36, -4.85); const soup = S.mesh(S.pot(0.29, 0.04, 0xd89a3a)); soup.position.set(22.15, 1.56, -4.85);
      S.light(22.3, 2.9, -3.4, [1, 0.88, 0.65], 1.7, 7);
    },
  }, [
    shot([24.6, 2.1, -2.2], [22, 1.6, -5.6], { to: { pos: [24.1, 2.0, -2.7] }, fov: 42 }), wait(0.6),
    say('HEAD CHEF', 'MORE GINGER. ALWAYS MORE GINGER.', { by: 'chef', act: 'stir' }),
    shot([22.8, 1.75, -3.7], [21.4, 1.35, -1.4], { fov: 36 }),
    say('KAI', 'WAITER? THERE IS A RED FIST IN MY SOUP.', { act: 'point' }),
    shot([21.6, 1.6, -2.7], [22, 1.95, -5.75], { to: { pos: [21.7, 1.6, -3.0] }, fov: 42 }),
    run((S) => S.act('chef', 'stand')), wait(0.7),
    run((S) => S.rest('chef', 'hips')),
    say('HEAD CHEF', 'NOBODY COMES INTO MY KITCHEN.', { by: 'chef', act: 'hips' }),
    shot([22.8, 1.75, -3.7], [21.4, 1.35, -1.4], { fov: 36 }),
    say('KAI', 'THE DOOR SAID PUSH.', { act: 'shrug' }),
    shot([23.8, 1.4, -2.6], [22, 1.8, -5.75], { fov: 44 }),
    say('HEAD CHEF', 'THEN I WILL PUSH YOU OUT. ONE PLATE AT A TIME!', { by: 'chef', act: 'flex' }),
    run((S) => { S.sound('taunt'); S.shake = 0.2; }), wait(0.4),
  ]),
  '2:chefEnd': () => scene('2:chefEnd', {
    cast(S) {
      S.kai(20.9, 0.15, -2.1, 0.9); S.actor('chef', 'thugChef', 22.9, 0.15, -2.9, -0.9, 'kneel', 1.4);
      S.prop('kai', S.pot(0.1, 0.09, 0xe8e0d0)); S.light(21.9, 2.9, 0.4, [1, 0.88, 0.65], 1.7, 7);
    },
  }, [
    shot([22.2, 1.8, 2.0], [21.9, 1.2, -2.6], { to: { pos: [22.1, 1.7, 1.6] }, fov: 42 }), wait(0.5),
    say('HEAD CHEF', 'BE HONEST. THE SOUP.', { by: 'chef', act: 'kneeltalk' }),
    shot([21.9, 1.7, 0.2], [20.9, 1.55, -2.1], { fov: 34 }),
    run((S) => { S.face('kai', 0.3); S.act('kai', 'taste'); }), wait(1.9),
    say('KAI', 'IT NEEDS SALT.', { act: 'think' }),
    shot([22.2, 1.8, 1.8], [22.0, 1.1, -2.6], { fov: 44 }),
    run((S) => { S.rest('chef', 'knockdown', 0.1); S.sound('landHard'); S.shake = 0.2; }), wait(1.5),
    say('MEI', 'KAI! STOP EATING! WING IS PAST THE COLD STORE.'),
  ]),
  // Wing is free; two suits and an old friend are waiting below
  '2:twins': () => scene('2:twins', {
    cast(S) {
      S.kai(-22.3, 5.6, -27.5, -2.2); S.actor('wing', 'wing', -23.5, 5.6, -28.2, 1.0, 'hips');
      S.actor('a', 'thugSuit', -12.1, 0.15, -15.6, SOUTH, 'cross'); S.actor('b', 'thugSuit', -10.3, 0.15, -15.6, SOUTH, 'cross');
      S.actor('vest', 'thugBruiser', -8.3, 0.15, -17.4, -0.35, 'cross', 1.18);
      S.light(-21.6, 8.2, -25.8, [1, 0.9, 0.7], 1.6, 6); S.light(-10.8, 3, -12.6, [0.95, 1, 0.8], 1.8, 8);
    },
  }, [
    shot([-21.6, 7.2, -24.6], [-22.9, 6.8, -27.9], { to: { pos: [-21.8, 7.15, -24.9] }, fov: 38 }),
    say('UNCLE WING', 'YOU ARE LATE. DID YOU EAT?', { act: 'hips' }),
    say('KAI', 'I HAD SOME SOUP.', { act: 'talk' }),
    say('UNCLE WING', 'THEIR SOUP? KID...', { act: 'shake' }),
    shot([-11.2, 1.6, -11.0], [-11.1, 1.2, -15.8], { to: { pos: [-11.2, 1.5, -11.7] }, fov: 42 }),
    run((S) => S.sound('taunt')),
    say('TWIN A', 'WE ARE THE TWIN SUITS.', { by: 'a', act: 'talk' }),
    say('TWIN B', 'WE FINISH EACH OTHER\'S...', { by: 'b', act: 'talk' }),
    say('TWIN A', '...LUNCH.', { by: 'a', act: 'nod' }),
    run((S) => S.face('b', -1.2)), wait(0.5),
    say('TWIN B', 'SENTENCES! IT IS SENTENCES!', { by: 'b', act: 'ask' }),
    shot([-9.4, 1.5, -14.1], [-8.3, 1.55, -17.4], { fov: 38 }),
    say('IRON VEST', 'MY MOTHER MADE ME ANOTHER VEST.', { by: 'vest', act: 'knock' }),
    shot([-21.6, 7.0, -25.0], [-22.6, 6.85, -27.7], { fov: 36 }),
    run((S) => S.face('kai', 0.8)),
    say('KAI', 'WAIT HERE, UNCLE. THIS WILL NOT BE LONG.', { act: 'palm' }),
  ]),
  '2:twinsEnd': () => scene('2:twinsEnd', {
    cast(S) {
      S.kai(-9.4, 0.15, -14.6, -2.0); S.actor('a', 'thugSuit', -12.0, 0.15, -15.8, 0.6, 'kneel'); S.actor('b', 'thugSuit', -10.8, 0.15, -16.3, 0.3, 'kneel');
      S.actor('wing', 'wing', -4.6, 0.15, -13.6, -W2); S.light(-10, 3, -11.8, [0.95, 1, 0.8], 1.8, 8);
    },
  }, [
    shot([-8.8, 1.7, -11.0], [-10.8, 0.9, -15.6], { to: { pos: [-9.1, 1.6, -11.4] }, fov: 42 }), wait(0.4),
    say('TWIN A', 'WE LOST.', { by: 'a', act: 'kneeltalk' }),
    say('TWIN B', 'TOGETHER.', { by: 'b', act: 'kneeltalk' }),
    say('TWIN A', '...THAT ONE WAS RIGHT.', { by: 'a', act: 'kneeltalk' }),
    run((S) => S.walk('wing', [[-8.2, -14.0]], 2.4)),
    shot([-8.6, 1.6, -11.6], [-8.9, 1.3, -14.4], { fov: 38 }), wait(1.2),
    run((S) => S.face('kai', 1.1)),
    say('UNCLE WING', 'NOT BAD. NOW PICK UP THE TIN, AND STAND UP STRAIGHT.', { act: 'point' }),
    say('KAI', 'YES, UNCLE.', { act: 'bow' }),
  ]),
  '2:end': (g) => { const y = Math.max(0.15, g.player.b.y); return scene('2:end', {
    cast(S) { S.kai(3.7, y, -45, W2 * 0.8); S.rest('kai', 'hold', 0); S.tin('kai'); S.actor('wing', 'wing', 5.4, y, -44.9, -W2 * 0.8); S.light(4.6, 2.8, -42.6, [1, 0.86, 0.6], 1.6, 8); },
  }, [
    shot([4.6, 1.9, -40.2], [4.55, 1.15, -45], { to: { pos: [4.6, 1.75, -40.9] }, fov: 38 }),
    say('KAI', 'TWO TINS AND ONE UNCLE. NOT A BAD NIGHT.', { act: 'show' }),
    shot([3.5, 1.65, -43.4], [5.3, 1.4, -44.9], { fov: 36 }),
    say('UNCLE WING', 'LEUNG HAS THE LAST ONE. TOP OF THE NEON TOWER.', { act: 'talk' }),
    say('UNCLE WING', 'THE NIGHT TRAIN RUNS RIGHT UNDER IT.', { act: 'point' }),
    shot([5.6, 1.65, -43.3], [3.8, 1.4, -45], { fov: 36 }),
    say('KAI', 'I DO NOT HAVE A TICKET.', { act: 'shrug' }),
    shot([4.6, 1.9, -40.6], [4.55, 1.2, -45], { fov: 36 }),
    say('UNCLE WING', 'THEN SIT ON TOP. I WILL PUT THE KETTLE ON.', { act: 'hips' }),
    run((S) => S.walk('kai', [[3.4, -43], [2.9, -39.6]], 2.6, 'hold')), wait(1.0),
  ]); },
  // ---------------------------------------------------------------- THE TRAIN
  'train:start': () => scene('train:start', {
    cast(S) {
      const k = S.kai(1.2, 6.5, 0, W2); k.vy = -1; k.floor = 0;
      k.onLand = () => { S.shake = 0.25; S.sound('landHard'); S.pose(k, 'landHard', 0.03); S.g.fx.dust(1.2, 0.05, 0, 10); }; S.pose(k, 'fall', 0);
      S.light(2.4, 2.6, 2.4, [0.9, 0.9, 1], 1.5, 7);
    },
  }, [
    shot([-3.4, 1.4, 4.4], [1.4, 1.3, 0], { fov: 46 }), wait(1.9),
    run((S) => S.pose(S.people.kai, 'stand', 0.3)),
    shot([4.2, 1.6, 2.5], [1.3, 1.2, 0], { to: { pos: [4.0, 1.6, 2.2] }, fov: 36 }),
    say('MEI', 'KAI! ARE YOU ON THE TRAIN?'),
    say('KAI', 'ON IT. YES. VERY MUCH ON IT.', { act: 'lookdown' }),
    shot([-2.4, 2.3, 1.8], [8, 0.9, -0.4], { fov: 46 }),
    say('MEI', 'SIX CARS TO THE ENGINE. JUMP THE GAPS, AND SLIDE UNDER THE LOW BARS!'),
    run((S) => S.act('kai', 'nose')), wait(1.2),
  ]),
  // the big man on the engine wants to see a ticket
  'train:grabber': (g) => { const T = g.level.train, x = T.carX(T.engine); return scene('train:grabber', {
    cast(S) { S.kai(x + 1.6, 0, 0, W2); S.actor('big', 'thugGrabber', x + 5.2, 0, 0, -W2, 'cross', 1.2); S.light(x + 3.4, 2.8, 3, [1, 0.85, 0.7], 1.6, 8); },
  }, [
    shot([x + 1.6, 1.9, 4.6], [x + 3.6, 1.2, 0], { to: { pos: [x + 2.0, 1.8, 4.2] }, fov: 42 }), wait(0.4),
    say('BIG MAN', 'TICKET.', { by: 'big', act: 'point' }),
    shot([x + 3.2, 1.6, 1.8], [x + 1.6, 1.3, 0], { fov: 38 }),
    run((S) => S.act('kai', 'pockets')), wait(1.6),
    say('KAI', 'I THINK I LEFT IT IN MY OTHER TROUSERS.', { act: 'shrug' }),
    shot([x + 3.0, 1.5, 1.6], [x + 5.2, 1.6, 0], { fov: 42 }),
    say('BIG MAN', 'THEN WE HUG IT OUT.', { by: 'big', act: 'hug' }),
    run((S) => S.rest('big', 'hug')),
    shot([x + 1.0, 2.1, 4.2], [x + 3.6, 1.1, 0], { fov: 42 }),
    say('MEI', 'DO NOT LET HIM HUG YOU! TAP Q TO GET LOOSE!', { act: 'scared' }),
  ]); },
  'train:end': () => scene('train:end', {
    cast(S) {
      S.kai(83.5, 0, 0, -0.5); S.light(84.6, 2.8, 2.8, [1, 0.6, 0.9], 1.6, 8);
      // the tower's lights, over his shoulder
      for (const [x, y, h, w, c] of [[78.5, 7, 7, 1.0, 0xff3a8a], [81.2, 9.5, 4, 0.9, 0x30d8ff], [84.2, 6.4, 8.5, 1.3, 0xffc030], [87.6, 8.5, 5, 0.9, 0xff5a30], [90.4, 6.8, 6, 1.0, 0x8a5aff]]) { const m = S.sign(w, h, c); m.position.set(x, y, -9); }
    },
  }, [
    shot([87.6, 1.8, 4.2], [83, 1.1, 0], { to: { pos: [87.0, 1.8, 3.8] }, fov: 42 }),
    run((S) => S.act('kai', 'dust')), wait(1.5),
    say('MEI', 'THAT WAS NOT A STATION, KAI.'),
    say('KAI', 'IT WAS MY STOP.', { act: 'shrug' }),
    shot([82.6, 0.8, 4.4], [83.8, 1.5, 0], { to: { pos: [82.6, 0.6, 5.0], look: [84, 3.0, -2] }, fov: 48 }),
    run((S) => { S.face('kai', 0.2); S.rest('kai', 'lookup'); }),
    say('MEI', 'THE NEON TOWER. LEUNG IS ON THE ROOF, WITH THE LAST TIN.', { act: 'lookup' }),
    say('KAI', 'OF COURSE HE IS. NEVER THE GROUND FLOOR.', { act: 'hips' }),
  ]),
  // ---------------------------------------------------------------- AREA 3
  '3:start': () => scene('3:start', {
    cast(S) {
      S.kai(4.5, 0.05, 4, N); S.people.kai.yaw = 0.3;
      S.actor('leung', 'bossLeung', 0, 16.5, -56, N, 'behind');
      S.actor('a', 'thugRed', 1.5, 16.5, -54.4, -2.4, 'stand');
      S.light(0.8, 19, -52.2, [1, 0.6, 0.75], 1.7, 9); S.light(5.6, 2.6, 6.4, [1, 0.75, 0.8], 1.4, 7);
    },
  }, [
    shot([0, 18.6, -47], [0, 17.7, -56], { to: { pos: [0.8, 17.9, -50.6], look: [0.5, 17.6, -56] }, fov: 42 }), wait(0.6),
    say('RED FIST', 'MASTER, THE BOY BEAT EVERYONE.', { by: 'a', act: 'bow' }),
    say('LEUNG', 'EVERYONE?', { act: 'behind' }),
    shot([0.75, 17.95, -56.9], [1.5, 17.75, -54.4], { fov: 40 }),
    say('RED FIST', 'NOT ME. I WAS AT LUNCH.', { by: 'a', act: 'shrug' }),
    shot([-1.5, 18.0, -52.6], [0.6, 17.7, -55.6], { fov: 42 }),
    run((S) => S.face('leung', 0.7)), wait(0.8),
    say('LEUNG', 'THEN YOU ARE NEXT.', { act: 'point' }),
    run((S) => { S.act('a', 'scared'); }), wait(0.6),
    shot([6.0, 1.7, 7.4], [4.5, 1.35, 4], { to: { pos: [5.8, 1.65, 7.0] }, fov: 38 }),
    say('KAI', 'WHY DO THE BAD ONES ALWAYS LIVE AT THE TOP?', { act: 'hips' }),
    say('MEI', 'THE VIEW. LIGHT BOTH GENERATORS, AND HIS LIFT WILL COME DOWN FOR YOU.'),
    run((S) => { S.rest('kai', 'guard'); S.act('kai', 'nose'); }), wait(1.3),
  ]),
  // Hook, in the cab of his crane
  '3:hook': () => scene('3:hook', {
    cast(S) {
      S.kai(-20.4, 7, -18.2, -2.5); S.actor('hook', 'thugSuit', -27.0, 11.05, -26.2, 0.7, 'hips');
      S.light(-25.6, 13, -23.4, [1, 0.8, 0.6], 1.7, 6); S.light(-19.6, 9.4, -16, [1, 0.7, 0.85], 1.5, 6);
    },
  }, [
    shot([-24.2, 12.9, -22.6], [-27.0, 12.45, -26.2], { to: { pos: [-24.6, 12.8, -23.2] }, fov: 42 }), wait(0.4),
    say('HOOK', 'THEY CALL ME HOOK!', { by: 'hook', act: 'flex' }),
    shot([-21.6, 8.6, -20.6], [-20.4, 8.35, -18.2], { fov: 36 }),
    say('KAI', 'BECAUSE OF THE CRANE?', { act: 'think' }),
    shot([-25.2, 12.8, -23.6], [-27.0, 12.45, -26.2], { fov: 38 }),
    say('HOOK', 'BECAUSE OF THE FISHING. THE CRANE IS NEW.', { by: 'hook', act: 'shrug' }),
    shot([-17.4, 9.6, -13.0], [-22.8, 9.4, -21.6], { fov: 50 }),
    run((S) => { S.sound('taunt'); S.rest('hook', 'laugh'); }),
    say('HOOK', 'NOW HOLD STILL, LITTLE FISH!', { by: 'hook', act: 'point' }),
    run((S) => S.act('kai', 'nose')), wait(1.1),
  ]),
  // Master Leung, on his own roof, in the rain
  '3:leung': (g) => scene('3:leung', {
    cast(S) {
      S.kai(0.2, 16.5, -50.2, N); S.actor('leung', 'bossLeung', 0, 16.5, -57, N, 'behind'); S.rest('leung', 'behind', 0);
      S.light(1.2, 19, -53.4, [1, 0.62, 0.72], 1.5, 9); S.light(-1.6, 18.6, -47.6, [0.8, 0.85, 1], 1.2, 6);
    },
  }, [
    shot([6.4, 19.3, -50.0], [-0.2, 17.5, -54.4], { to: { pos: [5.2, 18.5, -50.2], look: [0, 17.5, -54.4] }, fov: 48 }), wait(1.4),
    say('LEUNG', 'DO YOU KNOW WHY I CHOSE THIS ROOF?', { act: 'behind' }),
    shot([-1.2, 18.05, -52.4], [0.2, 17.85, -50.2], { fov: 36 }),
    say('KAI', 'CHEAP RENT?', { act: 'ask' }),
    shot([1.7, 18.0, -53.6], [0, 17.8, -57], { to: { pos: [1.5, 17.95, -54.0] }, fov: 38 }),
    run((S) => S.face('leung', 0.25)), wait(0.9),
    say('LEUNG', 'THE VIEW. FROM UP HERE, YOUR WHOLE STREET IS THIS BIG.', { act: 'small' }),
    shot([-1.1, 18.05, -52.2], [0.2, 17.85, -50.2], { fov: 34 }),
    say('KAI', 'FUNNY. FROM DOWN THERE, SO ARE YOU.', { act: 'small' }),
    shot([0.9, 18.0, -54.6], [0, 17.95, -57], { fov: 32 }), wait(0.9),
    say('LEUNG', 'A MARKET, A KITCHEN AND A TRAIN. ALL THAT, FOR ONE OLD MAN?', { act: 'sweep' }),
    shot([1.5, 18.0, -52.3], [0.2, 17.85, -50.2], { fov: 36 }),
    say('KAI', 'HE MAKES VERY GOOD TEA.', { act: 'stand' }),
    shot([7.4, 17.8, -53.6], [0.1, 17.4, -53.6], { to: { pos: [6.8, 17.75, -53.6] }, fov: 46 }),
    say('LEUNG', 'THEN SHOW ME WHAT TEA CAN DO.', { act: 'talk' }),
    run((S) => { S.act('leung', 'salute'); S.act('kai', 'salute'); }), wait(2.1),
    run((S) => { if (g.weather && g.weather.lightning) g.weather.lightning(); S.rest('leung', 'guard'); S.rest('kai', 'guard'); S.sound('swing'); S.shake = 0.15; }), wait(1.0),
  ]),
  '3:leungEnd': (g) => scene('3:leungEnd', {
    cast(S) { S.kai(1.4, 16.5, -53.2, -2.3); S.actor('leung', 'bossLeung', 0, 16.5, -54.6, 0.75, 'kneel'); S.light(1.4, 19, -50.6, [1, 0.85, 0.65], 1.5, 8); },
  }, [
    shot([2.6, 18.0, -50.2], [0.6, 17.4, -54], { to: { pos: [2.3, 17.9, -50.7] }, fov: 42 }), wait(0.8),
    say('LEUNG', 'BEATEN. BY A TEA BOY.', { act: 'kneeltalk' }),
    shot([-0.2, 18.0, -51.9], [1.4, 17.85, -53.2], { fov: 36 }),
    say('KAI', 'DELIVERY BOY. THE TEA IS EXTRA.', { act: 'shrug' }),
    shot([0.7, 17.6, -51.9], [0, 17.35, -54.6], { fov: 36 }),
    say('LEUNG', 'HA! KEEP THE LAST TIN, BOY. YOU EARNED THE STREET.', { act: 'kneeltalk' }),
    shot([-1.6, 17.9, -50.8], [0.7, 17.3, -53.9], { fov: 42 }),
    say('KAI', 'THE FIRST CUP IS ON THE HOUSE.', { act: 'bow' }), wait(0.4),
  ]),
};
export function storyScene(g, area, when) { const f = STORY[`${area}:${when}`]; return f ? f(g) : null; }
