import SectionHead from '../ui/SectionHead'
import { CAPABILITIES } from '../../data/portfolio'

export default function Capabilities() {
  return (
    <section id="capabilities" aria-labelledby="cap-title" className="section border-t border-[var(--line)] bg-[var(--bg-2)]">
      <div className="wrap">
        <SectionHead
          index="04"
          path="capabilities"
          id="cap-title"
          title="What I work with."
          lede="Tools I use in shipped work, grouped by where they sit in a product. The second line in each group is familiar, not daily."
        />
        <div className="grid gap-px overflow-hidden rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--line)] md:grid-cols-2 xl:grid-cols-5">
          {CAPABILITIES.map((c, i) => (
            <div key={c.group} className="flex flex-col bg-[var(--bg-2)] p-6" data-reveal>
              <p className="font-mono text-[11.5px] text-[var(--text-3)]">
                <span className={i === 3 ? 'text-[var(--orange)]' : 'text-[var(--cyan)]'}>{String(i + 1).padStart(2, '0')}</span> ─
              </p>
              <h3 className="mt-3 font-display text-[21px] font-semibold leading-tight">{c.group}</h3>
              <ul className="mt-5 space-y-2 text-[15px] text-[var(--text)]">
                {c.core.map(t => <li key={t}>{t}</li>)}
              </ul>
              {c.also.length > 0 && (
                <p className="mt-auto pt-6 text-[13.5px] text-[var(--text-3)]">
                  <span className="font-mono text-[11px] uppercase tracking-[0.12em]">also · </span>{c.also.join(', ')}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
