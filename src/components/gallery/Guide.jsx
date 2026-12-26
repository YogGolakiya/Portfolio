import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Hand, Pause, Play, X } from 'lucide-react'
import { Face } from '../brand/Logo'
import { WALK } from '../../data/guide'
import { openDemo, useHall } from '../../lib/hall'
import { ask, neighbour, pauseTour, step, stopGuide, visit } from '../../lib/guide'

const ASK = ['Show me your React work', 'Something with AI']

/** Is the visitor still inside the 3D hall? Below it, the assistant's words move to the corner of the window. */
function useInHall(gallery) {
  const [inside, setInside] = useState(gallery)
  useEffect(() => {
    const hall = gallery && document.querySelector('.exhibition')
    if (!hall) { setInside(false); return }
    const io = new IntersectionObserver(([x]) => setInside(x.isIntersecting), { rootMargin: '-60% 0px 0px 0px' })
    io.observe(hall)
    return () => io.disconnect()
  }, [gallery])
  return inside
}

/** Moves the 60-second tour on. The bar shows how long this line stays. */
function useTour(guide) {
  const bar = useRef(null)
  const demo = useHall(s => !!s.demo)
  const { stop, line, auto, paused } = guide
  const spent = useRef({ key: '', ms: 0 })
  useEffect(() => {
    if (!auto) return
    const key = `${stop}-${line}`
    if (spent.current.key !== key) spent.current = { key, ms: 0 }
    const total = WALK[stop].lines[line].tour * 1000
    const paint = () => bar.current?.style.setProperty('--done', Math.min(1, spent.current.ms / total))
    paint()
    if (paused || demo) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      if (!document.hidden) spent.current.ms += now - last
      last = now
      paint()
      if (spent.current.ms < total) return
      clearInterval(id)
      if (neighbour(guide, 1)) step(1)
      else pauseTour(true)
    }, 100)
    return () => clearInterval(id)
  }, [stop, line, auto, paused, demo]) // eslint-disable-line react-hooks/exhaustive-deps
  return bar
}

function Panel({ guide, inHall }) {
  const { stop, line, auto, paused, reply } = guide
  const place = WALK[stop]
  const now = place.lines[line]
  const bar = useTour(guide)
  const box = useRef(null)
  const [question, setQuestion] = useState('')
  const back = neighbour(guide, -1), on = neighbour(guide, 1)
  const project = place.lines[0].show !== undefined

  useEffect(() => { box.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open]')) stopGuide() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const submit = e => {
    e.preventDefault()
    if (!question.trim()) return
    ask(question)
    setQuestion('')
  }

  return (
    <aside ref={box} tabIndex={-1} aria-label="Your guide" className="guide" data-hall={inHall} data-path={inHall && !!place.path}>
      <header>
        <Face size={26} />
        <p>{auto ? '60-second tour' : place.name}</p>
        {auto && on && <button type="button" className="guide-icon" aria-label={paused ? 'Continue the tour' : 'Pause the tour'} onClick={() => pauseTour(!paused)}>{paused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}</button>}
        <button type="button" className="guide-icon" aria-label="Walk alone" title="Walk alone" onClick={stopGuide}><X size={18} aria-hidden="true" /></button>
      </header>
      {auto && <div ref={bar} className="guide-bar" aria-hidden="true"><i /></div>}

      <p key={`${stop}-${line}-${reply}`} className="guide-say" aria-live="polite">{reply ?? now.say}</p>

      {now.choices && !auto && !reply && (
        <ul className="guide-choices">
          {WALK.filter(s => s.lines[0].show !== undefined).map(s => <li key={s.id}><button type="button" onClick={() => visit({ project: s.id, show: 0 })}>{s.name}</button></li>)}
          {ASK.map(q => <li key={q}><button type="button" onClick={() => ask(q)}>{q}</button></li>)}
        </ul>
      )}

      {!(now.choices && !auto && !reply) && <div className="guide-steps">
        <button type="button" className="btn btn-small" disabled={!back} aria-label="Back" onClick={() => step(-1)}><ArrowLeft size={17} aria-hidden="true" /></button>
        {on && <button type="button" className="btn btn-small btn-primary" onClick={() => step(1)}>Next <ArrowRight size={17} aria-hidden="true" /></button>}
        {project && (now.demo || (reply && place.id !== 'kgb-pravasi-companion')) && <button type="button" className="btn btn-small" onClick={() => openDemo(place.id)}><Hand size={17} aria-hidden="true" /> Try it</button>}
        {!on && <button type="button" className="btn btn-small btn-primary" onClick={stopGuide}>Finish</button>}
      </div>}

      {!auto && (
        <form onSubmit={submit} className="guide-ask">
          <input value={question} onChange={e => setQuestion(e.target.value)} placeholder="Ask, or say what to see" aria-label="Ask the guide" enterKeyHint="go" />
          <button type="submit" aria-label="Ask" disabled={!question.trim()}><ArrowRight size={18} aria-hidden="true" /></button>
        </form>
      )}
    </aside>
  )
}

export default function Guide({ gallery }) {
  const guide = useHall(s => s.guide)
  const inHall = useInHall(gallery)
  useEffect(() => {
    if (!guide) return
    document.documentElement.dataset.guide = 'on' // the message button steps aside
    return () => { delete document.documentElement.dataset.guide }
  }, [!guide]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => stopGuide, []) // leaving the home page ends the walk
  return guide ? <Panel guide={guide} inHall={inHall} /> : null
}
