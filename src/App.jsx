import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from './lib/gsap'
import { useMotionMode } from './hooks/useMotionMode'
import Nav from './components/layout/Nav'
import Intro, { introAlreadySeen } from './components/layout/Intro'
import HeroStage from './components/hero/HeroStage'
import Proof from './components/sections/Proof'
import About from './components/sections/About'
import Work from './components/sections/Work'
import Capabilities from './components/sections/Capabilities'
import Experience from './components/sections/Experience'
import Education from './components/sections/Education'
import Contact from './components/sections/Contact'
import Footer from './components/sections/Footer'
const AiChat = lazy(() => import('./components/ui/AiChat'))

export default function App() {
  const { mode, reduced } = useMotionMode()
  const [introDone, setIntroDone] = useState(() => reduced || introAlreadySeen())
  const main = useRef(null)

  // Section reveals — content is only hidden by JS, so it stays readable if scripts fail
  useGSAP(() => {
    if (reduced) return
    const els = gsap.utils.toArray('[data-reveal]')
    gsap.set(els, { autoAlpha: 0, y: 28 })
    ScrollTrigger.batch(els, {
      start: 'top 88%',
      once: true,
      onEnter: batch => gsap.to(batch, { autoAlpha: 1, y: 0, duration: 0.8, stagger: 0.08, ease: 'power3.out', overwrite: true }),
    })
  }, { scope: main, dependencies: [reduced] })

  // Web fonts change layout height — re-measure triggers once they land
  useEffect(() => {
    document.fonts?.ready.then(() => ScrollTrigger.refresh())
  }, [])

  return (
    <>
      <a href="#main" className="sr-only z-[60] rounded-md bg-[var(--cyan)] px-4 py-2 font-mono text-[13px] text-[#04121a] focus:not-sr-only focus:fixed focus:left-4 focus:top-4">
        Skip to content
      </a>
      <Nav ready={introDone} />
      {!introDone && <Intro onDone={() => setIntroDone(true)} />}

      <main id="main" ref={main}>
        <HeroStage key={mode} mode={mode} ready={introDone} />
        <Proof />
        <About />
        <Work />
        <Capabilities />
        <Experience />
        <Education />
        <Contact />
      </main>

      <Footer />
      <Suspense fallback={null}><AiChat /></Suspense>
    </>
  )
}
