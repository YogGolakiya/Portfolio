import { Download } from 'lucide-react'
import { EDUCATION, PERSONAL, SKILLS } from '../../data/portfolio'

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="section border-t border-[var(--line)] bg-[var(--bg-2)]">
      <div className="wrap grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-4" data-reveal>
          <img
            src="/work/portrait.webp"
            alt="Yog Golakiya in Downtown Dubai at night"
            width="720"
            height="900"
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-[var(--radius-l)] object-cover object-[50%_72%] sm:aspect-[4/5]"
          />
        </div>

        <div className="lg:col-span-8">
          <h2 id="about-title" className="text-heading font-semibold" data-reveal>About me</h2>
          <div className="mt-6 max-w-[44rem] space-y-5 text-lead text-[var(--text-2)]" data-reveal>
            <p>
              I'm Yog, a full-stack web developer in Dubai. I started in a product team in Surat, then spent two years
              building for freelance clients in e-commerce, automotive and construction.
            </p>
            <p>
              I like owning the whole path: what people need on screen, what the server must guarantee, and how it
              holds up on a mid-range phone. I'm also studying for a Master of Digital Transformation, which keeps the
              business reason for a product in view.
            </p>
          </div>

          <div className="mt-12 grid gap-12 md:grid-cols-2" data-reveal>
            <div>
              <h3 className="text-subtitle font-semibold">Skills</h3>
              <dl className="mt-4 space-y-3">
                {SKILLS.map(s => (
                  <div key={s.group} className="grid grid-cols-[88px_minmax(0,1fr)] gap-3">
                    <dt className="text-[var(--text-3)]">{s.group}</dt>
                    <dd>{s.items.join(', ')}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h3 className="text-subtitle font-semibold">Education</h3>
              <ul className="mt-4 space-y-5">
                {EDUCATION.map(e => (
                  <li key={e.degree}>
                    <p>{e.degree}</p>
                    <p className="text-[var(--text-2)]">{e.school}</p>
                    <p className="text-small text-[var(--text-3)]">{e.period}</p>
                  </li>
                ))}
              </ul>
              <a href={PERSONAL.cv} download className="link-ext mt-6">Download resume <Download size={16} aria-hidden="true" /></a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
