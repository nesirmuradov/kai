// Short crunchy sound effects made in code (low-rate noise, thumps; no beepy tunes).
// Off until the first key press; M mutes. Tests run silent (?test or ?mute).
// Build step 31: the user's own sound files (assets/sound/). A game sound plays its file once it has loaded,
// and the code sound below otherwise: a missing or broken file never breaks a sound. kick.mp3 is the same file
// as block.mp3 (the user will remake it), so it isn't loaded and the kick keeps its code sound.
export const SOUND_FILES = ['punch', 'punch-heavy', 'finisher', 'block', 'body-fall', 'cans', 'smash-wood', 'smash-glass', 'smash-clay', 'smash-metal',
  'steps-concrete', 'steps-metal', 'steps-wood', 'steps-wet', 'rain', 'thunder-close', 'thunder-far', 'applause'];
export const SOUND_MAP = { hit: 'punch', hitHeavy: 'punch-heavy', hitFinish: 'finisher', block: 'block', parry: 'block', ko: 'body-fall', fall: 'body-fall',
  smash: 'smash-wood', propBreak: 'smash-wood', brk_wood: 'smash-wood', brk_glass: 'smash-glass', brk_clay: 'smash-clay', brk_metal: 'smash-metal', cans: 'cans' };
// each file's level against the code sounds (the files are all set to a -1 dB peak)
export const SOUND_LEVEL = { punch: 0.85, 'punch-heavy': 0.95, finisher: 1.0, block: 0.7, 'body-fall': 0.8, cans: 0.6, 'smash-wood': 0.75, 'smash-glass': 0.7, 'smash-clay': 0.75, 'smash-metal': 0.7,
  'steps-concrete': 0.32, 'steps-metal': 0.32, 'steps-wood': 0.3, 'steps-wet': 0.3, rain: 0.45, 'thunder-close': 1.0, 'thunder-far': 0.75, applause: 0.7 };
export const FLOOR_STEPS = { concrete: 'steps-concrete', metal: 'steps-metal', wood: 'steps-wood', wet: 'steps-wet' };

export class Sfx {
  constructor(muted = false) {
    this.muted = muted;
    this.ctx = null;
    this.vol = 0.8;         // stage 5: the SOUND volume (0..1); 0.8 gives the old 0.42 bus
    this.pitch = 1;         // plan 05: 0.67 during the slow-motion finish (a third lower)
    this.files = {};        // build step 31: file name -> AudioBuffer (null when missing or broken)
    this.slices = {};       // footstep files -> single steps [start, end] in seconds
    this.recent = [];       // the last sounds asked for, and the file each used (for the checks)
    this.base = 'assets/sound/';
    this.floorOf = null;    // set by the game: the floor under Kai ('concrete', 'metal', 'wood', 'wet')
  }
  // effects bus gain for the current volume (0.8 -> 0.42, as before stage 5)
  get busGain() { return 0.42 * (this.vol / 0.8); }
  setVolume(v) {
    this.vol = Math.max(0, Math.min(1, v));
    if (this.out) this.out.gain.setTargetAtTime(this.busGain, this.ctx.currentTime, 0.02);
  }
  unlock() {
    if (this.muted) return;   // muted: never create or resume the context (a key press must not bring sound back)
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.attach(new AC());
  }
  // the effects bus on a context (a real one when sound is unlocked; the checks attach an offline one)
  attach(ctx) {
    this.ctx = ctx;
    this.out = this.ctx.createGain();
    this.out.gain.value = this.busGain;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 7000;
    this.out.connect(lp); lp.connect(this.ctx.destination);
    // stepped noise, like a low sample rate
    const n = this.ctx.sampleRate;
    this.noise = this.ctx.createBuffer(1, n, this.ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    let hold = 0;
    for (let i = 0; i < n; i++) { if (i % 3 === 0) hold = Math.random() * 2 - 1; d[i] = hold; }
    this.loadFiles();
  }
  // build step 31: load every sound file once; each one that fails stays null and its code sound plays
  loadFiles() {
    if (this.loadingFiles || !this.ctx) return this.loadingFiles;
    const one = async (name) => {
      try {
        const res = await fetch(this.base + name + '.mp3');
        if (!res.ok) throw new Error(res.status);
        const buf = await this.ctx.decodeAudioData(await res.arrayBuffer());
        this.files[name] = name === 'rain' ? this.loopable(buf, 0.5) : buf;
        if (name.startsWith('steps-')) this.slices[name] = this.findSteps(buf);
      } catch { this.files[name] = null; }
    };
    this.loadingFiles = Promise.all(SOUND_FILES.map(one));
    return this.loadingFiles;
  }
  // single footsteps in a run of them: where the loudness jumps up, at least 0.18 s apart, each up to 0.32 s
  findSteps(buf) {
    const d = buf.getChannelData(0), sr = buf.sampleRate, w = Math.floor(sr * 0.01), env = [];
    for (let i = 0; i + w <= d.length; i += w) { let m = 0; for (let k = i; k < i + w; k++) m = Math.max(m, Math.abs(d[k])); env.push(m); }
    const peak = Math.max(...env), on = [];
    for (let i = 1; i < env.length; i++) if (env[i] > peak * 0.35 && env[i - 1] <= peak * 0.35 && (!on.length || i - on[on.length - 1] >= 18)) on.push(i);
    return on.map((i, k) => { const s = Math.max(0, (i - 1) * 0.01); const e = Math.min(k + 1 < on.length ? (on[k + 1] - 1) * 0.01 : buf.duration, s + 0.32); return [s, e]; }).filter(([s, e]) => e - s > 0.06);
  }
  // a loop with no seam: the end blended into the start over `fade` seconds
  loopable(buf, fade) {
    const F = Math.floor(buf.sampleRate * fade), L = buf.length - F;
    if (L <= F) return buf;
    const out = this.ctx.createBuffer(buf.numberOfChannels, L, buf.sampleRate);
    for (let ch = 0; ch < buf.numberOfChannels; ch++) {
      const a = buf.getChannelData(ch), o = out.getChannelData(ch);
      for (let i = 0; i < L; i++) o[i] = i < F ? a[i] * (i / F) + a[L + i] * (1 - i / F) : a[i];
    }
    return out;
  }
  // which file a game sound uses (the floor for steps, close then far for thunder), or null
  fileFor(name) {
    if (name === 'step') return FLOOR_STEPS[(this.floorOf && this.floorOf()) || 'concrete'] || 'steps-concrete';
    if (name === 'thunder') { this.thunderN = (this.thunderN || 0) + 1; return this.thunderN % 2 ? 'thunder-close' : 'thunder-far'; }
    return SOUND_MAP[name] || null;
  }
  // play a file by its own name; false if it isn't there (then the caller plays its code sound)
  playFile(file, gain = 1) {
    const buf = this.files[file];
    if (this.muted || !this.ctx || !buf) return false;
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain();
    src.buffer = buf; src.playbackRate.value = this.pitch;
    g.gain.value = (SOUND_LEVEL[file] ?? 0.8) * gain;
    src.connect(g); g.connect(this.out);
    const sl = this.slices[file];
    if (sl && sl.length) { const s = sl[Math.floor(Math.random() * sl.length)]; src.start(c.currentTime, s[0], s[1] - s[0]); }
    else src.start(c.currentTime);
    return true;
  }
  toggle() { this.muted = !this.muted; if (this.muted && this.ctx) this.ctx.suspend(); else { this.unlock(); if (this.ctx) this.ctx.resume(); } return !this.muted; }

  burst(t, dur, f0, f1, q, gain, type = 'bandpass') {
    const c = this.ctx;
    const src = c.createBufferSource();
    src.buffer = this.noise;
    src.playbackRate.value = 0.8 + Math.random() * 0.4;
    const f = c.createBiquadFilter();
    f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0 * this.pitch, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1 * this.pitch), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f); f.connect(g); g.connect(this.out);
    src.start(t, Math.random() * 0.5, dur + 0.05);
  }
  thump(t, f0, f1, dur, gain, type = 'sine') {
    const c = this.ctx;
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f0 * this.pitch, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * this.pitch), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g); g.connect(this.out);
    o.start(t); o.stop(t + dur + 0.02);
  }
  // plan 24: the rain loop (filtered noise); level 0..1, quieter than the effects (it sits under the music)
  rainLoop(level) {
    if (this.muted || !this.ctx) { this.rainLevel = level; return; }
    // build step 31: the recorded rain, looped without a seam, when it has loaded
    if (!this.rainSrc && level > 0 && this.files.rain) {
      const c = this.ctx, src = c.createBufferSource(), gn = c.createGain();
      src.buffer = this.files.rain; src.loop = true; gn.gain.value = 0;
      src.connect(gn); gn.connect(this.out); src.start();
      this.rainSrc = src; this.rainGain = gn; this.rainFile = true;
    }
    if (this.rainGain && this.rainFile) { this.rainGain.gain.setTargetAtTime(SOUND_LEVEL.rain * level, this.ctx.currentTime, 0.3); this.rainLevel = level; return; }
    if (!this.rainSrc && level > 0) {
      const c = this.ctx, src = c.createBufferSource(), f = c.createBiquadFilter(), gn = c.createGain();
      src.buffer = this.noise; src.loop = true; src.playbackRate.value = 0.7;
      f.type = 'bandpass'; f.frequency.value = 1800; f.Q.value = 0.5; gn.gain.value = 0;
      src.connect(f); f.connect(gn); gn.connect(this.out); src.start();
      this.rainSrc = src; this.rainGain = gn;
    }
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(0.16 * level, this.ctx.currentTime, 0.3);
    this.rainLevel = level;
  }
  play(name) {
    // build step 31: its file when it has loaded, else the code sound (logged either way, for the checks)
    const file = this.fileFor(name), have = !!(file && this.files[file]);
    this.recent.push({ name, file: have ? file : null }); if (this.recent.length > 60) this.recent.shift();
    if (this.muted || !this.ctx) return;
    if (have && this.playFile(file)) return;
    if (name === 'cans') name = 'clack';   // (the can drop's code sound)
    const t = this.ctx.currentTime;
    switch (name) {
      case 'step': this.burst(t, 0.05, 900, 300, 1.2, 0.18, 'lowpass'); this.thump(t, 120, 60, 0.05, 0.12); break;
      case 'jump': this.burst(t, 0.12, 500, 1600, 0.8, 0.12); break;
      case 'land': this.burst(t, 0.08, 700, 200, 1, 0.3, 'lowpass'); this.thump(t, 110, 50, 0.09, 0.3); break;
      case 'landHard': this.burst(t, 0.16, 900, 150, 1, 0.45, 'lowpass'); this.thump(t, 90, 35, 0.18, 0.55); break;
      case 'swing': this.burst(t, 0.09, 1800, 600, 1.4, 0.16); break;
      case 'tell': this.thump(t, 1480, 1400, 0.05, 0.07, 'square'); this.burst(t, 0.04, 3600, 2200, 2, 0.07); break;   // combat pillar: a thug's wind-up
      case 'hit': this.burst(t, 0.07, 2600, 900, 0.9, 0.45); this.thump(t, 160, 60, 0.08, 0.5, 'triangle'); break;
      case 'hitHeavy': this.burst(t, 0.12, 2200, 500, 0.8, 0.55); this.thump(t, 130, 40, 0.14, 0.65, 'triangle'); this.thump(t + 0.02, 760, 690, 0.22, 0.06, 'triangle'); break;   // plan 04: + a ring-out tail
      case 'hitProp': this.burst(t, 0.1, 1500, 700, 2.2, 0.5); this.burst(t + 0.01, 0.06, 4200, 2500, 1.5, 0.3); this.thump(t, 150, 60, 0.1, 0.5, 'triangle'); break;   // plan 04: wood on bone
      case 'hitFinish': this.burst(t, 0.18, 2000, 300, 0.7, 0.6); this.thump(t, 110, 32, 0.28, 0.75, 'triangle'); this.burst(t + 0.03, 0.08, 5000, 2600, 1.2, 0.3, 'highpass'); this.thump(t + 0.02, 620, 560, 0.4, 0.07, 'triangle'); break;   // plan 04
      case 'hurt': this.burst(t, 0.1, 1400, 400, 1, 0.4); this.thump(t, 200, 80, 0.1, 0.35, 'square'); break;
      case 'smash': for (let i = 0; i < 4; i++) this.burst(t + i * 0.025, 0.08, 1200 - i * 150, 300, 3, 0.32); this.thump(t, 140, 60, 0.1, 0.35); break;
      case 'pickup': this.thump(t, 880, 880, 0.18, 0.12, 'triangle'); this.thump(t + 0.07, 1320, 1320, 0.25, 0.1, 'triangle'); break;
      case 'grab': this.burst(t, 0.06, 600, 400, 2, 0.22); break;
      case 'rung': this.thump(t, 2100, 1900, 0.03, 0.05, 'square'); break;
      case 'slide': this.burst(t, 0.45, 600, 300, 0.7, 0.2, 'lowpass'); break;
      case 'bounce': this.thump(t, 140, 340, 0.18, 0.4, 'triangle'); this.burst(t, 0.12, 400, 900, 1, 0.15); break;
      case 'wallkick': this.burst(t, 0.07, 1200, 300, 1, 0.3); this.thump(t, 150, 70, 0.08, 0.3); break;
      case 'fall': this.burst(t, 0.4, 1600, 200, 0.6, 0.2); break;
      case 'ko': this.thump(t, 240, 50, 0.3, 0.4, 'triangle'); break;
      // stage 2: planks, water, guard, parry, props, boss
      case 'clatter': { const f = [520, 400, 300][Math.floor(Math.random() * 3)]; this.thump(t, f, f * 0.6, 0.08, 0.16, 'square'); this.thump(t + 0.06, f * 0.8, f * 0.5, 0.07, 0.12, 'square'); break; }   // plan 16: bamboo, three pitches
      case 'creak': this.thump(t, 190 + Math.random() * 40, 120, 0.22, 0.12, 'sawtooth'); this.burst(t, 0.2, 500, 260, 6, 0.1); break;
      case 'plankDrop': this.burst(t, 0.25, 900, 120, 1.2, 0.35, 'lowpass'); this.thump(t, 120, 45, 0.22, 0.4, 'triangle'); this.burst(t + 0.05, 0.1, 1400, 400, 3, 0.18); break;
      case 'splash': this.burst(t, 0.5, 3000, 400, 0.6, 0.4); this.burst(t + 0.06, 0.35, 1200, 300, 0.8, 0.25, 'lowpass'); this.thump(t, 90, 40, 0.2, 0.3); break;
      case 'block': this.thump(t, 520, 380, 0.08, 0.22, 'square'); this.burst(t, 0.06, 2400, 1200, 2, 0.25); break;
      case 'parry': this.thump(t, 1240, 1180, 0.32, 0.18, 'triangle'); this.thump(t, 1860, 1760, 0.26, 0.1, 'square'); this.burst(t, 0.08, 4000, 1500, 2, 0.35); break;
      case 'propBreak': for (let i = 0; i < 5; i++) this.burst(t + i * 0.02, 0.1, 1600 - i * 200, 300, 3, 0.3); this.thump(t, 180, 70, 0.12, 0.35); break;
      case 'shockwave': this.thump(t, 70, 30, 0.45, 0.6); this.burst(t, 0.5, 600, 90, 0.7, 0.45, 'lowpass'); break;
      case 'taunt': this.thump(t, 300, 600, 0.3, 0.15, 'triangle'); this.thump(t + 0.12, 450, 900, 0.3, 0.12, 'triangle'); break;
      // stage 5: pickups, shortcuts, the radio and the menus
      case 'plankCreak': this.thump(t, 150 + Math.random() * 30, 95, 0.16, 0.12, 'triangle'); this.burst(t, 0.06, 900, 500, 8, 0.12); this.burst(t + 0.07, 0.06, 760, 420, 8, 0.1); break;
      case 'bunEat': this.thump(t, 523, 523, 0.12, 0.12, 'triangle'); this.thump(t + 0.09, 784, 784, 0.22, 0.12, 'triangle'); this.burst(t, 0.05, 1800, 900, 1, 0.06); break;
      case 'shortcut': this.thump(t, 95, 40, 0.3, 0.55, 'triangle'); this.burst(t, 0.22, 1400, 250, 1.4, 0.4, 'lowpass'); this.thump(t + 0.02, 620, 540, 0.18, 0.08, 'square'); this.burst(t + 0.12, 0.08, 2600, 1200, 4, 0.18); break;
      case 'radioBeep': this.burst(t, 0.07, 3200, 1800, 1.2, 0.14); this.thump(t + 0.05, 1480, 1480, 0.05, 0.06, 'square'); this.thump(t + 0.11, 1980, 1980, 0.06, 0.05, 'square'); break;
      case 'reelPickup': [523, 659, 784, 1047, 1319].forEach((f, i) => { this.thump(t + i * 0.075, f, f, i === 4 ? 0.45 : 0.12, 0.1, 'sawtooth'); this.thump(t + i * 0.075, f / 2, f / 2, 0.12, 0.08, 'square'); }); this.burst(t + 0.3, 0.3, 5000, 2000, 0.8, 0.12); break;
      // plan 03: breakables, each with 3 pitch variants
      case 'brk_wood': { const k = [0.85, 1, 1.18][Math.floor(Math.random() * 3)]; for (let i = 0; i < 3; i++) this.burst(t + i * 0.022, 0.09, 1300 * k - i * 160, 320 * k, 3, 0.3); this.thump(t, 150 * k, 70, 0.1, 0.3); break; }
      case 'brk_clay': { const k = [0.9, 1, 1.15][Math.floor(Math.random() * 3)]; this.burst(t, 0.07, 2600 * k, 900 * k, 2.5, 0.32); this.burst(t + 0.04, 0.12, 1800 * k, 600, 3, 0.22); this.thump(t, 300 * k, 140, 0.06, 0.2, 'triangle'); break; }
      case 'brk_glass': { const k = [0.9, 1, 1.12][Math.floor(Math.random() * 3)]; for (let i = 0; i < 4; i++) this.burst(t + i * 0.03, 0.12, 5200 * k - i * 400, 2400 * k, 4, 0.22); this.thump(t, 2400 * k, 2200, 0.05, 0.06, 'triangle'); break; }
      case 'brk_metal': { const k = [0.85, 1, 1.2][Math.floor(Math.random() * 3)]; this.thump(t, 520 * k, 380, 0.25, 0.22, 'square'); this.burst(t, 0.16, 2200 * k, 700, 2, 0.28); this.thump(t + 0.05, 780 * k, 560, 0.2, 0.1, 'triangle'); break; }
      case 'brk_squelch': { const k = [0.85, 1, 1.15][Math.floor(Math.random() * 3)]; this.burst(t, 0.18, 700 * k, 180, 1.2, 0.35, 'lowpass'); this.thump(t, 110 * k, 50, 0.14, 0.3); break; }
      case 'bell': this.thump(t, 1760, 1760, 0.35, 0.1, 'triangle'); this.thump(t + 0.12, 1760, 1760, 0.3, 0.08, 'triangle'); break;
      case 'pop': this.burst(t, 0.06, 4000, 1800, 1, 0.35); this.thump(t, 900, 200, 0.12, 0.2, 'square'); break;
      // plan 22: the train
      case 'horn': this.thump(t, 233, 233, 0.9, 0.18, 'sawtooth'); this.thump(t, 294, 294, 0.9, 0.14, 'sawtooth'); break;
      case 'clack': this.thump(t, 90, 60, 0.05, 0.12); this.thump(t + 0.11, 85, 55, 0.05, 0.1); this.burst(t, 0.04, 1800, 900, 2, 0.06); break;
      // plan 19: hazards
      case 'hiss': this.burst(t, 0.55, 5200, 3000, 0.6, 0.16); break;
      case 'buzz': for (let i = 0; i < 4; i++) this.thump(t + i * 0.07, 110, 110, 0.05, 0.08, 'square'); break;
      case 'fuse': for (let i = 0; i < 6; i++) this.burst(t + i * 0.09, 0.04, 3600, 2200, 3, 0.1); break;
      case 'snap': this.burst(t, 0.06, 3000, 1200, 3, 0.3, 'highpass'); this.thump(t, 900, 300, 0.08, 0.2, 'square'); break;   // plan 17: a metal bracket snapping
      case 'crash': this.burst(t, 0.9, 2500, 300, 1.5, 0.4); this.burst(t + 0.15, 0.7, 4000, 1500, 2, 0.25, 'highpass'); this.thump(t, 90, 40, 0.5, 0.4); break;   // plan 17: the sign smashing on the street
      case 'boom': this.thump(t, 70, 40, 0.5, 0.5, 'sine'); this.burst(t, 0.12, 300, 120, 2, 0.12); break;   // plan 12: the festival drum
      case 'thunder': this.burst(t, 2.2, 400, 60, 0.7, 0.5, 'lowpass'); this.thump(t, 55, 30, 1.6, 0.45); this.burst(t + 0.25, 1.4, 900, 120, 0.9, 0.22, 'lowpass'); break;   // plan 24
      case 'gong': this.thump(t, 140, 120, 2.6, 0.4, 'triangle'); this.thump(t, 211, 190, 2.2, 0.18, 'sine'); this.burst(t, 0.15, 1800, 600, 1.4, 0.2); break;   // plan 20
      case 'ring': for (let i = 0; i < 4; i++) this.thump(t + i * 0.12, 1400, 1380, 0.08, 0.08, 'square'); break;   // plan 20: the payphone
      case 'jingle': [660, 880, 990, 1320].forEach((f, i) => this.thump(t + i * 0.09, f, f, 0.08, 0.08, 'square')); break;   // plan 20: the arcade
      case 'fizz': this.burst(t, 0.35, 5000, 2500, 1.2, 0.18, 'highpass'); break;   // plan 20: a can
      case 'drip': this.thump(t, 1700 + Math.random() * 500, 900, 0.05, 0.06, 'triangle'); break;   // plan 24: a drop on metal
      case 'zip': this.burst(t, 0.28, 900, 1700, 2.2, 0.08); break;   // plan 14: the line's whirr (played faster as he speeds up)
      case 'whoosh': this.burst(t, 0.35, 500, 2400, 1.6, 0.22); this.burst(t + 0.1, 0.3, 2000, 700, 1.2, 0.14); break;
      case 'coin': this.thump(t, 1568, 1568, 0.06, 0.07, 'triangle'); this.thump(t + 0.045, 2093, 2093, 0.12, 0.06, 'triangle'); break;
      case 'menuMove': this.thump(t, 900, 900, 0.035, 0.05, 'square'); break;
      case 'menuOk': this.thump(t, 660, 660, 0.05, 0.07, 'square'); this.thump(t + 0.05, 990, 990, 0.08, 0.06, 'square'); break;
      case 'menuBack': this.thump(t, 660, 440, 0.08, 0.06, 'square'); break;
      case 'menuNo': this.thump(t, 140, 120, 0.12, 0.12, 'square'); break;
      case 'stamp': this.thump(t, 120, 45, 0.18, 0.5, 'triangle'); this.burst(t, 0.1, 1100, 300, 1, 0.3, 'lowpass'); break;
      default: break;
    }
  }
}
