import { useEffect, useState } from 'react'
import { Download, Menu, X } from 'lucide-react'
import { Wordmark } from '../brand/YogMark'
import { PERSONAL } from '../../data/portfolio'

const LINKS = [
  { id: 'work',         label: 'Work' },
  { id: 'capabilities', label: 'Capabilities' },
  { id: 'experience',   label: 'Experience' },
  { id: 'about',        label: 'About' },
  { id: 'contact',      label: 'Contact' },
]
const TRACKED = ['top', 'proof', 'about', 'work', 'capabilities', 'experience', 'education', 'contact']

export default function Nav({ ready = true }) {
  const [active, setActive] = useState('top')
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    const io = new IntersectionObserver(
      entries => entries.forEach(e => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    const observe = () => TRACKED.forEach(id => { const el = document.getElementById(id); el && io.observe(el) })
    observe()
    const t = setTimeout(observe, 800) // hero mounts lazily in some modes
    return () => { window.removeEventListener('scroll', onScroll); io.disconnect(); clearTimeout(t) }
  }, [])

  useEffect(() => {
    if (!open) return
    const onKey = e => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const path = active === 'top' ? '' : active

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background,border-color] duration-300 ${
        scrolled || open ? 'border-b border-[var(--line)] bg-[rgba(10,11,13,0.86)] backdrop-blur-md' : 'border-b border-transparent'
      }`}
    >
      <nav aria-label="Primary" className="wrap flex h-16 items-center gap-6">
        <a href="#top" className="shrink-0 rounded-md" aria-label="YOG. — back to top">
          {ready ? <Wordmark size={26} /> : <span className="wm" style={{ fontSize: 26, visibility: "hidden" }}>YOG<span className="wm-l wm-dot" /></span>}
        </a>

        {/* Command-style location indicator */}
        <p className="hidden font-mono text-[12.5px] text-[var(--text-3)] lg:block" aria-live="polite">
          <span className="text-[var(--orange)]">❯</span> cd ~/yog/<span className="text-[var(--text)]">{path}</span>
          <span className="ml-0.5 inline-block h-[13px] w-[7px] translate-y-[2px] bg-[var(--cyan)] motion-safe:animate-[blink_1.1s_steps(1)_infinite]" aria-hidden="true" />
        </p>

        <ul className="ml-auto hidden items-center gap-1 md:flex">
          {LINKS.map(l => (
            <li key={l.id}>
              <a
                href={`#${l.id}`}
                aria-current={active === l.id ? 'location' : undefined}
                className={`relative rounded-md px-3 py-2 text-[14px] transition-colors ${
                  active === l.id ? 'text-[var(--text)]' : 'text-[var(--text-2)] hover:text-[var(--text)]'
                }`}
              >
                {l.label}
                <span
                  className={`absolute inset-x-3 -bottom-px h-px origin-left bg-[var(--cyan)] transition-transform duration-300 ${active === l.id ? 'scale-x-100' : 'scale-x-0'}`}
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>

        <a href={PERSONAL.cv} download className="btn ml-2 hidden h-9 px-3 text-[12.5px] md:inline-flex">
          <Download size={14} aria-hidden="true" /> Resume
        </a>

        <button
          type="button"
          className="ml-auto grid h-10 w-10 place-items-center rounded-md border border-[var(--line-2)] md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(o => !o)}
        >
          {open ? <X size={18} /> : <Menu size={18} />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="wrap pb-6 md:hidden">
          <ul className="flex flex-col divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {LINKS.map(l => (
              <li key={l.id}>
                <a href={`#${l.id}`} onClick={() => setOpen(false)} className="flex items-center justify-between py-4 text-[17px]">
                  {l.label} <span className="font-mono text-[12px] text-[var(--text-3)]">~/{l.id}</span>
                </a>
              </li>
            ))}
          </ul>
          <a href={PERSONAL.cv} download className="btn btn-primary mt-5 w-full justify-center">
            <Download size={15} aria-hidden="true" /> Download resume
          </a>
        </div>
      )}
    </header>
  )
}
