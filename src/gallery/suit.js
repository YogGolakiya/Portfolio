import { CanvasTexture, DoubleSide, FrontSide, Matrix4, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'
import { BONES } from './clothes'

// YOG-1: ceramic plates and thin metal trims on a woven body, the visor with the face, and over it the black suit it wears
// (clothes.js): wool, satin, linen and leather, thin gold glasses, an earbud and a pin. It walks through
// the hall, so no light is baked into it: the shape of its own shadows is (vertex colour), and the light around it comes
// from the hall's picture for each time of day. The same shaders put it together when it arrives (arrival.js).
const CERAMIC = 0, TRIM = 1, FACE = 2, WEAVE = 3, STEEL = 4, CLOTH = 5, LEATHER = 6, LAMP = 7
export const PANELS = 56, STILL = PANELS - 1 // the last number is for things that do not fly

const vertex = /* glsl */`
attribute vec4 color;
#ifdef HAND
  attribute vec3 relaxed, relaxedNormal; uniform float ease;
#endif
#ifdef WORN
  attribute vec4 skinIndex, skinWeight; uniform mat4 bones[${BONES}];
#endif
uniform float building; uniform vec4 shift[${PANELS}]; uniform vec3 centre[${PANELS}]; uniform float spin[${PANELS}];
// Centroid: in needle-thin triangles, normals and shade would otherwise be guessed from outside the triangle, as dark specks
varying vec3 vP, vL; varying vec2 vUv; varying float vHeat, vPlate; centroid varying vec3 vN; centroid varying vec2 vShade;
void main() {
  vUv = uv; vPlate = color.b; vShade = color.rg; vL = position;
  #ifdef WORN
    mat4 m = bones[int(skinIndex.x)] * skinWeight.x + bones[int(skinIndex.y)] * skinWeight.y + bones[int(skinIndex.z)] * skinWeight.z + bones[int(skinIndex.w)] * skinWeight.w;
  #else
    mat4 m = modelMatrix;
  #endif
  #ifdef HAND
    vec3 at = mix(position, relaxed, ease), nor = mix(normal, relaxedNormal, ease);
  #else
    vec3 at = position, nor = normal;
  #endif
  vec4 w = m * vec4(at, 1.);
  vN = normalize(mat3(m) * nor);
  vHeat = 0.;
  int id = int(color.b * 255. + .5);
  if (building > 0. && id > 0) {
    // The part turns around its middle and is carried away from its place
    vec3 q = w.xyz - centre[id]; float s = sin(spin[id]), c = cos(spin[id]);
    w.xyz = centre[id] + vec3(q.x * c + q.z * s, q.y, q.z * c - q.x * s) + shift[id].xyz;
    vN = vec3(vN.x * c + vN.z * s, vN.y, vN.z * c - vN.x * s);
    vHeat = shift[id].w;
  }
  vP = w.xyz;
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const fragment = /* glsl */`
uniform sampler2D envA, envB, badge; uniform float envPeakA, envPeakB, blend;
uniform float dressed, pin, bulb; uniform vec3 sh[9]; uniform vec3 colour, lamp, eyes, sheen, spark; uniform float lampLevel, glow, lift, neutral, gloss, seams, building, grown, awake, mirrored;
uniform vec2 gaze; uniform float open, arc, wide, smile, laugh, oh, curious, think;
varying vec3 vP, vL; varying vec2 vUv; varying float vHeat, vPlate; centroid varying vec3 vN; centroid varying vec2 vShade;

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
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); vec2 e = vec2(0., 1.);
  #define H(o) fract(sin(dot(i + o, vec3(12.9898, 78.233, 37.719))) * 43758.5453)
  return mix(mix(mix(H(e.xxx), H(e.yxx), f.x), mix(H(e.xyx), H(e.yyx), f.x), f.y), mix(mix(H(e.xxy), H(e.yxy), f.x), mix(H(e.xyy), H(e.yyy), f.x), f.y), f.z);
}
vec3 grey(vec3 c) { return mix(c, vec3(dot(c, vec3(.21, .72, .07))), .85); } // black stays black, also in a red light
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
  if (mirrored > 0. && vP.y < 0.) discard; // the shaft in the floor has no reflection
  float ahead = (grown - vP.y) * GROWS;
  #ifdef WORN
    if (vP.y > dressed) discard;
  #elif defined(COVERED)
    if (vP.y < dressed - .012) discard;
  #endif
  if (building > 0. && vPlate < .001 && ahead < 0.) discard;
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), R = reflect(-V, N);
  #if KIND == 0
    // Satin: a grain too fine to see breaks up the light, and only up close
    vec3 g3 = vL * 1500.; float near = 1. - smoothstep(.6, 2.2, length(fwidth(g3)));
    N = normalize(N + (vec3(noise(g3), noise(g3 + 31.), noise(g3 + 67.)) - .5) * .05 * near); R = reflect(-V, N);
  #elif KIND == 4
    // Brushed: hair-fine lines around the body smear the reflections up and down
    vec3 g3 = vL * vec3(60., 1700., 60.); float near = 1. - smoothstep(.7, 2.8, fwidth(g3.y));
    float brush = (noise(g3) - .5) * near;
    R = normalize(R + vec3(0., .34 * brush, 0.));
  #endif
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
        vec2 b = (vUv - vec2(0., 1.345)) / vec2(.110, .088) + .5;
        if (b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1. && vL.z > 0.) {
          vec4 k = texture2D(badge, b);
          c = mix(c, lamp * lampLevel * awake, k.r) + lamp * k.g * (1. - k.r) * glow * .4 * awake;
        }
      }
    #endif
    c += hidden * gloss * sheen * (fresnel * (.34 * room(R, 3.1) + .5 * room(R, 5.)) + .010 * room(R, 3.1) + .034 * room(R, 5.2));
  #elif KIND == 1
    c = (colour * (room(R, 3.) + .25 * daylight(N)) + fresnel * .3 * room(R, 2.)) * mix(shade, 1., .25);
    #ifndef QUIET
      c += spark * seams * step(.001, vPlate);
    #endif
  #elif KIND == 4
    vec3 l = daylight(N);
    c = colour * (.62 * room(R, 4.3) + .3 * room(R, 5.6) + .30 * l) * (1. + .22 * brush) * mix(shade, 1., .12) * mix(1., lift, .5) + sheen * fresnel * .35 * room(R, 3.8) * hidden;
  #elif KIND == 3
    // A fine twill. Far away it fades into an even cloth
    vec3 q = vL * 900.; float w = fwidth(q.x) + fwidth(q.y) + fwidth(q.z), fine = 1. - smoothstep(.8, 2.6, w);
    float twill = sin(q.x + q.y + q.z) * sin(q.y - q.x * .5 - q.z * .5);
    vec3 l = daylight(N);
    c = colour * l * shade * (1. + .55 * twill * fine) + sheen * hidden * (pow(1. - facing, 3.) * .10 + .012 * (1. + twill * fine)) * room(N, 5.);
    #ifndef COVERED
      c = grey(c); // the neck
    #endif
    if (building > 0. && vPlate < .001) c = gl_FrontFacing ? c + spark * exp(-ahead * 26.) * 1.3 : spark * (.35 + exp(-ahead * 12.));
  #elif KIND == 5
    // Wool, satin or linen. The weave shows up close, and light grazes the surface
    vec3 q = vL * 1150.; float w = fwidth(q.x) + fwidth(q.y) + fwidth(q.z), fine = 1. - smoothstep(.8, 2.6, w);
    float twill = sin(q.x + q.y + q.z) * sin(q.y - q.x * .5 - q.z * .5);
    if (!gl_FrontFacing) { N = -N; facing = .5; shade *= .5; }
    c = colour * grey(daylight(N)) * shade / (1. - colour * (1. - shade) * .8) * lift * (1. + THREAD * twill * fine);
    c += grey(sheen * hidden * (NAP * (pow(1. - facing, 3.) * .5 + .03) * room(N, 5.) + SHINE * fresnel * room(R, 4.2)));
  #elif KIND == 6
    // Polished leather
    c = grey(colour * daylight(N) * shade + hidden * sheen * (fresnel * .8 * room(R, 3.) + .012 * room(R, 4.)));
  #elif KIND == 7
    c = colour * .03 + eyes * bulb;
  #else
    // Dark glass: the room stays faint so the eyes and the smile read, only the windows glint
    vec3 m = room(R, 3.6);
    c = colour + fresnel * .22 * m + .014 * clamp(m - 1.6, 0., 4.);
    vec2 face = vUv / .87, p = face - gaze * (1. - 6. * dot(face, face));
    float d = min(eye(p - vec2(-.039, .013), 0.), eye(p - vec2(.039, .013), 1.));
    d = min(d, mouth(p - vec2(.010 * think, -.035)));
    float w = fwidth(face.y) * .8;
    c = mix(c, eyes, (1. - smoothstep(-w, w, d)) * awake) + eyes * vec3(.45, .75, 1.) * glow * .16 * exp(-max(d, 0.) * 95.) * awake;
  #endif
  #ifdef PIN
    c = c * mix(shade, 1., .5) + lamp * lampLevel * pin;
  #endif
  #ifdef WORN
    c += spark * exp((vP.y - dressed) * 34.) * 1.5; // the cloth forms at a line of light
  #endif
  c += spark * vHeat * (KIND == 1 ? 1.6 : KIND == 2 ? 0. : .5);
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
  day: { ceramic: [0.84, 0.83, 0.805], trim: [0.72, 0.48, 0.2], metal: [0.36, 0.345, 0.325], cloth: [0.085, 0.087, 0.094], shell: [0.84, 0.83, 0.805], gold: [0.86, 0.58, 0.24], wool: [0.040, 0.039, 0.040], silk: [0.021, 0.0205, 0.0215], linen: [0.86, 0.86, 0.85], leather: [0.006, 0.006, 0.0065], pin: 0.25, sheen: [1, 1, 1], spark: [1.5, 1.15, 0.6], eyes: [0.74, 0.88, 1], lamp: [0.58, 0.25, 0.013], lampLevel: 1.1, glow: 0.25, lift: 1.12, neutral: 0, gloss: 1, seams: 0 },
  evening: { ceramic: [0.88, 0.8, 0.72], trim: [0.86, 0.4, 0.2], metal: [0.42, 0.29, 0.22], cloth: [0.09, 0.072, 0.066], shell: [0.88, 0.8, 0.72], gold: [0.9, 0.6, 0.34], wool: [0.030, 0.028, 0.0295], silk: [0.018, 0.0165, 0.0172], linen: [0.88, 0.82, 0.76], leather: [0.006, 0.0055, 0.0055], pin: 0.45, sheen: [1.25, 0.82, 0.62], spark: [1.8, 1.2, 0.55], eyes: [1.03, 1.17, 1.3], lamp: [0.8, 0.19, 0.01], lampLevel: 1.35, glow: 0.35, lift: 1.7, neutral: 0.5, gloss: 1.7, seams: 0 },
  night: { ceramic: [0.085, 0.09, 0.1], trim: [0.42, 0.29, 0.13], metal: [0.21, 0.215, 0.23], cloth: [0.04, 0.043, 0.05], shell: [0.5, 0.52, 0.56], gold: [0.8, 0.54, 0.24], wool: [0.054, 0.055, 0.059], silk: [0.022, 0.023, 0.026], linen: [0.5, 0.52, 0.56], leather: [0.006, 0.0065, 0.008], pin: 0.9, sheen: [0.9, 1, 1.12], spark: [0.8, 0.46, 0.13], eyes: [0.43, 0.53, 0.62], lamp: [1, 0.46, 0.06], lampLevel: 0.62, glow: 0.42, lift: 1.25, neutral: 0, gloss: 1.6, seams: 0.5 },
}

export function createSuit(shared, anisotropy) {
  const sh = Array.from({ length: 9 }, () => new Vector3())
  // What changes with the light
  const look = {}
  for (const k in LOOKS.day) look[k] = { value: Array.isArray(LOOKS.day[k]) ? new Vector3() : 0 }
  const { ceramic, trim, metal, cloth, shell, gold, wool, silk, linen, leather, ...common } = look
  const bones = Array.from({ length: BONES }, () => new Matrix4())
  // How the suit comes together (arrival.js)
  const build = {
    building: { value: 0 }, awake: { value: 1 }, mirrored: { value: 0 }, spin: { value: new Float32Array(PANELS) },
    shift: { value: Array.from({ length: PANELS }, () => new Vector4(0, 0, 0, 0)) }, centre: { value: Array.from({ length: PANELS }, () => new Vector3()) },
  }
  const riseTo = { value: 9 }, armsTo = { value: 0 }
  const dressed = { value: 99 }, bulb = { value: 0.1 } // how far up the black suit has formed, and the light of the earbud
  Object.assign(common, build, {
    dressed, bulb,
    envA: shared.envA, envB: shared.envB, envPeakA: shared.envPeakA, envPeakB: shared.envPeakB, blend: shared.blend, sh: { value: sh }, badge: { value: badge(anisotropy) },
  })
  // What the face shows. figure.js moves these numbers.
  const face = { gaze: { value: new Vector2() } }
  for (const k of ['open', 'arc', 'wide', 'smile', 'laugh', 'oh', 'curious', 'think']) face[k] = { value: k === 'open' ? 1 : 0 }
  // The arms have their own pair of materials: they grow down from the shoulders, the rest of the body grows up
  const make = (kind, colour, { arm = false, badge = false, covered = true, quiet = false } = {}) => new ShaderMaterial({
    defines: { KIND: kind, GROWS: arm ? '-1.' : '1.', ...(badge && { BADGE: '' }), ...(covered && { COVERED: '' }), ...(quiet && { QUIET: '' }) }, vertexShader: vertex, fragmentShader: fragment,
    uniforms: { ...common, ...face, colour, grown: arm ? armsTo : riseTo }, side: kind === WEAVE ? DoubleSide : FrontSide,
  })
  const worn = (kind, colour, { thread = 0, nap = 0, shine = 0, pin = false } = {}) => new ShaderMaterial({
    defines: { KIND: kind, GROWS: '1.', WORN: '', QUIET: '', THREAD: thread.toFixed(2), NAP: nap.toFixed(2), SHINE: shine.toFixed(2), ...(pin && { PIN: '' }) },
    vertexShader: vertex, fragmentShader: fragment, uniforms: { ...common, ...face, colour, grown: riseTo, bones: { value: bones } }, side: DoubleSide,
  })
  const open = { covered: false }
  // `ease`: 0 an open hand, 1 soft fingers at rest
  const hand = ease => { const m = make(CERAMIC, shell, open); m.defines.HAND = ''; m.uniforms.ease = { value: ease }; return m }
  // What it wears, by the names in suit.glb
  const clothes = {
    cloth: worn(CLOTH, wool, { thread: 0.35, nap: 0.2, shine: 0.04 }), satin: worn(CLOTH, silk, { thread: 0.12, nap: 0.12, shine: 0.4 }), linen: worn(CLOTH, linen, { thread: 0.05 }),
    leather: worn(LEATHER, leather), gold: worn(TRIM, gold), pin: worn(TRIM, gold, { pin: true }), bud: worn(CERAMIC, shell), lamp: worn(LAMP, shell),
  }
  const materials = {
    // The head and the hands stay in sight: white ceramic with gold, in every light
    shell: make(CERAMIC, shell, open), gold: make(TRIM, gold, { ...open, quiet: true }), joint: make(STEEL, metal, open), neck: make(WEAVE, cloth, open),
    hand4: hand(0), hand7: hand(1),
    porc: make(CERAMIC, ceramic),
    chest: make(CERAMIC, ceramic, { badge: true }),
    brass: make(TRIM, trim),
    steel: make(STEEL, metal),
    weave: make(WEAVE, cloth),
    core: make(WEAVE, cloth),
    armWeave: make(WEAVE, cloth, { arm: true }),
    armBrass: make(TRIM, trim, { arm: true }),
    glass: make(FACE, { value: new Vector3(0.002, 0.0022, 0.003) }, open),
  }
  const lights = {}, a3 = new Vector3(), b3 = new Vector3()
  // The platform and the rings of its entrance (arrival.js)
  const stage = { porc: make(CERAMIC, ceramic, open), steel: make(STEEL, metal, open), brass: make(TRIM, trim, open) }
  return {
    materials, stage, clothes, bones, bulb, face, build: { ...build, riseTo, armsTo, dressed },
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
