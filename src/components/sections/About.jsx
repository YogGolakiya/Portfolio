import SectionHead from '../ui/SectionHead'

const FACTS = [
  ['based', 'Dubai, UAE'],
  ['focus', 'Product engineering · applied AI'],
  ['studying', 'MSc Digital Transformation, UOWD'],
  ['languages', 'English · Hindi · Gujarati'],
]

export default function About() {
  return (
    <section id="about" aria-labelledby="about-title" className="section">
      <div className="wrap">
        <SectionHead index="02" path="about" id="about-title" title={<>Full cycle,<br />end to end.</>} />

        <div className="grid gap-12 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] lg:gap-20">
          <figure className="relative self-start" data-reveal>
            <div className="overflow-hidden rounded-[var(--radius-l)] border border-[var(--line-2)]">
              <img
                src="/work/portrait.jpg"
                alt="Yog Golakiya in Downtown Dubai at night"
                width="856"
                height="900"
                loading="lazy"
                decoding="async"
                className="aspect-[4/5] w-full object-cover object-[50%_70%] saturate-[0.85]"
              />
            </div>
            <figcaption className="mt-3 flex items-center justify-between font-mono text-[11.5px] text-[var(--text-3)]">
              <span>fig. 01 — Downtown Dubai</span>
              <span className="text-[var(--orange)]">● available</span>
            </figcaption>
          </figure>

          <div className="space-y-6 text-[18px] leading-[1.75] text-[var(--text-2)]">
            <p data-reveal>
              <span className="text-[var(--text)]">I'm Yog — a full-stack software engineer in Dubai.</span>{' '}
              After a BCA in Surat, I spent a year at Goyani Technologies building React and Node.js apps used by 10K+ people a month.
              That's where I learned to care about bundle size, test coverage, and what a good code review catches.
            </p>
            <p data-reveal>
              From 2024 I worked independently: 6+ production apps for e-commerce, automotive, and construction clients, with payments,
              bookings, and deploy pipelines included. In 2026 I followed that with 25+ CMS websites on a remote contract through a Dubai freelance company.
            </p>
            <p data-reveal>
              I think about products end to end — what the interface needs, what the API and data model must guarantee, how it performs on a
              mid-range phone, and how it ships. Lately that includes LLMs: I've built three AI products on the Gemini API, and I'm pursuing an MSc in
              Digital Transformation at the University of Wollongong in Dubai to go deeper on data and security.
            </p>

            <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--line)] pt-0 sm:grid-cols-2" data-reveal>
              {FACTS.map(([k, v]) => (
                <div key={k} className="bg-[var(--bg)] px-5 py-4">
                  <dt className="font-mono text-[11.5px] uppercase tracking-[0.14em] text-[var(--text-3)]">{k}</dt>
                  <dd className="mt-1 text-[15px] text-[var(--text)]">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>
    </section>
  )
}
