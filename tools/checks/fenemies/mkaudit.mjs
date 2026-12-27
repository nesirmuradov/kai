// Enemies pillar: a fight audit (numbers, not pass/fail). For each named fight it plays two runs:
//   mash  - the f29 key bot (walk up, punch, punch, kick; circle after blocks)
//   still - Kai stands still in the court for 20 s and does nothing
// and records: time to win, every point of damage Kai takes (by the enemy and the state it was in when
// the damage landed), and how many times each boss move was started. Kai's health is topped up (never
// dies) so the run always finishes. Writes tools/checks/fenemies/a-<area>.json.
//   node tools/checks/fenemies/mkaudit.mjs [base url]   then   node tools/shot.mjs 1280 720 <job>
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const BOT = fs.readFileSync(new URL('../f29/bot.js', import.meta.url), 'utf8');
const ANS = fs.readFileSync(new URL('./answer.js', import.meta.url), 'utf8');
const base = process.argv[2] || 'http://localhost:5310/kai-stunts/index.html';
import { lib } from './lib.mjs';
const jobs = {
  area1: [`${base}?area=1&test`, String.raw`
    // the Lion: still first (it keeps its health), then a fresh Lion for the mash run
    A.startLion(); settle(0.5); let lion=A.lion; at(lion.b.x, lion.b.y, lion.b.z+3); settle(0.3);
    run('lion','still',[lion],25);
    at(lion.b.x, lion.b.y, lion.b.z+3); settle(0.3); run('lion','mash',[lion],150);
    settle(4); A.resetLion && (A.lion.dead=false); if(A.lion && A.lion.alive===false){ }
    settle(2);
    // the Bruiser (Area 1's end fight) and his helpers
    A.spawnGroup && A.spawnGroup('bruiser'); settle(0.5);
    const br=g.thugs.filter(t=>t.def.group==='bruiser' && t.alive); const boss=br.find(t=>t.def.boss)||br[0];
    if(boss){ at(boss.b.x, boss.b.y, boss.b.z+3); settle(2); run('bruiser','still',br,20); run('bruiser','mash',br,120); }
    location.hash='';
  `],
  lionans: [`${base}?area=1&test&noextras`, String.raw`
    A.startLion(); settle(2.2); let lion=A.lion; at(lion.b.x, lion.b.y, lion.b.z+3.5); settle(0.3);
    run('lion','answer',[lion],150,{perOpening:6}); OUT.lionRears=lion.rearLog||0;
  `],
  twinsans: [`${base}?area=2&test`, String.raw`
    A.lockSmashed(); settle(1); const bs=A.bosses||[]; at(bs[0].b.x, bs[0].b.y, bs[0].b.z+3); settle(0.3);
    run('twins+vest','answer',bs,180); OUT.twinBonks=bs.map(t=>t.bonkLog||0);
  `],
  area2: [`${base}?area=2&test`, String.raw`
    for(const id of ['dining','kitchen']){ if(!A.groups[id]&&A.spawnGroup) A.spawnGroup(id); for(const t of g.thugs) if(t.def.group===id){ t.hp=0; t.alive=false; t.state='gone'; t.c.root.visible=false; if(g.onKO) g.onKO(t); } }
    settle(1); const chef=A.chef;
    if(chef){ at(chef.b.x, 0.15, -4.2); settle(0.3); run('headchef','still',[chef],25); at(chef.b.x, 0.15, -4.2); settle(0.3); run('headchef','mash',[chef],150); }
    settle(2);
    A.lockSmashed(); settle(1); const bs=A.bosses||[];
    if(bs.length){ at(bs[0].b.x, bs[0].b.y, bs[0].b.z+3); settle(0.3); run('twins+vest','still',bs,20); run('twins+vest','mash',bs,180); OUT.twinBonks=bs.map(t=>t.bonkLog||0); }
  `],
  area3: [`${base}?area=3&test&noending`, String.raw`
    if (A.spawnLeung) A.spawnLeung(); settle(1);
    const boss=A.leung||g.thugs.find(t=>t.isLeung);
    if(boss){ at(boss.b.x, boss.b.y, boss.b.z+2.5); settle(1.5); const L2=()=>g.thugs.filter(t=>t.isLeung||t.def.helper);
      run('leung p1','still',[boss],20);
      boss.hp=Math.floor(boss.maxHp*2/3)-1; settle(3); run('leung p2','still',L2(),20);
      boss.hp=Math.floor(boss.maxHp/3)-1; settle(3); run('leung p3','still',[boss],20);
    }
  `],
  area3b: [`${base}?area=3&test&noending`, String.raw`
    if (A.spawnLeung) A.spawnLeung(); settle(1);
    const boss=A.leung||g.thugs.find(t=>t.isLeung);
    if(boss){ at(boss.b.x, boss.b.y, boss.b.z+2.5); settle(1.5); run('leung','mash',[boss],240); }
  `],
  area3c: [`${base}?area=3&test&noending`, String.raw`
    if (A.spawnLeung) A.spawnLeung(); settle(1);
    const boss=A.leung||g.thugs.find(t=>t.isLeung);
    if(boss){ at(boss.b.x, boss.b.y, boss.b.z+2.6); settle(1.5); run('leung','answer',[boss],300); }
  `],
};
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(new URL(`./job-a-${name}.json`, import.meta.url), JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js: BOT, after: 50 }, { js: ANS, after: 50 }, { js: `${lib}; try { ${body} } catch(e) { OUT.error=e.message+' '+e.stack; } return OUT;`, save: `tools/checks/fenemies/a-${name}.json` }]));
