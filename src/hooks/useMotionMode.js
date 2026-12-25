import { useEffect, useState } from 'react'

function hasWebGL() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')))
  } catch {
    return false
  }
}

let webgl // probing creates a context, so only do it once

function lowPower() {
  const nav = navigator
  return !!nav.connection?.saveData || (nav.deviceMemory && nav.deviceMemory <= 2)
}

/**
 *  'scene'  — desktop: 3D system diagram
 *  'static' — phones, tablets, reduced motion, no WebGL or low-power devices: SVG diagram
 */
function compute() {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (reduced || window.innerWidth < 1024 || lowPower()) return { mode: 'static', reduced }
  webgl ??= hasWebGL()
  return { mode: webgl ? 'scene' : 'static', reduced }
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
