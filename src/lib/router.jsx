import { forwardRef, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

// Two kinds of page (home, /projects/:id) do not need a routing library.
const listeners = new Set()
const notify = () => listeners.forEach(fn => fn())

let shownPath = window.location.pathname

window.addEventListener('popstate', e => {
  if (window.location.pathname === shownPath) return // same page: the browser restores the scroll itself
  shownPath = window.location.pathname
  flushSync(notify)
  window.scrollTo({ top: e.state?.y ?? 0, behavior: 'instant' })
  window.dispatchEvent(new Event('scroll'))
})

export function navigate(to) {
  const url = new URL(to, window.location.origin)
  const samePage = url.pathname === window.location.pathname
  if (samePage && url.hash === window.location.hash) { scrollToTarget(url.hash); return }
  // Remember where the visitor was, so Back returns to the same spot
  window.history.replaceState({ y: window.scrollY }, '')
  shownPath = url.pathname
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
    return () => listeners.delete(update)
  }, [])
  return path.replace(/\/+$/, '') || '/'
}

/** Internal link. Modified clicks (new tab, download) keep the browser's own behaviour. */
export const Link = forwardRef(function Link({ to, onClick, children, ...rest }, ref) {
  const handle = e => {
    onClick?.(e)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navigate(to)
  }
  return <a ref={ref} href={to} onClick={handle} {...rest}>{children}</a>
})
