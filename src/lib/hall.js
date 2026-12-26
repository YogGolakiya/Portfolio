import { useSyncExternalStore } from 'react'
import { PROJECTS } from '../data/portfolio'

// What every display currently shows, and who is showing the visitor around. The 3D hall, the plain
// project list, the project pages and the guide all read and change this one state.
let state = {
  slides: Object.fromEntries(PROJECTS.map(p => [p.id, 0])),
  plans: {},      // project id → true while its blueprint is over the picture
  demo: null,     // project id of the open demo
  frame: null,    // in the 3D hall: the rectangle of the display the visitor has stepped up to
  guide: null,    // { stop, line, auto, paused, reply }: see lib/guide.js
}
const listeners = new Set()

export const getHall = () => state
export function setHall(change) {
  const next = { ...state, ...(typeof change === 'function' ? change(state) : change) }
  if (Object.keys(next).every(k => next[k] === state[k])) return
  state = next
  listeners.forEach(fn => fn())
}
export const onHall = fn => { listeners.add(fn); return () => listeners.delete(fn) }
export function useHall(pick) { return useSyncExternalStore(onHall, () => pick(state)) }

export const setSlide = (id, slide) => setHall(s => ({ slides: { ...s.slides, [id]: slide }, plans: { ...s.plans, [id]: false } }))
export const stepSlide = (p, by) => setSlide(p.id, (state.slides[p.id] + by + p.slides.length) % p.slides.length)
export const setPlan = (id, on) => setHall(s => ({ plans: { ...s.plans, [id]: on } }))
/** Show a picture by its number, or 'plan' for the blueprint. */
export const show = (id, what) => (what === 'plan' ? setPlan(id, true) : setSlide(id, what))
export const openDemo = id => setHall({ demo: id })
export const closeDemo = () => setHall({ demo: null })
