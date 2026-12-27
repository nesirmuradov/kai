// The flying punch (18 Dec 2026): no Mixamo clip has it, so it's posed by hand from the user's reference video,
// frame by frame (56 frames at 60 fps; the numbers below are its frames). Seen from his right side:
//   14  off the left foot, right knee driven up, left hand out in front as a feint, right fist at the ribs
//   20  the left hand comes back, the knee starts down
//   24  the right leg kicks back, the right elbow is up behind the fist
//   29  the blow: right arm straight, right leg straight out behind, left leg reaching for the floor
//   35  held
//   41  the left foot lands, the arm comes back
//   49  low, both fists up
// Every limb is given as a direction (x = his left, y = up, z = forward); each bone is turned from the skeleton's
// own T-pose to that direction, with the elbow or knee bending the natural way. One clip, sampled at 30 fps.
import { makePoser } from './poser.js';

// lean: the trunk forward (degrees); hip, chest: turned to his left (+: the right shoulder comes forward)
const KEYS = [
  { t: 0.00, lean: 22, hip: -8, chest: -34, head: [4, 0], LA: [[0.22, 0.12, 1], [-0.1, 0.42, 1]], RA: [[-0.42, -0.85, -0.5], [0.15, 0.28, 1]], LL: [[0.04, -1, -0.28], [0, -1, -0.42]], RL: [[-0.06, -0.12, 1], [0, -1, -0.2]], foot: [35, 20] },
  { t: 0.10, lean: 28, hip: -4, chest: -12, head: [4, 0], LA: [[0.36, -0.35, 0.8], [-0.35, 0.25, 0.9]], RA: [[-0.65, -0.5, -0.65], [0.3, 0.1, 1]], LL: [[0.04, -1, 0.02], [0, -1, -0.3]], RL: [[-0.06, -0.62, 0.75], [0, -0.75, -0.7]], foot: [30, 35] },
  { t: 0.1667, lean: 36, hip: 6, chest: 10, head: [2, 0], LA: [[0.42, -0.75, 0.35], [-0.4, 0.2, 0.9]], RA: [[-0.8, -0.12, -0.4], [0.45, -0.02, 0.9]], LL: [[0.03, -0.9, 0.42], [0, -1, -0.1]], RL: [[-0.05, -0.95, -0.3], [0, -0.35, -1]], foot: [15, 45] },
  { t: 0.2333, lean: 44, hip: 16, chest: 44, head: [0, 0], LA: [[0.45, -0.8, -0.1], [-0.45, 0.45, 0.8]], RA: [[-0.06, 0.02, 1], [0.05, -0.04, 1]], LL: [[0.03, -0.78, 0.62], [0, -0.95, 0.3]], RL: [[-0.05, -0.52, -0.86], [0, -0.06, -1]], foot: [0, 55] },
  { t: 0.4333, lean: 38, hip: 14, chest: 42, head: [0, 0], LA: [[0.45, -0.8, -0.05], [-0.45, 0.5, 0.8]], RA: [[-0.08, -0.02, 1], [0.05, -0.02, 1]], LL: [[0.03, -0.8, 0.6], [0, -0.97, 0.2]], RL: [[-0.05, -0.62, -0.78], [0, -0.2, -1]], foot: [-5, 50] },
  // the landing (its own move: flyPunchLand)
  { t: 0.5333, lean: 38, hip: 10, chest: 22, head: [-2, 0], floor: true, LA: [[0.4, -0.75, 0.2], [-0.35, 0.75, 0.6]], RA: [[-0.32, -0.45, 0.8], [0.2, 0.45, 0.9]], LL: [[0.04, -0.5, 0.87], [0, -1, -0.08]], RL: [[-0.05, -0.95, -0.35], [0, -0.55, -0.85]], foot: [0, 45] },
  { t: 0.6667, lean: 38, hip: 6, chest: 12, head: [-4, 0], floor: true, LA: [[0.38, -0.8, 0.35], [-0.3, 0.85, 0.5]], RA: [[-0.4, -0.78, 0.4], [0.28, 0.8, 0.6]], LL: [[0.05, -0.38, 0.92], [0, -1, -0.3]], RL: [[-0.08, -0.92, 0.3], [0, -0.6, -0.8]], foot: [0, 40] },
  { t: 0.9, lean: 12, hip: 10, chest: 8, head: [-2, 0], floor: true, LA: [[0.36, -0.85, 0.35], [-0.28, 0.75, 0.65]], RA: [[-0.42, -0.85, 0.2], [0.28, 0.75, 0.65]], LL: [[0.08, -0.92, 0.38], [0.02, -1, -0.14]], RL: [[-0.12, -0.97, -0.12], [-0.02, -0.95, -0.35]], foot: [0, 15] },
];
export const FLY_PUNCH = { strike: 0.2333, air: 0.4333, end: 0.9 };

export function buildFlyingPunch(template, poser = makePoser(template)) { return poser.clip('flyPunch', KEYS, FLY_PUNCH.end, { easeFrom: 4 }); }   // (the landing settles)
