import { lazy, Suspense, useEffect, useRef } from 'react'
import { X } from 'lucide-react'
import { PROJECTS } from '../../data/portfolio'
import { closeDemo, useHall } from '../../lib/hall'

const DEMOS = {
  bridgedesk: lazy(() => import('../../demos/bridgedesk/Demo')),
  menuverse: lazy(() => import('../../demos/menuverse/Demo')),
}

/** A project the visitor can use. In the hall it opens inside the frame on the wall; elsewhere it fills the window. */
export default function DemoDialog({ inHall }) {
  const id = useHall(s => s.demo)
  const frame = useHall(s => s.frame)
  const box = useRef(null)
  const open = !!id && (!inHall || !!frame)

  useEffect(() => {
    if (!id) return
    document.documentElement.dataset.demo = 'open' // the page behind stays where it is
    return () => { delete document.documentElement.dataset.demo }
  }, [id])
  useEffect(() => { if (open && !box.current.open) box.current.showModal() }, [open])
  useEffect(() => closeDemo, [])

  if (!open) return null
  const project = PROJECTS.find(p => p.id === id)
  const Demo = DEMOS[id]
  return (
    <dialog ref={box} className="demo" data-hall={!!frame} aria-label={`${project.title} demo`} style={frame ? { '--l': `${frame.left}px`, '--t': `${frame.top}px`, '--w': `${frame.width}px`, '--h': `${frame.height}px` } : undefined} onCancel={e => { e.preventDefault(); closeDemo() }}>
      <div className="demo-screen"><Suspense fallback={<p className="demo-wait">Opening {project.title}</p>}><Demo /></Suspense></div>
      <div className="demo-foot">
        <p>{project.demo}</p>
        <button type="button" className="btn btn-small btn-primary" onClick={closeDemo}><X size={17} aria-hidden="true" /> {frame ? 'Step back' : 'Close'}</button>
      </div>
    </dialog>
  )
}
