import SectionHead from '../ui/SectionHead'
import { Link } from '../../lib/router'
import { PROCESS, SERVICES } from '../../data/portfolio'

export default function Services() {
  return (
    <section id="services" aria-labelledby="services-title" className="section border-y border-[var(--line)] bg-[var(--bg-2)]">
      <div className="wrap">
        <SectionHead id="services-title" title="What I can build for you" lede="One person from the first conversation to launch, so nothing gets lost between design and code." />

        <ul className="border-t border-[var(--line)]">
          {SERVICES.map(s => (
            <li key={s.title} data-reveal className="grid gap-2 border-b border-[var(--line)] py-7 md:grid-cols-12 md:items-baseline md:gap-8">
              <h3 className="text-subtitle font-semibold md:col-span-4">{s.title}</h3>
              <p className="text-[var(--text-2)] md:col-span-5">{s.text}</p>
              <p className="text-small text-[var(--text-3)] md:col-span-3 md:text-right">
                <Link to={s.to} className="link-ext">{s.proof}</Link>
              </p>
            </li>
          ))}
        </ul>

        <h3 className="mt-16 text-title font-semibold" data-reveal>How a project runs</h3>
        <ol className="mt-7 grid gap-x-10 gap-y-7 sm:grid-cols-2 lg:grid-cols-4" data-reveal>
          {PROCESS.map((p, i) => (
            <li key={p.title} className="border-t border-[var(--line-2)] pt-4">
              <p className="font-display font-semibold"><span className="mr-2 text-[var(--accent)]">{i + 1}</span>{p.title}</p>
              <p className="mt-2 text-[var(--text-2)]">{p.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
