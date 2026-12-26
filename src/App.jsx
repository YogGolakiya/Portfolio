import { lazy, Suspense, useEffect, useRef } from 'react'
import { gsap, ScrollTrigger, useGSAP } from './lib/gsap'
import { useMotionMode } from './hooks/useMotionMode'
import { Link, usePath } from './lib/router'
import { PROJECTS } from './data/portfolio'
import Nav from './components/layout/Nav'
import Footer from './components/sections/Footer'
import Home from './pages/Home'
import ProjectPage from './pages/ProjectPage'
import Guide from './components/gallery/Guide'
import DemoDialog from './components/work/DemoDialog'

const GuestbookOwner = lazy(() => import('./pages/GuestbookOwner'))
const AiChat = lazy(() => import('./components/ui/AiChat'))

function NotFound() {
  return (
    <div className="wrap flex min-h-[80svh] flex-col items-start justify-center pt-24">
      <h1 className="text-heading font-semibold">This page does not exist</h1>
      <p className="mt-4 text-lead text-[var(--text-2)]">The link may be old, or the address may have a typo.</p>
      <Link to="/" className="btn btn-primary mt-8">Go to the home page</Link>
    </div>
  )
}

export default function App() {
  const motion = useMotionMode()
  const { reduced, gallery } = motion
  const path = usePath()
  const main = useRef(null)
  const isHome = path === '/'
  const project = PROJECTS.find(p => `/projects/${p.id}` === path)

  // Content is only ever hidden by this script, so it stays readable if scripts fail
  useGSAP(() => {
    if (reduced) return
    const q = gsap.utils.selector(main)

    // Opacity only: hidden visibility would take links out of the keyboard order
    const blocks = q('[data-reveal], .project-panel')
    if (blocks.length) {
      gsap.set(blocks, { opacity: 0, y: 20 })
      ScrollTrigger.batch(blocks, {
        start: 'top 90%',
        once: true,
        onEnter: batch => gsap.to(batch, { opacity: 1, y: 0, duration: 0.6, stagger: 0.07, ease: 'power3.out', overwrite: true }),
      })
    }
  }, { scope: main, dependencies: [reduced, path, gallery], revertOnUpdate: true })

  // Web fonts and opened sections change the layout, so re-measure the triggers
  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    document.fonts?.ready.then(refresh)
    document.addEventListener('toggle', refresh, true)
    return () => document.removeEventListener('toggle', refresh, true)
  }, [])

  // Opening a shared link such as /#contact: the target only exists after the first render
  useEffect(() => {
    const id = decodeURIComponent(window.location.hash.slice(1))
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'instant' })
  }, [])

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <Nav isHome={isHome} gallery={gallery} />
      <main id="main" ref={main} tabIndex={-1} className="outline-none">
        {isHome ? <Home motion={motion} />
          : project ? <ProjectPage key={project.id} project={project} />
          : path === '/guestbook' ? <Suspense fallback={<div className="min-h-[80svh]" />}><GuestbookOwner /></Suspense>
          : <NotFound />}
      </main>
      <Footer />
      {isHome && <Guide gallery={gallery} />}
      <DemoDialog inHall={isHome && gallery} />
      <Suspense fallback={null}><AiChat /></Suspense>
    </>
  )
}
