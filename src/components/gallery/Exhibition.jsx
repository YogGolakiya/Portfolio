import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { Face } from '../brand/Logo'
import ExtLink from '../ui/ExtLink'
import { HeroBody, HeroHead } from './HeroText'
import { CAREER } from '../../data/career'
import { WALK } from '../../data/guide'
import { PROJECTS } from '../../data/portfolio'
import { FIRST_CAREER, FIRST_PROJECT, labelEdge, presence, STEP_VH, STOP_IDS, STOPS } from '../../gallery/path'
import { openCase } from '../../lib/displayTransition'
import { getHall, onHall, setHall, useHall } from '../../lib/hall'
import { arrivedAt, onTakeOver } from '../../lib/guide'
import Blueprint from '../work/Blueprint'
import SlideControls from '../work/SlideControls'
import { Link } from '../../lib/router'
import { firstTime } from '../../lib/visit'
import { getTheme, onThemeTransition, THEMES } from '../../lib/theme'

const top = i => `${i * STEP_VH}svh`

/** The image that sits exactly over a wall display. Invisible until it travels to the case study. */
function DisplayImage({ shots }) {
  if (shots[0].phone) {
    return <span className="flex h-full justify-between">{shots.map(s => <img key={s.src} src={`/work/${s.src}.webp`} alt="" loading="lazy" className="!w-[29.3%]" />)}</span>
  }
  return <img src={`/work/${shots[0].src}-1600.webp`} alt="" loading="lazy" />
}

export default function Exhibition({ onUnavailable, onList }) {
  const root = useRef(null)
  const host = useRef(null)
  const layers = useRef([])
  const dots = useRef([])
  const bar = useRef(null)
  const displays = useRef([])
  const engine = useRef(null)
  const controls = useRef([])
  const sheets = useRef([])
  const touch = useRef(null)
  const clicks = useRef({ n: 0, last: 0 })
  const [ready, setReady] = useState(false)
  const [suiting, setSuiting] = useState(false)
  const slides = useHall(s => s.slides)
  const plans = useHall(s => s.plans)
  const guided = useHall(s => !!s.guide)

  // One place writes everything that follows the camera
  const onFrame = useCallback(pos => {
    if (!bar.current) return // leaving the page
    const r = getHall().demo ? null : engine.current?.figureRect()
    touch.current.hidden = !r
    if (r) for (const k of ['left', 'top', 'width', 'height']) touch.current.style[k] = `${r[k]}px`
    layers.current.forEach((el, k) => {
      if (!el) return
      const i = k === 0 ? 0 : FIRST_PROJECT + k - 1
      const on = presence(pos, i)
      el.style.opacity = on
      el.style.visibility = on > 0.01 ? 'visible' : 'hidden'
      el.dataset.on = on > 0.6
      el.firstElementChild.style.transform = `translateX(${(i - pos) * 60}px)`
    })
    bar.current.dataset.on = pos > 0.4
    const stop = Math.round(pos)
    if (stop > 0 && Math.abs(pos - stop) < 0.002) arrivedAt(STOP_IDS[stop])
    dots.current.forEach((el, k) => {
      if (!el) return
      const i = FIRST_PROJECT + k, path = i === FIRST_CAREER // the last mark stands for the whole career path
      el.style.setProperty('--fill', Math.max(0, Math.min(1, (pos - i + 1) / (path ? CAREER.length : 1))))
      if (path ? Math.round(pos) >= i : Math.round(pos) === i) el.setAttribute('aria-current', 'step')
      else el.removeAttribute('aria-current')
    })
  }, [])

  const progress = useCallback(() => {
    const el = root.current
    const step = (el.offsetHeight - host.current.clientHeight) / (STOPS - 1)
    return Math.min(STOPS - 1, Math.max(0, window.scrollY - el.offsetTop) / step)
  }, [])

  useLayoutEffect(() => { onFrame(progress()) }, [onFrame, progress])

  useEffect(() => {
    let live = true
    let stop = () => {}
    import('../../gallery/engine').then(async ({ getEngine }) => {
      if (!live) return
      const e = engine.current = getEngine()
      const returning = e.ready
      e.mount(host.current, { onFrame, onLost: onUnavailable })
      if (import.meta.env.DEV) window.gallery = e

      const place = () => PROJECTS.forEach((_, i) => {
        const el = displays.current[i]
        if (!el) return // the page is being replaced
        const r = e.screenRect(i)
        for (const k in r) el.style[k] = `${r[k]}px`
        const c = controls.current[i]
        if (c) { c.style.left = `${r.left}px`; c.style.top = `${r.top + r.height}px`; c.style.width = `${r.width}px` }
        const sheet = sheets.current[i]
        if (sheet) for (const k in r) sheet.style[k] = `${r[k]}px`
        const edge = labelEdge(i, e.w / e.h) * e.w
        el.parentElement.style.setProperty('--wall', edge ? `${edge + 28}px` : '0px')
      })
      place()
      // The displays, the assistant and the camera follow the shared state (lib/hall.js)
      let shown = null
      const follow = () => {
        const h = getHall()
        PROJECTS.forEach((p, i) => {
          if (h.slides[p.id] !== (shown?.slides[p.id] ?? 0)) { e.project(i, h.slides[p.id]); if (shown) e.feel('curious', 1.6) }
          if (!!h.plans[p.id] !== !!shown?.plans[p.id]) { e.plan(i, !!h.plans[p.id]); if (h.plans[p.id]) e.feel(h.guide ? 'happy' : 'surprised', 1.4) }
        })
        if (!!h.guide !== !!shown?.guide || !shown) e.guide(!!h.guide)
        if (h.guide?.thinking) e.feel('thinking', 5)
        else if (shown?.guide?.thinking) e.feel('happy', 1.5)
        if (h.guide && (h.guide.line !== shown?.guide?.line || h.guide.stop !== shown?.guide?.stop) && !WALK[h.guide.stop].path) e.point()
        if (h.demo !== (shown?.demo ?? null)) {
          if (h.demo) {
            const i = PROJECTS.findIndex(p => p.id === h.demo)
            e.approach(i).then(() => getHall().demo === h.demo && setHall({ frame: e.screenRect(i, true) }))
          } else { setHall({ frame: null }); e.approach(null); e.feel('happy', 2) }
        }
        shown = h
      }
      const offHall = onHall(follow)
      const sizes = new ResizeObserver(() => { place(); if (getHall().frame) setHall({ frame: e.screenRect(e.near.i, true) }) })
      sizes.observe(host.current)

      let arriving = true
      const jump = () => { e.scrollTo(progress(), true); e.last = 0; cancelAnimationFrame(e.raf); e.tick(performance.now()) }
      const onScroll = () => { if (getHall().demo) return; if (arriving) jump(); else e.scrollTo(progress()) }
      const onPointer = ev => {
        if (ev.pointerType !== 'mouse') return
        const r = e.figureRect()
        if (!r) return
        e.figure.lookAt((ev.clientX - r.x) / window.innerWidth * 1.7, (ev.clientY - r.y) / window.innerHeight * 1.7)
        e.invalidate()
      }
      const onLeave = () => { e.figure?.lookAt(0, 0); e.invalidate() }
      // A blink now and then. In between, nothing is drawn.
      const blink = setInterval(() => { if (!document.hidden && e.visible && !getHall().demo && e.figureRect()) { e.figure.blink(); e.invalidate() } }, 4700)
      const visible = new IntersectionObserver(([x]) => e.setVisible(x.isIntersecting))
      visible.observe(root.current)
      window.addEventListener('scroll', onScroll, { passive: true })
      window.addEventListener('pointermove', onPointer, { passive: true })
      document.documentElement.addEventListener('pointerleave', onLeave)
      const hands = ['wheel', 'touchmove']
      hands.forEach(t => window.addEventListener(t, onTakeOver, { passive: true }))
      const offTheme = onThemeTransition((theme, apply) => { e.changeTheme(theme, apply); e.feel('surprised', 1.4) })
      stop = () => {
        offHall(); offTheme(); visible.disconnect(); sizes.disconnect()
        window.removeEventListener('scroll', onScroll)
        window.removeEventListener('pointermove', onPointer)
        document.documentElement.removeEventListener('pointerleave', onLeave)
        clearInterval(blink)
        hands.forEach(t => window.removeEventListener(t, onTakeOver))
        e.unmount()
      }

      jump()
      setTimeout(() => { arriving = false }, 250)
      if (returning) { e.showLight(getTheme()); jump(); setReady(true) }
      follow()
      try { await e.load(getTheme()) } catch (err) { console.warn('The 3D gallery could not load.', err); if (live) onUnavailable(); return }
      if (!live) return
      // Once per visit the suit comes together first. Any click, key or scroll puts it together at once.
      const enter = !returning && window.scrollY < 40 && !getHall().guide && firstTime()
      setReady(true)
      if (enter) {
        const skip = () => e.skipArrival()
        const events = ['pointerdown', 'keydown', 'wheel']
        events.forEach(t => window.addEventListener(t, skip, { passive: true }))
        setSuiting(true)
        e.arrive().then(() => {
          events.forEach(t => window.removeEventListener(t, skip))
          setSuiting(false)
          e.figure.greet()
          e.invalidate()
        })
      } else if (!returning) setTimeout(() => { e.figure.greet(); e.invalidate() }, 500)
      // Fetch the other lights quietly, so the switch responds at once
      const idle = window.requestIdleCallback ?? (fn => setTimeout(fn, 1500))
      idle(async () => { for (const t of THEMES) if (live) await e.loadLight(t).catch(() => {}) })
    }).catch(() => live && onUnavailable())
    return () => { live = false; stop(); engine.current = null }
  }, [onFrame, onUnavailable, progress])

  // It waves, bows or laughs in turn. Poke it quickly and it is startled first.
  const poke = () => {
    const c = clicks.current, now = performance.now(), quick = now - c.last < 700
    c.last = now
    if (quick) { engine.current?.feel('surprised', 1.1); return }
    engine.current?.act(['wave', 'bow', 'laugh'][c.n++ % 3])
  }

  const open = i => ev => {
    if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return
    ev.preventDefault()
    openCase(`/projects/${PROJECTS[i].id}`, displays.current[i])
  }

  return (
    <section ref={root} id="top" aria-label="Gallery" className="exhibition" data-guided={guided} style={{ height: `calc(${(STOPS - 1) * STEP_VH}svh + 100svh)` }}>
      <div className="stop" id="work" style={{ top: top(1), bottom: 0 }} />
      {PROJECTS.map((p, i) => <div key={p.id} id={p.id} className="stop" style={{ top: top(FIRST_PROJECT + i), height: '100svh' }} />)}
      {CAREER.map((c, i) => <div key={c.id} id={c.id} className="stop" style={{ top: top(FIRST_CAREER + i), height: '100svh' }} />)}

      <div className="stage">
        <div ref={host} className="stage-canvas" data-ready={ready} />
        <button ref={touch} type="button" hidden className="stage-figure" aria-label="Say hello to YOG-1, the assistant" onClick={poke} />
        {suiting && <button type="button" className="link-ext stage-skip" onClick={() => engine.current?.skipArrival()}>Skip intro</button>}

        <div ref={el => { layers.current[0] = el }} className="stage-layer">
          <div className="stage-hero"><HeroHead /><div className="mt-6"><HeroBody /></div></div>
          <Link to="/#work" className="rise scroll-cue" style={{ '--i': 9 }}>Scroll to walk in</Link>
        </div>

        <h2 className="sr-only">Projects</h2>
        {PROJECTS.map((p, i) => (
          <article key={p.id} ref={el => { layers.current[i + 1] = el }} className="stage-layer" aria-labelledby={`label-${p.id}`}>
            <div className="stage-label">
              <p className="flex items-center gap-2.5 text-small text-[var(--text-2)]"><Face size={18} still /> {p.type}</p>
              <h3 id={`label-${p.id}`} className="mt-3 text-heading font-semibold">{p.title}</h3>
              <p className="mt-4 text-lead">{p.summary}</p>
              <ul className="mt-5 space-y-2 text-[var(--text-2)] [@media(max-height:760px)]:hidden">
                {p.highlights.map(h => <li key={h} className="dash">{h}</li>)}
              </ul>
              <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2">
                <a href={`/projects/${p.id}`} onClick={open(i)} className="btn btn-primary" aria-label={`Open the ${p.title} case study`}>
                  Open case study <ArrowRight size={18} className="btn-arrow" aria-hidden="true" />
                </a>
                {p.live && <ExtLink href={p.live} label={`${p.title} live demo (opens in a new tab)`}>Live demo</ExtLink>}
              </div>
            </div>
            <a href={`/projects/${p.id}`} onClick={open(i)} ref={el => { displays.current[i] = el }} data-display={p.id} className="display-link" tabIndex={-1} aria-hidden="true">
              <DisplayImage shots={p.slides[slides[p.id]].shots} />
            </a>
            <div ref={el => { controls.current[i] = el }} className="stage-slides"><SlideControls project={p} /></div>
            <div ref={el => { sheets.current[i] = el }} className="stage-plan" data-on={!!plans[p.id]} inert={plans[p.id] ? undefined : ''}><Blueprint project={p} /></div>
          </article>
        ))}

        <h2 className="sr-only">Career path</h2>
        {CAREER.map((c, i) => (
          <article key={c.id} ref={el => { layers.current[PROJECTS.length + 1 + i] = el }} className="stage-layer" aria-labelledby={`label-${c.id}`}>
            <div className="stage-label">
              <p className="text-small text-[var(--text-2)]">{c.period}</p>
              <h3 id={`label-${c.id}`} className="mt-3 text-heading font-semibold">{c.title}</h3>
              <p className="mt-4 text-lead">{c.story}</p>
              <p className="dash mt-5 text-[var(--text-2)]">{c.mark}</p>
              <ol className="path-years" aria-label="Stops on the career path">
                {CAREER.map(x => <li key={x.id}><Link to={`/#${x.id}`} aria-current={x === c ? 'step' : undefined} aria-label={`${x.year}, ${x.title}`}>{x.year}</Link></li>)}
              </ol>
            </div>
          </article>
        ))}

        <div ref={bar} className="stage-bar">
          <nav aria-label="Stops in the gallery">
            <ol className="progress">
              {PROJECTS.map((p, i) => (
                <li key={p.id}><Link to={`/#${p.id}`} ref={el => { dots.current[i] = el }}>{p.short ?? p.title}</Link></li>
              ))}
              <li><Link to={`/#${CAREER[0].id}`} ref={el => { dots.current[PROJECTS.length] = el }}>Career path</Link></li>
            </ol>
          </nav>
          <span className="ml-auto flex gap-6">
            <button type="button" onClick={onList} className="link-ext">View as list</button>
            <Link to="/#expertise" className="link-ext">Skip the gallery</Link>
          </span>
        </div>
      </div>
    </section>
  )
}
