// Vercel serverless function: /api/guestbook
// Needs a Redis database from the Vercel Marketplace (Upstash), which sets KV_REST_API_URL and KV_REST_API_TOKEN,
// and GUESTBOOK_KEY: a secret of at least 16 characters that opens the owner's page at /guestbook.
//
// GET                  notes that Yog has approved
// POST  { name, note } leave a note; it waits for approval
// GET   ?all=1         with the key: waiting and approved notes
// PATCH { id, action } with the key: 'approve' or 'remove'

import { createHash, createHmac, randomUUID, timingSafeEqual } from 'node:crypto'
import { checkNote } from '../src/lib/note.js'

const URL = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN
const KEY = process.env.GUESTBOOK_KEY
const READY = Boolean(URL && TOKEN && KEY?.length >= 16)

const WAITING = 'guestbook:waiting'
const SHOWN = 'guestbook:shown'
const HOUR = 3600
const NOTES_PER_HOUR = 3
const WRONG_KEYS_PER_HOUR = 10
const MAX_WAITING = 300

async function redis(...commands) {
  const res = await fetch(`${URL}/multi-exec`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN}` },
    body: JSON.stringify(commands),
    signal: AbortSignal.timeout(8000),
  })
  const rows = await res.json()
  const failed = Array.isArray(rows) ? rows.find(r => r.error) : rows
  if (!res.ok || failed) throw new Error(`Redis: ${failed?.error ?? res.status}`)
  return rows.map(r => r.result)
}

const newestFirst = values => values.map(v => JSON.parse(v)).sort((a, b) => b.at - a.at)

/** Counts per visitor for one hour. The address itself is never stored. */
async function tooMany(req, what, limit) {
  const ip = req.headers['x-real-ip'] ?? 'unknown'
  const who = createHmac('sha256', KEY).update(ip).digest('hex').slice(0, 24)
  const key = `guestbook:${what}:${who}`
  const [count] = await redis(['INCR', key], ['EXPIRE', key, HOUR, 'NX'])
  return count > limit
}

const sha = text => createHash('sha256').update(text).digest()
const isOwner = req => timingSafeEqual(sha(req.headers.authorization ?? ''), sha(`Bearer ${KEY}`))

/** Ends the request unless the key is right. */
async function refused(req, res) {
  if (isOwner(req)) return false
  const slowDown = await tooMany(req, 'wrong-key', WRONG_KEYS_PER_HOUR)
  res.status(slowDown ? 429 : 401).json({ error: slowDown ? 'Too many attempts. Try again in an hour.' : 'That key is not right.' })
  return true
}

async function leave(req, res) {
  const { name, note, error } = checkNote(req.body)
  if (error) return res.status(400).json({ error })
  if (req.body.website) return res.status(201).json({ ok: true }) // a field people cannot see: only bots fill it in
  if (await tooMany(req, 'notes', NOTES_PER_HOUR)) return res.status(429).json({ error: 'You have left a few notes already. Please try again later.' })
  const [waiting] = await redis(['HLEN', WAITING])
  if (waiting >= MAX_WAITING) return res.status(503).json({ error: 'The guestbook is full right now. Please try again another day.' })
  const id = randomUUID()
  await redis(['HSET', WAITING, id, JSON.stringify({ id, name, note, at: Date.now() })])
  return res.status(201).json({ ok: true })
}

async function decide(req, res) {
  const { id, action } = req.body ?? {}
  if (typeof id !== 'string' || !['approve', 'remove'].includes(action)) return res.status(400).json({ error: 'Invalid request' })
  if (action === 'remove') {
    await redis(['HDEL', WAITING, id], ['HDEL', SHOWN, id])
    return res.status(200).json({ ok: true })
  }
  const [note] = await redis(['HGET', WAITING, id])
  if (!note) return res.status(404).json({ error: 'That note is no longer waiting.' })
  await redis(['HSET', SHOWN, id, note], ['HDEL', WAITING, id])
  return res.status(200).json({ ok: true })
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store')
  // Not set up: the site hides the guestbook. A preview offers a trial that stays in the browser.
  if (!READY) return res.status(req.method === 'GET' ? 200 : 503).json({ open: false, trial: process.env.VERCEL_ENV === 'preview', error: 'The guestbook is not open.' })
  try {
    if (req.method === 'POST') return await leave(req, res)
    if (req.method === 'PATCH') return (await refused(req, res)) || (await decide(req, res))
    if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })
    if (req.query.all) {
      if (await refused(req, res)) return
      const [waiting, shown] = await redis(['HVALS', WAITING], ['HVALS', SHOWN])
      return res.status(200).json({ waiting: newestFirst(waiting), shown: newestFirst(shown) })
    }
    const [shown] = await redis(['HVALS', SHOWN])
    res.setHeader('Cache-Control', 's-maxage=30, stale-while-revalidate=300')
    return res.status(200).json({ open: true, notes: newestFirst(shown) })
  } catch (err) {
    console.error('Guestbook error:', err)
    res.setHeader('Cache-Control', 'no-store')
    return res.status(502).json({ error: 'The guestbook could not be reached. Please try again.' })
  }
}
