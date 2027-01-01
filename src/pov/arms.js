import { clamp } from "../animations/curves.js";
import { Matrix4, Quaternion, Vector3 } from "three";

// First-person arms for rigs with MPFB "game engine" bone names: two-bone IK
// for the arm, palm orientation measured from the knuckles, curled fingers.
const FINGERS = { index: 0.75, middle: 0.95, ring: 1.08, pinky: 1.2 };
// Closed around something, they all go as far, side by side: [knuckle, middle, tip].
const GRIP = {
  index: [0.68, 0.6, 1.22],
  middle: [0.9, 0.6, 1.38],
  ring: [0.89, 0.42, 1.4],
  pinky: [0.6, 0.5, 0.45],
};
// Thumb closed around something held across the palm: where each phalanx points,
// along the fingers, out of the palm, towards the index finger.
const GRASP = [
  [0.04, 0.82, 0.56],
  [0.74, 0.67, 0.07],
  [0.97, 0.08, -0.12],
];
// Thumb against index finger, on something small (see `pinch` in held.js).
const PINCH = [
  [0.2, 0.9, 0.4],
  [0.75, 0.6, 0.2],
  [0.81, -0.3, -0.5],
];
const PINCHING = [0.48, 0.76, 0.87];
// At ease: beside the index finger, a little in front of the palm.
const EASY = [
  [0.55, 0.6, 0.58],
  [0.86, 0.47, 0.2],
  [0.95, 0.28, -0.1],
];
// The same around something as wide as a bottle: the thumb goes round it.
const WIDE = [
  [-0.35, 0.9, 0.3],
  [-0.05, 1, 0.05],
  [0.35, 0.95, 0],
];
// Around a bottle, the short fingers meet it sooner.
const LOOSER = { middle: 0.85, ring: 0.6, pinky: 0.3 };
// Their direction across the bar, which lies along the knuckles (held.js).
const SLANT = (13 * Math.PI) / 180;
const v = () => new Vector3();

const basis = (fingers, palm) => {
  const f = fingers.clone().normalize();
  const p = palm.clone().addScaledVector(f, -palm.dot(f)).normalize();
  return new Matrix4().makeBasis(f, p, f.clone().cross(p));
};

export function createArms(root) {
  const find = (name) => root.getObjectByName(name);
  const at = (object) => object.getWorldPosition(v());
  const turned = (object) => object.getWorldQuaternion(new Quaternion());
  const setWorld = (object, quaternion) => {
    object.quaternion.copy(turned(object.parent).invert().multiply(quaternion));
    object.updateMatrixWorld(true);
  };
  root.updateMatrixWorld(true);
  const arms = {};
  for (const side of ["L", "R"]) {
    const s = side.toLowerCase();
    const upper = find(`upperarm_${s}`);
    const lower = find(`lowerarm_${s}`);
    const hand = find(`hand_${s}`);
    if (!upper || !lower || !hand || !find(`middle_01_${s}`)) return null;
    const toHand = turned(hand).invert();
    const along = at(find(`middle_01_${s}`)).sub(at(hand));
    const across = at(find(`index_01_${s}`)).sub(at(find(`pinky_01_${s}`)));
    const palm = along.clone().cross(across);
    if (side === "R") palm.negate();
    along.applyQuaternion(toHand);
    palm.applyQuaternion(toHand);
    const rest = basis(along, palm);
    const restQuaternion = new Quaternion().setFromRotationMatrix(rest);
    const curlAxis = v().setFromMatrixColumn(rest, 2);
    const phalanges = [];
    const inRest = (axis, bone) =>
      axis
        .clone()
        .applyQuaternion(turned(hand))
        .applyQuaternion(turned(bone).invert());
    const [ahead, out] = [0, 1].map((i) => v().setFromMatrixColumn(rest, i));
    const pinkyward = across.clone().applyQuaternion(toHand).negate();
    const slant = SLANT * Math.sign(out.clone().cross(ahead).dot(pinkyward));
    for (const [finger, amount] of Object.entries({ ...FINGERS, thumb: 0.4 })) {
      // How far the finger lies from straight ahead, and the hinge it folds on.
      const from = find(`${finger}_01_${s}`);
      const to = find(`${finger}_02_${s}`);
      let spread = 0;
      if (from && to && finger !== "thumb") {
        const d = at(to).sub(at(from)).applyQuaternion(toHand);
        spread = -Math.atan2(-d.dot(curlAxis), d.dot(ahead));
      }
      const hinge = curlAxis.clone().applyAxisAngle(out, -spread);
      for (let i = 1; i <= 3; i++) {
        const bone = find(`${finger}_0${i}_${s}`);
        if (!bone) continue;
        phalanges.push({
          bone,
          finger,
          amount: amount * [0.8, 1.1, 0.8][i - 1],
          grip: GRIP[finger]?.[i - 1],
          rest: bone.quaternion.clone(),
          axis: inRest(hinge, bone),
          spread: i === 1 ? spread : 0,
          tip: PINCHING[i - 1],
          slant: i === 1 && finger !== "thumb" ? slant : 0,
          out: inRest(out, bone),
        });
      }
    }
    // The thumb opposes: its phalanges are aimed one by one, in the hand.
    const joints = [1, 2, 3].map((i) => find(`thumb_0${i}_${s}`));
    const toIndex = across.clone().applyQuaternion(toHand);
    const u = v().setFromMatrixColumn(rest, 2);
    if (u.dot(toIndex) < 0) u.negate();
    const [f, p] = [0, 1].map((i) => v().setFromMatrixColumn(rest, i));
    const thumb = joints.every(Boolean)
      ? joints.map((bone, i) => {
          const [from, to] = i < 2 ? [i, i + 1] : [1, 2];
          const now = at(joints[to]).sub(at(joints[from])).normalize();
          now.applyQuaternion(toHand);
          const towards = (aims) =>
            new Quaternion().setFromUnitVectors(
              now,
              v()
                .addScaledVector(f, aims[i][0])
                .addScaledVector(p, aims[i][1])
                .addScaledVector(u, aims[i][2])
                .normalize(),
            );
          return {
            bone,
            rest: toHand.clone().multiply(turned(bone)),
            swing: towards(GRASP),
            wide: towards(WIDE),
            easy: towards(EASY),
            pinched: towards(PINCH),
          };
        })
      : [];
    const shoulder = upper.position.clone();
    arms[side] = {
      shoulder,
      upper,
      lower,
      hand,
      restQuaternion,
      phalanges,
      thumb,
    };
  }

  return {
    /** Every goal is in world space; `weight` blends from the body pose. */
    reach(
      side,
      {
        weight,
        target,
        fingers,
        palm,
        turn,
        elbow,
        curl,
        point = 0,
        grasp,
        wide,
        pinch = 0,
        stretch = 0,
      },
    ) {
      if (weight <= 0) return;
      const { shoulder, upper, lower, hand, restQuaternion } = arms[side];
      root.updateMatrixWorld(true);
      const before = at(upper);
      const a = stretch
        ? upper.parent.localToWorld(shoulder.clone())
        : before.clone();
      const b = at(lower);
      const c = at(hand);
      const handBefore = turned(hand);
      const goal = c.clone().lerp(target, weight);
      const l1 = a.distanceTo(b);
      const l2 = b.distanceTo(c);
      if (stretch) {
        // Too far for the arm alone: the shoulder goes with it.
        const missing = a.distanceTo(goal) - (l1 + l2) * 0.985;
        if (missing > 0)
          a.addScaledVector(
            goal.clone().sub(a).normalize(),
            Math.min(missing, stretch),
          );
        b.add(a).sub(before);
        upper.parent.worldToLocal(upper.position.copy(a));
        root.updateMatrixWorld(true);
      }
      const line = goal.clone().sub(a);
      const d = Math.min(line.length(), (l1 + l2) * 0.995);
      line.normalize();
      const x = (d * d + l1 * l1 - l2 * l2) / (2 * d);
      const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      const pole = b
        .clone()
        .sub(a)
        .normalize()
        .lerp(elbow.clone().normalize(), weight);
      pole.addScaledVector(line, -pole.dot(line)).normalize();
      const bend = a.clone().addScaledVector(line, x).addScaledVector(pole, h);
      const wrist = a.clone().addScaledVector(line, d);
      const swing = (bone, from, to) =>
        setWorld(
          bone,
          new Quaternion()
            .setFromUnitVectors(from.normalize(), to.normalize())
            .multiply(turned(bone)),
        );
      swing(upper, b.clone().sub(a), bend.clone().sub(a));
      swing(lower, at(hand).sub(at(lower)), wrist.clone().sub(at(lower)));

      const wanted =
        turn ??
        new Quaternion()
          .setFromRotationMatrix(basis(fingers, palm))
          .multiply(restQuaternion.clone().invert());
      const orientation = handBefore.slerp(wanted, weight);
      // Most of the wrist's roll belongs to the forearm.
      const axis = wrist.clone().sub(at(lower)).normalize();
      const delta = orientation.clone().multiply(turned(hand).invert());
      let roll =
        2 *
        Math.atan2(
          delta.x * axis.x + delta.y * axis.y + delta.z * axis.z,
          delta.w,
        );
      if (roll > Math.PI) roll -= 2 * Math.PI;
      if (roll < -Math.PI) roll += 2 * Math.PI;
      setWorld(
        lower,
        new Quaternion()
          .setFromAxisAngle(axis, roll * 0.65)
          .multiply(turned(lower)),
      );
      setWorld(hand, orientation);
      if (curl !== undefined) this.curl(side, curl, point, wide, grasp, pinch);
      if (grasp) this.grasp(side, grasp, wide);
    },
    /**
     * Whatever the pose asked for, an arm stops at a wall: hand, fingers and
     * elbow are pushed back in front of it. walls: [[normal, distance], …];
     * a distance may depend on where the point is (the ground, step by step).
     */
    clear(side, walls) {
      const { upper, lower, hand } = arms[side];
      const tips = Object.keys({ ...FINGERS, thumb: 0 }).map((finger) =>
        [2, 3].map((i) => find(`${finger}_0${i}_${side.toLowerCase()}`)),
      );
      for (let pass = 0; pass < 5; pass++) {
        root.updateMatrixWorld(true);
        const wrist = at(hand);
        const elbow = at(lower);
        const ends = tips.map(([a, b]) => at(b).multiplyScalar(2).sub(at(a)));
        const target = wrist.clone();
        const pole = elbow.clone().sub(at(upper)).normalize();
        let deepest = 0;
        for (const [normal, distance] of walls) {
          const n = new Vector3(...normal);
          const into = (point, r) =>
            (distance.call ? distance(point) : distance) + r - n.dot(point);
          const push = clamp(
            Math.max(into(wrist, 0.045), ...ends.map((p) => into(p, 0.014))),
            0,
            0.5,
          );
          const bend = clamp(into(elbow, 0.06), 0, 0.3);
          target.addScaledVector(n, push);
          pole.addScaledVector(n, 4 * bend);
          deepest = Math.max(deepest, push, bend);
        }
        if (deepest < 0.002) return;
        this.reach(side, {
          weight: 1,
          target,
          turn: turned(hand),
          elbow: pole,
        });
      }
    },
    /** Shoulders back where the body has them, before the goals of an image. */
    rest() {
      for (const { upper, shoulder } of Object.values(arms))
        upper.position.copy(shoulder);
    },
    /** 0: flat hand; 1: fist. `point` keeps the index finger straight. */
    curl(side, amount, point = 0, wide = false, grasp = 0, pinch = 0) {
      const held = wide ? 0 : grasp;
      for (const p of arms[side].phalanges) {
        let value = amount;
        if (p.finger === "index") value *= 1 - 0.85 * point;
        else value += 0.4 * point;
        if (wide) value *= LOOSER[p.finger] ?? 1;
        let angle = value * p.amount;
        if (p.grip) angle += (Math.min(amount, 1) * p.grip - angle) * held;
        if (p.finger === "index") angle += (p.tip - angle) * pinch;
        // A closing hand also brings its fingers together.
        const together = p.spread * clamp(0.85 * amount, 0, 1) + p.slant * held;
        p.bone.quaternion
          .copy(p.rest)
          .multiply(new Quaternion().setFromAxisAngle(p.out, together))
          .multiply(new Quaternion().setFromAxisAngle(p.axis, angle));
      }
      if (!wide) this.ease(side, clamp(1.6 * amount, 0, 0.85));
      if (pinch) this.ease(side, pinch, "pinched");
    },
    /** The thumb of a hand that closes on nothing: it follows the fingers. */
    ease(side, amount, how = "easy") {
      const { hand, thumb } = arms[side];
      root.updateMatrixWorld(true);
      const inHand = turned(hand);
      for (const { bone, rest, [how]: shape } of thumb)
        setWorld(
          bone,
          turned(bone).slerp(
            inHand.clone().multiply(shape).multiply(rest),
            amount,
          ),
        );
    },
    /** 0: thumb as it lies; 1: closed over whatever the fingers hold. */
    grasp(side, amount, wide = false) {
      const { hand, thumb } = arms[side];
      root.updateMatrixWorld(true);
      const inHand = turned(hand);
      for (const { bone, rest, swing, wide: round } of thumb) {
        const closed = inHand
          .clone()
          .multiply(wide ? round : swing)
          .multiply(rest);
        setWorld(bone, turned(bone).slerp(closed, amount));
      }
    },
  };
}
