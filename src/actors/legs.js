import { Quaternion, Vector3 } from "three";

const v = () => new Vector3();
const UP = new Vector3(0, 1, 0);
const SIDE = new Vector3(1, 0, 0);

/**
 * Legs for rigs with MPFB bone names, solved in the world: a planted foot stays
 * where it is whatever the hips do.
 */
export function createLegs(root) {
  const find = (name) => root.getObjectByName(name);
  const at = (object) => object.getWorldPosition(v());
  const turned = (object) => object.getWorldQuaternion(new Quaternion());
  const setWorld = (object, quaternion) => {
    object.quaternion.copy(turned(object.parent).invert().multiply(quaternion));
    object.updateMatrixWorld(true);
  };
  root.updateMatrixWorld(true);
  const inverse = turned(root).invert();
  const legs = {};
  let ankle = 0;
  for (const side of ["L", "R"]) {
    const s = side.toLowerCase();
    const [thigh, calf, foot] = ["thigh", "calf", "foot"].map((n) =>
      find(`${n}_${s}`),
    );
    if (!thigh || !calf || !foot) return null;
    legs[side] = {
      thigh,
      calf,
      foot,
      rest: inverse.clone().multiply(turned(foot)),
    };
    ankle = at(foot).y - root.getWorldPosition(v()).y;
  }
  const hip = at(legs.L.thigh).y - root.getWorldPosition(v()).y;
  return {
    ankle,
    hip,
    /** target: {x, y, z, yaw, pitch} of the sole, world; facing: body yaw. */
    plant(side, target, facing, weight = 1) {
      if (weight <= 0) return;
      const { thigh, calf, foot, rest } = legs[side];
      const a = at(thigh);
      const b = at(calf);
      const c = at(foot);
      const before = turned(foot);
      const heading = new Quaternion().setFromAxisAngle(UP, target.yaw);
      const tilt = new Quaternion().setFromAxisAngle(SIDE, target.pitch ?? 0);
      const lie = heading.clone().multiply(tilt);
      // The heel turns about the ball of the foot, 13 cm ahead of the ankle.
      const ball = v().set(0, 0, 0.13).applyQuaternion(heading);
      const goal = v()
        .set(0, ankle, -0.13)
        .applyQuaternion(lie)
        .add(ball)
        .add(new Vector3(target.x, target.y, target.z));
      goal.lerp(c, 1 - weight);
      const l1 = a.distanceTo(b);
      const l2 = b.distanceTo(c);
      const line = goal.clone().sub(a);
      const d = Math.min(line.length(), (l1 + l2) * 0.997);
      line.normalize();
      const x = (d * d + l1 * l1 - l2 * l2) / (2 * d);
      const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      const turn = 0.6 * target.yaw + 0.4 * facing;
      const pole = v().set(Math.sin(turn), 0.15, Math.cos(turn));
      pole.lerp(b.clone().sub(a).normalize(), 1 - weight);
      pole.addScaledVector(line, -pole.dot(line)).normalize();
      const knee = a.clone().addScaledVector(line, x).addScaledVector(pole, h);
      const end = a.clone().addScaledVector(line, d);
      const swing = (bone, from, to) =>
        setWorld(
          bone,
          new Quaternion()
            .setFromUnitVectors(from.normalize(), to.normalize())
            .multiply(turned(bone)),
        );
      swing(thigh, b.clone().sub(a), knee.clone().sub(a));
      swing(calf, at(foot).sub(at(calf)), end.clone().sub(at(calf)));
      setWorld(foot, before.slerp(lie.multiply(rest), weight));
    },
  };
}
