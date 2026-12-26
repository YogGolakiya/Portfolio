import { CanvasTexture, Color, ShaderMaterial, Vector2, Vector3 } from 'three'

// The materials of the assistant. It walks through the hall, so no light is baked into it: the shape of its own
// shadows is (vertex colour), and the light around it comes from the hall's picture for each time of day.
const PORCELAIN = 0, METAL = 1, FACE = 2

const vertex = /* glsl */`
attribute vec4 color;
// Centroid: in needle-thin triangles, normals and shade would otherwise be guessed from outside the triangle, as dark specks
varying vec3 vP, vL; varying vec2 vUv; centroid varying vec3 vN; centroid varying vec2 vShade;
void main() {
  vUv = uv; vShade = color.rg; vL = normal;
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`

const fragment = /* glsl */`
uniform sampler2D envA, envB, badge; uniform float envPeakA, envPeakB, blend;
uniform vec3 sh[9]; uniform vec3 colour, lamp, eyes; uniform float lampLevel, glow, lift, neutral;
uniform vec2 gaze; uniform float open, arc, wide, smile, laugh, oh, curious, think;
varying vec3 vP, vL; varying vec2 vUv; centroid varying vec3 vN; centroid varying vec2 vShade;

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

// ── Panel lines, drawn from distances so they stay thin and crisp at any size ──
float cut(float d) { float w = max(fwidth(d), 1e-5), h = .0009; return (1. - smoothstep(h, h + w * 1.4, abs(d))) * min(1., h * 2.6 / w); }
float seam(float d) { float slope = length(vec2(dFdx(d), dFdy(d))) / max(length(vec2(dFdx(vUv.y), dFdy(vUv.y))) , 1e-6); return cut(d / max(slope, .6)); }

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
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP), R = reflect(-V, N);
  float facing = clamp(dot(N, V), 0., 1.), fresnel = .04 + .96 * pow(1. - facing, 5.), shade = vShade.r;
  float hidden = clamp(pow(facing + shade, exp2(-6.)) - 1. + shade, 0., 1.); // reflections fade where the shape closes in
  vec3 c;
  #if KIND == 0
    vec3 bounce = shade / (1. - colour * (1. - shade) * .8); // light between two white surfaces is not lost
    vec3 l = daylight(N);
    c = colour * mix(l, vec3(dot(l, vec3(.21, .72, .07))), neutral) * bounce * lift;
    #ifdef PANELS
      if (vShade.g > .25 && vL.z > 0.) {
        float x = abs(vUv.x), y = vUv.y, chest = step(.75, vShade.g), front = smoothstep(.0, .25, vL.z);
        float plate = 1.166 + 1.5 * x * x, side = .046 + .33 * (y - .97);
        float s = chest * max(seam(y - plate), y < plate ? seam(x - side) : 0.);
        float hem = .775 - .9 * x * x;
        s = max(s, (1. - chest) * max(seam(y - hem), y < hem ? seam(x - .052 - .115 * (hem - y)) : 0.));
        c *= 1. - .62 * s * front;
        vec2 b = (vUv - vec2(0., 1.262)) / vec2(.112, .0896) + .5;
        if (chest > .5 && b.x > 0. && b.x < 1. && b.y > 0. && b.y < 1.) {
          vec4 k = texture2D(badge, b);
          c = mix(c, lamp * lampLevel, k.r) + lamp * k.g * (1. - k.r) * glow * .4;
        }
      }
    #endif
    c += hidden * (fresnel * (.7 * room(R, 2.7) + .4 * room(R, 4.5)) + .012 * room(R, 3.));
  #elif KIND == 1
    c = (colour * (room(R, 3.) + .25 * daylight(N)) + fresnel * .3 * room(R, 2.)) * mix(shade, 1., .25);
  #else
    // Dark glass: the room stays faint so the eyes and the smile read, only the windows glint
    vec3 m = room(R, 3.6);
    c = colour + fresnel * .22 * m + .014 * clamp(m - 1.6, 0., 4.);
    vec2 p = vUv - gaze * (1. - 6. * dot(vUv, vUv));
    float d = min(eye(p - vec2(-.039, .013), 0.), eye(p - vec2(.039, .013), 1.));
    d = min(d, mouth(p - vec2(.010 * think, -.035)));
    float w = fwidth(vUv.y) * .8;
    c = mix(c, eyes, 1. - smoothstep(-w, w, d)) + eyes * vec3(.45, .75, 1.) * glow * .16 * exp(-max(d, 0.) * 95.);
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

// The lamps in its face and chest under each light. `lift` and `neutral` keep the body bright and white against the walls
const LAMPS = {
  day: { eyes: new Color('#dff1ff'), lamp: new Color('#c98a1e'), lampLevel: 1.1, glow: 0.25, lift: 1.12, neutral: 0 },
  evening: { eyes: new Color('#e6f3ff').multiplyScalar(1.3), lamp: new Color('#e8781a'), lampLevel: 1.35, glow: 0.35, lift: 1.55, neutral: 0.5 },
  night: { eyes: new Color('#d8eeff').multiplyScalar(0.62), lamp: new Color('#ffb545'), lampLevel: 0.62, glow: 0.42, lift: 1.25, neutral: 0 },
}

export function createPorcelain(shared, anisotropy) {
  const sh = Array.from({ length: 9 }, () => new Vector3())
  const common = {
    envA: shared.envA, envB: shared.envB, envPeakA: shared.envPeakA, envPeakB: shared.envPeakB, blend: shared.blend, sh: { value: sh },
    lamp: { value: new Color() }, lampLevel: { value: 1 }, glow: { value: 0 }, lift: { value: 1 }, neutral: { value: 0 }, eyes: { value: new Color() }, badge: { value: badge(anisotropy) },
  }
  // What the face shows. figure.js moves these numbers.
  const face = { gaze: { value: new Vector2() } }
  for (const k of ['open', 'arc', 'wide', 'smile', 'laugh', 'oh', 'curious', 'think']) face[k] = { value: k === 'open' ? 1 : 0 }
  const make = (kind, colour, defines = {}) => new ShaderMaterial({
    defines: { KIND: kind, ...defines }, vertexShader: vertex, fragmentShader: fragment,
    uniforms: { ...common, ...face, colour: { value: new Vector3(...colour) } },
  })
  const materials = {
    porc: make(PORCELAIN, [0.84, 0.83, 0.805]),
    panels: make(PORCELAIN, [0.84, 0.83, 0.805], { PANELS: '' }),
    brass: make(METAL, [0.72, 0.48, 0.2]),
    core: make(METAL, [0.075, 0.077, 0.082]),
    glass: make(FACE, [0.002, 0.0022, 0.003]),
  }
  const lights = {}
  return {
    materials, face,
    addLight(theme, map, peak) { lights[theme] = gather(map.image, peak) },
    /** `t` of the way from light `a` to light `b`. */
    setLight(a, b, t) {
      if (!lights[a] || !lights[b]) return
      sh.forEach((v, i) => v.lerpVectors(lights[a][i], lights[b][i], t))
      const p = LAMPS[a], q = LAMPS[b]
      common.lamp.value.lerpColors(p.lamp, q.lamp, t)
      common.eyes.value.lerpColors(p.eyes, q.eyes, t)
      common.lampLevel.value = p.lampLevel + (q.lampLevel - p.lampLevel) * t
      common.lift.value = p.lift + (q.lift - p.lift) * t
      common.neutral.value = p.neutral + (q.neutral - p.neutral) * t
      common.glow.value = p.glow + (q.glow - p.glow) * t
    },
  }
}
