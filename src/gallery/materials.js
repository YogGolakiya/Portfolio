import { DataTexture, LinearFilter, LinearMipmapLinearFilter, RedFormat, RepeatWrapping, ShaderMaterial, Vector2, Vector3, Vector4 } from 'three'

// The surfaces of the hall. The assistant has its own (suit.js).
const FLOOR_PLAN = [-22, -6.001, 76, 19.002] // x, z, width and depth of the floor, which its light covers exactly
const SURFACE = 0, FLOOR = 1, METAL = 2

const vertex = /* glsl */`
varying vec2 vUv; varying vec3 vP, vN; varying vec4 vC;
void main() {
  vUv = uv;
  vec4 w = modelMatrix * vec4(position, 1.);
  vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  vC = projectionMatrix * viewMatrix * w; gl_Position = vC;
}`

// The light is baked. This shader adds what a bake cannot hold at close range: plaster and
// concrete grain, reflections, and the fade from one light (A) to the next (B).
const fragment = /* glsl */`
uniform sampler2D lightA, lightB, envA, envB, mirror, grain;
uniform float peakA, peakB, envPeakA, envPeakB, blend, grainAmount, grainScale;
uniform vec4 hole, empty; uniform vec2 texel; uniform vec3 colourA, colourB; uniform float glossA, glossB;
varying vec2 vUv; varying vec3 vP, vN; varying vec4 vC;

vec4 cubic(float v) { vec4 n = vec4(1., 2., 3., 4.) - v; vec4 s = n * n * n; float x = s.x, y = s.y - 4. * s.x, z = s.z - 4. * s.y + 6. * s.x; return vec4(x, y, z, 6. - x - y - z) / 6.; }
vec3 smoothSample(sampler2D map, vec2 uv) {
  vec2 p = uv / texel - .5, f = fract(p); p -= f;
  vec4 x = cubic(f.x), y = cubic(f.y);
  vec4 c = p.xxyy + vec2(-.5, 1.5).xyxy, s = vec4(x.xz + x.yw, y.xz + y.yw), o = (c + vec4(x.yw, y.yw) / s) * texel.xxyy;
  float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);
  return mix(mix(texture2D(map, o.yw).rgb, texture2D(map, o.xw).rgb, sx), mix(texture2D(map, o.yz).rgb, texture2D(map, o.xz).rgb, sx), sy);
}
vec3 bakedAt(vec2 uv) {
  vec3 l = vec3(0.);
  if (blend < 1.) l += (1. - blend) * peakA * smoothSample(lightA, uv);
  if (blend > 0.) l += blend * peakB * smoothSample(lightB, uv);
  return l;
}
#if KIND == 1
const vec4 PLAN = vec4(${FLOOR_PLAN.map(v => v.toFixed(3))}); // x, z, width, depth of the floor
vec3 baked() {
  vec3 l = bakedAt(vUv);
  // The assistant's shadow is baked into the floor. While its place is empty, the light around it fills the gap
  vec2 p = PLAN.xy + vUv * PLAN.zw - empty.xy; float r = length(p) / empty.z;
  if (empty.w > 0. && r < 1.) {
    vec3 sum = vec3(0.); float total = 0.;
    for (int i = 0; i < 14; i++) { float a = float(i) * .4488; vec2 q = vec2(sin(a), cos(a)); float w = 1. / (.02 + dot(p / empty.z - q, p / empty.z - q)); sum += w * bakedAt((empty.xy + q * empty.z - PLAN.xy) / PLAN.zw); total += w; }
    l = mix(l, sum / total, empty.w * smoothstep(1., .72, r));
  }
  return l;
}
#else
vec3 baked() { return bakedAt(vUv); }
#endif
vec3 room(vec3 r, float lod) {
  vec2 e = vec2(atan(r.z, r.x) / 6.28318 + .5, .5 - asin(clamp(r.y, -1., 1.)) / 3.14159);
  vec3 c = vec3(0.);
  if (blend < 1.) c += (1. - blend) * envPeakA * textureLod(envA, e, lod).rgb;
  if (blend > 0.) c += blend * envPeakB * textureLod(envB, e, lod).rgb;
  return c;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

void main() {
  #if KIND == 1
    if (hole.w > 0. && distance(vP.xz, hole.xy) < hole.z) discard;
  #endif
  vec3 N = normalize(vN), V = normalize(cameraPosition - vP);
  vec3 R = reflect(-V, N);
  float fresnel = .04 + .96 * pow(1. - clamp(dot(N, V), 0., 1.), 5.);
  vec3 albedo = mix(colourA, colourB, blend), c;
  #if KIND < 2
    vec2 q = abs(N.y) > .6 ? vP.xz : vec2(dot(vP.xz, normalize(vec2(N.z, -N.x) + 1e-5)), vP.y);
    float g = .55 * texture2D(grain, q * grainScale).r + .3 * texture2D(grain, q * grainScale * 4.3 + .37).r + .15 * texture2D(grain, q * grainScale * 17.).r;
    c = albedo * (1. + grainAmount * (g - .5)) * baked();
    #if KIND == 1
      vec2 s = vC.xy / vC.w * .5 + .5; s.y = 1. - s.y; s += (g - .5) * .012;
      float lod = 2.6 + g * 1.5, k = mix(glossA, glossB, blend);
      vec3 m = textureLod(mirror, s, lod).rgb * .2;
      for (int i = 0; i < 8; i++) { float a = float(i) * 2.399; m += .1 * textureLod(mirror, s + (.004 + .0014 * float(i)) * vec2(cos(a), sin(a) * 1.6), lod).rgb; }
      c += m * clamp(fresnel * k + .05 * k, 0., .8);
    #endif
  #else
    c = albedo * (room(R, 3.2) + .25 * room(N, 6.)) + fresnel * .3 * room(R, 2.);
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

// What each surface looks like under each light. Evening is the daytime building in low sun;
// at night the same hall is painted graphite. A single value holds for every light.
const same = v => ({ day: v, evening: v, night: v })
const PAINT = {
  floor:  { colour: { day: [0.52, 0.475, 0.405], evening: [0.5, 0.45, 0.39], night: [0.088, 0.092, 0.1] }, gloss: { day: 1, evening: 1, night: 0.17 } },
  walls:  { colour: { day: [0.84, 0.79, 0.715], evening: [0.84, 0.79, 0.715], night: [0.104, 0.108, 0.117] } },
  ceil:   { colour: { day: [0.84, 0.82, 0.78], evening: [0.84, 0.82, 0.78], night: [0.13, 0.135, 0.145] } },
  shell:  { colour: { day: [0.84, 0.79, 0.715], evening: [0.84, 0.79, 0.715], night: [0.16, 0.165, 0.175] } },
  skirts: { colour: same([0.05, 0.05, 0.055]) },
}

export function createMaterials({ mirror, anisotropy }) {
  // Shared uniform objects: changing one value here updates every surface
  const shared = {
    blend: { value: 0 }, mirror: { value: mirror }, grain: { value: grainTexture(anisotropy) },
    envA: { value: null }, envB: { value: null }, envPeakA: { value: 1 }, envPeakB: { value: 1 },
  }
  const make = (kind, { amount = 0, scale = 0.3 } = {}) => new ShaderMaterial({
    defines: { KIND: kind },
    vertexShader: vertex, fragmentShader: fragment,
    uniforms: {
      ...shared,
      lightA: { value: null }, lightB: { value: null }, peakA: { value: 1 }, peakB: { value: 1 }, texel: { value: new Vector2(1, 1) },
      colourA: { value: new Vector3() }, colourB: { value: new Vector3() }, glossA: { value: 1 }, glossB: { value: 1 },
      grainAmount: { value: amount }, grainScale: { value: scale }, hole: { value: new Vector4() }, empty: { value: new Vector4() },
    },
  })
  const materials = {
    floor:  make(FLOOR, { amount: 0.42, scale: 0.16 }),
    walls:  make(SURFACE, { amount: 0.16, scale: 0.45 }),
    ceil:   make(SURFACE, { amount: 0.05, scale: 0.45 }),
    shell:  make(SURFACE, { amount: 0.13, scale: 0.45 }),
    skirts: make(METAL),
  }

  /** Put a loaded light into slot 'A' or 'B'. */
  const setSlot = (slot, theme, light) => {
    shared[`env${slot}`].value = light.maps.env
    shared[`envPeak${slot}`].value = light.peaks.env
    for (const [name, { uniforms }] of Object.entries(materials)) {
      uniforms[`colour${slot}`].value.set(...PAINT[name].colour[theme])
      uniforms[`gloss${slot}`].value = PAINT[name].gloss?.[theme] ?? 1
      const map = light.maps[name]
      if (!map) continue
      uniforms[`light${slot}`].value = map
      uniforms[`peak${slot}`].value = light.peaks[name]
      uniforms.texel.value.set(1 / map.image.width, 1 / map.image.height) // every light uses the same sizes
    }
  }
  // For the arrival of the assistant: an opening in the floor, and the same floor for the petals that close it
  const { uniforms, defines } = materials.floor
  const petal = new ShaderMaterial({ defines, vertexShader: vertex, fragmentShader: fragment, uniforms: { ...uniforms, hole: { value: new Vector4() } } })
  const [x0, z0, w, d] = FLOOR_PLAN
  const opening = { hole: uniforms.hole, empty: uniforms.empty, petal, lightAt: (x, z) => [(x - x0) / w, (z - z0) / d] }
  return { materials, shared, setSlot, opening }
}
