import { AdditiveBlending, BackSide, BoxGeometry, BufferGeometry, CircleGeometry, Float32BufferAttribute, Group, MathUtils, Mesh, MeshBasicMaterial, PlaneGeometry, ShaderMaterial, Texture, Vector2, Vector3 } from 'three'

// A display works like a projector: the lamp goes down, the slide is changed in the dark,
// and the next picture comes into focus. The hall's floor reflects it on the way.
const OUT = 0.24, IN = 0.52 // seconds
const PAUSE = 0.05          // dark moment while the slide changes
const STAGGER = 0.07        // between phones on one wall

const vertex = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
const fragment = /* glsl */`
uniform sampler2D map; uniform float lamp, soft, level, reveal; varying vec2 vUv;
void main() {
  if (vUv.y < 1. - reveal) discard;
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
      uniforms: { map: { value: new Texture() }, lamp: { value: 1 }, soft: { value: 0 }, level: { value: 1 }, reveal: { value: 1 } },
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

const UNROLL = 0.6 // seconds

/** The blueprint of a project: a sheet that unrolls over the display from the top. */
export class Sheet extends Mesh {
  constructor({ w, h }, draw) {
    const screen = new Screen([draw], fn => fn(), 0)
    super(new PlaneGeometry(w, h), screen.material)
    this.screen = screen
    this.position.z = 0.118
    this.visible = false
    this.at = this.to = 0
  }

  unroll(on) {
    if (!on) { this.to = 0; return Promise.resolve() }
    return this.screen.set(0).then(() => { this.to = 1 })
  }

  update(dt) {
    if (this.at === this.to) return false
    this.at = MathUtils.clamp(this.at + Math.sign(this.to - this.at) * dt / UNROLL, 0, 1)
    this.visible = this.at > 0
    this.material.uniforms.reveal.value = MathUtils.smootherstep(this.at, 0, 1)
    return true
  }
}

// The lens hangs below the ceiling, in front of the display. Metres from the centre of the display.
const LENS = new Vector3(0, 3.62, 1.95)
const FACE = 0.106 // the surface of the display

const beamVertex = /* glsl */`varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`
// Light in the air between the lens and the picture. It is added up along the line of sight, so the
// beam has soft edges from every angle.
const beamFragment = /* glsl */`
uniform vec3 lens, eye; uniform vec2 size; uniform float strength; varying vec3 vP;
void cut(float a, float b, inout float t0, inout float t1) { // keep the part of the line where a + b t > 0
  if (abs(b) < 1e-5) { if (a < 0.) t1 = t0 - 1.; return; }
  float t = -a / b; if (b > 0.) t0 = max(t0, t); else t1 = min(t1, t);
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() {
  vec3 d = normalize(vP - eye); float t0 = 0., t1 = distance(eye, vP);
  // s grows from 0 at the lens to 1 at the picture
  float s0 = (lens.z - eye.z) / (lens.z - ${FACE}), s1 = -d.z / (lens.z - ${FACE});
  float y0 = eye.y - lens.y * (1. - s0), y1 = d.y + lens.y * s1;
  cut(s0, s1, t0, t1);
  cut(size.x * s0 - eye.x, size.x * s1 - d.x, t0, t1); cut(size.x * s0 + eye.x, size.x * s1 + d.x, t0, t1);
  cut(size.y * s0 - y0, size.y * s1 - y1, t0, t1); cut(size.y * s0 + y0, size.y * s1 + y1, t0, t1);
  if (t1 <= t0) discard;
  float sum = 0., j = hash(gl_FragCoord.xy);
  for (int i = 0; i < 10; i++) {
    float t = mix(t0, t1, (float(i) + j) / 10.), s = max(s0 + s1 * t, .02);
    vec2 q = abs(vec2(eye.x + d.x * t, y0 + y1 * t)) / (size * s);
    vec2 e = smoothstep(vec2(1.), vec2(.72), q);
    sum += e.x * e.y / (.14 + s) * (1. - smoothstep(.45, 1., s));
  }
  gl_FragColor = vec4(vec3(.78, .88, 1.) * strength * .1 * sum / 10. * (t1 - t0), 1.);
  #include <colorspace_fragment>
}`

/** The projector over a display. Its beam follows the lamp of the picture, so it dims when the slide changes. */
export class Projector extends Group {
  constructor({ w, h }) {
    super()
    this.strength = 0
    const body = new Mesh(new BoxGeometry(0.42, 0.16, 0.36), new MeshBasicMaterial({ color: '#17181a' }))
    body.position.set(0, LENS.y + 0.09, LENS.z + 0.13)
    const rod = new Mesh(new BoxGeometry(0.03, 0.5, 0.03), body.material)
    rod.position.set(0, LENS.y + 0.4, LENS.z + 0.13)
    this.glass = new Mesh(new CircleGeometry(0.05, 24), new MeshBasicMaterial({ color: '#dcebff', toneMapped: false }))
    this.glass.position.copy(LENS)
    this.glass.lookAt(0, 0, 0)

    const [x, y] = [w / 2, h / 2]
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new Float32BufferAttribute([...LENS, -x, -y, FACE, x, -y, FACE, x, y, FACE, -x, y, FACE], 3))
    geometry.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]) // open towards the picture, so the beam never veils it
    this.beam = new Mesh(geometry, new ShaderMaterial({
      vertexShader: beamVertex, fragmentShader: beamFragment,
      uniforms: { lens: { value: LENS }, eye: { value: new Vector3() }, size: { value: new Vector2(x, y) }, strength: { value: 0 } },
      side: BackSide, transparent: true, depthWrite: false, blending: AdditiveBlending,
    }))
    this.beam.renderOrder = 3
    this.beam.onBeforeRender = (_, __, camera) => { this.worldToLocal(this.beam.material.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)) }
    this.lamp = new Group()
    this.lamp.add(body, rod, this.glass)
    this.add(this.lamp, this.beam)
  }

  /** `up` 1: switched off and drawn into the ceiling, out of the way of the career path. */
  follow(screens, amount, up) {
    this.lamp.position.y = up * 0.9
    const lamp = screens.reduce((sum, s) => sum + s.material.uniforms.lamp.value, 0) / screens.length
    const on = this.strength * lamp * (1 - up)
    this.beam.material.uniforms.strength.value = on * amount
    this.beam.visible = on > 0.002
    this.glass.material.color.setRGB(0.05 + 0.75 * on, 0.05 + 0.84 * on, 0.06 + 0.94 * on)
  }
}
