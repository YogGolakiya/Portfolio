import { useEffect } from 'react'
import { ArrowLeft, ArrowRight, ArrowUpRight, Hand } from 'lucide-react'
import { Face } from '../components/brand/Logo'
import Blueprint from '../components/work/Blueprint'
import ProjectWall, { Wall } from '../components/work/Wall'
import { openDemo } from '../lib/hall'
import { returnToGallery } from '../lib/displayTransition'
import { Link } from '../lib/router'
import { PROJECTS } from '../data/portfolio'

const plainClick = e => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey

function Screens({ project: p }) {
  return (
    <section aria-labelledby="screens" className="wrap section">
      <h2 id="screens" className="text-title font-semibold" data-reveal>A closer look</h2>
      <div className="mt-10 space-y-16">
        {p.gallery.map(g => (
          <figure key={g.caption} data-reveal>
            <ProjectWall project={g.shots ? { slides: [g] } : p} slide={g.slide} sizes="(min-width: 1240px) 960px, 86vw" />
            <figcaption className="mt-4 text-[var(--text-2)]">{g.caption}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  )
}

export default function ProjectPage({ project: p }) {
  const next = PROJECTS[(PROJECTS.indexOf(p) + 1) % PROJECTS.length]

  useEffect(() => {
    const previous = document.title
    document.title = `${p.title} · Yog Golakiya`
    return () => { document.title = previous }
  }, [p])

  const back = e => { if (plainClick(e)) { e.preventDefault(); returnToGallery(p.id) } }

  return (
    <article className="pt-28 md:pt-32">
      <header className="wrap">
        <Link to={`/#${p.id}`} onClick={back} className="link-ext"><ArrowLeft size={16} aria-hidden="true" /> Back to the gallery</Link>
        <p className="mt-9 flex items-center gap-2.5 text-[var(--text-2)]"><Face size={20} still /> {p.type}</p>
        <h1 className="mt-3 text-heading font-semibold">{p.title}</h1>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-12 gap-y-7">
          <p className="max-w-[40rem] text-lead">{p.summary}</p>
          <div className="flex flex-wrap gap-3">
            {p.demo && <button type="button" className="btn btn-primary" onClick={() => openDemo(p.id)}><Hand size={18} aria-hidden="true" /> Try it here</button>}
            {p.live && <a href={p.live} target="_blank" rel="noreferrer" className={`btn ${p.demo ? '' : 'btn-primary'}`}>Open live demo <ArrowUpRight size={18} aria-hidden="true" /></a>}
          </div>
        </div>
      </header>

      <div className="wrap-wide mt-12"><ProjectWall project={p} sizes="(min-width: 1240px) 1100px, 86vw" eager travels /></div>
      <p className="wrap mt-5 text-small text-[var(--text-2)]"><span className="block max-w-[52rem]">{p.note}</span></p>

      <div className="wrap grid gap-x-16 gap-y-14 pt-20 lg:grid-cols-12">
        <div className="space-y-12 lg:col-span-7">
          <section aria-labelledby="problem" data-reveal>
            <h2 id="problem" className="text-title font-semibold">The problem</h2>
            <p className="mt-4 text-lead text-[var(--text-2)]">{p.problem}</p>
          </section>
          <section aria-labelledby="solution" data-reveal>
            <h2 id="solution" className="text-title font-semibold">What I built</h2>
            <p className="mt-4 text-lead text-[var(--text-2)]">{p.solution}</p>
          </section>
        </div>
        <dl className="divide-y divide-[var(--line)] self-start border-y border-[var(--line)] lg:col-span-5" data-reveal>
          <div className="py-5"><dt className="text-small text-[var(--text-3)]">My part</dt><dd className="mt-1">{p.role}</dd></div>
          <div className="py-5"><dt className="text-small text-[var(--text-3)]">Built with</dt><dd className="mt-1">{p.stack.join(', ')}</dd></div>
          <div className="py-5"><dt className="text-small text-[var(--text-3)]">Code</dt><dd className="mt-1">{p.code ? <a className="link-ext" href={p.code} target="_blank" rel="noreferrer">View on GitHub</a> : 'Private'}</dd></div>
        </dl>
      </div>

      <section aria-labelledby="steps" className="mt-24 bg-[var(--bg-2)]">
        <div className="wrap section">
          <h2 id="steps" className="text-title font-semibold" data-reveal>{p.slides[0].shots[0].phone ? 'How it came together' : 'How it works'}</h2>
          <ol className="steps mt-10" data-reveal>
            {p.steps.map((s, i) => (
              <li key={s.title}>
                <span className="steps-mark" aria-hidden="true">{i + 1}</span>
                <h3 className="text-subtitle font-semibold">{s.title}</h3>
                <p className="mt-2 text-[var(--text-2)]">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section aria-labelledby="built" className="wrap pt-[var(--section)]">
        <h2 id="built" className="text-title font-semibold" data-reveal>How it's built</h2>
        <div className="mt-10" data-reveal><Wall><Blueprint project={p} className="framed" /></Wall></div>
      </section>

      <Screens project={p} />

      <section aria-labelledby="features" className="wrap pb-[var(--section)]">
        <h2 id="features" className="text-title font-semibold" data-reveal>Key features</h2>
        <dl className="mt-8 grid gap-x-12 gap-y-9 border-t border-[var(--line)] pt-9 sm:grid-cols-2 lg:grid-cols-3" data-reveal>
          {p.features.map(f => (
            <div key={f.title}>
              <dt className="text-subtitle font-semibold">{f.title}</dt>
              <dd className="mt-2 text-[var(--text-2)]">{f.text}</dd>
            </div>
          ))}
        </dl>
      </section>

      {p.photos && (
        <p className="wrap pb-16 text-small text-[var(--text-2)]">
          Photos in the sample menu, cropped to fit:{' '}
          {p.photos.map((x, i) => (
            <span key={x.file}>
              {i > 0 && ', '}
              <a className="underline underline-offset-4" href={`https://commons.wikimedia.org/wiki/File:${x.file}`} target="_blank" rel="noreferrer">{x.title}</a> by {x.by}{' '}
              (<a className="underline underline-offset-4" href={x.terms} target="_blank" rel="noreferrer">{x.licence}</a>)
            </span>
          ))}.
        </p>
      )}

      <nav aria-label="Next project" className="border-t border-[var(--line)] bg-[var(--bg-2)]">
        <Link to={`/projects/${next.id}`} className="wrap group flex items-center justify-between gap-8 py-14">
          <span>
            <span className="text-[var(--text-2)]">Next project</span>
            <span className="mt-1 block text-heading font-semibold [font-stretch:110%]">{next.title}</span>
          </span>
          <ArrowRight size={36} className="shrink-0 transition-transform duration-300 group-hover:translate-x-2" aria-hidden="true" />
        </Link>
      </nav>
    </article>
  )
}
