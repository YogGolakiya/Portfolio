import { CanvasTexture, ShaderMaterial, Vector2, Vector3 } from 'three'

// The suit of YOG-1: ceramic plates and thin metal trims on a woven body, and the visor with the face. It walks through
// the hall, so no light is baked into it: the shape of its own shadows is (vertex colour), and the light around it comes
// from the hall's picture for each time of day. The same shaders put the suit together when it arrives (arrival.js).
const CERAMIC = 0, TRIM = 1, FACE = 2, WEAVE = 3
export const PANELS = 40

const vertex = /* glsl */`
attribute vec4 color;
uniform float building, riseTo; uniform float arrive[${PANELS}]; uniform vec3 centre[${PANELS}]; uniform vec3 ground, away;
// Centroid: in needle-thin triangles, normals and shade would otherwise be guessed from outside the triangle, as dark specks
varying vec3 vP, vL; varying vec2 vUv; varying float vHere, vPlate; centroid varying vec3 vN; centroid varying vec2 vShade;
void main() {
  vUv = uv; vPlate = color.b; vShade = color.rg; vL = position; vHere = 1.;
  vec4 w = modelMatrix * vec4(position, 1.);
  vN = normalize(mat3(modelMatrix) * normal);
  if (building > 0.) {
    int id = int(color.b * 255. + .5);
    if (id > 0) {
      // A plate lies in the outline on the floor, stands up, swings out and closes on the body
      float k = arrive[id], e = k * k * (3. - 2. * k), a = 1.5708 * (1. - e), s = sin(a), c = cos(a), arc = sin(3.14159 * e);
      vec3 side = normalize(cross(vec3(0., 1., 0.), away)), C = centre[id], q = w.xyz - C, out_ = C - ground; out_.y = 0.;
      float up = q.y, back = dot(q, away), across = dot(q, side);
      q = side * across + vec3(0., 1., 0.) * (up * c - back * s) + away * (back * c + up * s);
      vec3 flat_ = ground + side * dot(C - ground, side) + away * (C.y * .92 + .12) + vec3(0., .015, 0.);
      vec3 swing = (normalize(out_ + 1e-4) * .16 - away * .10 + vec3(0., .10, 0.)) * arc;
      w.xyz = mix(flat_, C, e) + swing + q;
      up = vN.y; back = dot(vN, away); across = dot(vN, side);
      vN = side * across + vec3(0., 1., 0.) * (up * c - back * s) + away * (back * c + up * s);
      vHere = k;
    }
  }
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const fragment = /* glsl */`
uniform sampler2D envA, envB, badge; uniform float envPeakA, envPeakB, blend;
uniform vec3 sh[9]; uniform vec3 colour, lamp, eyes, sheen, spark; uniform float lampLevel, glow, lift, neutral, gloss, seams, building, riseTo, awake;
uniform vec2 gaze; uniform float open, arc, wide, smile, laugh, oh, curious, think;
varying vec3 vP, vL; varying vec2 vUv; varying float vHere, vPlate; centroid varying vec3 vN; centroid varying vec2 vShade;

vec3 room(vec3 r, float lod) {
  vec2 e = vec2(atan(r.z, r.x) / 6.28318 + .5, .5 - asin(clamp(r.y, -1., 1.)) / 3.14159);
  vec3 c = vec3(0.);
  if (blend < 1.) c += (1. - blend) * envPeakA * textureLod(envA, e, lod).rgb;
  if (blend > 0.) c += blend * envPeakB * textureLod(envB, e, lod).rgb;
  return c;
}
vec3 daylight(vec3 n) {
  return max(vec3(0.), sh[0] + sh[1] * n.y + sh[2] * n.z + sh[3] * n.x + sh[4] * n.x * n.y + sh[5] * n.y * n.z
    + sh[6] * (3. * n.z * n.z - 1.) + sh[7] * n.x * n.z + sh[8] * (n.x * n.x - n.y * n.y));
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// ── The face ──
float line(vec2 p, vec2 a, vec2 b) { vec2 q = p - a, d = b - a; return length(q - d * clamp(dot(q, d) / dot(d, d), 0., 1.)); }
float bow(vec2 p, float w, float h) { // an arc from -w to w that rises by h in the middle
  float d = 1.; vec2 a = vec2(-w, 0.);
  for (int i = 1; i <= 10; i++) { float t = float(i) / 5. - 1.; vec2 b = vec2(w * t, h * (1. - t * t)); d = min(d, line(p, a, b)); a = b; }
  return d;
}
float eye(vec2 p, float side) {
  float tall = 1. + .22 * wide + .28 * curious * side - .2 * curious * (1. - side), shut = max(open, .06);
  float bar = line(p, vec2(0., -.017 * tall * shut), vec2(0., .017 * tall * shut)) - .0118 * (1. + .2 * wide) * mix(.42, 1., shut);
  float happy = bow(p + vec2(0., .006), .0165, .0165) - .0062;
  return mix(bar, happy, arc);
}
float mouth(vec2 p) {
  float amount = clamp(smile, 0., 1.4), w = mix(.012, .031, min(amount, 1.)) + .004 * max(0., amount - 1.);
  float curve = bow(p, w, -.0145 * amount) - .0052 * clamp(amount * 6. + think * 4., 0., 1.);
  float grin = max(p.y, max(abs(p.x) - .031, -p.y - .027 * (1. - p.x * p.x / .00096))) - .004;
  float round_ = (length(p / vec2(.0105, .0135)) - 1.) * .0105;
  float d = mix(curve, grin, laugh);
  if (amount * 6. + think * 4. + laugh < .02) d = 1.;
  return oh > .01 ? mix(max(d, .0), round_, smoothstep(0., 1., oh)) : d;
}

void main() {
  if (building > 0. && (vHere <= .001 || (vPlate < .001 && vP.y > riseTo))) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), R = reflect(-V, N);
  float facing = clamp(dot(N, V), 0., 1.), fresnel = .04 + .96 * pow(1. - facing, 5.), shade = vShade.r;
  #if KIND == 3
    shade = mix(shade, 1., .75 * building); // no plates over it yet
  #endif
  float hidden = clamp(pow(facing + shade, exp2(-6.)) - 1. + shade, 0., 1.); // reflections fade where the shape closes in
  vec3 c;
  #if KIND == 0
    vec3 bounce = shade / (1. - colour * (1. - shade) * .8); // light between two white surfaces is not lost
    vec3 l = daylight(N);
    c = colour * mix(l, vec3(dot(l, vec3(.21, .72, .07))), neutral) * bounce * lift;
    #ifdef BADGE
      if (vShade.g > .5 && vN.y < .9) {
        vec2 b = (vUv - vec2(0., 1.318)) / vec2(.106, .0848) + .5;
        if (b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1. && vL.z > 0.) {
          vec4 k = texture2D(badge, b);
          c = mix(c, lamp * lampLevel * awake, k.r) + lamp * k.g * (1. - k.r) * glow * .4 * awake;
        }
      }
    #endif
    c += hidden * gloss * sheen * (fresnel * (.7 * room(R, 2.7) + .4 * room(R, 4.5)) + .012 * room(R, 3.));
  #elif KIND == 1
    c = (colour * (room(R, 3.) + .25 * daylight(N)) + fresnel * .3 * room(R, 2.)) * mix(shade, 1., .25) + spark * seams * step(.001, vPlate);
  #elif KIND == 3
    // A fine twill. Far away it fades into an even cloth
    vec3 q = vL * 900.; float w = fwidth(q.x) + fwidth(q.y) + fwidth(q.z), fine = 1. - smoothstep(.8, 2.6, w);
    float twill = sin(q.x + q.y + q.z) * sin(q.y - q.x * .5 - q.z * .5);
    vec3 l = daylight(N);
    c = colour * l * shade * (1. + .55 * twill * fine) + sheen * hidden * (pow(1. - facing, 3.) * .10 + .012 * (1. + twill * fine)) * room(N, 5.);
    if (building > 0.) c += spark * exp(-(riseTo - vP.y) * 26.) * 1.6;
  #else
    // Dark glass: the room stays faint so the eyes and the smile read, only the windows glint
    vec3 m = room(R, 3.6);
    c = colour + fresnel * .22 * m + .014 * clamp(m - 1.6, 0., 4.);
    vec2 p = vUv - gaze * (1. - 6. * dot(vUv, vUv));
    float d = min(eye(p - vec2(-.039, .013), 0.), eye(p - vec2(.039, .013), 1.));
    d = min(d, mouth(p - vec2(.010 * think, -.035)));
    float w = fwidth(vUv.y) * .8;
    c = mix(c, eyes, (1. - smoothstep(-w, w, d)) * awake) + eyes * vec3(.45, .75, 1.) * glow * .16 * exp(-max(d, 0.) * 95.) * awake;
  #endif
  #if KIND < 3
    if (vHere < 1.) c = mix(c + spark * .5, c, smoothstep(.55, 1., vHere)); // still warm from the line of light
  #endif
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 255.;
}`

/** The logo for the chest. Red: the letters. Green: their halo. */
function badge(anisotropy) {
  const c = document.createElement('canvas')
  c.width = 640; c.height = 512
  const x = c.getContext('2d')
  x.fillStyle = '#000'
  x.fillRect(0, 0, 640, 512)
  x.translate(320 - 110.5 * 2.2, 256 - 70 * 2.2)
  x.scale(2.2, 2.2)
  x.lineWidth = 15
  const letters = () => {
    for (const d of ['M9.5 9V44A27.5 27.5 0 0 0 64.5 44V9', 'M64.5 40V96A27.5 27.5 0 0 1 12 108', 'M211.5 44A27.5 27.5 0 1 1 156.5 44A27.5 27.5 0 1 1 211.5 44', 'M211.5 9V96A27.5 27.5 0 0 1 159 108']) x.stroke(new Path2D(d))
    const face = new Path2D()
    face.arc(110.5, 44, 35, 0, 7)
    face.roundRect?.(102.5, 28, 8, 25, 4)
    face.roundRect?.(122, 28, 8, 25, 4)
    x.fill(face, 'evenodd')
  }
  x.strokeStyle = x.fillStyle = '#f00'
  x.shadowColor = '#0f0'
  x.shadowBlur = 46
  letters()
  x.shadowColor = 'transparent'
  letters()
  const t = new CanvasTexture(c)
  t.anisotropy = anisotropy
  return t
}

/** What a matt surface receives from every direction, as nine colours (spherical harmonics). */
function gather(image, peak) {
  const w = 64, h = 32, c = document.createElement('canvas')
  c.width = w; c.height = h
  const x = c.getContext('2d', { willReadFrequently: true })
  x.drawImage(image, 0, 0, w, h)
  const px = x.getImageData(0, 0, w, h).data, sh = Array.from({ length: 9 }, () => new Vector3())
  const linear = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4 }
  for (let j = 0; j < h; j++) {
    const up = Math.PI * (0.5 - (j + 0.5) / h), solid = Math.cos(up) * (Math.PI / h) * (2 * Math.PI / w), ny = Math.sin(up)
    for (let i = 0; i < w; i++) {
      const a = ((i + 0.5) / w - 0.5) * 2 * Math.PI, nx = Math.cos(up) * Math.cos(a), nz = Math.cos(up) * Math.sin(a), k = (j * w + i) * 4
      const light = new Vector3(linear(px[k]), linear(px[k + 1]), linear(px[k + 2])).multiplyScalar(peak * solid)
      // basis × cosine lobe ÷ π, folded into one factor per term
      const f = [0.079577, 0.159155 * ny, 0.159155 * nz, 0.159155 * nx, 0.298416 * nx * ny, 0.298416 * ny * nz, 0.024868 * (3 * nz * nz - 1), 0.298416 * nx * nz, 0.074604 * (nx * nx - ny * ny)]
      f.forEach((v, n) => sh[n].addScaledVector(light, v))
    }
  }
  return sh
}

// The suit under each light. `lift` and `neutral` keep it clear against the walls, `seams` is how much its trims glow
const LOOKS = {
  day: { ceramic: [0.84, 0.83, 0.805], trim: [0.72, 0.48, 0.2], cloth: [0.085, 0.087, 0.094], sheen: [1, 1, 1], spark: [1.5, 1.15, 0.6], eyes: [0.74, 0.88, 1], lamp: [0.58, 0.25, 0.013], lampLevel: 1.1, glow: 0.25, lift: 1.12, neutral: 0, gloss: 1, seams: 0 },
  evening: { ceramic: [0.88, 0.8, 0.72], trim: [0.86, 0.4, 0.2], cloth: [0.09, 0.072, 0.066], sheen: [1.25, 0.82, 0.62], spark: [1.8, 1.2, 0.55], eyes: [1.03, 1.17, 1.3], lamp: [0.8, 0.19, 0.01], lampLevel: 1.35, glow: 0.35, lift: 1.7, neutral: 0.5, gloss: 1.7, seams: 0 },
  night: { ceramic: [0.085, 0.09, 0.1], trim: [0.2, 0.21, 0.23], cloth: [0.04, 0.043, 0.05], sheen: [0.9, 1, 1.12], spark: [0.17, 0.42, 0.8], eyes: [0.43, 0.53, 0.62], lamp: [1, 0.46, 0.06], lampLevel: 0.62, glow: 0.42, lift: 1.25, neutral: 0, gloss: 1.6, seams: 0.5 },
}

export function createSuit(shared, anisotropy) {
  const sh = Array.from({ length: 9 }, () => new Vector3())
  // What changes with the light
  const look = {}
  for (const k in LOOKS.day) look[k] = { value: Array.isArray(LOOKS.day[k]) ? new Vector3() : 0 }
  const { ceramic, trim, cloth, ...common } = look
  // How the suit comes together (arrival.js)
  const build = {
    building: { value: 0 }, riseTo: { value: 9 }, awake: { value: 1 }, ground: { value: new Vector3() }, away: { value: new Vector3(0, 0, -1) },
    arrive: { value: new Float32Array(PANELS).fill(1) }, centre: { value: Array.from({ length: PANELS }, () => new Vector3()) },
  }
  Object.assign(common, build, {
    envA: shared.envA, envB: shared.envB, envPeakA: shared.envPeakA, envPeakB: shared.envPeakB, blend: shared.blend, sh: { value: sh }, badge: { value: badge(anisotropy) },
  })
  // What the face shows. figure.js moves these numbers.
  const face = { gaze: { value: new Vector2() } }
  for (const k of ['open', 'arc', 'wide', 'smile', 'laugh', 'oh', 'curious', 'think']) face[k] = { value: k === 'open' ? 1 : 0 }
  const make = (kind, colour, defines = {}) => new ShaderMaterial({
    defines: { KIND: kind, ...defines }, vertexShader: vertex, fragmentShader: fragment, uniforms: { ...common, ...face, colour },
  })
  const materials = {
    porc: make(CERAMIC, ceramic),
    chest: make(CERAMIC, ceramic, { BADGE: '' }),
    brass: make(TRIM, trim),
    weave: make(WEAVE, cloth),
    core: make(WEAVE, cloth),
    glass: make(FACE, { value: new Vector3(0.002, 0.0022, 0.003) }),
  }
  const lights = {}, a3 = new Vector3(), b3 = new Vector3()
  return {
    materials, face, build,
    addLight(theme, map, peak) { lights[theme] = gather(map.image, peak) },
    /** `t` of the way from light `a` to light `b`. */
    setLight(a, b, t) {
      if (!lights[a] || !lights[b]) return
      sh.forEach((v, i) => v.lerpVectors(lights[a][i], lights[b][i], t))
      const p = LOOKS[a], q = LOOKS[b]
      for (const k in look) {
        if (Array.isArray(p[k])) look[k].value.lerpVectors(a3.fromArray(p[k]), b3.fromArray(q[k]), t)
        else look[k].value = p[k] + (q[k] - p[k]) * t
      }
    },
  }
}
