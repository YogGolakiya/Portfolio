import { useEffect, useRef } from 'react'
import Logo from '../brand/Logo'
import { Link } from '../../lib/router'
import { PERSONAL } from '../../data/portfolio'

/** The full-size logo says goodbye. Its eyes follow the pointer. */
function Goodbye() {
  const box = useRef(null)
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return
    let frame = 0
    const follow = e => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const r = box.current?.getBoundingClientRect()
        if (!r || r.top > window.innerHeight) return
        const reach = v => Math.max(-1, Math.min(1, v))
        box.current.style.setProperty('--look-x', `${reach((e.clientX - r.left - r.width / 2) / (r.width / 2)) * 9 - 3}px`)
        box.current.style.setProperty('--look-y', `${reach((e.clientY - r.top - r.height * 0.3) / 320) * 6}px`)
      })
    }
    window.addEventListener('pointermove', follow, { passive: true })
    return () => { window.removeEventListener('pointermove', follow); cancelAnimationFrame(frame) }
  }, [])
  return <div ref={box} className="goodbye"><Logo /></div>
}

export default function Footer() {
  return (
    <footer className="bg-[var(--bg)]">
      <div className="wrap pb-10 pt-16">
        <Link to="/" aria-label="Yog Golakiya, back to the top" className="block w-fit"><Goodbye /></Link>
        <div className="mt-12 flex flex-col gap-5 border-t border-[var(--line)] pr-20 pt-7 md:flex-row md:items-center md:justify-between">
          <p className="text-small text-[var(--text-3)]">© {new Date().getFullYear()} {PERSONAL.name}, {PERSONAL.location}</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-2">
            <a href={`mailto:${PERSONAL.email}`} className="link-ext">Email</a>
            <a href={PERSONAL.linkedin} target="_blank" rel="noreferrer" className="link-ext">LinkedIn</a>
            <a href={PERSONAL.github} target="_blank" rel="noreferrer" className="link-ext">GitHub</a>
            <a href={PERSONAL.cv} download className="link-ext">Resume</a>
          </nav>
        </div>
      </div>
    </footer>
  )
}
