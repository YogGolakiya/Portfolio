import { useState } from 'react'
import { ArrowUpRight, Check, Copy, Github, Linkedin, Phone } from 'lucide-react'
import { PERSONAL } from '../../data/portfolio'

export default function Contact() {
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState({ name: '', message: '' })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PERSONAL.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked — the mailto link still works */ }
  }

  const compose = e => {
    e.preventDefault()
    const subject = form.name ? `Hello from ${form.name}` : 'Hello from your portfolio'
    window.location.href = `mailto:${PERSONAL.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(form.message)}`
  }

  const field = 'w-full rounded-[var(--radius-s)] border border-[var(--line-2)] bg-[var(--bg)] px-4 py-3 text-[15px] text-[var(--text)] placeholder:text-[var(--text-3)] focus:border-[var(--cyan)] focus:outline-none'

  return (
    <section id="contact" aria-labelledby="contact-title" className="section relative overflow-hidden">
      <div className="lab-grid absolute inset-0" aria-hidden="true" />
      <div className="wrap relative grid gap-14 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)]">
        <div data-reveal>
          <p className="eyebrow mb-4"><b>07</b> / contact</p>
          <h2 id="contact-title" className="font-display text-[clamp(40px,6vw,88px)] font-semibold leading-[0.98] tracking-[-0.04em]">
            Let's build something<br /><span className="text-[var(--cyan)]">that ships.</span>
          </h2>
          <p className="mt-6 max-w-[34rem] text-[17px] text-[var(--text-2)]">
            I'm looking for Software Engineer roles in Dubai, and I'm happy to talk about freelance product work or a collaboration that fits.
          </p>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <a href={`mailto:${PERSONAL.email}`} className="font-display text-[clamp(20px,2.4vw,30px)] font-medium underline decoration-[var(--line-2)] decoration-1 underline-offset-[10px] hover:text-[var(--cyan)] hover:decoration-[var(--cyan)]">
              {PERSONAL.email}
            </a>
            <button type="button" onClick={copy} className="btn h-9 px-3 text-[12px]" aria-label="Copy email address">
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <ul className="mt-10 grid gap-3 sm:grid-cols-3">
            {[
              { href: PERSONAL.github, Icon: Github, label: 'GitHub', value: 'YogGolakiya' },
              { href: PERSONAL.linkedin, Icon: Linkedin, label: 'LinkedIn', value: 'yog-golakiya' },
              { href: `tel:${PERSONAL.phone.replace(/\s/g, '')}`, Icon: Phone, label: 'Phone', value: PERSONAL.phone },
            ].map(({ href, Icon, label, value }) => (
              <li key={label}>
                <a
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel="noreferrer"
                  className="group flex h-full items-center gap-3 rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--surface)] p-4 transition-colors hover:border-[var(--cyan)]"
                >
                  <Icon size={18} className="text-[var(--text-2)] group-hover:text-[var(--cyan)]" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--text-3)]">{label}</span>
                    <span className="block truncate text-[14.5px]">{value}</span>
                  </span>
                  {href.startsWith('http') && <ArrowUpRight size={14} className="ml-auto text-[var(--text-3)]" aria-hidden="true" />}
                </a>
              </li>
            ))}
          </ul>
        </div>

        <form onSubmit={compose} data-reveal className="self-end rounded-[var(--radius-l)] border border-[var(--line)] bg-[var(--surface)] p-7" aria-labelledby="compose-title">
          <p id="compose-title" className="font-display text-[20px] font-semibold">Quick note</p>
          <p className="mt-1 text-[13.5px] text-[var(--text-3)]">Opens your email app with the message ready to send.</p>
          <label className="mt-6 block">
            <span className="mb-1.5 block font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--text-2)]">Your name</span>
            <input className={field} value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} autoComplete="name" />
          </label>
          <label className="mt-4 block">
            <span className="mb-1.5 block font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--text-2)]">Message</span>
            <textarea
              className={`${field} min-h-[140px] resize-y`}
              value={form.message}
              onChange={e => setForm(f => ({ ...f, message: e.target.value }))}
              required
            />
          </label>
          <button type="submit" className="btn btn-primary mt-5 w-full justify-center">Write email <ArrowUpRight size={15} aria-hidden="true" /></button>
        </form>
      </div>
    </section>
  )
}
