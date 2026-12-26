// The rules for a guestbook note. The form and api/guestbook.js both use them.
export const MAX_NAME = 40
export const MAX_NOTE = 220

// Line breaks and marks that reverse the text around them go. Joiners stay: Malayalam, Hindi and emoji need them.
const tidy = v => (typeof v === 'string' ? v.replace(/[\u202A-\u202E\u2066-\u2069]/g, '').replace(/[\p{Cc}\s]+/gu, ' ').trim() : '')

/** Returns { name, note } ready to keep, or { error } in words for the visitor. */
export function checkNote(body) {
  const name = tidy(body?.name)
  const note = tidy(body?.note)
  if (!name || !note) return { error: 'Please write your name and a note.' }
  if (name.length > MAX_NAME) return { error: `Please keep the name under ${MAX_NAME} letters.` }
  if (note.length > MAX_NOTE) return { error: `Please keep the note under ${MAX_NOTE} letters.` }
  if (/https?:|www\.|\b[a-z0-9-]+\.(com|net|org|ru|xyz|top|shop|link)\b/i.test(`${name} ${note}`)) return { error: 'Links cannot go on the wall. Please leave them out.' }
  return { name, note }
}
