import { MathUtils, ShaderMaterial, Texture } from 'three'

// A display works like a projector: the lamp goes down, the slide is changed in the dark,
// and the next picture comes into focus. The hall's floor reflects it on the way.
const OUT = 0.24, IN = 0.52 // seconds
const PAUSE = 0.05          // dark moment while the slide changes
const STAGGER = 0.07        // between phones on one wall

const vertex = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const fragment = /* glsl */`
uniform sampler2D map; uniform float lamp, soft, level; varying vec2 vUv;
void main() {
  vec2 uv = (vUv - .5) * (1. - .02 * soft) + .5;
  vec3 c = texture2D(map, uv, soft * 5.).rgb;
  c = c * (1. + .2 * soft) * lamp + .012;
  gl_FragColor = vec4(c * level, 1.);
  #include <colorspace_fragment>
}`

export class Screen {
  constructor(files, load, order) {
    this.files = files
    this.load = load
    this.order = order
    this.textures = []
    this.shown = this.wanted = 0
    this.t = null // seconds into the change, or null at rest
    this.material = new ShaderMaterial({
      vertexShader: vertex, fragmentShader: fragment,
      uniforms: { map: { value: new Texture() }, lamp: { value: 1 }, soft: { value: 0 }, level: { value: 1 } },
    })
  }

  /** Loads a slide once. Resolves to null if the file cannot be loaded. */
  get(i) { return (this.textures[i] ??= this.load(this.files[i]).then(t => (this.textures[i].ready = t)).catch(() => { this.textures[i] = undefined; return null })) }

  show(i) {
    this.wanted = i
    if (this.t === null) this.t = -STAGGER * this.order
    else if (this.t > OUT + PAUSE) this.t = OUT * (1 - this.material.uniforms.lamp.value) // turn round halfway
    this.next = null
    this.get(i).then(t => { if (this.wanted === i) { if (t) this.next = t; else this.wanted = this.shown } })
  }

  /** Change without the effect, for the first picture. */
  async set(i) {
    this.wanted = i
    const t = await this.get(i)
    if (!t || this.wanted !== i) return
    this.material.uniforms.map.value = t
    this.shown = i
  }

  /** Returns true while the picture is changing. */
  update(dt) {
    if (this.t === null) return false
    const u = this.material.uniforms
    this.t += dt
    if (this.wanted !== this.shown) {
      const x = MathUtils.clamp(this.t / OUT, 0, 1)
      // One short stutter on the way down, like a lamp losing power
      u.lamp.value = Math.max(0, 1 - x) * (x > 0.35 && x < 0.55 ? 1.35 : 1)
      u.soft.value = x * 0.4
      if (this.t < OUT + PAUSE) return true
      if (!this.next) { this.t = OUT; return true } // wait in the dark until the picture is here
      u.map.value = this.next
      this.shown = this.wanted
      this.t = OUT + PAUSE
    }
    const x = MathUtils.clamp((this.t - OUT - PAUSE) / IN, 0, 1)
    u.lamp.value = MathUtils.smoothstep(x, 0, 0.55)
    u.soft.value = 1 - MathUtils.smoothstep(x, 0.15, 1)
    if (x === 1) this.t = null
    return true
  }
}
