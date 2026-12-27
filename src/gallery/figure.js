import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'

// YOG-1, the assistant in its suit, is made of rigid parts on pivots (model: build.py).
// The model is built with its arm raised; the resting pose is worked out here.
//   j0 the floor under it, j15 hips, j8 waist, j1 head, j2 j3 j4 shoulder elbow wrist (the arm that waves), j5 j6 j7 the other arm,
//   j9 j10 j11 and j12 j13 j14 hip knee ankle of each leg
const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0), Z = new Vector3(0, 0, 1)
const v = (x, y, z) => new Vector3(x, y, z).normalize()
const RAISED = { upper: v(0.17, -0.205, 0.045), fore: v(0.085, 0.245, 0.08) }
const REST = { upper: v(0.058, -0.262, -0.026), fore: v(0.022, -0.247, 0.064) }
const BEND = MathUtils.degToRad(150)

const shoulderRest = new Quaternion().setFromUnitVectors(RAISED.upper, REST.upper)
const foreInShoulder = REST.fore.clone().applyQuaternion(shoulderRest.clone().invert())
const bent = RAISED.fore.clone().applyAxisAngle(X, BEND)
const elbowFix = new Quaternion().setFromUnitVectors(bent, foreInShoulder)

// Pointing to a display on the visitor's right
// The elbow stays low and close, the open hand leads to it
const POINT = { upper: v(0.44, -0.84, 0.12), fore: v(0.88, 0.3, 0.3) }
const shoulderPoint = new Quaternion().setFromUnitVectors(RAISED.upper, POINT.upper)
const elbowPoint = new Quaternion().setFromUnitVectors(RAISED.fore, POINT.fore.clone().applyQuaternion(shoulderPoint.clone().invert()))

// How the hands are held. In their own frame the fingers point along y and the palm faces z.
const m4 = new Matrix4()
/** The turn of a wrist below `arm`, for fingers along `d` and a palm that faces `n`. */
const hold = (arm, d, n) => {
  const x = new Vector3().crossVectors(d, n).normalize()
  return arm.clone().invert().multiply(new Quaternion().setFromRotationMatrix(m4.makeBasis(x, d, new Vector3().crossVectors(x, d))))
}
const HANDS = {
  rest: hold(shoulderRest.clone().multiply(elbowFix).multiply(new Quaternion().setFromAxisAngle(X, BEND)), v(0, -0.98, 0.2), v(-0.93, 0, -0.3)),
  raised: hold(new Quaternion(), v(0.2, 1, 0.12), Z),
  point: hold(shoulderPoint.clone().multiply(elbowPoint), v(0.92, 0.2, 0.3), v(-0.3, 0.5, 0.8)),
}
const OUTWARD = new Quaternion().setFromAxisAngle(Z, -0.08) // the other forearm

const ease = x => { const t = MathUtils.clamp(x, 0, 1); return t * t * (3 - 2 * t) }
const between = (t, a, b, c, d) => ease((t - a) / (b - a)) * (1 - ease((t - c) / (d - c)))
const q = new Quaternion(), q2 = new Quaternion(), identity = new Quaternion()
const ankleAt = new Vector3(), hipAt = new Vector3(), kneeAt = new Vector3(), way = new Vector3(), pole = new Vector3(), tmp = new Vector3()
const thigh = new Quaternion(), shin = new Quaternion(), foot = new Quaternion()
const STRIDE = 0.68   // metres from one step of a foot to its next touch down
const PLANTED = 0.6   // the share of a step that a foot spends on the floor
const FASTEST = 2.1   // steps of one foot per second. Beyond that the feet no longer keep up with a quick scroll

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
  constructor(scene, face, fingers) {
    this.j = Array.from({ length: 16 }, (_, i) => scene.getObjectByName(`j${i}`))
    this.face = face
    this.fingers = fingers // 0 an open hand, 1 soft fingers
    this.hips = this.j[15].position.clone()
    this.legs = [[9, 10, 11], [12, 13, 14]].map(([a, b, c], i) => {
      const [hip, knee, ankle] = [this.j[a], this.j[b], this.j[c]]
      return {
        hip, knee, ankle, side: i ? -1 : 1, upper: knee.position.length(), lower: ankle.position.length(),
        thigh: knee.position.clone().normalize(), shin: ankle.position.clone().normalize(),
        rest: hip.position.clone().add(knee.position).add(ankle.position).add(this.hips),
      }
    })
    this.other = this.j[5].quaternion.clone().premultiply(q.setFromAxisAngle(Z, 0.07)) // closer to the body than the model has it
    this.j[7].quaternion.copy(hold(this.other.clone().multiply(OUTWARD), v(0, -0.98, 0.2), v(0.93, 0, -0.3)))
    this.step = 0     // where in a step it is, 0 to 1
    this.gait = 0     // 0 standing, 1 walking
    this.was = null
    this.base = this.j[0].rotation.y
    this.home = this.j[0].position.clone()
    this.place = null // { x, z, yaw } while it walks with the visitor
    this.act = null   // { name, t }
    this.mood = { name: 'calm', left: 0 }
    this.now = { ...CALM, smile: 0 } // the smile arrives with the first wave and stays
    this.met = false
    this.lid = null   // seconds into a blink
    this.suited = 1   // 1 in the black suit: the head sits lower, in the collar
    this.neck = this.j[1].position.y
    this.voice = 0    // the light of the earbud, 1 while it answers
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
    wrist.quaternion.slerpQuaternions(HANDS.rest, HANDS.raised, raise).premultiply(q.setFromAxisAngle(Z, swing * 0.2 * raise))
    this.fingers.value = 1 - Math.max(raise, point)
    if (point) {
      shoulder.quaternion.slerp(shoulderPoint, point)
      elbow.quaternion.slerp(elbowPoint, point)
      wrist.quaternion.slerp(HANDS.point, point)
    }
    const p = this.place, g = this.gait, beat = this.step * Math.PI * 2
    const [,, , , , other, otherElbow] = this.j, hips = this.j[15]
    // The arms swing against the legs
    const swingArm = Math.sin(beat) * 0.42 * g
    shoulder.quaternion.premultiply(q.setFromAxisAngle(X, swingArm * (1 - raise) * (1 - point)))
    elbow.quaternion.multiply(q.setFromAxisAngle(X, -0.22 * g * (1 - raise) * (1 - point)))
    other.quaternion.copy(this.other).premultiply(q.setFromAxisAngle(X, -swingArm))
    otherElbow.quaternion.setFromAxisAngle(X, -0.3 * g).premultiply(OUTWARD)

    body.position.set(p ? p.x : this.home.x, p?.y ?? this.home.y, p ? p.z : this.home.z)
    body.rotation.y = (p ? p.yaw : this.base) + turn + point * 0.16
    // Standing, the weight rests on one leg. Walking, the hips rise and fall with every step
    const ease_ = 1 - g
    hips.position.set(this.hips.x + 0.004 * ease_ + Math.cos(beat) * 0.012 * g, this.hips.y - 0.005 * ease_ + bob - g * (0.017 + 0.012 * Math.cos(beat * 2)), this.hips.z - bend * 0.10)
    hips.rotation.set(0.03 * g + bend * 0.25, Math.sin(beat) * 0.10 * g, 0.004 * ease_, 'YXZ')
    this.stand(turn)
    chest.rotation.set(bend * 0.8 + 0.03 * g - 0.035 * ease_ * (1 - bend), look.x * 0.1 - Math.sin(beat) * 0.17 * g, roll - 0.006 * ease_, 'YXZ')
    head.position.y = this.neck - 0.022 * this.suited
    head.quaternion.setFromAxisAngle(Y, look.x * 0.42 - turn * 0.5 + point * 0.5 + Math.sin(beat) * 0.07 * g).multiply(q.setFromAxisAngle(X, look.y * 0.2 + nod + now.nod - bend * 0.35 - 0.05 * g))
    head.quaternion.multiply(q2.setFromAxisAngle(Z, now.tilt - 0.07 * raise - roll * 0.6))
  }

  /** Put each foot where it belongs and bend the leg to reach it. */
  stand(turn) {
    const hips = this.j[15], g = this.gait
    for (const leg of this.legs) {
      // The foot: planted and sliding back under the body, or lifted and swinging forward
      const t = (this.step + (leg.side > 0 ? 0 : 0.5)) % 1, reach = STRIDE * PLANTED / 2
      let z, lift = 0, pitch
      if (t < PLANTED) {
        const k = t / PLANTED
        z = reach * (1 - 2 * k)
        pitch = -0.28 * (1 - ease(k / 0.18)) + 0.42 * ease((k - 0.62) / 0.38)
        lift = 0.052 * ease((k - 0.62) / 0.38)
      } else {
        const k = (t - PLANTED) / (1 - PLANTED)
        z = reach * (2 * ease(k) - 1)
        pitch = MathUtils.lerp(0.42, -0.28, ease(k * 1.25))
        lift = 0.052 * (1 - k) + 0.085 * Math.sin(Math.PI * k)
      }
      const calm = 1 - g, a = leg.rest
      ankleAt.set(a.x + leg.side * (0.036 * calm - 0.04 * g), a.y + lift * g, a.z + z * g + (leg.side > 0 ? 0.02 : -0.01) * calm)
      const yaw = leg.side * 0.24 * calm - turn * calm
      ankleAt.applyAxisAngle(Y, -turn * calm) // turning the body does not turn the feet
      hipAt.copy(leg.hip.position).applyQuaternion(hips.quaternion).add(hips.position)
      way.subVectors(ankleAt, hipAt)
      const far = Math.min(way.length(), (leg.upper + leg.lower) * 0.9995)
      way.normalize()
      // The knee points forward, a little outwards while standing
      const cos = (leg.upper ** 2 + far ** 2 - leg.lower ** 2) / (2 * leg.upper * far), along = leg.upper * cos, out = leg.upper * Math.sqrt(Math.max(0, 1 - cos * cos))
      pole.set(Math.sin(yaw), 0, Math.cos(yaw))
      pole.addScaledVector(way, -pole.dot(way)).normalize()
      kneeAt.copy(way).multiplyScalar(along).addScaledVector(pole, out)
      thigh.setFromUnitVectors(leg.thigh, tmp.copy(kneeAt).normalize())
      shin.setFromUnitVectors(leg.shin, tmp.copy(way).multiplyScalar(far).sub(kneeAt).normalize())
      foot.setFromAxisAngle(Y, yaw).multiply(q.setFromAxisAngle(X, pitch * g))
      leg.hip.quaternion.copy(q.copy(hips.quaternion).invert()).multiply(thigh)
      leg.knee.quaternion.copy(q.copy(thigh).invert()).multiply(shin)
      leg.ankle.quaternion.copy(q.copy(shin).invert()).multiply(foot)
    }
  }

  /** Walk as far as the body has moved. Returns true while the legs move. */
  stride(dt) {
    const p = this.place, w = this.was
    this.was = p ? { x: p.x, z: p.z } : null
    const speed = p && w && dt > 0 ? Math.hypot(p.x - w.x, p.z - w.z) / dt / this.j[0].scale.x : 0
    this.gait = MathUtils.damp(this.gait, MathUtils.smoothstep(speed, 0.05, 0.7), speed > 0.05 ? 9 : 6, dt)
    if (this.gait < 0.004) { this.gait = 0; this.step = 0; return false }
    this.step = (this.step + Math.min(Math.max(speed, 0.35) / STRIDE, FASTEST) * dt) % 1
    return true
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
    if (this.stride(dt)) moving = true
    const voice = this.act || this.mood.left > 0 ? 1 : 0
    this.voice = MathUtils.damp(this.voice, voice, 7, dt)
    if (Math.abs(this.voice - voice) > 0.01) moving = true
    this.pose(move)
    this.show(blink)
    return moving
  }
}
