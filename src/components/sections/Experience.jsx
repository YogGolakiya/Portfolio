import SectionHead from '../ui/SectionHead'
import { EXPERIENCE } from '../../data/portfolio'

// Highlight numeric outcomes (e.g. 62, 94, 45%, 20K+, 4.2s) so results scan quickly
function withMetrics(text) {
  return text.split(/(\d+(?:\.\d+)?(?:K\+|\+|%|s\b)?)/g).map((part, i) =>
    /^\d/.test(part) ? <strong key={i} className="font-medium text-[var(--text)]">{part}</strong> : part,
  )
}

export default function Experience() {
  return (
    <section id="experience" aria-labelledby="exp-title" className="section">
      <div className="wrap">
        <SectionHead
          index="05"
          path="experience"
          id="exp-title"
          title="Where I've shipped."
          lede="Three roles since 2023 — in-house, independent, and contract. Numbers stay with the role they came from."
        />

        <ol className="relative">
          {EXPERIENCE.map((x, i) => (
            <li
              key={x.period}
              data-reveal
              className="grid gap-4 border-t border-[var(--line)] py-10 md:grid-cols-[220px_minmax(0,1fr)] md:gap-10"
            >
              <div>
                <p className="font-mono text-[13px] text-[var(--text)]">{x.period}</p>
                <p className="mt-1 font-mono text-[12px] text-[var(--text-3)]">{x.place}</p>
                {i === 0 && <span className="chip mt-3 border-[rgba(255,138,61,0.4)] text-[var(--orange)]">most recent</span>}
              </div>
              <div>
                <h3 className="font-display text-[clamp(22px,2.2vw,28px)] font-semibold tracking-[-0.02em]">{x.role}</h3>
                <p className="mt-1 text-[15px] text-[var(--cyan)]">{x.org}</p>
                <ul className="mt-5 space-y-3">
                  {x.points.map(pt => (
                    <li key={pt} className="relative pl-6 text-[16px] leading-[1.65] text-[var(--text-2)]">
                      <span className="absolute left-0 top-[0.62em] h-px w-3 bg-[var(--cyan)]" aria-hidden="true" />
                      {withMetrics(pt)}
                    </li>
                  ))}
                </ul>
                <ul className="mt-6 flex flex-wrap gap-1.5" aria-label="Tools">
                  {x.stack.map(s => <li key={s} className="chip">{s}</li>)}
                </ul>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
