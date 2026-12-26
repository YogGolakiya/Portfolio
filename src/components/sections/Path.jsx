import { useEffect, useRef, useState } from 'react'
import { CAREER } from '../../data/career'
import { WALK } from '../../data/guide'
import { useHall } from '../../lib/hall'

/** The career path without the 3D hall: a line of light down the page. Each stop opens its story. */
export default function Path() {
  const list = useRef(null)
  const [open, setOpen] = useState([CAREER.at(-1).id])

  // The guide opens the stop it talks about
  const told = useHall(s => s.guide && WALK[s.guide.stop].id)
  useEffect(() => { if (CAREER.some(c => c.id === told)) setOpen(o => (o.includes(told) ? o : [...o, told])) }, [told])

  // The light follows the reader down the line, also while a story opens
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const stops = [...list.current.children]
    const paint = () => {
      const light = window.innerHeight * 0.68
      stops.forEach(li => {
        const r = li.getBoundingClientRect()
        li.style.setProperty('--fill', Math.max(0, Math.min(1, (light - r.top - 30) / r.height)))
        li.dataset.lit = light > r.top + 30
      })
    }
    paint()
    const size = new ResizeObserver(paint)
    size.observe(list.current)
    window.addEventListener('scroll', paint, { passive: true })
    window.addEventListener('resize', paint)
    return () => { size.disconnect(); window.removeEventListener('scroll', paint); window.removeEventListener('resize', paint) }
  }, [])

  return (
    <section id="path" aria-labelledby="path-title" className="path">
      <div className="wrap">
        <h2 id="path-title" className="text-heading font-semibold">Career path</h2>
        <ol ref={list} className="path-line">
          {CAREER.map(c => {
            const on = open.includes(c.id)
            return (
              <li key={c.id} id={c.id}>
                <h3>
                  <button type="button" aria-expanded={on} aria-controls={`${c.id}-story`} onClick={() => setOpen(o => (on ? o.filter(x => x !== c.id) : [...o, c.id]))}>
                    <span className="path-year">{c.year}</span>
                    <span className="text-subtitle font-semibold">{c.title}</span>
                  </button>
                </h3>
                <div id={`${c.id}-story`} className="path-story" data-open={on} inert={on ? undefined : ''}><div>
                  <p className="text-small text-[var(--text-2)]">{c.period}</p>
                  <p className="mt-2 text-lead">{c.story}</p>
                  <p className="dash mt-3 text-[var(--text-2)]">{c.mark}</p>
                </div></div>
              </li>
            )
          })}
        </ol>
      </div>
    </section>
  )
}
