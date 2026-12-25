import { ArrowRight } from 'lucide-react'
import { CURRENT_ROLE, PERSONAL } from '../../data/portfolio'
import { Link } from '../../lib/router'

export default function HeroCopy() {
  return (
    <div>
      <p className="hero-reveal text-small text-[var(--text-2)]">
        <span className="text-[var(--text)]">{PERSONAL.name}</span>
        {' · '}{CURRENT_ROLE ? `${CURRENT_ROLE.role} at ${CURRENT_ROLE.org}` : `${PERSONAL.role} in Dubai`}
      </p>

      {/* The label keeps the headline whole for screen readers; the lines are only for the entrance */}
      <h1 className="mt-5 text-display font-bold" aria-label={PERSONAL.headline}>
        {['I design and build', 'complete web', 'products.'].map(line => (
          <span key={line} aria-hidden="true" className="block overflow-hidden pb-[0.12em] -mb-[0.12em]">
            <span className="hero-line block">{line}</span>
          </span>
        ))}
      </h1>

      <p className="hero-reveal mt-7 max-w-[35rem] text-lead text-[var(--text-2)]">{PERSONAL.pitch}</p>

      <div className="hero-reveal mt-9 flex flex-wrap gap-3">
        <Link to="/#contact" className="btn btn-primary">
          Start a project <ArrowRight size={16} className="btn-arrow" aria-hidden="true" />
        </Link>
        <Link to="/#work" className="btn">See the work</Link>
      </div>

      <p className="hero-reveal mt-7 flex items-center gap-2.5 text-small text-[var(--text-2)]">
        <span className="h-2 w-2 rounded-full bg-[var(--orange)]" aria-hidden="true" />
        {PERSONAL.availability}, in Dubai or remote
      </p>
    </div>
  )
}
