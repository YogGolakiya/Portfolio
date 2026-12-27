import {
  BufferAttribute, CanvasTexture, Color, Group, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, MathUtils, Mesh, MeshBasicMaterial, NeutralToneMapping,
  PerspectiveCamera, PlaneGeometry, RepeatWrapping, Scene, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, WebGLRenderTarget,
} from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { createMaterials } from './materials'
import { Arrival, STEP } from './arrival'
import { Clothes } from './clothes'
import { Figure } from './figure'
import { createSuit } from './suit'
import { Projector, Screen, Sheet } from './projector'
import { drawBlueprint } from './blueprint'
import { CareerPath } from './career'
import { buildPath, DISPLAYS, FIRST_CAREER, FIRST_PROJECT, guideAt, guideSpots, LINE, nearView, settle, STOPS, viewAt, WALL_YAW } from './path'

const BAKED = ['floor', 'walls', 'ceil', 'shell']
// Sky colour, exposure, brightness of the pictures (white screens would glare in a dark room), strength of the projector beams, and the career path in the floor
const LIGHTS = {
  day: { sky: new Color('#dbe5ea'), exposure: 0.92, level: 1, beam: 0, line: { glow: new Color('#fff3cf'), ink: new Color('#1b1a18'), spill: 0.9 } },
  evening: { sky: new Color('#f0b48c'), exposure: 0.76, level: 0.95, beam: 0, line: { glow: new Color('#ffeec2'), ink: new Color('#2a1710'), spill: 0.9 } },
  night: { sky: new Color('#0d1622'), exposure: 1.95, level: 0.84, beam: 1, line: { glow: new Color('#8cc8ff'), ink: new Color('#e8f3ff'), spill: 0.8 } },
}
const MAX_PIXELS = 3840 * 2160
const THEME_SECONDS = 0.9
const JOIN_SECONDS = 1.3 // the assistant joins or leaves
const NEAR_SECONDS = 1.1 // stepping up to a display

/** A gold rim around the plate on the back of a hand: the same plate, a little larger and a little deeper. */
function gild(plate, hand, gold) {
  const g = plate.geometry.clone(), p = g.getAttribute('position'), v = new Vector3(), middle = plate.geometry.boundingSphere.center
  const out = v.clone(), n = g.getAttribute('normal')
  for (let i = 0; i < n.count; i++) out.add(v.fromBufferAttribute(n, i))
  if (out.dot(v.copy(middle).sub(hand.geometry.boundingSphere.center)) < 0) out.negate()
  out.normalize()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).sub(middle)
    const high = v.dot(out)
    v.addScaledVector(out, -high).multiplyScalar(1.07).addScaledVector(out, high - 0.0045).add(middle)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  const rim = new Mesh(g, gold)
  rim.name = plate.name
  rim.frustumCulled = false
  plate.parent.add(rim)
}

/** A soft dark patch under the assistant. Its place in the hero has a baked one. */
function footing() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 18, 64, 64, 64)
  g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(0.45, 'rgba(0,0,0,.16)'); g.addColorStop(1, 'rgba(0,0,0,0)')
  x.fillStyle = g
  x.fillRect(0, 0, 128, 128)
  const patch = new Mesh(new PlaneGeometry(1.3, 1.3), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false, toneMapped: false }))
  patch.rotation.x = -Math.PI / 2
  patch.visible = false
  return patch
}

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
    this.loaded = {} // one promise per light
    this.lights = {}
    this.displays = []
    this.projectors = []
    this.sheets = []
    this.guiding = false // the assistant walks with the visitor
    this.here = 0        // 0 in the hero, 1 beside the visitor
    this.near = { i: 0, t: 0, to: 0 } // stepping up to a display
    this.from = this.to = null // the lights in slots A and B
    this.blend = 0
    this.view = new Array(8).fill(0)
    this.progress = this.target = 0
    this.tween = null
    this.quality = 1
    this.slow = 0
    this.visible = false
    this.raf = 0
    Object.assign(this, createMaterials({ mirror: this.mirror.texture, anisotropy: renderer.capabilities.getMaxAnisotropy() }))
    this.suit = createSuit(this.shared, renderer.capabilities.getMaxAnisotropy())
    this.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); this.onLost?.() })
  }

  async load(theme) {
    await Promise.all([this.loadModel(), this.loadLight(theme)])
    if (!this.tween) this.showLight(theme)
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
      const [hall, figure, suit] = await Promise.all(['hall', 'figure', 'suit'].map(n => files.loadAsync(`/gallery/${n}.glb`).then(g => g.scene)))
      this.scene.add(hall, figure)
      this.scene.traverse(o => {
        if (!o.isMesh) return
        const [part, joint] = o.name.split('_'), own = this.suit.materials
        // The head and the hands stay in sight, the suit covers the rest
        const hand = joint === '4' || joint === '7'
        if (hand) { o.material = part === 'weave' ? own.handShell : own.shell; return }
        if (joint === '1') { o.material = { porc: own.shell, brass: own.gold, steel: own.joint, weave: own.neck, core: own.neck }[part] ?? own[part]; return }
        const arm = joint >= 2 && joint <= 7 && { weave: own.armWeave, brass: own.armBrass }[part]
        o.material = part === 'porc' && joint === '8' ? own.chest : arm || own[part] || this.materials[part]
      })
      // The file stores positions as small whole numbers. The suit's shaders need metres
      const metric = o => {
        if (!o.isMesh) return
        const p = o.geometry.getAttribute('position'), metres = new BufferAttribute(new Float32Array(p.count * 3), 3), v = new Vector3()
        o.updateMatrix()
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); metres.setXYZ(i, v.x, v.y, v.z) }
        o.geometry.setAttribute('position', metres)
        o.geometry.computeBoundingSphere()
        o.position.set(0, 0, 0); o.scale.set(1, 1, 1); o.updateMatrix()
        o.frustumCulled = false // while the suit comes together its plates are elsewhere
      }
      figure.traverse(metric)
      suit.traverse(metric)
      for (const n of [4, 7]) gild(figure.getObjectByName(`porc_${n}`), figure.getObjectByName(`weave_${n}`), this.suit.materials.gold)
      figure.getObjectByName('weave_1').scale.set(0.8, 1, 0.8) // the neck fits into the collar of the shirt
      suit.traverse(o => { if (o.isMesh) o.material = this.suit.clothes[o.name] })
      this.scene.add(suit)
      this.floor = hall.getObjectByName('floor')
      figure.getObjectByName('j0').scale.setScalar(1.15) // about two metres tall, to hold its own in the hall
      this.figure = new Figure(figure, this.suit.face)
      this.clothes = new Clothes(this.figure.j, suit.userData.bind, this.suit.bones)
      const covered = []
      figure.traverse(o => { if (o.isMesh && 'COVERED' in o.material.defines) covered.push(o) })
      this.arrival = new Arrival(this.figure, this.suit, this.opening, covered)
      this.scene.add(this.arrival, this.footing = footing())
      await document.fonts?.load('600 330px Archivo').catch(() => {}) // the years on the floor use the site's typeface
      this.scene.add(this.career = new CareerPath(this.renderer.capabilities.getMaxAnisotropy()))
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
    const projector = this.projectors[index] = new Projector(display)
    projector.position.set(...display.at(0.5))
    projector.rotation.y = WALL_YAW
    const sheet = this.sheets[index] = new Sheet(display, () => this.draw(display.id))
    const nail = new Group()
    nail.position.copy(projector.position)
    nail.rotation.y = WALL_YAW
    nail.add(sheet)
    this.scene.add(projector, nail)
    if (this.plans?.[index]) this.plan(index, true)
    this.setBlend(this.blend)
    this.invalidate()
  }

  /** Put another slide on a display. */
  project(index, slide) {
    this.displays[index]?.forEach(s => s.show(slide))
    this.invalidate()
  }

  async draw(id) {
    const map = new CanvasTexture(await drawBlueprint(id))
    map.colorSpace = SRGBColorSpace
    map.anisotropy = this.renderer.capabilities.getMaxAnisotropy()
    this.renderer.initTexture(map)
    return map
  }

  /** Unroll or roll up the blueprint over a display. */
  plan(index, on) {
    (this.plans ??= [])[index] = on
    this.sheets[index]?.unroll(on).then(() => this.invalidate())
  }

  /** Let the assistant walk with the visitor, or go back to its place. */
  guide(on) { this.guiding = on; this.invalidate() }

  /** The assistant points to the display. */
  point() { this.act('point') }
  /** A movement or a mood of the assistant (figure.js). */
  act(name) { this.figure?.do(name); this.invalidate() }
  feel(mood, seconds) { this.figure?.feel(mood, seconds); this.invalidate() }

  /** The suit comes together in the hero. Resolves when it stands. */
  arrive() { return new Promise(done => { this.arrival.start(new Vector3(...this.path.views[0]), done); this.invalidate() }) }
  /** Put the suit together at once. */
  skipArrival() { this.arrival?.skip(); this.invalidate() }

  /** Walk up to a display until it fills the window, or step back with `null`. Resolves on arrival. */
  approach(index) {
    this.near.done?.()
    if (index === null) this.near.to = 0
    else { this.near.i = index; this.near.to = 1 }
    this.invalidate()
    return new Promise(done => { this.near.done = done })
  }

  /** Fetch the other slides of a display once the visitor stands in front of it. */
  prepare(index) { this.displays[index]?.forEach(s => s.files.forEach((_, i) => s.get(i))) }

  loadLight(theme) {
    return (this.loaded[theme] ??= (async () => {
      const peaks = await fetch(`/gallery/${theme}/peaks.json`).then(r => r.json())
      const maps = {}
      await Promise.all([...BAKED, 'env'].map(async name => {
        const t = maps[name] = await this.texture(`/gallery/${theme}/${name}.webp`)
        t.flipY = false
        if (name === 'env') { t.wrapS = RepeatWrapping; return }
        t.generateMipmaps = false
        t.minFilter = t.magFilter = LinearFilter
        this.renderer.initTexture(t)
      }))
      this.suit.addLight(theme, maps.env, peaks.env)
      return this.lights[theme] = { maps, peaks }
    })().catch(e => { delete this.loaded[theme]; throw e }))
  }

  /** Show one light, without a fade. */
  showLight(theme) {
    if (!this.lights[theme]) return
    this.from = this.to = theme
    this.setSlot('A', theme, this.lights[theme])
    this.setSlot('B', theme, this.lights[theme])
    this.setBlend(0)
  }

  setBlend(v) {
    this.blend = this.shared.blend.value = v
    if (!this.from) return
    const a = LIGHTS[this.from], b = LIGHTS[this.to]
    this.scene.background.lerpColors(a.sky, b.sky, v)
    this.renderer.toneMappingExposure = MathUtils.lerp(a.exposure, b.exposure, v)
    this.displays.flat().forEach(s => { s.material.uniforms.level.value = MathUtils.lerp(a.level, b.level, v) })
    this.sheets.forEach(s => { s.material.uniforms.level.value = MathUtils.lerp(a.level, b.level, v) })
    this.suit.setLight(this.from, this.to, v)
    this.career?.setLight(a.line, b.line, v)
    this.projectors.forEach(p => { p.strength = MathUtils.lerp(a.beam, b.beam, v) })
  }

  /** Fade the light. `onMiddle` runs halfway, when the page changes its colours too. */
  async changeTheme(theme, onMiddle) {
    this.wanted = theme
    try { await this.loadLight(theme) } catch { onMiddle(); return }
    if (this.wanted !== theme) return // another light was chosen while this one loaded
    if (!this.visible || !this.ready) { this.tween = null; this.showLight(theme); onMiddle(); this.invalidate(); return }
    if (this.tween) this.queued = { theme, onMiddle } // finish the running fade first
    else this.fade(theme, onMiddle)
  }

  fade(theme, onMiddle) {
    if (theme === this.to) { onMiddle(); return }
    this.to = theme
    this.setSlot('B', theme, this.lights[theme])
    this.tween = { t: 0, onMiddle }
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
    this.spots = guideSpots(this.path.views, w / h)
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
      w.t += dt / THEME_SECONDS * (this.queued ? 3 : 1)
      this.setBlend(MathUtils.smoothstep(w.t, 0, 1))
      if (w.t >= 0.5 && w.onMiddle) { w.onMiddle(); w.onMiddle = null }
      if (w.t >= 1) {
        this.tween = null
        this.showLight(this.to)
        const next = this.queued
        this.queued = null
        if (next) this.fade(next.theme, next.onMiddle)
      }
      moving = true
    }

    const pos = settle(this.progress)
    if (this.walk(pos, dt)) moving = true
    for (const s of this.sheets) if (s?.update(dt)) moving = true
    const near = this.near
    if (near.t !== near.to) {
      near.t = MathUtils.clamp(near.t + Math.sign(near.to - near.t) * dt / NEAR_SECONDS, 0, 1)
      if (near.t === near.to) { near.done?.(); near.done = null }
      moving = true
    }
    for (const d of this.displays) for (const s of d ?? []) if (s.update(dt)) moving = true
    // Straight in front of a display the beam passes behind the menu, so it steps back there
    const beam = MathUtils.lerp(1, 0.14, MathUtils.smoothstep(pos, 1.25, 1.9))
    const up = MathUtils.smoothstep(pos, FIRST_CAREER - 0.95, FIRST_CAREER - 0.45)
    this.projectors.forEach((p, i) => p.follow(this.displays[i], beam, up))
    if (!moving && pos >= FIRST_PROJECT) this.prepare(Math.round(pos) - FIRST_PROJECT)
    this.onFrame?.(pos)

    if (this.ready) {
      this.adapt(gap, moving)
      this.render(pos)
    }
    if (moving) { this.last = now; this.invalidate() } else this.last = 0
  }

  /** The assistant: in the hero, or beside the visitor. Returns true while it moves. */
  walk(pos, dt) {
    const { figure } = this
    if (!figure) return false
    if (this.arrival.playing && (pos > 0.3 || this.guiding)) this.arrival.skip()
    let moving = this.arrival.update(dt)
    const want = this.guiding ? 1 : 0
    if (this.here !== want) {
      this.here = MathUtils.clamp(this.here + Math.sign(want - this.here) * dt / JOIN_SECONDS, 0, 1)
      moving = true
    }
    const place = this.arrival.place ?? guideAt(this.spots, pos, this.here)
    const changed = !!place !== !!figure.place || (place && (place.x !== figure.place.x || place.z !== figure.place.z || place.yaw !== figure.place.yaw))
    figure.place = place
    this.footing.visible = !!place && (!this.arrival.playing || this.arrival.t > STEP[0])
    if (place) this.footing.position.set(place.x, 0.006, place.z)
    this.footing.material.opacity = this.arrival.playing ? this.opening.empty.value.w : 1 // the baked shadow takes over
    // The light on the floor goes with the assistant, and starts just before the first stop
    this.career.visible = pos > FIRST_CAREER - 1 + 0.02
    if (this.career.visible) {
      this.career.reach(pos < FIRST_CAREER ? MathUtils.lerp(LINE.from, place.x, MathUtils.smoothstep(pos, FIRST_CAREER - 0.6, FIRST_CAREER)) : place.x)
      if (pos > STOPS - 1.01 && !this.farewell) { this.farewell = true; figure.greet() }
      if (pos < STOPS - 1.6) this.farewell = false
    }
    if (pos < 1 || place || changed) moving = figure.update(dt) || moving
    return moving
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
    if (this.near.t > 0) {
      const to = nearView(this.near.i, w, h), t = MathUtils.smootherstep(this.near.t, 0, 1)
      for (let k = 0; k < 8; k++) view[k] = MathUtils.lerp(view[k], to[k], t)
    }
    const [x, y, z, yaw, pitch, fov, sx, sy] = view
    if (this.clothes) { this.clothes.follow(); this.suit.bulb.value = 0.08 + 0.92 * this.figure.voice }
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
    this.suit.build.mirrored.value = 1
    const { below } = this.arrival, petals = this.arrival.petals ?? []
    if (below) below.children[0].visible = false
    petals.forEach(p => { p.visible = false })
    renderer.setRenderTarget(this.mirror)
    renderer.render(scene, under)
    this.suit.build.mirrored.value = 0
    if (below) below.children[0].visible = true
    petals.forEach(p => { p.visible = true })
    renderer.setRenderTarget(null)
    this.floor.visible = true
    renderer.render(scene, camera)
  }

  /** Where the assistant stands on screen, in CSS pixels: the middle of its face, and a box around it. Null when out of view. */
  figureRect() {
    const { figure, camera, w, h } = this
    if (!figure || !this.ready || (this.path && settle(this.progress) >= 0.5 && !figure.place)) return null
    const at = (x, y, z) => figure.j[0].localToWorld(new Vector3(x, y, z)).project(camera)
    const feet = at(0, 0, 0), top = at(0, 1.82, 0), face = at(0, 1.645, 0)
    if (feet.z > 1 || top.z > 1 || Math.abs(face.x) > 1.05) return null
    const px = v => (v * 0.5 + 0.5) * w, py = v => (0.5 - v * 0.5) * h
    const height = py(feet.y) - py(top.y), width = height * 0.34
    return { left: px(face.x) - width / 2, top: py(top.y), width, height: Math.min(height, h - py(top.y)), x: px(face.x), y: py(face.y) }
  }

  /** Where a display sits on screen when the camera is in front of it, or close to it, in CSS pixels. */
  screenRect(i, near = false) {
    const cam = new PerspectiveCamera()
    const [x, y, z, yaw, pitch, fov, sx, sy] = near ? nearView(i, this.w, this.h) : this.path.views[i + FIRST_PROJECT]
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
