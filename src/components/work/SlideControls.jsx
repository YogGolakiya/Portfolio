import { ChevronLeft, ChevronRight } from 'lucide-react'

/** Back and next for the pictures on a display. Scrolling never changes them. */
export default function SlideControls({ project: p, index, onStep, className = '' }) {
  const n = p.slides.length
  return (
    <div role="group" aria-label={`${p.title} pictures`} className={`slide-controls ${className}`}>
      <button type="button" aria-label={`Previous ${p.title} picture`} onClick={() => onStep(-1)}><ChevronLeft size={20} aria-hidden="true" /></button>
      <button type="button" aria-label={`Next ${p.title} picture`} onClick={() => onStep(1)}><ChevronRight size={20} aria-hidden="true" /></button>
      <p aria-live="polite"><span className="slide-count">{index + 1} / {n}</span> {p.slides[index].title}</p>
    </div>
  )
}
