import { ChevronLeft, ChevronRight, Hand } from 'lucide-react'
import { openDemo, setPlan, stepSlide, useHall } from '../../lib/hall'

/** Everything a visitor can do with a display. Scrolling never changes it. */
export default function SlideControls({ project: p, className = '' }) {
  const index = useHall(s => s.slides[p.id])
  const plan = useHall(s => !!s.plans[p.id])
  return (
    <div role="group" aria-label={`${p.title} display`} className={`slide-controls ${className}`}>
      <button type="button" className="slide-step" aria-label={`Previous ${p.title} picture`} onClick={() => stepSlide(p, -1)}><ChevronLeft size={20} aria-hidden="true" /></button>
      <button type="button" className="slide-step" aria-label={`Next ${p.title} picture`} onClick={() => stepSlide(p, 1)}><ChevronRight size={20} aria-hidden="true" /></button>
      <p aria-live="polite">{plan ? 'Blueprint' : <><span className="slide-count">{index + 1} / {p.slides.length}</span> {p.slides[index].title}</>}</p>
      <span className="slide-more">
        <button type="button" role="switch" aria-checked={plan} className="plan-switch" onClick={() => setPlan(p.id, !plan)}><i aria-hidden="true" />How it's built</button>
        {p.demo && <button type="button" className="btn btn-small" onClick={() => openDemo(p.id)}><Hand size={17} aria-hidden="true" /> Try it</button>}
      </span>
    </div>
  )
}
