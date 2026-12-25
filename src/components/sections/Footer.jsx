import { Wordmark } from '../brand/YogMark'
import { Link } from '../../lib/router'
import { PERSONAL } from '../../data/portfolio'

export default function Footer() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--bg-2)]">
      <div className="wrap flex flex-col gap-6 py-9 pr-24 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <Link to="/" aria-label="YOG. Back to the top"><Wordmark size={24} /></Link>
          <p className="text-small text-[var(--text-3)]">© {new Date().getFullYear()} {PERSONAL.name}, {PERSONAL.location}</p>
        </div>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-7 gap-y-2">
          <a href={`mailto:${PERSONAL.email}`} className="link-ext">Email</a>
          <a href={PERSONAL.linkedin} target="_blank" rel="noreferrer" className="link-ext">LinkedIn</a>
          <a href={PERSONAL.github} target="_blank" rel="noreferrer" className="link-ext">GitHub</a>
          <a href={PERSONAL.cv} download className="link-ext">Resume</a>
        </nav>
      </div>
    </footer>
  )
}
