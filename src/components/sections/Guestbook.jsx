import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ScrollTrigger } from '../../lib/gsap'
import { openGuestbook } from '../../lib/guestbook'
import { MAX_NAME, MAX_NOTE } from '../../lib/note'

const FIRST = 11
const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Dubai' })

export function Note({ note, children }) {
  return (
    <li className="note">
      <p className="note-text" dir="auto">{note.note}</p>
      <p className="note-by"><b dir="auto">{note.name}</b><time dateTime={new Date(note.at).toISOString()}>{day.format(note.at)}</time></p>
      {children}
    </li>
  )
}

function WriteNote({ book }) {
  const [form, setForm] = useState({ name: '', note: '', website: '' })
  const [status, setStatus] = useState('idle') // idle | sending | sent
  const [error, setError] = useState('')
  const thanks = useRef(null)
  const set = key => e => { setForm(f => ({ ...f, [key]: e.target.value })); setError('') }

  const submit = async e => {
    e.preventDefault()
    if (status === 'sending') return
    setStatus('sending')
    try {
      await book.leave(form)
      setForm({ name: '', note: '', website: '' })
      setStatus('sent')
      requestAnimationFrame(() => thanks.current?.focus())
    } catch (err) { setError(err.message); setStatus('idle') }
  }

  if (status === 'sent') {
    return (
      <li className="note note-new">
        <p ref={thanks} tabIndex={-1} className="note-text outline-none">Thank you. Your note goes on the wall once Yog has read it.</p>
        <button type="button" className="link-ext mt-auto self-start" onClick={() => setStatus('idle')}>Write another</button>
      </li>
    )
  }
  return (
    <li className="note note-new">
      <form onSubmit={submit} aria-label="Leave a note">
        <label className="note-write"><span className="sr-only">Your note</span>
          <textarea name="note" required maxLength={MAX_NOTE} rows={4} placeholder="Write a note" value={form.note} onChange={set('note')} aria-describedby="note-rule" />
        </label>
        <label><span className="sr-only">Your name</span>
          <input name="name" required maxLength={MAX_NAME} autoComplete="name" placeholder="Your name" value={form.name} onChange={set('name')} />
        </label>
        <input className="hidden" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" value={form.website} onChange={set('website')} />
        <div className="note-send">
          <button type="submit" className="btn btn-primary btn-small" aria-disabled={status === 'sending'}>{status === 'sending' ? 'Sending' : 'Leave the note'}</button>
          <span aria-hidden="true">{MAX_NOTE - form.note.length}</span>
        </div>
        <p role="alert" className="note-error empty:hidden">{error}</p>
      </form>
    </li>
  )
}

export default function Guestbook() {
  const [open, setOpen] = useState(null)
  const [all, setAll] = useState(false)
  const root = useRef(null)

  useEffect(() => {
    let here = true
    openGuestbook().then(x => here && setOpen(x))
    return () => { here = false }
  }, [])

  // The section arrives after the page: whoever is already below it must not see the page move
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    if (!CSS.supports('overflow-anchor', 'auto') && el.getBoundingClientRect().top < 0) window.scrollBy({ top: el.offsetHeight, behavior: 'instant' })
    ScrollTrigger.refresh()
  }, [open])

  if (!open) return null
  const notes = all ? open.notes : open.notes.slice(0, FIRST)
  return (
    <section ref={root} id="guestbook" aria-labelledby="guestbook-title" className="guestbook">
      <div className="wrap">
        <h2 id="guestbook-title" className="text-heading font-semibold">Guestbook</h2>
        <p id="note-rule" className="mt-4 max-w-[36rem] text-lead text-[var(--text-2)]">Leave a short note on the last wall. Yog reads each one before it goes up, and your name and note will be public.</p>
        {open.book.trial && <p className="mt-4 text-small text-[var(--text-2)]">Trial: notes stay in this browser. <a className="link-ext" href="/guestbook">Approve them here</a></p>}
        <ul className="notes">
          <WriteNote book={open.book} />
          {notes.map(n => <Note key={n.id} note={n} />)}
        </ul>
        {open.notes.length > notes.length && <button type="button" className="btn mt-10" onClick={() => setAll(true)}>Show all {open.notes.length} notes</button>}
      </div>
    </section>
  )
}
