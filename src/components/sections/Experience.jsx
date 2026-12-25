import SectionHead from '../ui/SectionHead'
import { EXPERIENCE } from '../../data/portfolio'

export default function Experience() {
  return (
    <section id="experience" aria-labelledby="exp-title" className="section">
      <div className="wrap">
        <SectionHead id="exp-title" title="Experience" lede="Company, freelance and contract work since 2023." />
        <div className="border-t border-[var(--line)]" data-reveal>
          {EXPERIENCE.map((x, i) => (
            <details key={x.period} open={i === 0} className="role group border-b border-[var(--line)]">
              <summary className="grid cursor-pointer gap-1 py-6 pr-10 md:grid-cols-12 md:items-baseline md:gap-8">
                <span className="text-small text-[var(--text-3)] md:col-span-3">{x.period}</span>
                <span className="md:col-span-9">
                  <span className="block font-display text-subtitle font-semibold">{x.role}</span>
                  <span className="mt-0.5 block text-[var(--text-2)]">{x.org} · {x.place}</span>
                </span>
              </summary>
              <div className="pb-8 md:grid md:grid-cols-12 md:gap-8">
                <div className="md:col-span-8 md:col-start-4">
                  <ul className="space-y-2.5 text-[var(--text-2)]">
                    {x.points.map(pt => <li key={pt} className="dash">{pt}</li>)}
                  </ul>
                  <p className="mt-5 text-small text-[var(--text-3)]">{x.stack.join(', ')}</p>
                </div>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
