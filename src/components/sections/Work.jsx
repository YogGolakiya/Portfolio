import { useState } from 'react'
import { ArrowUpRight, Github, Mail } from 'lucide-react'
import SectionHead from '../ui/SectionHead'
import { FEATURED, SHIPPED, ARCHIVE, PERSONAL } from '../../data/portfolio'

const TYPE_STYLE = {
  'Client':           'text-[var(--orange)] border-[rgba(255,138,61,0.4)]',
  'Personal':         'text-[var(--cyan)] border-[rgba(62,224,255,0.35)]',
  'Personal product': 'text-[var(--cyan)] border-[rgba(62,224,255,0.35)]',
  'Academic / R&D':   'text-[var(--text-2)] border-[var(--line-2)]',
}

function TypeBadge({ type }) {
  return <span className={`chip ${TYPE_STYLE[type] ?? ''}`}>{type}</span>
}

function ExtLink({ href, children, icon: Icon = ArrowUpRight, label }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="link-ext" aria-label={label}>
      {children} <Icon size={14} aria-hidden="true" />
    </a>
  )
}

// Subtle pointer tilt — fine pointers only, never on keyboard focus
function useTilt() {
  const onMove = e => {
    if (e.pointerType !== 'mouse') return
    const r = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width - 0.5
    const y = (e.clientY - r.top) / r.height - 0.5
    e.currentTarget.style.transform = `perspective(900px) rotateX(${(-y * 3).toFixed(2)}deg) rotateY(${(x * 4).toFixed(2)}deg)`
  }
  const onLeave = e => { e.currentTarget.style.transform = '' }
  return { onPointerMove: onMove, onPointerLeave: onLeave }
}

/** A labelled system sketch — explicitly a diagram, not a fake screenshot. */
function FlowSketch({ flow, index }) {
  return (
    <figure className="relative flex h-full min-h-[260px] flex-col justify-between overflow-hidden rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--bg-2)] p-6">
      <div className="lab-grid absolute inset-0 opacity-70" aria-hidden="true" />
      <figcaption className="relative flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-3)]">
        <span>system sketch</span><span>p.{String(index + 1).padStart(2, '0')}</span>
      </figcaption>
      <ol className="relative mt-8 flex flex-1 flex-col justify-around gap-4 border-l border-dashed border-[var(--line-2)] pl-5">
        {flow.map((stepLabel, i) => (
          <li key={stepLabel} className="relative flex items-center gap-3">
            <span className="absolute -left-[23px] h-px w-[18px] bg-[var(--line-2)]" aria-hidden="true" />
            <span
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-[5px] border font-mono text-[11px] ${
                i === flow.length - 1 ? 'border-[var(--orange)] text-[var(--orange)]' : 'border-[var(--line-2)] text-[var(--cyan)]'
              }`}
              aria-hidden="true"
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="font-mono text-[13.5px] text-[var(--text)]">{stepLabel}</span>
          </li>
        ))}
      </ol>
    </figure>
  )
}

function Featured() {
  return (
    <div className="space-y-6">
      {FEATURED.map((p, i) => (
        <article
          key={p.id}
          aria-labelledby={`feat-${p.id}`}
          data-reveal
          className="grid gap-8 rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--surface)] p-6 transition-colors hover:border-[var(--line-2)] md:p-9 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,0.75fr)]"
        >
          <div>
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <TypeBadge type={p.type} />
              <span className="font-mono text-[12px] text-[var(--text-3)]">{p.kicker}</span>
            </div>
            <h3 id={`feat-${p.id}`} className="font-display text-[clamp(30px,3.4vw,46px)] font-semibold leading-[1.02] tracking-[-0.03em]">
              {p.title}
            </h3>
            <p className="mt-2 font-mono text-[12.5px] text-[var(--text-3)]">role — {p.role}</p>

            <dl className="mt-7 grid gap-6 sm:grid-cols-2">
              <div>
                <dt className="eyebrow mb-2">problem</dt>
                <dd className="text-[15.5px] text-[var(--text-2)]">{p.problem}</dd>
              </div>
              <div>
                <dt className="eyebrow mb-2">solution</dt>
                <dd className="text-[15.5px] text-[var(--text-2)]">{p.solution}</dd>
              </div>
            </dl>

            <ul className="mt-7 flex flex-wrap gap-2" aria-label="Stack">
              {p.stack.map(s => <li key={s} className="chip">{s}</li>)}
            </ul>

            <div className="mt-7 flex flex-wrap items-center gap-5">
              {p.links.length > 0
                ? p.links.map(l => <ExtLink key={l.href} href={l.href}>{l.label}</ExtLink>)
                : (
                  <>
                    <span className="font-mono text-[12px] text-[var(--text-3)]">Demo & repo on request</span>
                    <a
                      className="link-ext"
                      href={`mailto:${PERSONAL.email}?subject=${encodeURIComponent(`About ${p.title}`)}`}
                    >
                      Ask about {p.title} <Mail size={14} aria-hidden="true" />
                    </a>
                  </>
                )}
            </div>
          </div>
          <FlowSketch flow={p.flow} index={i} />
        </article>
      ))}
    </div>
  )
}

function ShippedCard({ p }) {
  const tilt = useTilt()
  return (
    <article
      aria-labelledby={`ship-${p.title}`}
      data-reveal
      className="group flex flex-col overflow-hidden rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--surface)] transition-[transform,border-color] duration-300 will-change-transform hover:border-[var(--line-2)]"
      {...tilt}
    >
      <div className="relative overflow-hidden border-b border-[var(--line)]">
        <img
          src={p.image}
          alt={p.alt}
          loading="lazy"
          decoding="async"
          width="1400"
          height="812"
          className="aspect-[16/10] w-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex flex-1 flex-col p-6">
        <div className="mb-3 flex items-center justify-between gap-3">
          <TypeBadge type={p.type} />
          <span className="font-mono text-[12px] text-[var(--text-3)]">{p.period}</span>
        </div>
        <h3 id={`ship-${p.title}`} className="font-display text-[24px] font-semibold tracking-[-0.02em]">{p.title}</h3>
        <p className="mt-2 flex-1 text-[15px] text-[var(--text-2)]">{p.desc}</p>
        <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Stack">
          {p.stack.map(s => <li key={s} className="chip">{s}</li>)}
        </ul>
        <div className="mt-6 flex flex-wrap gap-5">
          {p.live && <ExtLink href={p.live} label={`${p.title} live site (opens in new tab)`}>Live site</ExtLink>}
          {p.code && <ExtLink href={p.code} icon={Github} label={`${p.title} source code on GitHub (opens in new tab)`}>Code</ExtLink>}
        </div>
      </div>
    </article>
  )
}

const FILTERS = ['All', 'Client', 'Personal', 'Academic / R&D']

function Archive() {
  const [filter, setFilter] = useState('All')
  const items = filter === 'All' ? ARCHIVE : ARCHIVE.filter(a => a.type === filter)

  return (
    <div className="mt-24">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-5" data-reveal>
        <div>
          <p className="eyebrow mb-2"><b>03.c</b> / archive</p>
          <h3 className="font-display text-[28px] font-semibold tracking-[-0.02em]">More completed work</h3>
        </div>
        <div role="group" aria-label="Filter archive" className="flex flex-wrap gap-2">
          {FILTERS.map(f => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => setFilter(f)}
              className={`rounded-full border px-3.5 py-1.5 font-mono text-[12px] transition-colors ${
                filter === f ? 'border-[var(--cyan)] bg-[var(--cyan-dim)] text-[var(--cyan)]' : 'border-[var(--line-2)] text-[var(--text-2)] hover:text-[var(--text)]'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <p className="sr-only" role="status">Showing {items.length} {items.length === 1 ? 'project' : 'projects'}</p>
      <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
        {items.map(a => (
          <li key={a.title} className="grid gap-5 py-6 md:grid-cols-[180px_minmax(0,1fr)_auto] md:items-center">
            <div className="overflow-hidden rounded-[8px] border border-[var(--line)] bg-[var(--bg-2)]">
              {a.image
                ? <img src={a.image} alt={a.alt} loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover object-top" />
                : <div className="lab-grid grid aspect-[16/10] place-items-center font-mono text-[11px] text-[var(--text-3)]">research</div>}
            </div>
            <div>
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <h4 className="font-display text-[19px] font-semibold">{a.title}</h4>
                <TypeBadge type={a.type} />
                <span className="font-mono text-[12px] text-[var(--text-3)]">{a.period}</span>
              </div>
              <p className="text-[15px] text-[var(--text-2)]">{a.desc}</p>
              <p className="mt-2 font-mono text-[12px] text-[var(--text-3)]">{a.stack.join(' · ')}</p>
            </div>
            <div className="flex gap-5 md:flex-col md:items-end md:gap-2">
              {a.live && <ExtLink href={a.live} label={`${a.title} live (opens in new tab)`}>Live</ExtLink>}
              {a.code && <ExtLink href={a.code} icon={Github} label={`${a.title} code on GitHub (opens in new tab)`}>Code</ExtLink>}
              {!a.live && !a.code && <span className="font-mono text-[12px] text-[var(--text-3)]">Private</span>}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="section">
      <div className="wrap">
        <SectionHead
          index="03"
          path="selected-work"
          id="work-title"
          title={<>Products I've<br />designed &amp; built.</>}
          lede="Three AI products first, then client and personal work that is live today. Every card says what kind of work it was."
        />

        <p className="eyebrow mb-6" data-reveal><b>03.a</b> / ai products</p>
        <Featured />

        <p className="eyebrow mb-6 mt-24" data-reveal><b>03.b</b> / shipped to production</p>
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {SHIPPED.map(p => <ShippedCard key={p.title} p={p} />)}
        </div>

        <Archive />
      </div>
    </section>
  )
}
