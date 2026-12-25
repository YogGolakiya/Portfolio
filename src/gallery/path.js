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
