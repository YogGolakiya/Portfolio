import { AdditiveBlending, BufferAttribute, BufferGeometry, MathUtils, Mesh, ShaderMaterial, Vector3 } from 'three'
import { PANELS } from './suit'

// How the suit comes together: a line of light draws its outline on the floor, the woven body rises,
// the plates stand up out of the outline and close around it from the boots to the helmet, and the visor wakes up.
// Everything is one clock, in seconds. suit.js moves the plates in its vertex shader.
const DRAW = [0, 1.05], RISE = [0.7, 1.55], PLATES = [1.1, 2.75], CLOSE = 0.75, VISOR = 3.05, WAKE = [3.7, 4.05]
export const ARRIVAL_SECONDS = WAKE[1]
const HALF = 0.055 // half the width of the line with its halo, in metres
const between = (t, [a, b]) => MathUtils.clamp((t - a) / (b - a), 0, 1)

const vertex = /* glsl */`
attribute float along, across; varying float vAlong, vAcross;
void main() { vAlong = along; vAcross = across; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const fragment = /* glsl */`
uniform float head, fade; uniform vec3 spark; varying float vAlong, vAcross;
void main() {
  float d = abs(vAcross), w = fwidth(vAcross), on = step(vAlong, head);
  float core = 1. - smoothstep(.10 - w, .10 + w, d), halo = exp(-d * 5.) * (1. - d);
  float tip = exp(-max(head - vAlong, 0.) * 22.) * step(head, .999);
  gl_FragColor = vec4(spark * (core * 1.1 + halo * .42 + tip * (halo * 1.6 + core * 2.)) * on * fade, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`

/** A flat ribbon along a closed line of [x, height] points, laid on the floor behind the figure. */
function ribbon(points) {
  const n = points.length, at = [], along = [], across = [], index = []
  let total = 0
  const lengths = points.map((p, i) => { const was = total; const q = points[(i + 1) % n]; total += Math.hypot(q[0] - p[0], q[1] - p[1]); return was })
  for (let i = 0; i <= n; i++) {
    const p = points[i % n], a = points[(i + n - 1) % n], b = points[(i + 1) % n]
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l
    for (const s of [-1, 1]) {
      at.push(p[0] + nx * HALF * s, 0, -(p[1] * 0.92 + 0.12 + ny * HALF * s))
      along.push(i === n ? 1 : lengths[i] / total)
      across.push(s)
    }
    if (i < n) { const k = i * 2; index.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(at), 3))
  g.setAttribute('along', new BufferAttribute(new Float32Array(along), 1))
  g.setAttribute('across', new BufferAttribute(new Float32Array(across), 1))
  g.setIndex(index)
  return g
}

export class Arrival {
  constructor(figure, suit, points) {
    this.figure = figure
    this.build = suit.build
    this.uniforms = { head: { value: 0 }, fade: { value: 0 }, spark: suit.materials.brass.uniforms.spark }
    this.line = new Mesh(ribbon(points), new ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: this.uniforms, transparent: true, depthWrite: false, blending: AdditiveBlending, side: 2 }))
    this.line.visible = false
    this.line.frustumCulled = false
    this.t = -1 // the clock; below 0 the suit is simply there
  }

  get playing() { return this.t >= 0 }

  /** Take the suit apart and start. `from` is where the visitor stands. Calls `done` when the suit is complete, also after a skip. */
  start(from, done) {
    const root = this.figure.j[0], { build } = this
    this.done = done
    root.updateWorldMatrix(true, true)
    root.getWorldPosition(build.ground.value)
    build.ground.value.y = 0
    build.away.value.subVectors(build.ground.value, from).setY(0).normalize()
    // The middle of every plate, and the order in which they close: from the floor up, the visor at the end
    const sum = Array.from({ length: PANELS }, () => ({ at: new Vector3(), n: 0 })), v = new Vector3()
    let visor = 0
    root.traverse(o => {
      if (!o.isMesh) return
      const p = o.geometry.getAttribute('position'), c = o.geometry.getAttribute('color')
      for (let i = 0; i < p.count; i += 3) {
        const id = Math.round(c.getZ(i) * 255)
        if (!id) continue
        sum[id].at.add(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld))
        sum[id].n++
        if (o.name.startsWith('glass')) visor = id
      }
    })
    const order = []
    sum.forEach((s, id) => { if (s.n) { build.centre.value[id].copy(s.at.divideScalar(s.n)); if (id !== visor) order.push(id) } })
    order.sort((a, b) => build.centre.value[a].y - build.centre.value[b].y)
    this.starts = order.map((id, i) => [id, MathUtils.lerp(...PLATES, i / (order.length - 1))]).concat([[visor, VISOR]])
    this.line.position.copy(build.ground.value).setY(0.012)
    this.line.scale.set(root.scale.x, 1, root.scale.x)
    this.line.rotation.y = Math.atan2(-build.away.value.x, -build.away.value.z)
    this.line.visible = true
    this.t = 0
    this.show()
  }

  skip() { if (this.playing) this.finish() }

  finish() {
    const { build } = this
    this.t = -1
    build.building.value = 0
    build.awake.value = 1
    this.line.visible = false
    this.done?.()
    this.done = null
  }

  show() {
    const { build, uniforms, t } = this
    build.building.value = 1 - 0.99 * MathUtils.smoothstep(t, 2, 3.4) // also how bare the woven body still is
    uniforms.head.value = MathUtils.smootherstep(between(t, DRAW), 0, 1)
    uniforms.fade.value = 1 - MathUtils.smoothstep(t, 2.7, 3.5)
    build.riseTo.value = MathUtils.lerp(-0.05, 2.3, MathUtils.smoothstep(between(t, RISE), 0, 1))
    for (const [id, from] of this.starts) build.arrive.value[id] = MathUtils.clamp((t - from) / CLOSE, 0, 1)
    // The visor flickers once and then stays on
    const w = between(t, WAKE)
    build.awake.value = w < 0.25 ? w * 3.2 : w < 0.45 ? 0.15 : MathUtils.smoothstep(w, 0.45, 1)
  }

  update(dt) {
    if (!this.playing) return false
    this.t += dt
    if (this.t >= ARRIVAL_SECONDS) this.finish()
    else this.show()
    return true
  }
}
