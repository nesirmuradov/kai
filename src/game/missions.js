// Hub District Mission, Checkpoint, Shortcut & Director Radio Callout tracker.

export class MissionTracker {
  constructor(districtSpec, level, callbacks = {}) {
    this.spec = districtSpec;
    this.level = level;
    this.cb = callbacks; // { onRadio, onBanner, onUnlockShortcut, onDistrictClear }

    this.objectives = (level.missions || []).map((m, idx) => ({
      id: m.id || `obj_${idx}`,
      title: m.title,
      kind: m.kind || 'custom', // 'ambush' | 'trigger' | 'boss' | 'reel' | 'custom'
      targetCount: m.targetCount ?? 1,
      progress: 0,
      done: false,
      unlocksShortcut: m.unlocksShortcut || null,
      radioOnDone: m.radioOnDone || null,
      requiredForClear: m.requiredForClear !== false,
    }));

    this.activeCheckpoint = {
      id: 'start',
      x: level.spawn.x,
      y: level.spawn.y,
      z: level.spawn.z,
      yaw: level.spawn.yaw ?? Math.PI,
      label: 'START',
    };

    this.radioQueue = [];
    this.radioActive = null;
    this.radioTimer = 0;
    this.cleared = false;
  }

  queueRadio(speaker, text, duration = 4.2, fromDone = false) {
    // (17 Dec, review 1: Mei said nearly the same thing twice) a goal's own line (radioOnDone) gives way to the area's
    // more specific line when that one comes within 0.6 s of it
    const now = this.clock || 0;
    if (!fromDone) {
      const stale = (q) => q && q.fromDone && q.speaker === speaker && now - q.at <= 0.6;
      this.radioQueue = this.radioQueue.filter((q) => !stale(q));
      if (stale(this.radioActive)) { this.radioActive = null; this.radioTimer = 0; }
    }
    this.radioQueue.push({ speaker, text, duration, fromDone, at: now });
    if (!this.radioActive) this._advanceRadio();
  }

  _advanceRadio() {
    if (!this.radioQueue.length) {
      this.radioActive = null;
      this.radioTimer = 0;
      return;
    }
    this.radioActive = this.radioQueue.shift();
    this.radioTimer = this.radioActive.duration;
    if (this.cb.onRadio) this.cb.onRadio(this.radioActive);
  }

  update(dt, playerPos) {
    this.clock = (this.clock || 0) + dt;
    if (this.radioActive) {
      this.radioTimer -= dt;
      if (this.radioTimer <= 0) this._advanceRadio();
    }

    // Check Film Slate checkpoints by proximity
    if (playerPos && this.level.checkpoints) {
      for (const cp of this.level.checkpoints) {
        if (cp.reached) continue;
        const dx = playerPos.x - cp.x;
        const dy = playerPos.y - cp.y;
        const dz = playerPos.z - cp.z;
        if (Math.hypot(dx, dz) < 1.8 && Math.abs(dy) < 1.6) {
          cp.reached = true;
          this.activeCheckpoint = cp;
          if (this.cb.onBanner) this.cb.onBanner(`SLATE SAVED: ${cp.label}`, '#ffd23f');
        }
      }
    }
  }

  advanceObjective(id, amount = 1) {
    const obj = this.objectives.find((o) => o.id === id);
    if (!obj || obj.done) return false;
    obj.progress = Math.min(obj.targetCount, obj.progress + amount);
    if (obj.progress >= obj.targetCount) {
      obj.done = true;
      if (obj.unlocksShortcut) this.unlockShortcut(obj.unlocksShortcut);
      if (obj.radioOnDone) this.queueRadio(obj.radioOnDone.speaker || 'DIRECTOR', obj.radioOnDone.text, 4.2, true);
      if (this.cb.onBanner) this.cb.onBanner(`OBJECTIVE CLEAR: ${obj.title}`, '#6ef0a4');
      this._checkAllClear();
    }
    return true;
  }

  unlockShortcut(shortcutId) {
    const sc = this.level.shortcuts?.[shortcutId];
    if (!sc || sc.unlocked) return false;
    sc.unlocked = true;
    if (sc.kind === 'gate' && sc.entry) {
      sc.collider.active = false;
      if (sc.entry.mesh) sc.entry.mesh.visible = false;
    } else if (sc.kind === 'ladder' && sc.ladder) {
      sc.ladder.active = true;
      const grp = this.level.groups?.[sc.groupName];
      if (grp) grp.visible = true;
    }
    if (this.cb.onUnlockShortcut) this.cb.onUnlockShortcut(sc);
    if (this.cb.onBanner) this.cb.onBanner('SHORTCUT UNLOCKED!', '#ffd23f');
    return true;
  }

  _checkAllClear() {
    if (this.cleared) return;
    const req = this.objectives.filter((o) => o.requiredForClear);
    if (req.length > 0 && req.every((o) => o.done)) {
      this.cleared = true;
      if (this.cb.onDistrictClear) this.cb.onDistrictClear(this.spec);
    }
  }

  currentObjective() {
    return this.objectives.find((o) => !o.done) || null;
  }
}

export function computeDirectorGrade({ timeSec, parTimeSec = 720, takes = 1, seals = 0, totalSeals = 8, maxCombo = 0 }) {
  let pts = 0;
  if (timeSec <= parTimeSec) pts += 35;
  else if (timeSec <= parTimeSec * 1.35) pts += 22;
  else pts += 12;

  if (takes <= 1) pts += 30;
  else if (takes <= 2) pts += 20;
  else pts += 10;

  pts += Math.round((seals / Math.max(1, totalSeals)) * 25);
  pts += Math.min(10, maxCombo * 2);

  if (pts >= 85) return 'S';
  if (pts >= 68) return 'A';
  if (pts >= 48) return 'B';
  return 'C';
}

// Stage 5 grade rule (used by all three area clears and the final credits). Out of 100:
// - time: 40 at or under par, 25 up to 1.5x par, 10 slower
// - takes: 30 for one take, 20 for 2-3, 10 for 4-6, 0 for more
// - seals: 30 x the share found
// S at 85 or more, A at 65, B at 45, otherwise C. The best combo is shown on the card, not graded.
function gradeFromPoints(pts) {
  if (pts >= 85) return 'S';
  if (pts >= 65) return 'A';
  if (pts >= 45) return 'B';
  return 'C';
}

export function gradePoints({ timeSec, parSec, takes = 1, seals = 0, totalSeals = 8 }) {
  let pts = timeSec <= parSec ? 40 : timeSec <= parSec * 1.5 ? 25 : 10;
  pts += takes <= 1 ? 30 : takes <= 3 ? 20 : takes <= 6 ? 10 : 0;
  pts += Math.round((Math.min(seals, totalSeals) / Math.max(1, totalSeals)) * 30);
  return pts;
}

export function directorGrade(o) { return gradeFromPoints(gradePoints(o)); }

// The whole campaign: total time against the three pars added up, takes per area on average, seals x/24.
export function campaignGrade({ timeSec, takes, seals, parSec = 840 + 900 + 1080 }) {
  return gradeFromPoints(gradePoints({ timeSec, parSec, takes: takes / 3, seals, totalSeals: 24 }));
}
