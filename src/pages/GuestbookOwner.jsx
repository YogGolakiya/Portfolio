import { useCallback, useEffect, useState } from 'react'
import { Note } from '../components/sections/Guestbook'
import { openGuestbook, savedKey, saveKey } from '../lib/guestbook'

/** Yog's own page, /guestbook. The server checks the key on every request; nothing here is secret. */
export default function GuestbookOwner() {
  const [book, setBook] = useState(undefined) // undefined: loading, null: not set up
  const [key, setKey] = useState(savedKey)
  const [notes, setNotes] = useState(null)
  const [message, setMessage] = useState('')

  const load = useCallback(async (from, withKey) => {
    try {
      setNotes(await from.all(withKey))
      saveKey(withKey)
      setMessage('')
    } catch (err) {
      if (err.status === 401) { saveKey(''); setNotes(null) }
      setMessage(err.message)
    }
  }, [])

  useEffect(() => {
    const title = document.title
    document.title = 'Guestbook notes'
    const robots = Object.assign(document.createElement('meta'), { name: 'robots', content: 'noindex' })
    document.head.append(robots)
    openGuestbook().then(x => {
      setBook(x?.book ?? null)
      if (x && (x.book.trial || savedKey())) load(x.book, savedKey())
    })
    return () => { robots.remove(); document.title = title }
  }, [load])

  const decide = async (id, action) => {
    try { await book.decide(key, id, action) } catch (err) { setMessage(err.message); return }
    load(book, key)
  }

  return (
    <div className="wrap min-h-[80svh] pb-24 pt-32">
      <h1 className="text-heading font-semibold">Guestbook notes</h1>
      <p role="status" className="mt-4 text-lead text-[var(--text-2)] empty:hidden">
        {message || (book === null ? 'The guestbook is not set up yet. It needs a database and a key in Vercel.' : '')}
      </p>
      {book && !notes && (
        <form className="mt-8 flex max-w-[30rem] flex-wrap items-end gap-4" onSubmit={e => { e.preventDefault(); load(book, key.trim()) }}>
          <label className="block flex-1"><span className="field-label">Your key</span>
            <input className="field" type="password" autoComplete="current-password" required value={key} onChange={e => setKey(e.target.value)} />
          </label>
          <button type="submit" className="btn btn-primary">Open</button>
        </form>
      )}
      {notes && (
        <>
          <h2 className="mt-12 text-title font-semibold">Waiting for you ({notes.waiting.length})</h2>
          {!notes.waiting.length && <p className="mt-3 text-[var(--text-2)]">Nothing to read right now.</p>}
          <ul className="notes">
            {notes.waiting.map(n => (
              <Note key={n.id} note={n}>
                <div className="note-send">
                  <button type="button" className="btn btn-primary btn-small" onClick={() => decide(n.id, 'approve')}>Put on the wall</button>
                  <button type="button" className="btn btn-small" onClick={() => decide(n.id, 'remove')}>Delete</button>
                </div>
              </Note>
            ))}
          </ul>
          <h2 className="mt-14 text-title font-semibold">On the wall ({notes.shown.length})</h2>
          <ul className="notes">
            {notes.shown.map(n => <Note key={n.id} note={n}><div className="note-send"><button type="button" className="btn btn-small" onClick={() => decide(n.id, 'remove')}>Take down</button></div></Note>)}
          </ul>
        </>
      )}
    </div>
  )
}
