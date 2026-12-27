// Music: the user's own tracks in assets/music/ (title, backstreets, boss, wrap, ...).
// Plays through the sound-effects audio context, so it follows the same rules:
// nothing until the first key or click, M mutes it, ?mute and ?test keep it silent.
// Tracks cross-fade over about 1.2 s and sit under the effects (0.55 of their volume at the
// default settings).
// A missing or broken file just means silence (no retries, nothing logged by the game).
// Stage 5: its own MUSIC volume (from the save), ducking to 35% while paused, and looped tracks
// overlap their end with their next start for 1.5 s (equal-power), so a loop has no gap or click.
const FADE = 1.2;
const LEVEL = 0.42 * 0.55;   // the stage 1-4 music level, at the default MUSIC volume (0.6)
const DUCK = 0.35;
const SEAM = 1.5;

// equal-power fade curves for the loop seam
const UP = new Float32Array(32).map((_, i) => Math.sin((i / 31) * Math.PI / 2));
const DOWN = new Float32Array(32).map((_, i) => Math.cos((i / 31) * Math.PI / 2));

export class Music {
  constructor(sfx, base = 'assets/music/') {
    this.sfx = sfx;
    this.base = base;
    this.want = null;        // { key, loop }
    this.cur = null;         // { key, loop, gain, buf, nextAt }
    this.buffers = {};       // key -> AudioBuffer | null (missing)
    this.loading = {};
    this.vol = 0.6;
    this.ducked = false;
    // the loop seam is scheduled a little ahead; a timer (not the frame loop) keeps it going
    // when frames are paused or slow
    this.timer = setInterval(() => this.tick(), 250);
  }

  // Ask for a track. It starts as soon as audio is unlocked and the file has loaded.
  play(key, { loop = true } = {}) {
    this.want = { key, loop };
    this.sync();
  }

  get track() { return this.want ? this.want.key : null; }

  // the one formula for the music bus: mute, MUSIC volume and the pause duck
  level() {
    if (this.sfx.muted) return 0;
    return LEVEL * (this.vol / 0.6) * (this.ducked ? DUCK : 1);
  }
  applyLevel(smooth = true) {
    if (!this.out) return;
    const g = this.out.gain, ctx = this.sfx.ctx;
    if (smooth && ctx) { g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(this.level(), ctx.currentTime, 0.08); } else g.value = this.level();
  }
  setVolume(v) { this.vol = Math.max(0, Math.min(1, v)); this.applyLevel(); }
  duck(on) { if (this.ducked === !!on) return; this.ducked = !!on; this.applyLevel(); }

  sync() {
    const s = this.sfx;
    this.applyLevel();
    if (s.muted || !s.ctx || !this.want) return;
    const ctx = s.ctx;
    if (!this.out) {
      this.out = ctx.createGain();
      this.out.gain.value = this.level();
      this.out.connect(ctx.destination);
    }
    const w = this.want;
    if (this.cur && this.cur.key === w.key) return;
    const buf = this.buffers[w.key];
    if (buf === undefined) { this.load(w.key); return; }
    const now = ctx.currentTime;
    if (this.cur) {
      const old = this.cur;
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setValueAtTime(old.gain.gain.value, now);
      old.gain.gain.linearRampToValueAtTime(0, now + FADE);
      for (const v of old.voices) { try { v.stop(now + FADE + 0.05); } catch { /* already stopped */ } }
      this.cur = null;
    }
    if (!buf) return;   // missing file: stay silent
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE);
    gain.connect(this.out);
    this.cur = { key: w.key, loop: w.loop, gain, buf, voices: [], nextAt: 0 };
    // a track long enough gets the overlapped loop; a short one (or a one-shot) plays plainly
    const seam = w.loop && buf.duration > SEAM * 4;
    if (w.loop && !seam) {
      const src = ctx.createBufferSource();
      src.buffer = buf; src.loop = true; src.connect(gain); src.start(now);
      this.cur.voices.push(src);
    } else this.voice(now, false, seam);
  }

  // one pass of the track from `at`; with a seam its tail fades out while the next pass fades in
  voice(at, fadeIn, seam) {
    const ctx = this.sfx.ctx, c = this.cur, buf = c.buf;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    if (fadeIn) g.gain.setValueCurveAtTime(UP, at, SEAM);
    if (seam) g.gain.setValueCurveAtTime(DOWN, at + buf.duration - SEAM, SEAM - 0.01);
    src.connect(g); g.connect(c.gain);
    src.start(at);
    src.stop(at + buf.duration + 0.02);
    src.onended = () => { const i = c.voices.indexOf(src); if (i >= 0) c.voices.splice(i, 1); try { g.disconnect(); } catch { /* gone */ } };
    c.voices.push(src);
    c.nextAt = seam ? at + buf.duration - SEAM : Infinity;
  }

  tick() {
    const c = this.cur, ctx = this.sfx.ctx;
    if (!c || !ctx || !c.loop || !Number.isFinite(c.nextAt) || ctx.state !== 'running') return;
    if (ctx.currentTime > c.nextAt - 1) this.voice(Math.max(c.nextAt, ctx.currentTime + 0.05), true, true);
  }

  load(key) {
    if (this.loading[key]) return;
    this.loading[key] = true;
    const ctx = this.sfx.ctx;
    // a failed request (missing, blocked) or a file that doesn't decode is remembered as null:
    // silence, no retry. The browser may still note a failed request in its network log.
    fetch(this.base + key + '.mp3')
      .then((r) => (r.ok ? r.arrayBuffer() : null))
      .then((ab) => (ab ? new Promise((res) => {
        try { const p = ctx.decodeAudioData(ab, res, () => res(null)); if (p && p.catch) p.catch(() => res(null)); } catch { res(null); }
      }) : null))
      .catch(() => null)
      .then((buf) => { this.buffers[key] = buf || null; this.sync(); });
  }
}
