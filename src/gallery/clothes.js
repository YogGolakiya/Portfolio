import { Matrix4, Quaternion, Vector3 } from 'three'

// The black suit YOG-1 wears. Unlike its body the cloth has to bend, so every point follows up to four "bones": the
// joints of the body, and helpers between them that turn part of the way, which keeps elbows, knees and shoulders round.
//   0 hips, 1 chest, 2 head; one arm 3–7: half a shoulder, upper arm, a third and two thirds of the elbow, forearm; the other 8–12;
//   one leg 13–17: half a hip, thigh, half a knee, shin, foot; the other 18–22
export const BONES = 23
const ARMS = [[2, 3, 4, 3], [5, 6, 7, 8]], LEGS = [[9, 10, 11, 13], [12, 13, 14, 18]] // three joints, the first bone

const a = new Vector3(), b = new Vector3(), at = new Vector3(), scale = new Vector3(), move = new Matrix4()
const q = new Quaternion(), chest = new Quaternion(), hips = new Quaternion(), upper = new Quaternion(), fore = new Quaternion(), thigh = new Quaternion(), shin = new Quaternion(), foot = new Quaternion()

export class Clothes {
  /** `bind`: where the joints were when the suit was cut. `bones`: the matrices the shader reads. */
  constructor(joints, bind, bones) {
    this.joints = joints
    this.bones = bones
    this.rest = {}
    for (const i in bind) {
      const m = new Matrix4().fromArray(bind[i]), p = new Vector3(), r = new Quaternion()
      m.decompose(p, r, new Vector3())
      this.rest[i] = { p, back: r.invert() }
    }
  }

  /** How far joint i has turned since the suit was cut. */
  turned(i, out) { return this.joints[i].getWorldQuaternion(out).multiply(this.rest[i].back) }

  /** Bone n turns by `turn` around joint i. */
  set(n, i, turn) {
    at.setFromMatrixPosition(this.joints[i].matrixWorld)
    const p = this.rest[i].p
    this.bones[n].compose(at, turn, scale).multiply(move.makeTranslation(-p.x, -p.y, -p.z))
  }

  /** From `turn`, the shortest way to where the limb between joints i and k points now. A sleeve does not twist with the hand. */
  swing(turn, i, k, out) {
    a.subVectors(this.rest[k].p, this.rest[i].p).applyQuaternion(turn).normalize()
    b.setFromMatrixPosition(this.joints[k].matrixWorld).sub(at.setFromMatrixPosition(this.joints[i].matrixWorld)).normalize()
    return out.setFromUnitVectors(a, b).multiply(turn)
  }

  /** Bring the suit to where the body is. */
  follow() {
    this.joints[0].updateWorldMatrix(true, true)
    scale.setScalar(this.joints[0].scale.x)
    this.set(0, 15, this.turned(15, hips))
    this.set(1, 8, this.turned(8, chest))
    this.set(2, 1, this.turned(1, q))
    for (const [shoulder, elbow, wrist, n] of ARMS) {
      this.swing(chest, shoulder, elbow, upper)
      this.swing(upper, elbow, wrist, fore)
      this.set(n, shoulder, q.slerpQuaternions(chest, upper, 0.5))
      this.set(n + 1, shoulder, upper)
      this.set(n + 2, elbow, q.slerpQuaternions(upper, fore, 1 / 3))
      this.set(n + 3, elbow, q.slerpQuaternions(upper, fore, 2 / 3))
      this.set(n + 4, elbow, fore)
    }
    for (const [hip, knee, ankle, n] of LEGS) {
      this.turned(hip, thigh)
      this.turned(knee, shin)
      this.set(n, hip, q.slerpQuaternions(hips, thigh, 0.5))
      this.set(n + 1, hip, thigh)
      this.set(n + 2, knee, q.slerpQuaternions(thigh, shin, 0.5))
      this.set(n + 3, knee, shin)
      this.set(n + 4, ankle, this.turned(ankle, foot))
    }
  }
}
