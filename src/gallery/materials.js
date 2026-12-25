import { BackSide, DataTexture, FrontSide, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector3 } from 'three'

const SURFACE = 0, PORCELAIN = 1, FLOOR = 2, METAL = 3, GLASS = 4

const vertex = /* glsl */`
varying vec2 vUv; varying vec3 vP, vN; varying vec4 vC;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vC = projectionMatrix * viewMatrix * w; gl_Position = vC;
}`

// The light is baked. This shader adds what a bake cannot hold at close range: plaster and
// concrete grain, reflections, and the change from day to evening.
const fragment = /* glsl */`
uniform sampler2D lightDay, lightEve, envDay, envEve, mirror, grain;
uniform float peakDay, peakEve, envPeakDay, envPeakEve, evening, grainAmount, grainScale;
uniform vec2 texel; uniform vec3 colourDay, colourEve; uniform vec2 gloss;
varying vec2 vUv; varying vec3 vP, vN; varying vec4 vC;

vec4 cubic(float v) { vec4 n = vec4(1., 2., 3., 4.) - v; vec4 s = n * n * n; float x = s.x, y = s.y - 4. * s.x, z = s.z - 4. * s.y + 6. * s.x; return vec4(x, y, z, 6. - x - y - z) / 6.; }
vec3 smoothSample(sampler2D map, vec2 uv) {
  vec2 p = uv / texel - .5, f = fract(p); p -= f;
  vec4 x = cubic(f.x), y = cubic(f.y);
  vec4 c = p.xxyy + vec2(-.5, 1.5).xyxy, s = vec4(x.xz + x.yw, y.xz + y.yw), o = (c + vec4(x.yw, y.yw) / s) * texel.xxyy;
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(texture2D(map, o.yw).rgb, texture2D(map, o.xw).rgb, sx), mix(texture2D(map, o.yz).rgb, texture2D(map, o.xz).rgb, sx), sy);
}
vec3 baked() {
  vec3 l = vec3(0.);
  if (evening < 1.) l += (1. - evening) * peakDay * smoothSample(lightDay, vUv);
  if (evening > 0.) l += evening * peakEve * smoothSample(lightEve, vUv);
  return l;
}
vec3 room(vec3 r, float lod) {
  vec2 e = vec2(atan(r.z, r.x) / 6.28318 + .5, .5 - asin(clamp(r.y, -1., 1.)) / 3.14159);
  vec3 c = vec3(0.);
  if (evening < 1.) c += (1. - evening) * envPeakDay * textureLod(envDay, e, lod).rgb;
  if (evening > 0.) c += evening * envPeakEve * textureLod(envEve, e, lod).rgb;
  return c;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  if (KIND == 4 && dot(N, V) < 0.) N = -N;
  vec3 R = reflect(-V, N);
  float fresnel = .04 + .96 * pow(1. - clamp(dot(N, V), 0., 1.), 5.);
  vec3 albedo = mix(colourDay, colourEve, evening), c;
  #if KIND < 3
    float g = .5;
    #if KIND != 1
      vec2 q = abs(N.y) > .6 ? vP.xz : vec2(dot(vP.xz, normalize(vec2(N.z, -N.x) + 1e-5)), vP.y);
      g = .55 * texture2D(grain, q * grainScale).r + .3 * texture2D(grain, q * grainScale * 4.3 + .37).r + .15 * texture2D(grain, q * grainScale * 17.).r;
    #endif
    c = albedo * (1. + grainAmount * (g - .5)) * baked();
    #if KIND == 1
      c += fresnel * (.62 * room(R, 2.) + .5 * room(R, 4.5));
    #elif KIND == 2
      vec2 s = vC.xy / vC.w * .5 + .5; s.y = 1. - s.y; s += (g - .5) * .012;
      float lod = 2.6 + g * 1.5, k = mix(gloss.x, gloss.y, evening);
      vec3 m = textureLod(mirror, s, lod).rgb * .2;
      for (int i = 0; i < 8; i++) { float a = float(i) * 2.399; m += .1 * textureLod(mirror, s + (.004 + .0014 * float(i)) * vec2(cos(a), sin(a) * 1.6), lod).rgb; }
      c += m * clamp(fresnel * k + .05 * k, 0., .8);
    #endif
  #elif KIND == 3
    c = albedo * (room(R, 3.2) + .25 * room(N, 6.)) + fresnel * .3 * room(R, 2.);
  #else
    // Dark glass: the room stays faint so the eyes and the smile read, only the windows glint
    vec3 m = room(R, 2.6);
    c = albedo + fresnel * .22 * m + .018 * clamp(m - 2.5, 0., 4.);
  #endif
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor.rgb += (hash(gl_FragCoord.xy) - .5) / 255.;
}`

/** One small seamless noise tile, shared by every plaster and concrete surface. */
function grainTexture(anisotropy, n = 512) {
  const data = new Float32Array(n * n)
  let seed = 7
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let cells = 4, amp = 0.5; cells <= 128; cells *= 2, amp *= 0.55) {
    const lattice = Float32Array.from({ length: cells * cells }, random)
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x / n) * cells, v = (y / n) * cells
      const i = Math.floor(u), j = Math.floor(v)
      let fx = u - i, fy = v - j
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy)
      const at = (a, b) => lattice[((b + cells) % cells) * cells + ((a + cells) % cells)]
      data[y * n + x] += amp * ((at(i, j) * (1 - fx) + at(i + 1, j) * fx) * (1 - fy) + (at(i, j + 1) * (1 - fx) + at(i + 1, j + 1) * fx) * fy)
    }
  }
  const bytes = Uint8Array.from(data, v => Math.max(0, Math.min(255, (v / 1.08) * 255)))
  const t = new DataTexture(bytes, n, n, RedFormat)
  t.wrapS = t.wrapT = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.anisotropy = anisotropy
  t.needsUpdate = true
  return t
}

export function createMaterials({ mirror, anisotropy }) {
  // Shared uniform objects: changing one value here updates every surface
  const shared = {
    evening: { value: 0 }, mirror: { value: mirror }, grain: { value: grainTexture(anisotropy) },
    envDay: { value: null }, envEve: { value: null }, envPeakDay: { value: 1 }, envPeakEve: { value: 1 },
  }
  const make = (kind, day, eve, { amount = 0, scale = 0.3, gloss = [1, 1] } = {}) => new ShaderMaterial({
    defines: { KIND: kind }, side: kind === GLASS ? BackSide : FrontSide, // the face plate is wound inwards
    vertexShader: vertex, fragmentShader: fragment,
    uniforms: {
      ...shared,
      lightDay: { value: null }, lightEve: { value: null }, peakDay: { value: 1 }, peakEve: { value: 1 }, texel: { value: new Vector2(1, 1) },
      colourDay: { value: new Vector3(...day) }, colourEve: { value: new Vector3(...eve) },
      grainAmount: { value: amount }, grainScale: { value: scale }, gloss: { value: new Vector2(...gloss) },
    },
  })
  const materials = {
    floor:  make(FLOOR, [0.52, 0.475, 0.405], [0.088, 0.092, 0.1], { amount: 0.42, scale: 0.16, gloss: [1, 0.34] }),
    walls:  make(SURFACE, [0.84, 0.79, 0.715], [0.104, 0.108, 0.117], { amount: 0.13, scale: 0.45 }),
    ceil:   make(SURFACE, [0.84, 0.82, 0.78], [0.13, 0.135, 0.145], { amount: 0.05, scale: 0.45 }),
    shell:  make(SURFACE, [0.84, 0.79, 0.715], [0.16, 0.165, 0.175], { amount: 0.13, scale: 0.45 }),
    porc:   make(PORCELAIN, [0.86, 0.85, 0.82], [0.86, 0.85, 0.82]),
    brass:  make(METAL, [0.69, 0.46, 0.19], [0.69, 0.46, 0.19]),
    skirts: make(METAL, [0.05, 0.05, 0.055], [0.05, 0.05, 0.055]),
    glass:  make(GLASS, [0.002, 0.0022, 0.003], [0.002, 0.0022, 0.003]),
  }
  Object.assign(materials.brass, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -40 }) // joints win over the sleeves they touch
  materials.glass.depthWrite = false // the eyes and the smile sit in the glass, not behind it
  return { materials, shared }
}
