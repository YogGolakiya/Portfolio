import SectionHead from '../ui/SectionHead'
import { Link } from '../../lib/router'
import { EXPERTISE, PROCESS } from '../../data/portfolio'

export default function Expertise() {
  return (
    <section id="expertise" aria-labelledby="expertise-title" className="section">
      <div className="wrap">
        <SectionHead id="expertise-title" title="What I build" lede="I work across design, code and launch, so nothing gets lost between them." />

        <ul className="border-t border-[var(--line-2)]">
          {EXPERTISE.map(s => (
            <li key={s.title} data-reveal className="service">
              <h3 className="text-title font-semibold">{s.title}</h3>
              <div>
                <p className="text-[var(--text-2)]">{s.text}</p>
                <p className="mt-2">See: <Link to={s.to} className="link-ext">{s.proof}</Link></p>
              </div>
              <div className="framed framed-small service-shot" aria-hidden="true">
                <img src={`/work/${s.image}.webp`} alt="" width="800" height="500" loading="lazy" decoding="async" />
              </div>
            </li>
          ))}
        </ul>

        <h3 className="mt-20 text-title font-semibold" data-reveal>How I work</h3>
        <ol className="steps mt-9" data-reveal>
          {PROCESS.map((p, i) => (
            <li key={p.title}>
              <span className="steps-mark" aria-hidden="true">{i + 1}</span>
              <h4 className="text-subtitle font-semibold">{p.title}</h4>
              <p className="mt-2 text-[var(--text-2)]">{p.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
