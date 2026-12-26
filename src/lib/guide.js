import { WALK } from '../data/guide'
import { answer } from './answers'
import { getHall, setHall, show } from './hall'
import { navigate } from './router'

// The assistant who walks with the visitor. State: { stop, line, auto, paused, reply }.
//   stop, line   where we are in the script (data/guide.js)
//   auto         the 60-second tour: lines change on their own
//   reply        an answer to a question, shown until the visitor moves on

let heading = null // a stop we are walking to; passing other walls on the way does not change the script

const change = patch => setHall(s => (s.guide ? { guide: { ...s.guide, ...patch } } : s))

/** Bring the display in front of the visitor to what the assistant is talking about. */
function perform(stop, line) {
  const { id, lines } = WALK[stop]
  if (lines[line].show !== undefined) show(id, lines[line].show)
}

function walkTo(id) {
  heading = id
  navigate(`/#${id}`, { focus: false })
}

function goTo(stop, line, patch) {
  const from = getHall().guide
  setHall({ guide: { auto: false, paused: false, ...from, stop, line, reply: null, thinking: false, ...patch } })
  if (!from || from.stop !== stop || !atStop(WALK[stop].id)) walkTo(WALK[stop].id)
  perform(stop, line)
}

const atStop = id => {
  const el = document.getElementById(id)
  return !!el && Math.abs(el.getBoundingClientRect().top - parseFloat(getComputedStyle(el).scrollMarginTop)) < 4
}

export function startGuide({ auto = false } = {}) {
  if (auto) WALK.forEach(s => { if (s.lines[0].show !== undefined) show(s.id, s.lines[0].show) })
  setHall({ demo: null })
  goTo(0, 0, { auto, paused: false })
}
export const stopGuide = () => { heading = null; setHall({ guide: null }) }

/** The next or previous line. Returns null at either end. In the tour, only the lines marked for it. */
export function neighbour({ stop, line, auto }, by) {
  let s = stop, l = line
  for (;;) {
    l += by
    if (l < 0 || l >= WALK[s].lines.length) {
      s += by
      if (!WALK[s]) return null
      l = by > 0 ? 0 : WALK[s].lines.length - 1
    }
    if (!auto || WALK[s].lines[l].tour) return { stop: s, line: l }
  }
}
export function step(by) {
  const g = getHall().guide
  if (!g) return
  const n = neighbour(g, by)
  if (n) goTo(n.stop, n.line)
}

export const pauseTour = paused => { if (getHall().guide?.auto) change({ paused }) }

let thought = 0
/** Answer a question after a moment of thought, and walk to the wall or section that shows it. */
export function ask(text) {
  clearTimeout(thought)
  change({ reply: 'Let me think.', thinking: true, auto: false })
  thought = setTimeout(() => {
    if (!getHall().guide?.thinking) return
    const { say, go } = answer(text)
    change({ thinking: false })
    if (go) visit(go, say)
    else change({ reply: say })
  }, 750)
}

export function visit(go, say = null) {
  const id = go.project ?? go.section
  const stop = WALK.findIndex(s => s.id === id)
  if (go.project) show(id, go.show)
  if (getHall().guide) {
    const line = Math.max(0, stop < 0 ? 0 : WALK[stop].lines.findIndex(l => l.show === go.show))
    change({ auto: false, reply: say, ...(stop < 0 ? {} : { stop, line }) })
  }
  walkTo(id)
}

/** The visitor walked on without us: follow, and speak about the wall they stopped at. */
export function arrivedAt(id) {
  if (heading) { if (heading === id) heading = null; return }
  const g = getHall().guide
  const stop = WALK.findIndex(s => s.id === id)
  if (!g || stop < 0 || stop === g.stop) return
  setHall({ guide: { ...g, stop, line: 0, reply: null, thinking: false, paused: true } })
  perform(stop, 0)
}

// Any sign that the visitor takes over: stop heading somewhere, and hold the tour
export function onTakeOver() { heading = null; if (!getHall().guide?.paused) pauseTour(true) }
