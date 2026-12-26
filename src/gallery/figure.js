import { MathUtils, Quaternion, Vector3 } from 'three'

// The assistant is made of rigid parts on pivots, like an architect's jointed scale figure.
// The model is built with its arm raised; the resting pose is worked out here.
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const v = (x, y, z) => new Vector3(x, y, z).normalize()
const RAISED = { upper: v(0.17, -0.205, 0.045), fore: v(0.085, 0.245, 0.08) }
const REST = { upper: v(0.075, -0.26, -0.02), fore: v(0.0, -0.245, 0.085) }
const BEND = MathUtils.degToRad(150)

const shoulderRest = new Quaternion().setFromUnitVectors(RAISED.upper, REST.upper)
const foreInShoulder = REST.fore.clone().applyQuaternion(shoulderRest.clone().invert())
const bent = RAISED.fore.clone().applyAxisAngle(X, BEND)
const elbowFix = new Quaternion().setFromUnitVectors(bent, foreInShoulder)

// Pointing to a display on the visitor's right
const POINT = { upper: v(0.27, -0.075, 0.07), fore: v(0.245, 0.105, 0.1) }
const shoulderPoint = new Quaternion().setFromUnitVectors(RAISED.upper, POINT.upper)
const elbowPoint = new Quaternion().setFromUnitVectors(RAISED.fore, POINT.fore.clone().applyQuaternion(shoulderPoint.clone().invert()))
const POINT_SECONDS = 3.4

const ease = x => { const t = MathUtils.clamp(x, 0, 1); return t * t * (3 - 2 * t) }
const q = new Quaternion(), q2 = new Quaternion(), identity = new Quaternion()

const SMILE_Y = 0.177 // height of the corners of the mouth inside the head
const WAVE = 3.1 // seconds: turn and raise, two waves, lower

export class Figure {
  constructor(scene) {
    this.j = Array.from({ length: 8 }, (_, i) => scene.getObjectByName(`j${i}`))
    this.eyes = scene.getObjectByName('eye_1')
    this.base = this.j[0].rotation.y
    this.eyeY = 0.225 // eye height inside the head: the line the blink closes on
    this.eyeBase = { y: this.eyes.position.y, s: this.eyes.scale.y }
    this.smile = scene.getObjectByName('smile_1')
    this.smileBase = { y: this.smile.position.y, x: this.smile.scale.x, s: this.smile.scale.y }
    this.happy = 0
    this.wave = null
    this.home = this.j[0].position.clone()
    this.place = null  // { x, z, yaw } while it walks with the visitor
    this.gesture = null // seconds into pointing at a display
    this.look = { x: 0, y: 0, tx: 0, ty: 0 }
    this.pose(0, 0, 0)
  }

  greet() { if (this.wave === null) this.wave = 0 }
  point() { this.gesture = this.gesture === null ? 0 : Math.min(this.gesture, 0.7) }
  lookAt(x, y) { this.look.tx = MathUtils.clamp(x, -1, 1); this.look.ty = MathUtils.clamp(y, -1, 1) }

  /** raise: 0 resting, 1 raised. swing: side to side, -1 to 1. turn: extra body turn. */
  pose(raise, swing, turn, point = 0) {
    const [body, head, shoulder, elbow, wrist] = this.j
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
    body.rotation.y = (p ? p.yaw : this.base) + turn + this.look.x * 0.06 + point * 0.16
    head.quaternion.setFromAxisAngle(Y, this.look.x * 0.42 - turn * 0.5 + point * 0.5).multiply(q.setFromAxisAngle(X, this.look.y * 0.2))
    head.quaternion.multiply(q2.setFromAxisAngle(Z, -0.07 * raise))
  }

  /** Returns true while something is still moving. */
  update(dt) {
    const l = this.look
    l.x = MathUtils.damp(l.x, l.tx, 5, dt)
    l.y = MathUtils.damp(l.y, l.ty, 5, dt)
    let moving = Math.abs(l.x - l.tx) + Math.abs(l.y - l.ty) > 0.002
    let raise = 0, swing = 0, turn = 0, blink = 0, smile = 0, point = 0
    if (this.gesture !== null) {
      this.gesture += dt
      const t = this.gesture
      point = ease(t / 0.7) * (1 - ease((t - 2.5) / 0.9))
      blink = Math.max(0, 1 - Math.abs(t - 0.3) / 0.09, 1 - Math.abs(t - 2.6) / 0.09)
      if (t > POINT_SECONDS) this.gesture = null
      moving = true
    }
    if (this.wave !== null) {
      this.wave += dt
      const t = this.wave
      raise = ease((t - 0.1) / 0.75) * (1 - ease((t - 2.2) / 0.85))
      swing = Math.sin((t - 0.8) * Math.PI * 2 / 0.72) * ease((t - 0.75) / 0.2) * (1 - ease((t - 2.05) / 0.3))
      smile = ease((t - 0.55) / 0.35)
      turn = -0.14 * ease(t / 0.6) * (1 - ease((t - 2.3) / 0.8))
      blink = Math.max(0, 1 - Math.abs(t - 0.42) / 0.09, 1 - Math.abs(t - 2.5) / 0.09)
      if (t > WAVE) this.wave = null
      moving = true
    }
    // The smile arrives with the wave and stays
    this.happy = MathUtils.damp(this.happy, Math.max(smile, this.greeted ? 1 : 0), 9, dt)
    if (smile) this.greeted = true
    this.smile.visible = this.happy > 0.02
    this.smile.scale.x = this.smileBase.x * (0.35 + 0.65 * this.happy)
    const curve = 0.15 + 0.85 * this.happy // from a flat line to a full arc
    this.smile.scale.y = this.smileBase.s * curve
    this.smile.position.y = SMILE_Y + (this.smileBase.y - SMILE_Y) * curve
    this.pose(raise, swing, turn, point)
    const open = 1 - 0.9 * blink
    this.eyes.scale.y = this.eyeBase.s * open
    this.eyes.position.y = this.eyeY + (this.eyeBase.y - this.eyeY) * open
    return moving
  }
}
