import { useEffect } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import ProjectVisual from '../components/work/ProjectVisual'
import Picture from '../components/ui/Picture'
import { returnToGallery } from '../lib/displayTransition'
import { Link } from '../lib/router'
import { PROJECTS } from '../data/portfolio'

export default function ProjectPage({ project: p }) {
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length]

  useEffect(() => {
    const previous = document.title
    document.title = `${p.title} · Yog Golakiya`
    return () => { document.title = previous }
  }, [p])

  return (
    <article className="pb-[var(--section)] pt-28 md:pt-36">
      <div className="wrap">
        <Link to={`/#${p.id}`} onClick={e => { if (e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) { e.preventDefault(); returnToGallery(p.id) } }} className="link-ext"><ArrowLeft size={16} aria-hidden="true" /> Back to the gallery</Link>

        <header className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="text-small text-[var(--text-3)]">{p.type}</p>
            <h1 className="mt-3 text-heading font-semibold">{p.title}</h1>
            <p className="mt-5 max-w-[42rem] text-lead text-[var(--text-2)]">{p.summary}</p>
          </div>
          <div className="lg:col-span-4 lg:justify-self-end">
            {p.live
              ? <a href={p.live} target="_blank" rel="noreferrer" className="btn btn-primary">Open live demo <ArrowRight size={16} className="btn-arrow" aria-hidden="true" /></a>
              : <Link to="/#contact" className="btn btn-primary">Ask for a walkthrough <ArrowRight size={16} className="btn-arrow" aria-hidden="true" /></Link>}
          </div>
        </header>

        <div className="mt-12">
          <ProjectVisual project={p} sizes="(min-width: 1240px) 1100px, 90vw" eager travels />
        </div>
        <p className="mt-5 max-w-[46rem] text-small text-[var(--text-2)]">{p.note}</p>

        <div className="mt-16 grid gap-12 lg:grid-cols-12 lg:gap-14">
          <div className="space-y-10 lg:col-span-7">
            <section aria-labelledby="problem">
              <h2 id="problem" className="text-title font-semibold">The problem</h2>
              <p className="mt-4 text-lead text-[var(--text-2)]">{p.problem}</p>
            </section>
            <section aria-labelledby="solution">
              <h2 id="solution" className="text-title font-semibold">What I built</h2>
              <p className="mt-4 text-lead text-[var(--text-2)]">{p.solution}</p>
            </section>
          </div>
          <dl className="space-y-7 self-start rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--surface)] p-7 lg:col-span-5">
            <div><dt className="text-small text-[var(--text-3)]">My part</dt><dd className="mt-1.5">{p.role}</dd></div>
            <div><dt className="text-small text-[var(--text-3)]">Built with</dt><dd className="mt-1.5">{p.stack.join(', ')}</dd></div>
            <div><dt className="text-small text-[var(--text-3)]">Code</dt><dd className="mt-1.5">Private. Happy to walk through it on a call.</dd></div>
          </dl>
        </div>

        <section aria-labelledby="features" className="mt-20">
          <h2 id="features" className="text-title font-semibold">Key features</h2>
          <dl className="mt-8 grid gap-x-12 gap-y-8 border-t border-[var(--line)] pt-8 sm:grid-cols-2 lg:grid-cols-3">
            {p.features.map(f => (
              <div key={f.title}>
                <dt className="text-subtitle font-semibold">{f.title}</dt>
                <dd className="mt-2 text-[var(--text-2)]">{f.text}</dd>
              </div>
            ))}
          </dl>
        </section>

        {p.gallery.length > 0 && (
          <section aria-label="More screens" className="mt-20 grid gap-8 lg:grid-cols-2">
            {p.gallery.map(g => (
              <figure key={g.src}>
                <div className="project-visual" style={{ background: p.surface }}>
                  <Picture name={g.src} alt={g.alt} w={g.w} h={g.h} sizes="(min-width: 1024px) 540px, 90vw" className="block h-auto w-full rounded-[var(--radius-s)]" />
                </div>
                <figcaption className="mt-3 text-small text-[var(--text-2)]">{g.caption}</figcaption>
              </figure>
            ))}
          </section>
        )}

        <nav aria-label="Next project" className="mt-24 border-t border-[var(--line)] pt-10">
          <Link to={`/projects/${next.id}`} className="group flex items-center justify-between gap-6">
            <span>
              <span className="text-small text-[var(--text-3)]">Next project</span>
              <span className="mt-1 block font-display text-title font-semibold transition-colors group-hover:text-[var(--accent)]">{next.title}</span>
            </span>
            <ArrowRight size={28} className="shrink-0 transition-transform duration-300 group-hover:translate-x-1.5" aria-hidden="true" />
          </Link>
        </nav>
      </div>
    </article>
  )
}
