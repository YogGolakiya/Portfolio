import { ArrowRight } from 'lucide-react'
import { Link } from '../../lib/router'
import { PERSONAL } from '../../data/portfolio'

export function HeroHead() {
  return (
    <div>
      <p className="rise text-lead font-semibold" style={{ '--i': 0 }}>{PERSONAL.name}</p>
      <p className="rise text-[var(--text-2)]" style={{ '--i': 0 }}>{PERSONAL.role} in {PERSONAL.location}</p>
      <h1 className="mt-5 text-display font-semibold">
        {PERSONAL.headline.map((line, i) => <span key={line} className="rise block" style={{ '--i': i + 1 }}>{line} </span>)}
      </h1>
    </div>
  )
}

export function HeroBody({ exploreLabel = 'Explore the gallery' }) {
  return (
    <div>
      <p className="rise max-w-[34em] text-lead text-[var(--text-2)]" style={{ '--i': 4 }}>{PERSONAL.pitch}</p>
      <div className="rise mt-8 flex flex-wrap gap-3" style={{ '--i': 5 }}>
        <Link to="/#work" className="btn btn-primary">{exploreLabel} <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></Link>
        <Link to="/#contact" className="btn">Start a project</Link>
      </div>
    </div>
  )
}
