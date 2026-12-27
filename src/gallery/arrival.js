import {
  AdditiveBlending, BackSide, BufferAttribute, BufferGeometry, CylinderGeometry, Group, LatheGeometry, MathUtils, Mesh, ShaderMaterial, TorusGeometry, Vector2, Vector3,
} from 'three'
import { STILL } from './suit'

// How YOG-1 arrives. A ring of light appears, the floor opens in petals, and a platform rises with the suit on it, in parts,
// like an exhibit. Gold rings lift the parts and lock them on from the boots to the helmet. Then they sweep up once more, and the
// black suit forms around the body, from the shoes to the collar. The visor wakes up, the floor closes, and it steps forward to its place. Everything is one clock, in seconds; suit.js moves the parts in its vertex shader.
const RING = [0, 0.6], OPEN = [0.45, 1.15], LIFT = [0.8, 1.95], LOWER = [6.0, 6.45], SINK = [7.0, 7.45], SHUT = [7.15, 7.8]
export const STEP = [6.45, 7.6]
const DRESS = [4.8, 5.8], WAKE = [5.7, 6.1]
const FLIGHT = 1.1
export const ARRIVAL_SECONDS = 7.85
const HOLE = 0.8, STAGE = 0.6, PLINTH = 0.17, DEPTH = 1.35, BEHIND = 0.98 // metres
const PETALS = 8

// The parts, in the order in which they lock: joints, time, and where they wait on the platform (angle from the visitor, distance)
const UNITS = [
  { joints: [11], lock: 2.4 }, { joints: [14], lock: 2.48 }, // the boots wait where they belong
  { joints: [10], lock: 2.78, slot: [-82, 0.45] }, { joints: [13], lock: 2.86, slot: [82, 0.45] },
  { joints: [9], lock: 3.1, slot: [-132, 0.45] }, { joints: [12], lock: 3.18, slot: [132, 0.45] },
  { joints: [15], lock: 3.42, slot: [180, 0.42] },
  { joints: [8], lock: 3.8, slot: [-38, 0.4] },
  { joints: [2, 3, 4], lock: 4.12, slot: [-107, 0.47] }, { joints: [5, 6, 7], lock: 4.2, slot: [107, 0.47] },
  { joints: [1], lock: 4.55, slot: [38, 0.42] },
]
// How far up the woven body has grown, always just behind the parts that cover it: [time, height]
const GROWTH = [[2.2, 0], [2.48, 0.15], [2.86, 0.53], [3.18, 0.87], [3.42, 1], [3.8, 1.44], [4.3, 1.475], [4.55, 1.8]]
const ARMS = [3.72, 4.2] // the arms grow down from the shoulders

const between = (t, [a, b]) => MathUtils.clamp((t - a) / (b - a), 0, 1)
const ease = x => { const t = MathUtils.clamp(x, 0, 1); return t * t * (3 - 2 * t) }
const along = (t, keys) => {
  if (t <= keys[0][0]) return keys[0][1]
  for (let i = 1; i < keys.length; i++) if (t < keys[i][0]) { const [a, x] = keys[i - 1], [b, y] = keys[i]; return MathUtils.lerp(x, y, (t - a) / (b - a)) }
  return keys.at(-1)[1]
}

const plain = /* glsl */`varying vec2 vUv; varying vec3 vP; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`
const end = /* glsl */`
  #include <tonemapping_fragment>
  #include <colorspace_fragment>`
/** The ring of light around the opening. uv: along the ring, across it. */
const ringLight = /* glsl */`uniform float head, fade; uniform vec3 spark; varying vec2 vUv; varying vec3 vP;
void main() {
  float d = abs(vUv.y * 2. - 1.), w = fwidth(vUv.y) * 2., on = step(vUv.x, head);
  float core = 1. - smoothstep(.12 - w, .12 + w, d), halo = exp(-d * 5.) * (1. - d), tip = exp(-max(head - vUv.x, 0.) * 30.) * step(head, .999);
  gl_FragColor = vec4(spark * (core + halo * .4 + tip * (halo * 1.5 + core * 2.)) * on * fade, 1.);${end}
}`
/** The wall of the shaft: dark, with bands of light. uv.y runs from the bottom to the top. */
const shaftLight = /* glsl */`uniform vec3 spark; uniform float fade; varying vec2 vUv; varying vec3 vP;
void main() {
  float down = -vP.y, band = exp(-abs(fract(down * 3.4 + .35) - .5) * 26.);
  vec3 c = vec3(.012, .011, .010) + spark * (.05 + .62 * band * exp(-down * 1.1) + .10 * exp(-down * 7.)) * fade;
  gl_FragColor = vec4(c, 1.);${end}
}`

/** Marks a geometry for the suit's shaders: fully lit, and not one of the parts that fly. */
function still(g) {
  const n = g.getAttribute('position').count, c = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) { c[i * 4] = 1; c[i * 4 + 2] = STILL / 255; c[i * 4 + 3] = 1 }
  return g.setAttribute('color', new BufferAttribute(c, 4))
}

/** A flat ring with uv for ringLight. */
function band(r, half, n = 160) {
  const at = [], uv = [], index = []
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    for (const s of [-1, 1]) { at.push(Math.sin(a) * (r + half * s), 0, Math.cos(a) * (r + half * s)); uv.push(i / n, s * 0.5 + 0.5) }
    if (i < n) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  return g.setIndex(index)
}

/** One petal of the floor: a slice with its share of the floor's light, and the wall along its edges. */
function petal(i, centre, lightAt) {
  const a0 = (i / PETALS) * Math.PI * 2, a1 = ((i + 1) / PETALS) * Math.PI * 2, n = 14
  const rim = Array.from({ length: n + 1 }, (_, k) => { const a = MathUtils.lerp(a0, a1, k / n); return [Math.sin(a) * HOLE, Math.cos(a) * HOLE] })
  const top = [[0, 0], ...rim], at = [], uv = [], normal = [], index = []
  for (const [x, z] of top) { at.push(x, 0, z); normal.push(0, 1, 0); uv.push(...lightAt(centre.x + x, centre.z + z)) }
  for (let k = 1; k <= n; k++) index.push(0, k, k + 1)
  const slice = new BufferGeometry()
  slice.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  slice.setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
  slice.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2))
  slice.setIndex(index)
  const wall = [], wn = [], wi = []
  for (const [[x, z], s] of [[rim[0], -1], [rim[n], 1]]) {
    const b = wall.length / 3, l = Math.hypot(x, z)
    wall.push(0, 0, 0, x, 0, z, 0, -0.03, 0, x, -0.03, z)
    for (let k = 0; k < 4; k++) wn.push((z / l) * s, 0, (-x / l) * s)
    wi.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
  }
  const edge = new BufferGeometry()
  edge.setAttribute('position', new BufferAttribute(new Float32Array(wall), 3))
  edge.setAttribute('normal', new BufferAttribute(new Float32Array(wn), 3))
  edge.setAttribute('uv', new BufferAttribute(new Float32Array(wall.length / 3 * 2), 2))
  edge.setIndex(wi)
  return { slice, edge: still(edge), away: new Vector3(Math.sin((a0 + a1) / 2), 0, Math.cos((a0 + a1) / 2)) }
}

const tmp = new Vector3()

export class Arrival extends Group {
  constructor(figure, suit, floor, covered) {
    super()
    Object.assign(this, { figure, suit, floor, covered })
    this.hide(true)
    this.t = -1 // the clock; below 0 the suit is simply there
    this.place = null // where the figure stands meanwhile
    this.visible = false
  }

  /** Under the finished suit there is nothing to draw. */
  hide(yes) { for (const o of this.covered) o.visible = !yes }

  get playing() { return this.t >= 0 }

  /** The platform, the shaft and the rings. Built when they are needed, for one visit in many they are not. */
  construct() {
    const { brass, porc, steel } = this.suit.stage, spark = brass.uniforms.spark
    const add = (geometry, material, parent = this) => { const m = new Mesh(geometry, material); m.frustumCulled = false; parent.add(m); return m }
    const lathe = pts => still(new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 112))
    this.glow = { head: { value: 0 }, fade: { value: 0 }, spark }
    add(band(HOLE, 0.05), new ShaderMaterial({ vertexShader: plain, fragmentShader: ringLight, uniforms: this.glow, transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2 })).position.y = 0.006
    this.below = new Group() // everything under the floor, which the reflection must not show
    this.add(this.below)
    const shaft = add(new CylinderGeometry(HOLE, HOLE, 1.8, 96, 1, true), new ShaderMaterial({ vertexShader: plain, fragmentShader: shaftLight, uniforms: { spark, fade: this.glow.fade }, side: BackSide }), this.below)
    shaft.position.y = -0.9
    this.plinth = new Group()
    this.below.add(this.plinth)
    add(lathe([[0.0001, 0], [STAGE - 0.012, 0], [STAGE - 0.004, -0.003], [STAGE, -0.012], [STAGE, -0.05]].reverse()), porc, this.plinth)
    add(lathe([[STAGE, -0.05], [STAGE + 0.095, -0.05], [STAGE + 0.105, -0.056], [STAGE + 0.108, -0.066], [STAGE + 0.108, -0.13]].reverse()), steel, this.plinth)
    add(lathe([[STAGE + 0.108, -0.13], [0.4, -0.16], [0.36, -1.9]].reverse()), steel, this.plinth)
    add(still(new TorusGeometry(STAGE + 0.001, 0.0045, 8, 160).rotateX(Math.PI / 2)), brass, this.plinth).position.y = -0.02
    this.rings = [0.655, 0.675, 0.695].map((r, i) => {
      const g = new Group()
      add(still(new TorusGeometry(r, 0.0065, 10, 200).rotateX(Math.PI / 2)), brass, g)
      // Three small weights on every ring show how fast it turns
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2 + i, w = add(still(new CylinderGeometry(0.0135, 0.0135, 0.085, 16).rotateZ(Math.PI / 2)), brass, g)
        w.position.set(Math.sin(a) * r, 0, Math.cos(a) * r)
        w.rotation.y = a
      }
      this.add(g)
      return g
    })
  }

  /** The petals carry the light of the floor at the place where they are cut out. */
  cut(centre) {
    this.petals?.forEach(p => p.removeFromParent())
    this.petals = Array.from({ length: PETALS }, (_, i) => {
      const { slice, edge, away } = petal(i, centre, this.floor.lightAt), g = new Group()
      g.add(new Mesh(slice, this.floor.petal), new Mesh(edge, this.suit.stage.brass))
      g.children.forEach(m => { m.frustumCulled = false })
      g.away = away
      this.below.add(g)
      return g
    })
  }

  /** Take the suit apart and start. `from` is where the visitor stands. Calls `done` when it stands in its place, also after a skip. */
  start(from, done) {
    const { figure, suit, floor } = this, { build } = suit, home = figure.home
    this.done = done
    if (!this.below) this.construct()
    const away = new Vector3(home.x - from.x, 0, home.z - from.z).normalize()
    this.position.set(home.x + away.x * BEHIND, 0, home.z + away.z * BEHIND)
    this.front = Math.atan2(-away.x, -away.z) // the direction of the visitor
    this.steps = away
    this.cut(this.position)
    floor.hole.value.set(this.position.x, this.position.z, HOLE, 1)
    floor.empty.value.set(home.x, home.z, 0.66, 1)
    this.place = { x: this.position.x, y: 0, z: this.position.z, yaw: this.front }
    figure.place = this.place
    figure.met = false
    figure.pose({})
    this.measure()
    this.visible = true
    this.t = 0
    build.building.value = 1
    this.hide(false)
    this.show()
  }

  /** Where every plate belongs, relative to the feet, and which part it is in. */
  measure() {
    const root = this.figure.j[0], unitOf = {}, v = new Vector3(), plates = {}
    root.updateWorldMatrix(true, true)
    UNITS.forEach((u, i) => { for (const j of u.joints) unitOf[j] = i })
    this.units = UNITS.map(u => ({ ...u, low: Infinity, at: new Vector3(), n: 0 }))
    root.traverse(o => {
      if (!o.isMesh) return
      const p = o.geometry.getAttribute('position'), c = o.geometry.getAttribute('color'), i = unitOf[o.name.split('_')[1]], u = this.units[i]
      for (let k = 0; k < p.count; k += 2) {
        const id = Math.round(c.getZ(k) * 255)
        if (!id) continue
        v.fromBufferAttribute(p, k).applyMatrix4(o.matrixWorld).sub(root.position)
        const plate = (plates[id] ??= { id, unit: i, at: new Vector3(), n: 0 })
        plate.at.add(v); plate.n++
        u.at.add(v); u.n++
        u.low = Math.min(u.low, v.y)
      }
    })
    for (const u of this.units) u.at.divideScalar(u.n)
    this.plates = Object.values(plates).map(p => {
      p.at.divideScalar(p.n)
      const u = this.units[p.unit]
      p.out = p.at.clone().sub(u.at).setY((p.at.y - u.at.y) * 0.4)
      if (p.out.length() < 0.01) p.out.set(0, 0.3, 1)
      p.out.normalize()
      return p
    })
  }

  skip() { if (this.playing) this.finish() }

  finish() {
    const { figure, suit: { build } } = this
    this.t = -1
    this.place = null
    this.visible = false
    build.building.value = 0
    build.awake.value = 1
    build.dressed.value = 99
    figure.suited = 1
    this.hide(true)
    this.floor.hole.value.w = 0
    this.floor.empty.value.w = 0
    this.done?.()
    this.done = null
  }

  show() {
    const { t, glow, place, front } = this, { build } = this.suit, scale = this.figure.j[0].scale.x
    // The floor
    glow.head.value = ease(between(t, RING))
    glow.fade.value = 1 - ease((t - SHUT[0]) / (SHUT[1] - SHUT[0]))
    const open = ease(between(t, OPEN)) * (1 - ease(between(t, SHUT))), sink = Math.min(1, open * 7)
    for (const p of this.petals) p.position.copy(p.away).multiplyScalar(Math.max(0, open - 0.06) / 0.94 * HOLE * 1.04).setY(-0.012 * sink - 0.0005)
    this.below.visible = open > 0
    this.floor.hole.value.w = open > 0 ? 1 : 0 // closed, it is simply the floor again
    // The platform
    const up = ease(between(t, LIFT)), lower = ease(between(t, LOWER)), gone = ease(between(t, SINK))
    const top = MathUtils.lerp(-DEPTH, PLINTH, up) - (PLINTH - 0.002) * lower - 0.6 * gone
    this.plinth.position.y = top
    this.plinth.visible = open > 0.02

    // The figure rides on the platform, then steps forward to its place
    const go = ease(between(t, STEP))
    place.x = this.position.x - this.steps.x * BEHIND * go
    place.z = this.position.z - this.steps.z * BEHIND * go
    place.y = t < STEP[0] ? top : 0
    place.yaw = front + (this.figure.base - front) * ease((t - 7.05) / 0.55)
    this.floor.empty.value.w = 1 - ease((t - 7.25) / 0.4)

    // The body grows just behind the parts
    const height = along(t, GROWTH)
    build.riseTo.value = place.y + height * scale
    build.armsTo.value = place.y + MathUtils.lerp(1.46, 0.6, between(t, ARMS)) * scale
    build.building.value = t > DRESS[1] ? 0 : 1

    // The rings carry the parts up and settle again
    const lift = ease(between(t, [2, 2.3])), down = ease(between(t, [4.42, DRESS[0]])), fall = ease(between(t, [DRESS[1], 6.2])), spin = ease(between(t, [1.7, 2.4])) * (1 - 0.8 * fall)
    this.turned = (this.turned ?? 0) + spin * (this.dt ?? 0) * 5.2
    // The black suit forms at the height of the rings
    const worn = t < DRESS[0] ? 0 : MathUtils.lerp(-0.03, 1.8, ease(between(t, DRESS)) * 0.6 + between(t, DRESS) * 0.4), level = MathUtils.lerp(height + 0.05, worn, down)
    build.dressed.value = t < DRESS[0] ? -99 : t > DRESS[1] ? 99 : place.y + worn * scale
    this.figure.suited = ease((worn - 1.15) / 0.3)
    this.hide(t > DRESS[1])
    this.rings.forEach((r, i) => {
      const tilt = (0.10 + 0.05 * i) * lift * (1 - fall), a = this.turned * (i % 2 ? -0.8 : 1) + i * 2.1
      r.position.y = top - 0.042 + 0.008 * i + ((level + (i - 1) * 0.10 * (1 - 0.7 * down)) * scale) * lift * (1 - fall)
      r.rotation.set(Math.sin(a * 0.6) * tilt, a, Math.cos(a * 0.6) * tilt, 'XZY')
      r.visible = this.plinth.visible && t < SINK[1]
    })

    // The parts
    const { shift, spin: turns, centre } = build
    for (const u of this.units) {
      const k = between(t, [u.lock - FLIGHT, u.lock]), to = u.at
      const now = (u.now ??= new Vector3())
      if (!u.slot) { now.copy(to); now.y += 0.07 * Math.sin(Math.PI * ease(k)); u.yaw = 0 }
      else {
        const [deg, r] = u.slot, side = Math.sign(deg), a = MathUtils.degToRad(deg) + front, turn = -side * Math.PI * 1.1 * ease(k * 1.25)
        const wait = to.y - u.low + 0.004, high = to.y + (u.joints[0] === 1 ? 0.26 : 0.03) // the helmet comes down from above
        const reach = r + 0.12 * Math.sin(Math.PI * Math.min(1, k * 1.4))
        now.set(Math.sin(a + turn) * reach, MathUtils.lerp(wait, high, ease(k * (u.joints[0] === 1 ? 2.6 : 1.5))), Math.cos(a + turn) * reach)
        now.lerp(to, ease((k - 0.5) / 0.42))
        u.yaw = MathUtils.degToRad(deg) * 0.45 * (1 - ease(k * 1.2))
      }
      u.k = k
    }
    for (const p of this.plates) {
      const u = this.units[p.unit], k = u.k, i = p.id
      // The plates of a part spread out on the way and snap shut
      const spread = 0.085 * ease((k - 0.2) / 0.35) * (1 - Math.pow(between(k, [0.74 + (i % 4) * 0.02, 0.94 + (i % 4) * 0.02]), 2.4))
      tmp.copy(u.now).sub(u.at).addScaledVector(p.out, spread)
      if (u.joints.length > 1) tmp.y -= (p.at.y - u.low) * 0.4 * (1 - ease(k * 1.8)) // an arm waits folded together
      const since = t - u.lock
      shift.value[i].set(tmp.x, tmp.y, tmp.z, since >= 0 ? 0.32 * Math.exp(-since * 9) : 0.03 * Math.min(1, k * 6))
      turns.value[i] = u.yaw
      centre.value[i].set(place.x + u.at.x, place.y + u.at.y, place.z + u.at.z)
    }
    // The visor flickers once and then stays on
    const w = between(t, WAKE)
    build.awake.value = w < 0.25 ? w * 3.2 : w < 0.45 ? 0.15 : ease((w - 0.45) / 0.55)
    if (t > WAKE[1]) this.figure.met = true // and smiles
  }

  update(dt) {
    if (!this.playing) return false
    this.t += dt
    this.dt = dt
    if (this.t >= ARRIVAL_SECONDS) this.finish()
    else this.show()
    return true
  }
}
