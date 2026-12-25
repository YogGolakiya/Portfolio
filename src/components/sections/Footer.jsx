import { ArrowUp } from 'lucide-react'
import { Wordmark } from '../brand/YogMark'
import { PERSONAL } from '../../data/portfolio'

export default function Footer() {
  return (
    <footer className="border-t border-[var(--line)]">
      <div className="wrap flex flex-col gap-8 py-10 md:flex-row md:items-center md:justify-between">
        <div>
          <Wordmark size={24} />
          <p className="mt-3 font-mono text-[12px] text-[var(--text-3)]">© 2026 Yog Golakiya · Dubai, UAE · Built with React, R3F &amp; GSAP</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap items-center gap-6 font-mono text-[13px] text-[var(--text-2)]">
          <a href={PERSONAL.github} target="_blank" rel="noreferrer" className="hover:text-[var(--cyan)]">GitHub ↗</a>
          <a href={PERSONAL.linkedin} target="_blank" rel="noreferrer" className="hover:text-[var(--cyan)]">LinkedIn ↗</a>
          <a href={`mailto:${PERSONAL.email}`} className="hover:text-[var(--cyan)]">Email</a>
          <a href={PERSONAL.cv} download className="hover:text-[var(--cyan)]">Resume (PDF)</a>
          <a href="#top" className="grid h-9 w-9 place-items-center rounded-md border border-[var(--line-2)] hover:border-[var(--cyan)] hover:text-[var(--cyan)]" aria-label="Back to top">
            <ArrowUp size={15} aria-hidden="true" />
          </a>
        </nav>
      </div>
    </footer>
  )
}
