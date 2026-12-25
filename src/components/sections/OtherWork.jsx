import { Github } from 'lucide-react'
import SectionHead from '../ui/SectionHead'
import ExtLink from '../ui/ExtLink'
import { OTHER_WORK } from '../../data/portfolio'

const meta = a => [a.type, a.period].filter(Boolean).join(', ')

function Links({ item: a }) {
  if (!a.live && !a.code) return null
  return (
    <p className="mt-3 flex flex-wrap gap-x-6">
      {a.live && <ExtLink href={a.live} label={`${a.title} live site (opens in a new tab)`}>Live site</ExtLink>}
      {a.code && <ExtLink href={a.code} icon={Github} label={`${a.title} code on GitHub (opens in a new tab)`}>Code</ExtLink>}
    </p>
  )
}

export default function OtherWork() {
  const shown = OTHER_WORK.filter(a => a.image)
  const tools = OTHER_WORK.filter(a => !a.image)
  return (
    <section id="other-work" aria-labelledby="other-title" className="section bg-[var(--bg-2)]">
      <div className="wrap">
        <SectionHead id="other-title" title="Other work" lede="Client websites, smaller products and study projects." />

        <ul className="grid gap-x-10 gap-y-14 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map(a => (
            <li key={a.title} data-reveal>
              <div className="framed framed-small">
                <img src={`/work/${a.image}.webp`} alt={a.alt} width="960" height="600" loading="lazy" decoding="async" className="block aspect-[16/10] h-auto w-full object-cover object-top" />
              </div>
              <h3 className="mt-6 text-subtitle font-semibold">{a.title}</h3>
              <p className="text-small text-[var(--text-3)]">{meta(a)}</p>
              <p className="mt-2.5 text-[var(--text-2)]">{a.desc}</p>
              <p className="mt-2 text-small text-[var(--text-3)]">{a.stack.join(', ')}</p>
              <Links item={a} />
            </li>
          ))}
        </ul>

        <h3 className="mt-20 text-title font-semibold" data-reveal>AI tools and studies</h3>
        <ul className="mt-8 grid gap-x-10 border-t border-[var(--line-2)] lg:grid-cols-3" data-reveal>
          {tools.map(a => (
            <li key={a.title} className="border-b border-[var(--line)] py-6 lg:border-0">
              <h4 className="text-subtitle font-semibold">{a.title}</h4>
              <p className="text-small text-[var(--text-3)]">{meta(a)}</p>
              <p className="mt-2.5 text-[var(--text-2)]">{a.desc}</p>
              <p className="mt-2 text-small text-[var(--text-3)]">{a.stack.join(', ')}</p>
              <Links item={a} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
