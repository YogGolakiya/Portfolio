import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

// Two kinds of page (home, /projects/:id) do not need a routing library.
const listeners = new Set()
const notify = () => listeners.forEach(fn => fn())

export function navigate(to) {
  const url = new URL(to, window.location.origin)
  const samePage = url.pathname === window.location.pathname
  if (samePage && url.hash === window.location.hash) { scrollToTarget(url.hash); return }
  window.history.pushState(null, '', url)
  // Commit the new page first so the scroll target exists
  flushSync(notify)
  scrollToTarget(url.hash, samePage)
}

function scrollToTarget(hash, smooth = true) {
  const target = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : null
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const behavior = smooth && !reduced ? 'smooth' : 'instant'
  if (target) target.scrollIntoView({ behavior })
  else window.scrollTo({ top: 0, behavior })

  // Move keyboard and screen-reader focus with the page
  const focusEl = target ?? document.getElementById('main')
  if (focusEl) {
    if (!focusEl.hasAttribute('tabindex')) focusEl.setAttribute('tabindex', '-1')
    focusEl.focus({ preventScroll: true })
  }
}

export function usePath() {
  const [path, setPath] = useState(() => window.location.pathname)
  useEffect(() => {
    const update = () => setPath(window.location.pathname)
    listeners.add(update)
    window.addEventListener('popstate', update)
    return () => { listeners.delete(update); window.removeEventListener('popstate', update) }
  }, [])
  return path.replace(/\/+$/, '') || '/'
}

/** Internal link. Modified clicks (new tab, download) keep the browser's own behaviour. */
export function Link({ to, onClick, children, ...rest }) {
  const handle = e => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return <a href={to} onClick={handle} {...rest}>{children}</a>
}
