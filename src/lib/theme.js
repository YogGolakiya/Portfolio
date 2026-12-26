import { useSyncExternalStore } from 'react'

// 'day', 'evening' (sunset) or 'night'. Without a choice the site follows the real light in Dubai: index.html works it
// out before the first paint, and this keeps it in step afterwards.
export const THEMES = ['day', 'evening', 'night']
const BROWSER_BAR = { day: '#f4f1ea', evening: '#f7dfcc', night: '#121316' } // the same colours as --bg
const KEY = 'light'
const root = document.documentElement
const listeners = new Set()
let transition = null // the gallery registers here so its light fades together with the page
let live = true       // following Dubai

try { live = !THEMES.includes(localStorage.getItem(KEY)) } catch { /* private mode: follow Dubai */ }

export const getTheme = () => root.dataset.theme
const tell = () => listeners.forEach(fn => fn())

function apply(theme) {
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR[theme])
  tell()
}

function change(theme) {
  if (theme === getTheme()) return
  if (transition) transition(theme, () => apply(theme))
  else apply(theme)
}

/** One of THEMES, or 'dubai' to follow the real light again. */
export function setTheme(theme) {
  live = theme === 'dubai'
  try { if (live) localStorage.removeItem(KEY); else localStorage.setItem(KEY, theme) } catch { /* private mode: the choice lasts for this visit */ }
  tell()
  change(live ? window.dubaiLight() : theme)
}

export function onThemeTransition(fn) { transition = fn; return () => { transition = null } }

// The clock in the menu, and the sunset while a page stays open
const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Dubai', hour: 'numeric', minute: '2-digit' })
let time = clock.format()
setInterval(() => {
  const now = clock.format()
  if (now === time) return
  time = now
  tell()
  if (live) change(window.dubaiLight())
}, 1000)

const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn) }
export const useTheme = () => useSyncExternalStore(subscribe, getTheme)
export const useDubai = () => ({ time: useSyncExternalStore(subscribe, () => time), live: useSyncExternalStore(subscribe, () => live) })
