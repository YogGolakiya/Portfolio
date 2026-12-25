import { useRef } from 'react'
import SectionHead from '../ui/SectionHead'
import { EXPERIENCE } from '../../data/portfolio'
import { gsap, useGSAP } from '../../lib/gsap'

export default function Experience() {
  const list = useRef(null)

  // The line follows the reader down the timeline
  useGSAP(() => {
    gsap.matchMedia().add('(prefers-reduced-motion: no-preference)', () => {
      gsap.from('.timeline-line', { scaleY: 0, ease: 'none', scrollTrigger: { trigger: list.current, start: 'top 70%', end: 'bottom 70%', scrub: true } })
    })
  }, { scope: list })

  return (
    <section id="experience" aria-labelledby="exp-title" className="section bg-[var(--bg-2)]">
      <div className="wrap">
        <SectionHead id="exp-title" title="Experience" lede="Company, self-employed and contract work since 2023." />
        <ol ref={list} className="timeline">
          <li className="timeline-line" aria-hidden="true" role="presentation" />
          {EXPERIENCE.map(x => (
            <li key={x.period} className="timeline-item">
              <p className="timeline-when">{x.period}</p>
              <div>
                <h3 className="text-title font-semibold">{x.role}</h3>
                <p className="mt-1 text-lead text-[var(--text-2)]">{[x.org, x.place].filter(Boolean).join(', ')}</p>
                {x.points.length > 0 && (
                  <ul className="mt-5 max-w-[46rem] space-y-2.5 text-[var(--text-2)]">
                    {x.points.map(pt => <li key={pt} className="dash">{pt}</li>)}
                  </ul>
                )}
                {x.stack.length > 0 && <p className="mt-5 text-small text-[var(--text-3)]">{x.stack.join(', ')}</p>}
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
