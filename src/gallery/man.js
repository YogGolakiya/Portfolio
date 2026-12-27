import {
  Color, DirectionalLight, DoubleSide, EquirectangularReflectionMapping, Group, MeshPhysicalMaterial, Object3D, PCFSoftShadowMap, PMREMGenerator, ShaderChunk, SRGBColorSpace, Texture, TextureLoader,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'

// The man in the black suit. Still a study for pictures: the site does not load it yet.
const LIGHT = {
  day: { env: 1, calm: 0.95, key: [2.2, '#fff4e2'], from: [1.6, 2.6, 2.2], fill: [0.9, '#eef2ff'], rim: [1.2, '#fff6e8'] },
  evening: { env: 1.5, calm: 0.25, key: [2.6, '#ffe0c2'], from: [1.8, 1.7, 2.0], fill: [1.0, '#fff0e6'], rim: [1.3, '#ffb27e'] },
  night: { env: 1, calm: 0.6, key: [1.35, '#ffeed8'], from: [-1.0, 2.6, 2.0], fill: [0.3, '#c4d4f2'], rim: [0.6, '#cfdaf0'] },
}
const base = '/gallery/man/'
const tex = async (n, srgb = true) => { const t = await new TextureLoader().loadAsync(`${base}${n}.webp`); if (srgb) t.colorSpace = SRGBColorSpace; t.anisotropy = 8; t.flipY = false; return t }

/** The vertex colour is how much of the room a point sees. It dims light from around, not the lamps. */
function occlude(m) {
  m.vertexColors = true
  const before = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    before?.(s, r)
    s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', m.tone ? 'diffuseColor.rgb *= vColor.g;' : '').replace('#include <aomap_fragment>', `
      float seen = vColor.r;
      reflectedLight.indirectDiffuse *= seen; reflectedLight.directDiffuse *= mix(1., seen, .35);
      float nv = saturate(dot(geometryNormal, geometryViewDir)), so = saturate(pow(nv + seen, 2.) - 1. + seen);
      reflectedLight.indirectSpecular *= so; reflectedLight.directSpecular *= ${m.tone ? 'seen * seen * .7' : 'mix(1., seen, .6)'};
      #ifdef USE_SHEEN
        sheenSpecularIndirect *= so;
      #endif
      #ifdef USE_CLEARCOAT
        clearcoatSpecularIndirect *= so;
      #endif`)
  }
  return m
}

const tone = m => { m.tone = true; return m }

/** Light that enters the skin comes out a little further on, red the furthest. */
function soften(m) {
  m.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', SKIN)
  }
  return m
}
const SKIN = ShaderChunk.lights_physical_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;',
  'vec3 wrap = vec3(.42, .16, .09); vec3 irradiance = clamp((dot(geometryNormal, directLight.direction) + wrap) / ((1. + wrap) * (1. + wrap)), 0., 1.) * directLight.color;')

export async function createMan(engine, theme) {
  const { renderer, lights } = engine, L = LIGHT[theme]
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = PCFSoftShadowMap
  const [gltf, skin, skinN, skinR, eye, hair] = await Promise.all([new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`${base}man.glb`), tex('skin'), tex('skin-n', false), tex('skin-r', false), tex('eye'), tex('hair')])
  const img = lights[theme].maps.env.image, c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.filter = `saturate(${L.calm})`; x.drawImage(img, 0, 0)
  const e = new Texture(c); e.colorSpace = SRGBColorSpace; e.mapping = EquirectangularReflectionMapping; e.needsUpdate = true
  const env = new PMREMGenerator(renderer).fromEquirectangular(e).texture, envMapIntensity = lights[theme].peaks.env * L.env
  const P = o => new MeshPhysicalMaterial({ envMap: env, envMapIntensity, ...o }), ao = occlude
  const cloth = (c, o) => P({ color: c, roughness: 0.82, sheen: 1, sheenRoughness: 0.45, sheenColor: new Color(c).lerp(new Color('#8a90a0'), 0.35), ...o })
  const M = {
    skin: ao(soften(P({ map: skin, normalMap: skinN, roughnessMap: skinR, roughness: 1, metalness: 0, specularIntensity: 0.6 }))),
    eye: ao(P({ map: eye, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.03 })),
    lash: P({ color: '#0b0807', roughness: 0.6, side: DoubleSide }),
    hair: ao(tone(P({ map: hair, color: '#4a372c', alphaTest: 0.38, alphaToCoverage: true, side: DoubleSide, roughness: 0.62, envMapIntensity: envMapIntensity * 0.45, anisotropy: 0.5, anisotropyRotation: Math.PI / 2, specularIntensity: 0.5, specularColor: new Color('#4a3428') }))),
    jacket: ao(cloth('#17181c')), trousers: ao(cloth('#16171b')), lapel: ao(cloth('#15161a', { roughness: 0.7 })),
    shirt: ao(P({ color: '#e9e8e4', roughness: 0.75, sheen: 0.3 })), tie: ao(P({ color: '#0b0b0e', roughness: 0.66, sheen: 0.8, sheenRoughness: 0.3, sheenColor: new Color('#4a4e58') })),
    shoe: ao(P({ color: '#070707', envMapIntensity: envMapIntensity * 0.45, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.12 })), sole: ao(P({ color: '#0a0908', roughness: 0.7 })),
    button: ao(P({ color: '#0b0b0c', roughness: 0.3, clearcoat: 0.6 })), frame: P({ color: '#060607', roughness: 0.25, clearcoat: 1 }), lens: P({ color: '#0a0d10', roughness: 0.02, transparent: true, opacity: 0.10, specularIntensity: 1 }),
    gold: P({ color: '#d9a441', metalness: 1, roughness: 0.28 }), steel: P({ color: '#8b8d92', metalness: 1, roughness: 0.25 }), dial: P({ color: '#0a0b0d', roughness: 0.2, clearcoat: 1 }), strap: ao(P({ color: '#0a0909', roughness: 0.55 })), bud: P({ color: '#08080a', roughness: 0.2, clearcoat: 1 }), lamp: P({ color: '#000', emissive: '#9fd4ff', emissiveIntensity: 2.2 }), hand: ao(soften(P({ color: '#b98a6c', roughness: 0.5 }))), white: P({ color: '#eee', roughness: 0.5 }),
  }
  const man = new Group()
  gltf.scene.traverse(o => { if (o.isMesh) { o.material = M[o.name.split('.')[0].split('_')[0]] ?? M.jacket; o.castShadow = !['lens', 'lash'].includes(o.name); o.receiveShadow = o.name !== 'lens' } })
  man.add(gltf.scene)
  const sun = (at, [power, colour], shadow) => {
    const l = new DirectionalLight(colour, power); l.position.set(...at); l.target = new Object3D(); l.target.position.set(0, 1.2, 0); man.add(l, l.target)
    if (shadow) { l.castShadow = true; l.shadow.mapSize.set(4096, 4096); Object.assign(l.shadow.camera, { left: -1, right: 1, top: 1.2, bottom: -1.3, near: 0.1, far: 8 }); l.shadow.bias = -0.0002; l.shadow.normalBias = 0.0025; l.shadow.radius = 5 }
  }
  sun(L.from, L.key, true); sun([-2.5, 1.5, 1.5], L.fill); sun([-1.4, 2.2, -2.2], L.rim)
  man.materials = M
  return man
}
