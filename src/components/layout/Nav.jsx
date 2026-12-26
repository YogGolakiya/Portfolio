import { useEffect, useRef, useState } from 'react'
import { Menu, Volume2, VolumeX, X } from 'lucide-react'
import Logo from '../brand/Logo'
import ThemeSwitch from './ThemeSwitch'
import { Link } from '../../lib/router'
import { setSound, useSound } from '../../lib/sound'
import { PERSONAL } from '../../data/portfolio'

const LINKS = [
  { id: 'work',       label: 'Work' },
  { id: 'expertise',  label: 'Expertise' },
  { id: 'experience', label: 'Experience' },
  { id: 'about',      label: 'About' },
]
const TRACKED = ['top', 'proof', ...LINKS.map(l => l.id), 'other-work', 'contact']

/** Only in the 3D hall, where there is something to hear. */
function SoundSwitch() {
  const on = useSound()
  const Icon = on ? Volume2 : VolumeX
  return (
    <button type="button" className="sound-switch" aria-pressed={on} aria-label="Sound of the gallery" title={on ? 'Turn the sound off' : 'Turn the sound on'} onClick={() => setSound(!on)}>
      <Icon size={18} aria-hidden="true" />
    </button>
  )
}

export default function Nav({ isHome, gallery }) {
  const [active, setActive] = useState(null)
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)

  useEffect(() => {
    // Inside the gallery the menu sits directly on the wall
    const edge = () => { const hall = gallery && document.querySelector('.exhibition'); return hall ? hall.offsetHeight - 72 : 24 }
    const onScroll = () => setScrolled(window.scrollY > edge())
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [gallery, isHome])

  useEffect(() => {
    if (!isHome) { setActive(null); return }
    const io = new IntersectionObserver(
      entries => entries.forEach(e => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: '-45% 0px -50% 0px' },
    )
    TRACKED.forEach(id => { const el = document.getElementById(id); el && io.observe(el) })
    return () => io.disconnect()
  }, [isHome, gallery])

  useEffect(() => {
    if (!open) return
    const onKey = e => { if (e.key === 'Escape') { setOpen(false); toggle.current?.focus() } }
    const wide = window.matchMedia('(min-width: 768px)')
    const onWide = () => wide.matches && setOpen(false)
    window.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    return () => { window.removeEventListener('keydown', onKey); wide.removeEventListener('change', onWide) }
  }, [open])

  return (
    <header className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
      scrolled || open ? 'border-[var(--line)] bg-[var(--nav-bg)]' : 'on-stage border-transparent'
    }`}>
      <nav aria-label="Main" className="flex h-[76px] items-center px-[var(--gutter)]">
        <Link to="/" onClick={() => setOpen(false)} className="rounded-md py-2" aria-label="Yog Golakiya, home"><Logo height={42} /></Link>

        <ul className="ml-auto hidden items-center gap-1 md:flex">
          {LINKS.map(l => (
            <li key={l.id}>
              <Link to={`/#${l.id}`} aria-current={active === l.id ? 'location' : undefined} className="nav-link">{l.label}</Link>
            </li>
          ))}
        </ul>
        <div className="ml-auto mr-2 flex items-center md:ml-3 md:mr-0">{isHome && gallery && !scrolled && <SoundSwitch />}<ThemeSwitch /></div>
        <Link to="/#contact" className="btn btn-small ml-3 hidden md:inline-flex">Get in touch</Link>

        <button
          ref={toggle}
          type="button"
          className="grid h-11 w-11 place-items-center rounded-md border border-[var(--line-2)] md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen(o => !o)}
        >
          {open ? <X size={20} /> : <Menu size={20} />}
        </button>
      </nav>

      {open && (
        <div id="mobile-menu" className="wrap pb-6 md:hidden">
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {LINKS.map(l => (
              <li key={l.id}><Link to={`/#${l.id}`} onClick={() => setOpen(false)} className="block py-4 text-lead">{l.label}</Link></li>
            ))}
            <li><a href={PERSONAL.cv} download className="block py-4 text-lead">Resume (PDF)</a></li>
          </ul>
          <Link to="/#contact" onClick={() => setOpen(false)} className="btn btn-primary mt-5 w-full justify-center">Get in touch</Link>
        </div>
      )}
    </header>
  )
}
