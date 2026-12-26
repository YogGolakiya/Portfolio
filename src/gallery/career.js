import { BufferGeometry, CanvasTexture, Color, Float32BufferAttribute, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three'
import { careerView, LINE, lineZ, STATIONS } from './path'

// The career path: a channel in the floor that fills with light as the visitor walks, and a disc with a year at every stop.
const HEIGHT = 0.008 // above the floor
const REACH = 0.55   // how far the light spills to each side, in metres
const DISC = 1.9     // half the size of the square a disc is drawn in

const vertex = /* glsl */`
attribute float along; varying vec2 vUv; varying float vX, vNear;
void main() { vUv = uv; vX = along; vNear = distance(cameraPosition, (modelMatrix * vec4(position, 1.)).xyz); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`

const common = /* glsl */`
uniform vec3 glow, ink; uniform float lit, spill; varying vec2 vUv; varying float vX, vNear;
void put(vec3 c, float a) { gl_FragColor = vec4(c, clamp(a, 0., 1.)); }`

const line = /* glsl */`${common}
void main() {
  float d = abs(vUv.x), w = fwidth(d);                     // metres from the middle of the channel
  float ends = smoothstep(${LINE.from.toFixed(1)}, ${(LINE.from - 1.5).toFixed(1)}, vX) * smoothstep(${LINE.to.toFixed(1)}, ${(LINE.to + 0.4).toFixed(1)}, vX);
  ends *= smoothstep(4.4, 5.3, vNear);                     // gone before it runs under the controls at the foot of the window
  float on = smoothstep(lit - .25, lit + .25, vX);         // the light has come this far
  float groove = (1. - smoothstep(.045 - w, .045 + w, d)) * .55;
  float core = (1. - smoothstep(.026 - w, .026 + w, d)) * on;
  float halo = spill * on * pow(max(0., 1. - d / ${REACH}), 2.6);
  vec3 c = mix(mix(ink, glow, step(.01, halo)), vec3(1.), core);
  put(c, max(max(groove * (1. - on), halo), max(core, groove * on * .6)) * ends);
  #include <colorspace_fragment>
}`

const disc = /* glsl */`${common}
uniform float at, grand;
void main() {
  vec2 p = vUv * ${DISC.toFixed(1)}; float d = length(p), w = fwidth(d), r = .62 + .16 * grand;
  float on = smoothstep(at + 1.1, at + .1, lit);
  float ring = 1. - smoothstep(.024, .024 + w * 1.5, abs(d - r));
  if (grand > 0.) ring = max(ring, 1. - smoothstep(.014, .014 + w * 1.5, abs(d - r - .16)));
  float pool = smoothstep(r + .02, r * .2, d) * (.38 + .3 * grand);
  float halo = pow(max(0., 1. - max(0., d - r) / (${DISC.toFixed(1)} - r)), 3.) * (.5 + .35 * grand) * step(r, d);
  float light = spill * on * max(pool, halo);
  put(mix(mix(ink, glow, step(.004, light)), vec3(1.), ring * on), max(ring * mix(.5, 1., on), light));
  #include <colorspace_fragment>
}`

const year = /* glsl */`${common}
uniform sampler2D map; uniform float at;
void main() {
  float on = smoothstep(at + 1.1, at + .1, lit);
  put(ink, texture2D(map, vUv).r * mix(.28, .92, on));
  #include <colorspace_fragment>
}`

function ribbon() {
  const position = [], uv = [], along = [], index = [], n = 240
  for (let i = 0; i <= n; i++) {
    const x = LINE.from + (LINE.to - LINE.from) * (i / n)
    const slope = (lineZ(x + 0.01) - lineZ(x - 0.01)) / 0.02, len = Math.hypot(1, slope)
    for (const s of [-1, 1]) {
      position.push(x - (slope / len) * s * REACH, 0, lineZ(x) + (1 / len) * s * REACH)
      uv.push(s * REACH, 0)
      along.push(x)
    }
    if (i < n) { const k = i * 2; index.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(position, 3))
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2))
  g.setAttribute('along', new Float32BufferAttribute(along, 1))
  g.setIndex(index)
  return g
}

function flat(w, h, centred) {
  const g = new PlaneGeometry(w, h).rotateX(-Math.PI / 2)
  if (centred) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 2 - 1, uv.getY(i) * 2 - 1) }
  g.setAttribute('along', new Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1))
  return g
}

function numerals(text, anisotropy) {
  const c = document.createElement('canvas')
  c.width = 1024; c.height = 384
  const x = c.getContext('2d')
  x.fillStyle = '#fff'
  x.textAlign = 'center'; x.textBaseline = 'middle'
  x.font = '600 330px Archivo, sans-serif'
  x.fillText(text, 512, 206)
  const t = new CanvasTexture(c)
  t.anisotropy = anisotropy
  return t
}

export class CareerPath extends Group {
  constructor(anisotropy) {
    super()
    this.uniforms = { glow: { value: new Color() }, ink: { value: new Color() }, lit: { value: LINE.from }, spill: { value: 1 } }
    const add = (geometry, fragmentShader, uniforms = {}) => {
      const mesh = new Mesh(geometry, new ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms: { ...this.uniforms, ...uniforms }, transparent: true, depthWrite: false }))
      mesh.position.y = HEIGHT + this.children.length * 0.0005
      this.add(mesh)
      return mesh
    }
    add(ribbon(), line).frustumCulled = false
    STATIONS.forEach((s, i) => {
      const at = { value: s.x }
      add(flat(2 * DISC, 2 * DISC, true), disc, { at, grand: { value: i === STATIONS.length - 1 ? 1 : 0 } }).position.set(s.x, HEIGHT + 0.001, s.z)
      // The year lies in front of the disc and is stretched, so that it reads from eye height
      const text = add(flat(1.5, 1.05), year, { at, map: { value: numerals(s.year, anisotropy) } })
      const [eyeX, , eyeZ] = careerView(s)
      text.position.set(s.x + 1.4, HEIGHT + 0.002, s.z + 0.95)
      text.rotation.y = Math.atan2(eyeX - text.position.x, eyeZ - text.position.z)
    })
  }

  /** The light has reached this x. */
  reach(x) { this.uniforms.lit.value = x }

  setLight(a, b, t) {
    this.uniforms.glow.value.lerpColors(a.glow, b.glow, t)
    this.uniforms.ink.value.lerpColors(a.ink, b.ink, t)
    this.uniforms.spill.value = a.spill + (b.spill - a.spill) * t
  }
}
