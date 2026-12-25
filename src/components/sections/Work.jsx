import { ArrowRight } from 'lucide-react'
import SectionHead from '../ui/SectionHead'
import ExtLink from '../ui/ExtLink'
import ProjectVisual from '../work/ProjectVisual'
import { Link } from '../../lib/router'
import { PROJECTS } from '../../data/portfolio'

function ProjectPanel({ project: p, flip }) {
  return (
    <article id={p.id} aria-labelledby={`project-${p.id}`} className="project-panel grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-14">
      <Link
        to={`/projects/${p.id}`}
        tabIndex={-1}
        aria-hidden="true"
        className={`project-media block lg:col-span-7 ${flip ? 'lg:order-2' : ''}`}
      >
        <ProjectVisual project={p} sizes="(min-width: 1240px) 640px, (min-width: 1024px) 55vw, 90vw" />
      </Link>

      <div className="lg:col-span-5">
        <p className="text-small text-[var(--text-3)]">{p.type}</p>
        <h3 id={`project-${p.id}`} className="mt-2 text-title font-semibold">{p.title}</h3>
        <p className="mt-4 text-lead text-[var(--text)]">{p.summary}</p>

        <ul className="mt-6 space-y-2.5 text-[var(--text-2)]">
          {p.highlights.map(h => <li key={h} className="dash">{h}</li>)}
        </ul>

        <p className="mt-6 text-small text-[var(--text-2)]">
          <span className="text-[var(--text)]">My part: </span>{p.role}
        </p>
        <p className="mt-3 text-small text-[var(--text-3)]">{p.stack.join(', ')}</p>

        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link to={`/projects/${p.id}`} className="btn" aria-label={`View the ${p.title} project`}>
            View project <ArrowRight size={16} className="btn-arrow" aria-hidden="true" />
          </Link>
          {p.live && <ExtLink href={p.live} label={`${p.title} live demo (opens in a new tab)`}>Live demo</ExtLink>}
        </div>
      </div>
    </article>
  )
}

export default function Work({ onWalk }) {
  return (
    <section id="work" aria-labelledby="work-title" className="section">
      <div className="wrap">
        <SectionHead
          id="work-title"
          title="Selected projects"
          lede="Three products that show how I think and build. Each one says what is real, what is a demo and what I did."
        />
        {onWalk && <button type="button" onClick={onWalk} className="btn -mt-4 mb-12">Walk through the gallery instead</button>}
        <div className="space-y-20 lg:space-y-32">
          {PROJECTS.map((p, i) => <ProjectPanel key={p.id} project={p} flip={i % 2 === 1} />)}
        </div>
      </div>
    </section>
  )
}
