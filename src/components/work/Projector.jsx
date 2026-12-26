import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import ProjectWall, { Wall } from './Wall'
import SlideControls from './SlideControls'
import Blueprint from './Blueprint'
import { stepSlide, useHall } from '../../lib/hall'
import { Link } from '../../lib/router'

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const SWIPE = 40 // px

const files = shot => (shot.phone ? [`/work/${shot.src}.webp`] : [`/work/${shot.src}-1600.webp`])
const load = slide => Promise.all(slide.shots.flatMap(files).map(src => { const i = new Image(); i.src = src; return i.decode().catch(() => {}) }))

/** The display outside the 3D hall. The light goes down, the picture is changed, and it comes back into focus. */
export default function Projector({ project, sizes }) {
  const target = useHall(s => s.slides[project.id])
  const plan = useHall(s => !!s.plans[project.id])
  const [index, setIndex] = useState(target)
  const wall = useRef(null)
  const wanted = useRef(target)
  const busy = useRef(false)
  const start = useRef(null)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])

  const go = async i => {
    wanted.current = i
    if (busy.current) return
    busy.current = true
    let shown = index
    while (alive.current && shown !== wanted.current) {
      const next = wanted.current
      const pictures = () => [...(wall.current?.querySelectorAll('img') ?? [])]
      const ready = load(project.slides[next])
      if (reduced()) { await ready } else {
        await Promise.all([ready, ...pictures().map(el => el.animate(
          [{ opacity: 1 }, { opacity: 0.35, offset: 0.4 }, { opacity: 0.6, offset: 0.55 }, { opacity: 0 }],
          { duration: 240, easing: 'ease-out', fill: 'forwards' },
        ).finished)])
      }
      if (!alive.current) return
      pictures().forEach(el => el.getAnimations().forEach(a => a.cancel()))
      flushSync(() => setIndex(next))
      shown = next
      if (!reduced()) {
        pictures().forEach((el, k) => el.animate(
          [{ opacity: 0, filter: 'blur(7px) brightness(1.5)', scale: 1.02 }, { opacity: 1, filter: 'blur(4px) brightness(1.25)', scale: 1.01, offset: 0.45 }, { opacity: 1, filter: 'none', scale: 1 }],
          { duration: 480, delay: k * 60, easing: 'ease-out', fill: 'backwards' },
        ))
      }
    }
    busy.current = false
  }

  useEffect(() => { if (target !== wanted.current) go(target) }, [target]) // the arrows, a swipe or the guide
  const onTouchStart = e => { start.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null }
  const onTouchEnd = e => {
    if (!start.current) return
    const x = e.changedTouches[0].clientX - start.current.x, y = e.changedTouches[0].clientY - start.current.y
    start.current = null
    if (Math.abs(x) < SWIPE || Math.abs(x) < Math.abs(y) * 1.5) return
    if (e.cancelable) e.preventDefault() // a swipe is not a tap on the link
    stepSlide(project, x < 0 ? 1 : -1)
  }

  return (
    <div>
      {plan && <Wall><Blueprint project={project} className="framed" /></Wall>}
      <Link ref={wall} hidden={plan} to={`/projects/${project.id}`} tabIndex={-1} aria-hidden="true" draggable={false} className={plan ? 'hidden' : 'block touch-pan-y'} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <ProjectWall project={project} slide={index} sizes={sizes} />
      </Link>
      <SlideControls project={project} className="mt-4" />
    </div>
  )
}
