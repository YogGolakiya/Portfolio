import { useState } from 'react'
import { ArrowRight, Check, Copy, FileText, Github, Linkedin, Phone } from 'lucide-react'
import { PERSONAL, SERVICES } from '../../data/portfolio'
import { canSend, mailtoLink, sendMessage } from '../../lib/sendMessage'

const EMPTY = { name: '', email: '', need: SERVICES[0].title, message: '' }

export default function Contact() {
  const [copied, setCopied] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [status, setStatus] = useState('idle') // idle | sending | sent | opened | failed
  const set = key => e => setForm(f => ({ ...f, [key]: e.target.value }))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(PERSONAL.email)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* clipboard blocked: the address is still a link */ }
  }

  const submit = async e => {
    e.preventDefault()
    if (status === 'sending') return
    if (!canSend) {
      window.location.href = mailtoLink(PERSONAL.email, form)
      setStatus('opened')
      return
    }
    setStatus('sending')
    try {
      await sendMessage(form)
      setForm(EMPTY)
      setStatus('sent')
    } catch {
      setStatus('failed')
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-title" className="section border-t border-[var(--line)] bg-[var(--bg-2)]">
      <div className="wrap grid gap-12 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-6" data-reveal>
          <h2 id="contact-title" className="text-heading font-semibold">Let's build something remarkable.</h2>
          <p className="mt-6 max-w-[34rem] text-lead text-[var(--text-2)]">
            A few lines are enough: what it is for, who will use it and when you need it.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-x-4 gap-y-3">
            <a href={`mailto:${PERSONAL.email}`} className="link-ext break-all text-subtitle">{PERSONAL.email}</a>
            <button type="button" onClick={copy} className="btn btn-small" aria-label="Copy email address">
              {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>

          <ul className="mt-6 flex flex-wrap gap-x-7 gap-y-2">
            <li><a className="link-ext" href={`tel:${PERSONAL.phone.replace(/\s/g, '')}`}><Phone size={16} aria-hidden="true" /> {PERSONAL.phone}</a></li>
            <li><a className="link-ext" href={PERSONAL.linkedin} target="_blank" rel="noreferrer"><Linkedin size={16} aria-hidden="true" /> LinkedIn</a></li>
            <li><a className="link-ext" href={PERSONAL.github} target="_blank" rel="noreferrer"><Github size={16} aria-hidden="true" /> GitHub</a></li>
            <li><a className="link-ext" href={PERSONAL.cv} download><FileText size={16} aria-hidden="true" /> Resume</a></li>
          </ul>
        </div>

        <form onSubmit={submit} data-reveal className="space-y-5 lg:col-span-6" aria-label="Project enquiry">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block"><span className="field-label">Your name</span>
              <input className="field" name="name" autoComplete="name" required value={form.name} onChange={set('name')} />
            </label>
            <label className="block"><span className="field-label">Email</span>
              <input className="field" type="email" name="email" autoComplete="email" required value={form.email} onChange={set('email')} />
            </label>
          </div>
          <label className="block"><span className="field-label">What do you need?</span>
            <select className="field" name="need" value={form.need} onChange={set('need')}>
              {SERVICES.map(s => <option key={s.title}>{s.title}</option>)}
              <option>A role or collaboration</option>
              <option>Something else</option>
            </select>
          </label>
          <label className="block"><span className="field-label">About the project</span>
            <textarea className="field min-h-[132px] resize-y" name="message" required value={form.message} onChange={set('message')} />
          </label>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
            <button type="submit" className="btn btn-primary" aria-disabled={status === 'sending'}>
              {status === 'sending' ? 'Sending' : canSend ? 'Send message' : 'Continue in email'}
              <ArrowRight size={16} className="btn-arrow" aria-hidden="true" />
            </button>
            {!canSend && status === 'idle' && <p className="text-small text-[var(--text-3)]">Opens your email app with this message filled in.</p>}
          </div>
          <p role="status" className="text-small text-[var(--text-2)] empty:hidden">
            {status === 'sent' && 'Message sent. I will reply by email.'}
            {status === 'opened' && `Your email app should now be open. If it is not, write to ${PERSONAL.email}.`}
            {status === 'failed' && <>The message was not sent. Your text is still here. <a className="link-ext" href={mailtoLink(PERSONAL.email, form)}>Send it by email instead</a></>}
          </p>
        </form>
      </div>
    </section>
  )
}
