// Mixamo file name -> move slot. First match wins. No imports, so tools/sync-mocap.mjs can use it in Node.
export const NAME_RULES = [
  // (18 Dec) the user's three-stage combo, each stage its own clip (above 'kick' and 'punch', which would take them all)
  [/punch\s*(stage|step)?\s*(one|1)\b/i, 'punch1'],
  [/punch\s*(stage|step)\s*(two|2)\b/i, 'punchB'],
  [/punch\s*(stage|step)\s*(three|3)\b/i, 'punchC'],
  [/kick\s*(stage|step)\s*(one|1)\b/i, 'kick1'],
  [/kick\s*(stage|step)\s*(two|2)\b/i, 'kickB'],
  [/kick\s*(stage|step)\s*(three|3)\b/i, 'kickC'],
  [/bicycle/i, 'bicycleKick'],   // (18 Dec: the user's Flying Bicycle Kick, jump then hold K)
  [/item\s*(on|in)\s*hand/i, 'weaponSwing'],
  [/strafe.*left|left\s*strafe/i, 'strafeL'],
  [/strafe.*right|right\s*strafe/i, 'strafeR'],
  // feature rules first (shared rules, section 6): "Wall Run" would otherwise go to run, "Wall Flip" to flip
  // plan 31: climbing (above 'wallRun', 'flip', 'jump' and 'climbUp', which would take these names)
  [/wall\s*climb|run\s*up\s*wall/i, 'wallClimb'],
  [/wall\s*back\s*flip/i, 'wallBackFlip'],
  [/wall\s*side\s*leap/i, 'wallSideLeap'],
  [/wall\s*hold|wall\s*hang/i, 'wallHold'],   // (15 Dec: the user's Wall Hold; above 'hang')
  [/wall\s*run/i, 'wallRun'],
  [/zip\s*line|zipline/i, 'zip'],   // plan 14 (above 'hang')
  // plans 07/08 (above 'flip', 'kick', 'jump', 'punch' and 'bossSpecial', which would take these names)
  [/rising\s*kick|flip\s*kick|upward\s*kick/i, 'riseKick'],
  [/hurricane|spin\s*kick|360/i, 'spinKick'],
  [/jump\s*attack|ground\s*slam|ground\s*pound/i, 'pound'],
  [/judo\s*throw|shoulder\s*throw/i, 'throwEnemy'],
  // plan 13: above 'hang' and 'weaponSwing', which would take "Hanging Swing" / "Bar Swing"
  [/rope\s*swing/i, 'swingRope'],   // (15 Dec: the user's Rope Swinging; ropes only, above 'swingBar')
  [/bar\s*swing|monkey\s*bar|gymnast|hanging\s*swing|swinging/i, 'swingBar'],
  [/running\s*slide|slide/i, 'slide'],
  [/fight(ing)?\s*idle|boxing\s*idle|fight\s*stance/i, 'guard'],
  [/^idle/i, 'idle'],
  [/^walking|^walk/i, 'walk'],
  [/front\s*flip|back\s*flip|flip/i, 'flip'],
  [/drop\s*kick|flying\s*kick|jump\s*kick/i, 'airKick'],
  [/martelo|roundhouse|mma\s*kick|^kick/i, 'kick'],
  [/^running|^run\b|fast\s*run|sprint/i, 'run'],
  [/falling\s*idle|^falling$/i, 'fall'],
  [/hard\s*landing|landing/i, 'land'],
  [/^jump/i, 'jump'],
  [/freehang\s*climb|braced\s*hang\s*to\s*crouch|climbing\s*up\s*wall|ledge\s*climb/i, 'climbUp'],
  [/hanging\s*idle|braced\s*hang|hang/i, 'hang'],
  [/ladder/i, 'ladder'],
  [/taking\s*punch|head\s*hit|stomach\s*hit/i, 'hitLight'],
  [/uppercut|big\s*hit/i, 'hitHeavy'],
  [/knocked\s*down|falling\s*back|knock/i, 'knockdown'],
  [/getting\s*up|standing\s*up|kip/i, 'getUp'],
  // Expandable future Mixamo slots (drop-in ready without refactoring!)
  [/parry|deflect/i, 'parry'],
  [/block|guard\s*up/i, 'block'],
  [/vault|hurdle/i, 'vault'],
  [/roll/i, 'roll'],
  [/pick\s*up|grab\s*item/i, 'pickup'],
  [/swing|bat|weapon|melee\s*attack/i, 'weaponSwing'],
  [/taunt|roar|bow/i, 'bossTaunt'],
  [/spin\s*attack|special|hurricane/i, 'bossSpecial'],
  [/cross\s*punch|jab|hook/i, 'punch2'],
  [/punch/i, 'punch'],
];

export function keyForFile(name) {
  const base = name.replace(/\.fbx$/i, '').replace(/[-_]+/g, ' ');
  for (const [re, key] of NAME_RULES) if (re.test(base)) return key;
  return null;
}
