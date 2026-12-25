import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import { NODES, EDGES } from '../../data/system'
import HeroCopy from './HeroCopy'
import StaticDiagram from './StaticDiagram'

const SystemScene = lazy(() => import('../../three/SystemScene'))

function makeStory(full) {
  const v = full ? 1 : 0
  const s = { plan: v, focus: -1, flow: v }
  NODES.forEach((_, i) => { s[`on${i}`] = v })
  EDGES.forEach((_, i) => { s[`live${i}`] = v })
  return s
}

class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

// Pause rendering while the scene is off screen or the tab is hidden
function useActive(ref) {
  const [active, setActive] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let onScreen = true
    const update = () => setActive(onScreen && !document.hidden)
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; update() }, { rootMargin: '80px' })
    io.observe(el)
    document.addEventListener('visibilitychange', update)
    return () => { io.disconnect(); document.removeEventListener('visibilitychange', update) }
  }, [ref])
  return active
}

// Let the headline paint before the 3D code is requested
function useIdle(enabled) {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    if (!enabled) return
    if ('requestIdleCallback' in window) {
      const id = requestIdleCallback(() => setIdle(true), { timeout: 1500 })
      return () => cancelIdleCallback(id)
    }
    const t = setTimeout(() => setIdle(true), 400)
    return () => clearTimeout(t)
  }, [enabled])
  return idle
}

export default function HeroStage({ mode, reduced }) {
  const root = useRef(null)
  const sceneBox = useRef(null)
  const is3d = mode === 'scene'
  const story = useRef(makeStory(!is3d)).current
  const active = useActive(sceneBox)
  const idle = useIdle(is3d)
  const [sceneReady, setSceneReady] = useState(false)

  // 1. Copy arrives in reading order
  useGSAP(() => {
    if (reduced) return
    gsap.timeline({ defaults: { duration: 0.7, ease: 'power3.out' } })
      .fromTo('.hero-line', { yPercent: 105 }, { yPercent: 0, stagger: 0.09 }, 0.05)
      .fromTo('.hero-reveal', { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, stagger: 0.07 }, 0.3)
  }, { scope: root, dependencies: [reduced] })

  // 2. The system connects, once the scene has loaded
  useGSAP(() => {
    if (!is3d || !sceneReady) return
    const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    NODES.forEach((_, i) => tl.to(story, { [`on${i}`]: 1, duration: 0.4, ease: 'back.out(1.6)' }, i * 0.08))
    tl.to(story, { plan: 1, duration: 0.5 }, 0.15)
    EDGES.forEach((_, i) => tl.to(story, { [`live${i}`]: 1, duration: 0.4 }, 0.45 + i * 0.12))
    tl.to(story, { flow: 1, duration: 0.3 }, '-=0.1')
  }, { scope: root, dependencies: [is3d, sceneReady] })

  const diagram = <StaticDiagram className="h-full w-full" />

  return (
    <section id="top" ref={root} aria-label="Introduction" className="relative overflow-hidden">
      <div className="wrap grid items-center gap-10 pb-16 pt-28 md:pt-32 lg:min-h-[min(100svh,860px)] lg:grid-cols-12 lg:gap-6 lg:py-24">
        <div className="relative z-10 lg:col-span-7"><HeroCopy /></div>
        <div ref={sceneBox} className="relative hidden h-[380px] md:block lg:col-span-5 lg:h-[520px] lg:-mr-10">
          {is3d ? (
            <SceneBoundary fallback={diagram}>
              <Suspense fallback={null}>
                {idle && <SystemScene story={story} active={active} parallax onReady={() => setSceneReady(true)} />}
              </Suspense>
            </SceneBoundary>
          ) : diagram}
        </div>
      </div>
    </section>
  )
}
