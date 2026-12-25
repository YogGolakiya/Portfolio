import { Download } from 'lucide-react'
import { Wall } from '../work/Wall'
import { EDUCATION, PERSONAL, SKILLS } from '../../data/portfolio'

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="section">
      <div className="wrap">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-center lg:gap-16">
          <div className="lg:col-span-5" data-reveal>
            <Wall>
              <div className="framed mx-auto w-[min(420px,88%)]">
                <img src="/work/portrait.webp" alt="Yog Golakiya in Downtown Dubai at night" width="856" height="900" loading="lazy" decoding="async" className="block h-auto w-full" />
              </div>
            </Wall>
          </div>
          <div className="lg:col-span-7" data-reveal>
            <h2 id="about-title" className="text-heading font-semibold">About me</h2>
            <p className="mt-7 text-[clamp(1.3rem,1.9vw,1.65rem)] leading-[1.4]">
              I like owning the whole path: what people need on screen, what the server must guarantee, and how it holds up on a mid-range phone.
            </p>
            <div className="mt-6 max-w-[40rem] space-y-4 text-lead text-[var(--text-2)]">
              <p>I'm Yog, a full-stack web developer in Dubai. I started in a product team in Surat, then spent two years building for freelance clients in e-commerce, automotive and construction.</p>
              <p>I'm also studying for a Master of Digital Transformation, which keeps the business reason for a product in view.</p>
            </div>
            <a href={PERSONAL.cv} download className="btn mt-8"><Download size={18} aria-hidden="true" /> Download resume</a>
          </div>
        </div>

        <div className="mt-20 grid gap-14 lg:grid-cols-12 lg:gap-16" data-reveal>
          <div className="lg:col-span-7">
            <h3 className="text-title font-semibold">Skills</h3>
            <dl className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {SKILLS.map(s => (
                <div key={s.group} className="grid grid-cols-[96px_minmax(0,1fr)] gap-4 py-4">
                  <dt className="font-semibold">{s.group}</dt>
                  <dd className="text-[var(--text-2)]">{s.items.join(', ')}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="lg:col-span-5">
            <h3 className="text-title font-semibold">Education</h3>
            <ul className="mt-6 divide-y divide-[var(--line)] border-y border-[var(--line)]">
              {EDUCATION.map(e => (
                <li key={e.degree} className="py-4">
                  <p className="font-semibold">{e.degree}</p>
                  <p className="mt-0.5 text-[var(--text-2)]">{e.school}</p>
                  <p className="mt-0.5 text-small text-[var(--text-3)]">{e.period}</p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
