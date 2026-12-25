import { useEffect, useState } from 'react'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

function lowPower() {
  const nav = navigator
  if (nav.connection?.saveData) return true
  if (nav.deviceMemory && nav.deviceMemory <= 2) return true
  return false
}

/**
 * How rich the hero should be:
 *  'story'  — desktop: pinned GSAP scroll story driving the 3D system graph
 *  'scene'  — tablets / small laptops: 3D graph without the pinned story
 *  'static' — reduced motion, no WebGL, phones or low-power devices: SVG diagram
 */
function compute() {
  if (typeof window === 'undefined') return { mode: 'static', reduced: true }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const w = window.innerWidth
  if (reduced || !hasWebGL() || lowPower() || w < 640) return { mode: 'static', reduced }
  return { mode: w >= 1024 && window.innerHeight >= 600 ? 'story' : 'scene', reduced }
}

export function useMotionMode() {
  const [state, setState] = useState(compute)

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    let t
    const update = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        const next = compute()
        setState(prev => (prev.mode === next.mode && prev.reduced === next.reduced ? prev : next))
      }, 200)
    }
    mq.addEventListener('change', update)
    window.addEventListener('resize', update)
    return () => { clearTimeout(t); mq.removeEventListener('change', update); window.removeEventListener('resize', update) }
  }, [])

  return state
}
