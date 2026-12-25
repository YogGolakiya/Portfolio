import {
  Color, DoubleSide, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping,
  PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { createMaterials } from './materials'
import { Figure } from './figure'
import { Screen } from './projector'
import { buildPath, DISPLAYS, FIRST_PROJECT, settle, viewAt, WALL_YAW } from './path'

const BAKED = ['floor', 'walls', 'ceil', 'shell', 'porc']
const SKY = { day: new Color('#dbe5ea'), evening: new Color('#0d1622') }
const EXPOSURE = { day: 0.92, evening: 1.95 }
const MAX_PIXELS = 3840 * 2160
const THEME_SECONDS = 0.9

/** The gallery scene. One loop owns the camera, the assistant, the light and the labels, and it stops when nothing moves. */
class Engine {
  constructor() {
    const renderer = this.renderer = new WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    renderer.toneMapping = NeutralToneMapping
    this.canvas = renderer.domElement
    this.canvas.setAttribute('aria-hidden', 'true')
    this.scene = new Scene()
    this.scene.background = new Color()
    this.camera = new PerspectiveCamera(50, 1, 0.1, 120)
    this.under = new PerspectiveCamera(50, 1, 0.1, 120) // the same view from below the floor, for reflections
    this.mirror = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter })
    this.loader = new TextureLoader()
    this.loaded = {}
    this.displays = []
    this.view = new Array(8).fill(0)
    this.progress = this.target = 0
    this.evening = 0
    this.tween = null
    this.quality = 1
    this.slow = 0
    this.visible = false
    this.raf = 0
    Object.assign(this, createMaterials({ mirror: this.mirror.texture, anisotropy: renderer.capabilities.getMaxAnisotropy() }))
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.onLost?.() })
  }

  async load(theme) {
    await Promise.all([this.loadModel(), this.loadLight(theme)])
    if (this.tween === null) this.setEvening(theme === 'evening' ? 1 : 0)
    // Decode and compile before the first visible frame, so it does not stutter
    await this.renderer.compileAsync(this.scene, this.camera)
    this.ready = true
    this.invalidate()
  }

  texture(url) {
    return this.loader.loadAsync(url).then(t => { t.colorSpace = SRGBColorSpace; return t })
  }

  loadModel() {
    return (this.model ??= (async () => {
      const files = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      const [hall, figure] = await Promise.all(['hall', 'figure'].map(n => files.loadAsync(`/gallery/${n}.glb`).then(g => g.scene)))
      const light = new MeshBasicMaterial({ color: '#dff1ff', toneMapped: false, side: DoubleSide })
      this.scene.add(hall, figure)
      this.scene.traverse(o => {
        if (!o.isMesh) return
        const part = o.name.split('_')[0]
        o.material = this.materials[part] ?? light
        o.renderOrder = part === 'glass' ? 1 : this.materials[part] ? 0 : 2 // eyes and smile last, over the glass
      })
      this.floor = hall.getObjectByName('floor')
      this.figure = new Figure(figure)
      // The first display must be there on arrival. The rest follow without holding up the hero.
      const rest = DISPLAYS.map((d, i) => () => this.hang(d, i))
      rest[0]().then(() => rest[1]?.()).then(() => rest[2]?.()).catch(() => {})
    })())
  }

  async hang(display, index) {
    this.displays[index] = await Promise.all(display.screens.map(async (s, k) => {
      const load = async src => {
        const map = await this.texture(`/gallery/${src}.webp`)
        map.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
        this.renderer.initTexture(map)
        return map
      }
      const screen = new Screen(s.files, load, k)
      await screen.set(0)
      const g = new Group()
      g.position.set(...display.at(s.t))
      g.rotation.y = WALL_YAW
      const mesh = new Mesh(new PlaneGeometry(s.w, s.h), screen.material)
      mesh.position.z = 0.106
      g.add(mesh)
      this.scene.add(g)
      return screen
    }))
    this.setEvening(this.evening)
    this.invalidate()
  }

  /** Put another slide on a display. */
  project(index, slide) {
    this.displays[index]?.forEach(s => s.show(slide))
    this.invalidate()
  }

  /** Fetch the other slides of a display once the visitor stands in front of it. */
  prepare(index) { this.displays[index]?.forEach(s => s.files.forEach((_, i) => s.get(i))) }

  loadLight(theme) {
    return (this.loaded[theme] ??= (async () => {
      const side = theme === 'evening' ? 'Eve' : 'Day'
      const peaks = await fetch(`/gallery/${theme}/peaks.json`).then(r => r.json())
      await Promise.all([
        ...BAKED.map(async name => {
          const t = await this.texture(`/gallery/${theme}/${name}.webp`)
          t.flipY = false
          t.generateMipmaps = false
          t.minFilter = t.magFilter = LinearFilter
          const u = this.materials[name].uniforms
          u[`light${side}`].value = t
          u[`peak${side}`].value = peaks[name]
          u.texel.value.set(1 / t.image.width, 1 / t.image.height)
          this.renderer.initTexture(t)
        }),
        this.texture(`/gallery/${theme}/env.webp`).then(t => {
          t.flipY = false
          t.wrapS = RepeatWrapping
          this.shared[`env${side}`].value = t
          this.shared[`envPeak${side}`].value = peaks.env
        }),
      ])
    })().catch(e => { delete this.loaded[theme]; throw e }))
  }

  setEvening(v) {
    this.evening = v
    this.shared.evening.value = v
    this.scene.background.lerpColors(SKY.day, SKY.evening, v)
    this.displays.flat().forEach(s => { s.material.uniforms.level.value = MathUtils.lerp(1, 0.8, v) }) // white screens would glare in a dark room
    this.renderer.toneMappingExposure = MathUtils.lerp(EXPOSURE.day, EXPOSURE.evening, v)
  }

  /** Fade the light. `onMiddle` runs halfway, when dark and light text are equally readable. */
  async changeTheme(theme, onMiddle) {
    try { await this.loadLight(theme) } catch { onMiddle(); return }
    if (!this.visible || !this.ready) { this.setEvening(theme === 'evening' ? 1 : 0); onMiddle(); this.invalidate(); return }
    this.tween?.onMiddle?.()
    this.tween = { from: this.evening, to: theme === 'evening' ? 1 : 0, t: 0, onMiddle }
    this.invalidate()
  }

  mount(host, { onFrame, onLost }) {
    host.appendChild(this.canvas)
    this.onFrame = onFrame
    this.onLost = onLost
    this.visible = true
    this.resizer = new ResizeObserver(() => this.resize(host.clientWidth, host.clientHeight))
    this.resizer.observe(host)
    this.resize(host.clientWidth, host.clientHeight)
  }

  unmount() {
    this.visible = false
    this.resizer?.disconnect()
    cancelAnimationFrame(this.raf)
    this.raf = 0
    this.onFrame = this.onLost = null
    this.canvas.remove()
  }

  setVisible(v) { this.visible = v; if (v) this.invalidate() }

  resize(w, h) {
    if (!w || !h) return
    this.w = w; this.h = h
    this.path = buildPath(w / h)
    this.applySize()
    this.invalidate()
  }

  applySize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (this.w * this.h)))
    const ratio = Math.max(Math.min(1, dpr), dpr * this.quality)
    if (ratio === this.ratio && this.w === this.sw && this.h === this.sh) return
    this.ratio = ratio; this.sw = this.w; this.sh = this.h
    this.renderer.setPixelRatio(ratio)
    this.renderer.setSize(this.w, this.h, false)
    this.mirror.setSize(Math.ceil((this.w * ratio) / 2), Math.ceil((this.h * ratio) / 2))
  }

  /** `jump` skips the glide, for example when returning from a case study. */
  scrollTo(progress, jump = false) {
    this.target = progress
    if (jump) this.progress = progress
    this.invalidate()
  }

  invalidate() {
    if (!this.raf && this.visible) this.raf = requestAnimationFrame(this.tick)
  }

  tick = now => {
    this.raf = 0
    if (!this.visible || !this.path) return
    const gap = this.last ? now - this.last : 16
    const dt = Math.min(gap / 1000, 0.05)
    let moving = false

    this.progress = MathUtils.damp(this.progress, this.target, 8, dt)
    if (Math.abs(this.progress - this.target) > 0.0004) moving = true
    else this.progress = this.target

    if (this.tween) {
      const w = this.tween
      w.t += dt / THEME_SECONDS
      this.setEvening(MathUtils.lerp(w.from, w.to, MathUtils.smoothstep(w.t, 0, 1)))
      if (w.t >= 0.5 && w.onMiddle) { w.onMiddle(); w.onMiddle = null }
      if (w.t >= 1) this.tween = null
      moving = true
    }

    const pos = settle(this.progress)
    if (this.figure && pos < 1 && this.figure.update(dt)) moving = true
    for (const d of this.displays) for (const s of d ?? []) if (s.update(dt)) moving = true
    if (!moving && pos >= FIRST_PROJECT) this.prepare(Math.round(pos) - FIRST_PROJECT)
    this.onFrame?.(pos)

    if (this.ready) {
      this.adapt(gap, moving)
      this.render(pos)
    }
    if (moving) { this.last = now; this.invalidate() } else this.last = 0
  }

  /** If the device cannot keep up, lower the resolution while moving and restore it at rest. */
  adapt(gap, moving) {
    if (!moving) {
      if (this.quality < 1) { this.resting = this.quality; this.quality = 1; this.applySize() }
      return
    }
    if (this.resting) { this.quality = this.resting; this.resting = 0; this.applySize() }
    if (gap > 250) return
    this.slow = this.slow * 0.9 + (gap > 23 ? 1 : 0) * 0.1
    if (this.slow > 0.75 && this.quality > 0.5) { this.quality *= 0.8; this.slow = 0; this.applySize() }
  }

  render(pos) {
    const { camera, under, view, renderer, scene, w, h } = this
    viewAt(this.path, pos, view)
    const [x, y, z, yaw, pitch, fov, sx, sy] = view
    const place = (cam, flip) => {
      cam.position.set(x, y * flip, z)
      cam.rotation.set(pitch * flip, yaw, 0, 'YXZ')
      cam.fov = fov
      cam.aspect = w / h
      cam.setViewOffset(w, h, sx * w, sy * h * flip, w, h)
      cam.updateMatrixWorld()
    }
    place(camera, 1)
    place(under, -1)
    // Seen from below, the picture is upside down: that is the reflection
    this.floor.visible = false
    renderer.setRenderTarget(this.mirror)
    renderer.render(scene, under)
    renderer.setRenderTarget(null)
    this.floor.visible = true
    renderer.render(scene, camera)
  }

  /** Where a display sits on screen when the camera is in front of it, in CSS pixels. */
  screenRect(i) {
    const cam = new PerspectiveCamera()
    const [x, y, z, yaw, pitch, fov, sx, sy] = this.path.views[i + 2]
    cam.position.set(x, y, z); cam.rotation.set(pitch, yaw, 0, 'YXZ'); cam.fov = fov; cam.aspect = this.w / this.h
    cam.setViewOffset(this.w, this.h, sx * this.w, sy * this.h, this.w, this.h)
    cam.updateMatrixWorld()
    const d = DISPLAYS[i]
    const c = Math.cos(WALL_YAW), s = Math.sin(WALL_YAW)
    const [cx, cy, cz] = d.at(0.5)
    const point = (u, v) => {
      const p = new Vector3(cx + u * c + 0.106 * s, cy + v, cz - u * s + 0.106 * c).project(cam)
      return [(p.x * 0.5 + 0.5) * this.w, (0.5 - p.y * 0.5) * this.h]
    }
    const [l, t] = point(-d.w / 2, d.h / 2)
    const [r, b] = point(d.w / 2, -d.h / 2)
    return { left: l, top: t, width: r - l, height: b - t }
  }
}

let engine
export const getEngine = () => (engine ??= new Engine())
