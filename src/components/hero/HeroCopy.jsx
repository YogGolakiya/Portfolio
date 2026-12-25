import { ArrowDownRight, Download, Mail } from 'lucide-react'
import { PERSONAL } from '../../data/portfolio'

export default function HeroCopy() {
  return (
    <div className="hero-copy">
      <p className="hero-reveal eyebrow flex items-center gap-2.5 mb-6">
        <span className="relative flex h-2 w-2" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-[var(--cyan)] opacity-60 motion-safe:animate-ping" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-[var(--cyan)]" />
        </span>
        <span>{PERSONAL.location} · {PERSONAL.status}</span>
      </p>

      <h1 className="hero-reveal font-display font-bold leading-[0.92] tracking-[-0.045em] text-[clamp(52px,7.4vw,112px)]">
        Yog<br />Golakiya
      </h1>

      <p className="hero-reveal mt-5 font-mono text-[15px] tracking-[0.02em] text-[var(--cyan)]">
        {PERSONAL.role}
      </p>

      <p className="hero-reveal mt-4 max-w-[34rem] text-[17px] leading-[1.65] text-[var(--text-2)]">
        {PERSONAL.pitch}
      </p>

      <div className="hero-reveal mt-9 flex flex-wrap gap-3">
        <a href="#work" className="btn btn-primary">
          View selected work <ArrowDownRight size={16} aria-hidden="true" />
        </a>
        <a href={PERSONAL.cv} download className="btn">
          <Download size={15} aria-hidden="true" /> Download resume
        </a>
        <a href="#contact" className="btn">
          <Mail size={15} aria-hidden="true" /> Contact
        </a>
      </div>
    </div>
  )
}
