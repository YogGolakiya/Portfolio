import { useCallback, useEffect, useState } from 'react'

const VIEW = 'view' // remembers a visitor who prefers the plain list

let webgl // probing creates a context, so only do it once
function hasWebGL() {
  if (webgl === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2')
      webgl = !!gl
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    } catch { webgl = false }
  }
  return webgl
}

const prefersList = () => { try { return localStorage.getItem(VIEW) === 'list' } catch { return false } }
const lowPower = () => !!navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory <= 2)

/**
 *  gallery:   the walk-through (large screens with WebGL 2)
 *  canWalk:   the gallery would work here, so offer the switch
 *  otherwise: hero picture and a regular project list
 */
function compute() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const canWalk = !reduced && window.innerWidth >= 1024 && window.innerHeight >= 560 && !lowPower() && hasWebGL()
  return { reduced, canWalk, gallery: canWalk && !prefersList() }
}

export function useMotionMode() {
  const [state, setState] = useState(compute)

  const update = useCallback(() => {
    const next = compute()
    setState(prev => (Object.keys(next).every(k => prev[k] === next[k]) ? prev : next))
  }, [])

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let t
    const later = () => { clearTimeout(t); t = setTimeout(update, 200) }
    mq.addEventListener('change', later)
    window.addEventListener('resize', later)
    return () => { clearTimeout(t); mq.removeEventListener('change', later); window.removeEventListener('resize', later) }
  }, [update])

  const setView = useCallback(view => {
    try { localStorage.setItem(VIEW, view) } catch { /* private mode */ }
    update()
  }, [update])
  const giveUp = useCallback(() => { webgl = false; update() }, [update])

  return { ...state, setView, giveUp }
}
