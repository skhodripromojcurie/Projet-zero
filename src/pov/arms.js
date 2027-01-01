import { clamp } from "../animations/curves.js";
import { Matrix4, Quaternion, Vector3 } from "three";

// First-person arms for rigs with MPFB "game engine" bone names: two-bone IK
// for the arm, palm orientation measured from the knuckles, curled fingers.
const FINGERS = { index: 0.75, middle: 0.95, ring: 1.08, pinky: 1.2 };
// Thumb closed around something held across the palm: where each phalanx points,
// along the fingers, out of the palm, towards the index finger.
const GRASP = [
  [0.5, 0.8, 0.35],
  [0.85, 0.5, -0.15],
  [0.7, -0.15, -0.7],
];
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
    for (const [finger, amount] of Object.entries({ ...FINGERS, thumb: 0.4 }))
      for (let i = 1; i <= 3; i++) {
        const bone = find(`${finger}_0${i}_${s}`);
        if (!bone) continue;
        phalanges.push({
          bone,
          finger,
          amount: amount * [0.8, 1.1, 0.8][i - 1],
          rest: bone.quaternion.clone(),
          axis: curlAxis
            .clone()
            .applyQuaternion(turned(hand))
            .applyQuaternion(turned(bone).invert()),
        });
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
          const goal = v()
            .addScaledVector(f, GRASP[i][0])
            .addScaledVector(p, GRASP[i][1])
            .addScaledVector(u, GRASP[i][2])
            .normalize();
          return {
            bone,
            rest: toHand.clone().multiply(turned(bone)),
            swing: new Quaternion().setFromUnitVectors(
              now.applyQuaternion(toHand),
              goal,
            ),
          };
        })
      : [];
    arms[side] = { upper, lower, hand, restQuaternion, phalanges, thumb };
  }

  return {
    /** Every goal is in world space; `weight` blends from the body pose. */
    reach(
      side,
      { weight, target, fingers, palm, turn, elbow, curl, point = 0, grasp },
    ) {
      if (weight <= 0) return;
      const { upper, lower, hand, restQuaternion } = arms[side];
      root.updateMatrixWorld(true);
      const a = at(upper);
      const b = at(lower);
      const c = at(hand);
      const handBefore = turned(hand);
      const goal = c.clone().lerp(target, weight);
      const l1 = a.distanceTo(b);
      const l2 = b.distanceTo(c);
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
      if (curl !== undefined) this.curl(side, curl, point);
      if (grasp) this.grasp(side, grasp);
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
    /** 0: flat hand; 1: fist. `point` keeps the index finger straight. */
    curl(side, amount, point = 0) {
      for (const p of arms[side].phalanges) {
        let value = amount;
        if (p.finger === "index") value *= 1 - 0.85 * point;
        else value += 0.4 * point;
        p.bone.quaternion
          .copy(p.rest)
          .multiply(
            new Quaternion().setFromAxisAngle(p.axis, value * p.amount),
          );
      }
    },
    /** 0: thumb as it lies; 1: closed over whatever the fingers hold. */
    grasp(side, amount) {
      const { hand, thumb } = arms[side];
      root.updateMatrixWorld(true);
      const inHand = turned(hand);
      for (const { bone, rest, swing } of thumb) {
        const closed = inHand.clone().multiply(swing).multiply(rest);
        setWorld(bone, turned(bone).slerp(closed, amount));
      }
    },
  };
}
