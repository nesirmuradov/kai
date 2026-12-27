// Build step 31 checks: the user's music and sound files. Silent: the sound player is attached to an offline
// audio context (never played out loud) and the game itself runs muted, as every check does.
// Every file decodes; each game sound uses the right file (read from the player's own log); a missing file
// falls back to the code sound; footsteps follow the floor; thunder goes close then far; the rain loops the file;
// and each scene asks for its own track.
import fs from 'fs';
const H = fs.readFileSync(new URL('../a1/helpers.js', import.meta.url), 'utf8');
const base = 'http://localhost:5310/kai-stunts/index.html';
const lib = String.raw`const {check}=T; const g=window.__kai; g.manual=true;`;
const jobs = {
  files: [`${base}?area=1&test`, String.raw`
    const {check}=T; const A=await import('./src/game/audio.js'); const S=new A.Sfx(false); S.attach(new OfflineAudioContext(2, 44100, 44100)); await S.loadFiles();
    const bad=A.SOUND_FILES.filter(n=>!S.files[n]);
    check('All 18 sound files decode (kick.mp3 is left out: it is the same file as block.mp3)', {bad, n:A.SOUND_FILES.length, kick:A.SOUND_FILES.includes('kick')}, bad.length===0 && A.SOUND_FILES.length===18 && !A.SOUND_FILES.includes('kick'));
    const steps=['steps-concrete','steps-metal','steps-wood','steps-wet'].map(n=>[n,(S.slices[n]||[]).length]);
    check('Each footstep file splits into single steps (at least 4)', steps, steps.every(([,k])=>k>=4));
    const ctx=new OfflineAudioContext(2, 44100, 44100), tracks=['title','backstreets','harbor','rooftops','boss','wrap','chase','train','leung','credits','dojo-waves','morning'], mbad=[];
    for (const k of tracks) { try { const r=await fetch('assets/music/'+k+'.mp3'); await ctx.decodeAudioData(await r.arrayBuffer()); } catch(e) { mbad.push(k); } }
    check('All 12 music tracks decode (the 6 new ones too)', {mbad}, mbad.length===0);
    // each game sound and its file, from the player's own log
    const want={hit:'punch', hitHeavy:'punch-heavy', hitFinish:'finisher', block:'block', parry:'block', ko:'body-fall', fall:'body-fall', smash:'smash-wood', propBreak:'smash-wood', brk_wood:'smash-wood', brk_glass:'smash-glass', brk_clay:'smash-clay', brk_metal:'smash-metal', cans:'cans'};
    const wrong=[]; for (const [n,f] of Object.entries(want)) { S.play(n); const r=S.recent.at(-1); if(r.file!==f) wrong.push([n,r.file]); }
    check('Each game sound plays its file (punch, heavy hits, the finisher, block and parry, falls, smashes by material, the can drop)', wrong, wrong.length===0);
    S.play('thunder'); const t1=S.recent.at(-1).file; S.play('thunder'); const t2=S.recent.at(-1).file;
    check('Thunder: close on the first bolt, far on the second', {t1,t2}, t1==='thunder-close' && t2==='thunder-far');
    S.floorOf=()=> 'metal'; S.play('step'); const st1=S.recent.at(-1).file; S.floorOf=()=> 'wet'; S.play('step'); const st2=S.recent.at(-1).file; S.floorOf=null; S.play('step'); const st3=S.recent.at(-1).file;
    check('Footsteps follow the floor (metal, wet, and concrete by default)', {st1,st2,st3}, st1==='steps-metal' && st2==='steps-wet' && st3==='steps-concrete');
    // a missing file: the code sound, and nothing breaks
    delete S.files.punch; S.files.cans=null; let threw=false; try { S.play('hit'); S.play('cans'); S.play('kick'); S.play('swing'); } catch(e) { threw=e.message; }
    const r=S.recent.slice(-4).map(x=>x.file);
    check('With a file gone (or broken), its code sound plays instead and nothing breaks', {r, threw}, !threw && r[0]===null && r[1]===null);
    S.rainLoop(1);
    check('The rain loops the recorded file (blended at the seam)', {file:!!S.rainFile, loop:S.rainSrc&&S.rainSrc.loop, len:+S.files.rain.duration.toFixed(2)}, S.rainFile && S.rainSrc.loop && S.files.rain.duration>15);
    check('The applause plays its file', {ok:S.playFile('applause')}, S.playFile('applause')===true);
    const fk=window.__floorKind;
    check('The floor under Kai: a grate top is metal, a plank or wood floor is wood, the rest concrete', [fk({faces:{py:'grate'}}), fk({mat:'woodFloor'}), fk({mat:'redwood'}), fk({mat:'flag'}), fk(null)], fk({faces:{py:'grate'}})==='metal' && fk({mat:'woodFloor'})==='wood' && fk({mat:'flag'})==='concrete' && fk(null)==='concrete');
    return T.results;`],
  chase: [`${base}?area=chase&test&play`, String.raw`${lib} for(let i=0;i<10;i++) g.manualStep(1/30); check('The chase plays its own track', {track:g.music.track}, g.music.track==='chase'); return T.results;`],
  train: [`${base}?area=train&test&play`, String.raw`${lib} for(let i=0;i<10;i++) g.manualStep(1/30); check('The train plays its own track, and its car roofs are metal underfoot', {track:g.music.track, floor:g.audio.floorOf()}, g.music.track==='train' && g.audio.floorOf()==='metal'); return T.results;`],
  rooftops: [`${base}?area=3&test&noending`, String.raw`${lib} const A=g.area; if(A.spawnLeung) A.spawnLeung(); A.startFight(); for(let i=0;i<10;i++) g.manualStep(1/30); const t1=g.music.track; g.weather.finalBlow(); const t2=g.music.track;
    check('Leung\'s duel plays its own track; the final blow brings the sunrise track', {t1,t2}, t1==='leung' && t2==='morning'); return T.results;`],
  ending: [`${base}?area=3&test&ending&play`, String.raw`${lib} for(let i=0;i<30;i++) g.manualStep(1/30); check('The reveal and credits play the credits track', {track:g.music.track}, g.music.track==='credits'); return T.results;`],
  dojo: [`${base}?area=dojo&test&mode=survival`, String.raw`${lib} for(let i=0;i<10;i++) g.manualStep(1/30); const t1=g.music.track; g.area.startPractice(); const t2=g.music.track;
    check('The dojo: survival plays its own track, practice the calm one', {t1,t2}, t1==='dojo-waves' && t2==='backstreets'); return T.results;`],
};
for (const [name, [url, body]] of Object.entries(jobs))
  fs.writeFileSync(new URL(`./job-${name}.json`, import.meta.url), JSON.stringify([{ url, wait: 9000 }, { js: H, after: 50 }, { js: body, save: `tools/checks/f30/r-${name}.json` }]));
