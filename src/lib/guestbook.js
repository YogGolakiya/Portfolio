import { checkNote } from './note'

// Reads and writes the guestbook. When a preview has no database yet, a trial keeps the notes in this browser,
// so the whole path from writing to approving can be tried.
const HOME = '/api/guestbook'
const KEY = 'guestbook-key'
const TRIAL = 'guestbook-trial'

async function call(method, { query = '', body, key } = {}) {
  const res = await fetch(HOME + query, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(key && { Authorization: `Bearer ${key}` }) },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(12000),
  }).catch(() => { throw new Error('No connection. Your text is still here, so please try again.') })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data.error ?? 'Something went wrong. Please try again.'), { status: res.status })
  return data
}

const live = {
  leave: body => call('POST', { body }),
  all: key => call('GET', { query: '?all=1', key }),
  decide: (key, id, action) => call('PATCH', { body: { id, action }, key }),
}

const readTrial = () => { try { return JSON.parse(localStorage.getItem(TRIAL)) ?? [] } catch { return [] } }
const writeTrial = notes => localStorage.setItem(TRIAL, JSON.stringify(notes))
const trial = {
  trial: true,
  async leave(body) {
    const { error, ...note } = checkNote(body)
    if (error) throw new Error(error)
    writeTrial([{ ...note, id: crypto.randomUUID(), at: Date.now() }, ...readTrial()])
  },
  async all() { const n = readTrial(); return { waiting: n.filter(x => !x.shown), shown: n.filter(x => x.shown) } },
  async decide(_, id, action) {
    writeTrial(action === 'remove' ? readTrial().filter(n => n.id !== id) : readTrial().map(n => (n.id === id ? { ...n, shown: true } : n)))
  },
}

/** { book, notes }, or null while the guestbook is not set up. */
export async function openGuestbook() {
  const data = await call('GET').catch(() => ({}))
  if (data.open) return { book: live, notes: data.notes }
  if (data.trial || import.meta.env.DEV) return { book: trial, notes: (await trial.all()).shown }
  return null
}

export const savedKey = () => { try { return localStorage.getItem(KEY) ?? '' } catch { return '' } }
export function saveKey(key) { try { if (key) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY) } catch { /* private mode: type it again next time */ } }
