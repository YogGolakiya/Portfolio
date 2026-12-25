import { Github } from 'lucide-react'
import SectionHead from '../ui/SectionHead'
import ExtLink from '../ui/ExtLink'
import { OTHER_WORK } from '../../data/portfolio'

function Row({ item: a }) {
  return (
    <li className="grid gap-4 py-6 md:grid-cols-[132px_minmax(0,1fr)_auto] md:items-center md:gap-7">
      <div className="hidden overflow-hidden rounded-[var(--radius-s)] border border-[var(--line)] md:block">
        {a.image
          ? <img src={`/work/${a.image}.webp`} alt={a.alt} width="400" height="250" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover object-top" />
          : <div className="grid aspect-[16/10] place-items-center bg-[var(--surface)] font-display text-xl font-semibold text-[var(--text-3)]" aria-hidden="true">{a.title.split(' ').map(w => w[0]).join('').slice(0, 3)}</div>}
      </div>
      <div>
        <h3 className="text-subtitle font-semibold">{a.title}</h3>
        <p className="mt-0.5 text-small text-[var(--text-3)]">{[a.type, a.period].filter(Boolean).join(' · ')}</p>
        <p className="mt-2 max-w-[42rem] text-[var(--text-2)]">{a.desc}</p>
        <p className="mt-1.5 text-small text-[var(--text-3)]">{a.stack.join(', ')}</p>
      </div>
      {(a.live || a.code) && (
        <div className="flex gap-5 md:flex-col md:items-end md:gap-1">
          {a.live && <ExtLink href={a.live} label={`${a.title} live site (opens in a new tab)`}>Live site</ExtLink>}
          {a.code && <ExtLink href={a.code} icon={Github} label={`${a.title} code on GitHub (opens in a new tab)`}>Code</ExtLink>}
        </div>
      )}
    </li>
  )
}

export default function OtherWork() {
  const recent = OTHER_WORK.filter(a => !a.older)
  const older = OTHER_WORK.filter(a => a.older)
  return (
    <section id="other-work" aria-labelledby="other-title" className="section border-t border-[var(--line)]">
      <div className="wrap">
        <SectionHead id="other-title" title="Other work" lede="Client websites, smaller products and study projects." />
        <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]" data-reveal>
          {recent.map(a => <Row key={a.title} item={a} />)}
        </ul>
        <details className="disclosure mt-6">
          <summary>Show {older.length} older projects</summary>
          <ul className="mt-2 divide-y divide-[var(--line)] border-b border-[var(--line)]">
            {older.map(a => <Row key={a.title} item={a} />)}
          </ul>
        </details>
      </div>
    </section>
  )
}
