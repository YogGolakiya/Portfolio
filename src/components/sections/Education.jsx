import SectionHead from '../ui/SectionHead'
import { EDUCATION } from '../../data/portfolio'

export default function Education() {
  return (
    <section id="education" aria-labelledby="edu-title" className="section border-t border-[var(--line)] bg-[var(--bg-2)]">
      <div className="wrap">
        <SectionHead index="06" path="education" id="edu-title" title="Education." />
        <div className="grid gap-6 md:grid-cols-2">
          {EDUCATION.map(e => (
            <article key={e.degree} data-reveal className="rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--bg)] p-7">
              <div className="mb-5 flex items-center justify-between gap-3">
                <span className="font-mono text-[12.5px] text-[var(--text-2)]">{e.period}</span>
                <span className={`chip ${e.status === 'Pursuing' ? 'border-[rgba(62,224,255,0.4)] text-[var(--cyan)]' : ''}`}>{e.status}</span>
              </div>
              <h3 className="font-display text-[24px] font-semibold leading-tight tracking-[-0.02em]">{e.degree}</h3>
              <p className="mt-1 text-[15px] text-[var(--text-2)]">{e.school}</p>
              {e.note && <p className="mt-4 font-mono text-[12.5px] text-[var(--text-3)]">{e.note}</p>}
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}
