import { ArrowRight, Play } from 'lucide-react'
import { startGuide } from '../../lib/guide'
import { TOUR_SECONDS } from '../../data/guide'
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
      <div className="rise mt-7 flex flex-wrap gap-3" style={{ '--i': 5 }}>
        <Link to="/#work" className="btn btn-primary">{exploreLabel} <ArrowRight size={18} className="btn-arrow" aria-hidden="true" /></Link>
        <button type="button" className="btn" onClick={() => startGuide()}>Walk with my assistant</button>
      </div>
      <p className="rise mt-3" style={{ '--i': 6 }}>
        <button type="button" className="link-ext" onClick={() => startGuide({ auto: true })}><Play size={16} aria-hidden="true" /> Short on time? Take the {TOUR_SECONDS}-second tour</button>
      </p>
    </div>
  )
}
