// The camera path. Everything on screen (camera, labels, progress) is read from one number:
// `pos`, where 0 is the hero, 1 the hall entrance and 2, 3, 4… the projects.
import { PROJECTS } from '../data/portfolio'

export const BAY = 10          // metres of wall per project
const FOLD = 2.3               // how far each bay turns towards the visitor
const HANG = 1.95              // centre height of the displays
export const WALL_YAW = Math.atan2(-FOLD, BAY)
const NORMAL = [Math.sin(WALL_YAW), Math.cos(WALL_YAW)]

export const FIRST_PROJECT = 2
export const STOPS = FIRST_PROJECT + PROJECTS.length
export const STEP_VH = 110     // scroll distance between two stops, in svh

/** Placement of each display on its wall, in metres. `t` is the position along the bay. */
export const DISPLAYS = PROJECTS.map((p, i) => {
  const phones = !!p.slides[0].shots[0].phone
  return {
    id: p.id,
    phones,
    // One screen per picture in a slide, each with its file for every slide
    screens: p.slides[0].shots.map((_, k) => ({
      files: p.slides.map(s => s.shots[k].src),
      ...(phones ? { w: 1.45, h: 2.87, t: 0.33 + k * 0.17 } : { w: 4.4, h: 2.75, t: 0.5 }),
    })),
    w: phones ? 4.95 : 4.4,
    h: phones ? 2.87 : 2.75,
    at: t => [(i + t) * BAY, HANG, t * FOLD],
  }
})

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smoother = x => x * x * x * (x * (x * 6 - 15) + 10)

/** Scroll progress → path position. The camera rests for almost half of every step. */
export function settle(progress) {
  const p = clamp(progress, 0, STOPS - 1)
  const i = Math.min(Math.floor(p), STOPS - 2)
  return i + smoother(clamp((p - i - 0.22) / 0.56, 0, 1))
}

/** How present a stop is, 0 to 1. Drives the labels, so they can never drift from the camera. */
export const presence = (pos, i) => {
  const [hold, fade] = i === 0 ? [0.01, 0.12] : [0.012, 0.08] // each text is gone before the assistant or a display crosses it
  return 1 - smoother(clamp((Math.abs(pos - i) - hold) / fade, 0, 1))
}

// A view is [x, y, z, yaw, pitch, vertical fov°, shiftX, shiftY].
// Shifts move the picture like a view camera, so walls stay upright and screens stay square.
const FOV = (height, distance) => (2 * Math.atan(height / 2 / distance) * 180) / Math.PI

function heroView(aspect) {
  const distance = 3.9
  const height = 3.5
  const right = aspect > 1.45 ? 0.79 : 0.8
  return [-3.9 - (right - 0.5) * height * aspect, 1.15, 6.9 + distance, 0, 0, FOV(height, distance), 0, -0.1]
}

const HALF_WALL = Math.hypot(BAY, FOLD) / 2

/** Display on the right, label on the clear wall to its left. All values are shares of the window width. */
function frame(d, aspect) {
  const width = Math.max(d.w / (d.phones ? 0.6 : 0.57), (d.h / (d.phones ? 0.66 : 0.68)) * aspect) // metres
  const share = d.w / width
  const centre = Math.max(0.345 + share / 2, Math.min(0.965 - share / 2, (HALF_WALL - 0.05) / width))
  return { width, centre, wallEdge: centre - HALF_WALL / width }
}

/** Where the label may start: at the page margin, or just inside the wall on very wide windows. */
export const labelEdge = (i, aspect) => Math.max(0, frame(DISPLAYS[i], aspect).wallEdge)

function projectView(i, aspect) {
  const [x, , z] = DISPLAYS[i].at(0.5)
  const { width, centre } = frame(DISPLAYS[i], aspect)
  const distance = 6.5
  return [x + NORMAL[0] * distance, 1.75, z + NORMAL[1] * distance, WALL_YAW, 0, FOV(width / aspect, distance), 0.5 - centre, 0]
}

/** Views for the current window shape, plus the point each move passes through. */
export function buildPath(aspect) {
  const views = [heroView(aspect), [-1.2, 1.75, 8.3, -1.1, 0, 52, 0, -0.03], ...PROJECTS.map((_, i) => projectView(i, aspect))]
  const mids = views.slice(1).map((b, i) => {
    const a = views[i]
    const m = a.map((v, k) => (v + b[k]) / 2)
    if (i === 0) { m[0] = -3.4; m[2] = 10.4; m[3] = -0.5 }        // walk around the assistant, never through it
    if (i >= FIRST_PROJECT) { m[2] += 0.7; m[3] = -0.62; m[5] += 5; m[6] = 0 } // turn to the next wall before arriving
    return m
  })
  return { views, mids }
}

/** Quadratic curve through a, m, b. */
export function viewAt({ views, mids }, pos, out) {
  const i = clamp(Math.floor(pos), 0, views.length - 2)
  const t = pos - i
  const a = views[i], b = views[i + 1], m = mids[i]
  for (let k = 0; k < 8; k++) {
    const c = 2 * m[k] - (a[k] + b[k]) / 2
    out[k] = (1 - t) * (1 - t) * a[k] + 2 * (1 - t) * t * c + t * t * b[k]
  }
  return out
}

// ── Stepping up to a display, to use the project in its frame ──
const NEAR_FOV = 38
export const NEAR = { top: 84, bottom: 84, side: 32 } // room around the frame, in px

export function nearView(i, w, h) {
  const d = DISPLAYS[i]
  const [x, y, z] = d.at(0.5)
  const share = Math.min((h - NEAR.top - NEAR.bottom) / h, ((w - 2 * NEAR.side) / w) * (w / h) * (d.h / d.w)) // of the window height
  const distance = d.h / share / 2 / Math.tan((NEAR_FOV * Math.PI) / 360)
  return [x + NORMAL[0] * distance, y, z + NORMAL[1] * distance, WALL_YAW, 0, NEAR_FOV, 0, (NEAR.bottom - NEAR.top) / 2 / h]
}

// ── Where the assistant stands while it shows the visitor around ──
/** The point on the floor that appears at `across` (0 left, 1 right) in a view, `depth` metres away. */
function floorPoint([x, , z, yaw, , fov, sx], aspect, across, depth) {
  const side = (across - 0.5 + sx) * 2 * Math.tan((fov * Math.PI) / 360) * aspect * depth
  return { x: x - Math.sin(yaw) * depth + Math.cos(yaw) * side, z: z - Math.cos(yaw) * depth - Math.sin(yaw) * side }
}
const facing = (from, [x, , z]) => Math.atan2(x - from.x, z - from.z)

export function guideSpots(views, aspect) {
  return views.map((v, i) => {
    if (i === 0) return null // the hero has its own place
    const at = floorPoint(v, aspect, i === 1 ? 0.27 : 0.2, i === 1 ? 4.4 : 5.1)
    return { ...at, yaw: facing(at, v) + 0.22, aside: floorPoint(v, aspect, -0.35, 3) }
  })
}

const LEAVES_HERO = 0.55 // by now the camera has turned away from the place where the assistant waited
const mix = (a, b, t) => a + (b - a) * t

/** Where the assistant is for a camera position, or null for its place in the hero. `here` is 1 when it is with the visitor. */
export function guideAt(spots, pos, here) {
  if (pos < LEAVES_HERO || here < 0.001) return null
  const i = clamp(Math.floor(pos), 1, spots.length - 1)
  let x, z, yaw
  const a = spots[i], b = spots[i + 1]
  if (pos < 1) {
    const t = smoother((pos - LEAVES_HERO) / (1 - LEAVES_HERO))
    x = mix(a.aside.x, a.x, t); z = mix(a.aside.z, a.z, t); yaw = a.yaw + (1 - t) * 0.9
  } else if (!b || pos === i) {
    ({ x, z, yaw } = a)
  } else {
    const t = smoother(clamp((pos - i) * 1.22, 0, 1)) // a little ahead of the camera
    const bow = Math.sin(Math.PI * t)
    x = mix(a.x, b.x, t); z = mix(a.z, b.z, t) + 1.5 * bow // around the end of the wall
    yaw = mix(a.yaw, b.yaw, t) + 1.15 * bow // turned the way it walks
  }
  const s = spots[i], out = 1 - smoother(clamp(here, 0, 1))
  return { x: mix(x, s.aside.x, out), z: mix(z, s.aside.z, out), yaw: yaw - out * 0.6 }
}
