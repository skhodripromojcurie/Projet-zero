import { Matrix4, Quaternion, Vector3 } from "three";

// First-person arms for rigs with MPFB "game engine" bone names: two-bone IK
// for the arm, palm orientation measured from the knuckles, curled fingers.
const FINGERS = { index: 0.75, middle: 0.95, ring: 1.08, pinky: 1.2 };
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
    arms[side] = { upper, lower, hand, restQuaternion, phalanges };
  }

  return {
    /** Every goal is in world space; `weight` blends from the body pose. */
    reach(side, { weight, target, fingers, palm, elbow, curl, point = 0 }) {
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

      const wanted = new Quaternion()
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
      this.curl(side, curl, point);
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
  };
}
