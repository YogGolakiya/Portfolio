import { useSyncExternalStore } from 'react'

// 'day', 'evening' (sunset) or 'night'. index.html sets data-theme before the first paint; this keeps it in step afterwards.
export const THEMES = ['day', 'evening', 'night']
const BROWSER_BAR = { day: '#f4f1ea', evening: '#f7dfcc', night: '#121316' } // the same colours as --bg
const KEY = 'light'
const root = document.documentElement
const system = window.matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set()
let transition = null // the gallery registers here so its light fades together with the page

const stored = () => { try { return localStorage.getItem(KEY) } catch { return null } }
export const getTheme = () => root.dataset.theme

function apply(theme) {
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BROWSER_BAR[theme])
  listeners.forEach(fn => fn())
}

function change(theme) {
  if (transition) transition(theme, () => apply(theme))
  else apply(theme)
}

export function setTheme(theme) {
  try { localStorage.setItem(KEY, theme) } catch { /* private mode: the choice lasts for this visit */ }
  change(theme)
}

export function onThemeTransition(fn) { transition = fn; return () => { transition = null } }

system.addEventListener('change', e => { if (!stored()) change(e.matches ? 'night' : 'day') })

export function useTheme() {
  return useSyncExternalStore(fn => { listeners.add(fn); return () => listeners.delete(fn) }, getTheme)
}
