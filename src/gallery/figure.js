import { MathUtils, Quaternion, Vector3 } from 'three'

// The assistant is made of rigid parts on pivots, like an architect's jointed scale figure (model: build.py).
// The model is built with its arm raised; the resting pose is worked out here.
//   j0 base, j8 waist, j1 head, j2 j3 j4 shoulder elbow wrist (the arm that waves), j5 j6 j7 the other arm
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const v = (x, y, z) => new Vector3(x, y, z).normalize()
const RAISED = { upper: v(0.17, -0.205, 0.045), fore: v(0.085, 0.245, 0.08) }
const REST = { upper: v(0.075, -0.26, -0.02), fore: v(-0.012, -0.245, 0.075) }
const BEND = MathUtils.degToRad(150)

const shoulderRest = new Quaternion().setFromUnitVectors(RAISED.upper, REST.upper)
const foreInShoulder = REST.fore.clone().applyQuaternion(shoulderRest.clone().invert())
const bent = RAISED.fore.clone().applyAxisAngle(X, BEND)
const elbowFix = new Quaternion().setFromUnitVectors(bent, foreInShoulder)

// Pointing to a display on the visitor's right
const POINT = { upper: v(0.27, -0.075, 0.07), fore: v(0.245, 0.105, 0.1) }
const shoulderPoint = new Quaternion().setFromUnitVectors(RAISED.upper, POINT.upper)
const elbowPoint = new Quaternion().setFromUnitVectors(RAISED.fore, POINT.fore.clone().applyQuaternion(shoulderPoint.clone().invert()))

const ease = x => { const t = MathUtils.clamp(x, 0, 1); return t * t * (3 - 2 * t) }
const between = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)))
const q = new Quaternion(), q2 = new Quaternion(), identity = new Quaternion()

// What the face shows in each mood. `tilt` and `nod` move the head, `side` and `up` the eyes.
const CALM = { arc: 0, wide: 0, smile: 1, laugh: 0, oh: 0, curious: 0, think: 0, tilt: 0, nod: 0, side: 0, up: 0 }
export const MOODS = {
  calm: CALM,
  happy: { ...CALM, arc: 1, smile: 1.2, tilt: -0.05 },
  curious: { ...CALM, curious: 1, smile: 0.55, tilt: 0.17, nod: 0.05 },
  thinking: { ...CALM, think: 1, smile: 0, tilt: -0.13, nod: -0.1, side: 0.9, up: 1 },
  surprised: { ...CALM, wide: 1, smile: 0, oh: 1, nod: -0.09 },
  laughing: { ...CALM, arc: 1, smile: 1.2, laugh: 1 },
}
const FACE = ['arc', 'wide', 'smile', 'laugh', 'oh', 'curious', 'think']

// Everything it can do, in seconds. Each returns how the body moves at time t.
const ACTS = {
  wave: { seconds: 3.1, mood: 'happy', at: t => ({
    raise: between(t, 0.1, 0.85, 2.2, 3.05), swing: Math.sin((t - 0.8) * Math.PI * 2 / 0.72) * between(t, 0.75, 0.95, 2.05, 2.35),
    turn: -0.14 * between(t, 0, 0.6, 2.3, 3.1), blink: Math.max(0, 1 - Math.abs(t - 0.42) / 0.09),
  }) },
  point: { seconds: 3.4, mood: 'calm', at: t => ({ point: between(t, 0, 0.7, 2.5, 3.4), blink: Math.max(0, 1 - Math.abs(t - 0.3) / 0.09, 1 - Math.abs(t - 2.6) / 0.09) }) },
  bow: { seconds: 2.3, mood: 'happy', at: t => ({ bend: 0.36 * between(t, 0, 0.75, 1.15, 2.2), nod: 0.22 * between(t, 0.1, 0.8, 1.05, 1.9) }) },
  laugh: { seconds: 2, mood: 'laughing', at: t => {
    const on = between(t, 0, 0.3, 1.35, 2)
    return { bend: -0.055 * on + 0.022 * on * Math.sin(t * 26), nod: -0.16 * on, bob: 0.007 * on * Math.abs(Math.sin(t * 13)), roll: 0.05 * on * Math.sin(t * 6.5) }
  } },
}

export class Figure {
  constructor(scene, face) {
    this.j = Array.from({ length: 9 }, (_, i) => scene.getObjectByName(`j${i}`))
    this.face = face
    this.base = this.j[0].rotation.y
    this.home = this.j[0].position.clone()
    this.waist = this.j[8].position.y
    this.place = null // { x, z, yaw } while it walks with the visitor
    this.act = null   // { name, t }
    this.mood = { name: 'calm', left: 0 }
    this.now = { ...CALM, smile: 0 } // the smile arrives with the first wave and stays
    this.met = false
    this.lid = null   // seconds into a blink
    this.look = { x: 0, y: 0, tx: 0, ty: 0 }
    this.pose({})
    this.show(0)
  }

  /** Start a movement: 'wave', 'point', 'bow' or 'laugh'. */
  do(name) {
    if (this.act?.name === name && name !== 'laugh') { if (name === 'point') this.act.t = Math.min(this.act.t, 0.7); return }
    this.act = { name, t: 0 }
    if (ACTS[name].mood !== 'calm') this.feel(ACTS[name].mood, ACTS[name].seconds - 0.35)
  }
  greet() { this.met = true; this.do('wave') }
  /** Show a mood for some seconds. */
  feel(name, seconds = 1.6) { this.mood = { name, left: seconds } }
  blink() { if (this.lid === null) this.lid = 0 }
  lookAt(x, y) { this.look.tx = MathUtils.clamp(x, -1, 1); this.look.ty = MathUtils.clamp(y, -1, 1) }

  /** raise: 0 resting, 1 raised. swing: side to side, -1 to 1. turn: extra body turn. bend: forward at the waist. */
  pose({ raise = 0, swing = 0, turn = 0, point = 0, bend = 0, nod = 0, bob = 0, roll = 0 }) {
    const [body, head, shoulder, elbow, wrist] = this.j, chest = this.j[8], { look, now } = this
    shoulder.quaternion.slerpQuaternions(shoulderRest, identity, raise)
    elbow.quaternion.slerpQuaternions(elbowFix, identity, raise).multiply(q.setFromAxisAngle(X, BEND * (1 - raise)))
    elbow.quaternion.premultiply(q2.setFromAxisAngle(Z, swing * 0.24 * raise))
    wrist.quaternion.setFromAxisAngle(Z, swing * 0.2 * raise)
    if (point) {
      shoulder.quaternion.slerp(shoulderPoint, point)
      elbow.quaternion.slerp(elbowPoint, point)
      wrist.quaternion.slerp(q.setFromAxisAngle(Z, -0.35), point)
    }
    const p = this.place
    body.position.set(p ? p.x : this.home.x, this.home.y, p ? p.z : this.home.z)
    body.rotation.y = (p ? p.yaw : this.base) + turn + point * 0.16
    chest.position.y = this.waist + bob
    chest.rotation.set(bend, look.x * 0.1, roll, 'YXZ')
    head.quaternion.setFromAxisAngle(Y, look.x * 0.42 - turn * 0.5 + point * 0.5).multiply(q.setFromAxisAngle(X, look.y * 0.2 + nod + now.nod - bend * 0.35))
    head.quaternion.multiply(q2.setFromAxisAngle(Z, now.tilt - 0.07 * raise - roll * 0.6))
  }

  show(blink) {
    const { face, now, look } = this
    for (const k of FACE) face[k].value = now[k]
    face.open.value = 1 - 0.95 * blink
    face.gaze.value.set(MathUtils.clamp(look.x + now.side, -1, 1) * 0.0135, MathUtils.clamp(now.up - look.y, -1, 1) * 0.0085)
  }

  /** Returns true while something is still moving. */
  update(dt) {
    const l = this.look
    l.x = MathUtils.damp(l.x, l.tx, 5, dt)
    l.y = MathUtils.damp(l.y, l.ty, 5, dt)
    let moving = Math.abs(l.x - l.tx) + Math.abs(l.y - l.ty) > 0.002, move = {}
    if (this.act) {
      this.act.t += dt
      const { seconds, at } = ACTS[this.act.name]
      if (this.act.t >= seconds) this.act = null
      else move = at(this.act.t)
      moving = true
    }
    if (this.mood.left > 0) { this.mood.left -= dt; moving = true }
    const want = this.mood.left > 0 ? MOODS[this.mood.name] : this.met ? CALM : { ...CALM, smile: 0 }
    for (const k in want) {
      this.now[k] = MathUtils.damp(this.now[k], want[k], 11, dt)
      if (Math.abs(this.now[k] - want[k]) > 0.004) moving = true
      else this.now[k] = want[k]
    }
    let blink = move.blink ?? 0
    if (this.lid !== null) {
      this.lid += dt
      blink = Math.max(blink, 1 - Math.abs(this.lid - 0.09) / 0.09, 0)
      if (this.lid > 0.18) this.lid = null
      moving = true
    }
    this.pose(move)
    this.show(blink)
    return moving
  }
}
