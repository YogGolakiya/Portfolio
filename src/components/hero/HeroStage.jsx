import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react'
import { gsap, ScrollTrigger, useGSAP } from '../../lib/gsap'
import { NODES, EDGES, STEPS } from '../../data/system'
import { SHIPPED } from '../../data/portfolio'
import HeroCopy from './HeroCopy'
import StaticDiagram from './StaticDiagram'

const SystemScene = lazy(() => import('../../three/SystemScene'))

function makeStory(full) {
  const s = { plan: full ? 1 : 0, focus: -1, flow: full ? 1 : 0 }
  NODES.forEach((_, i) => { s[`on${i}`] = full ? 1 : 0 })
  EDGES.forEach((_, i) => { s[`live${i}`] = full ? 1 : 0 })
  return s
}

class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? this.props.fallback : this.props.children }
}

// Pause rendering while the stage is off screen
function useOnScreen(ref) {
  const [on, setOn] = useState(true)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '120px' })
    io.observe(el)
    return () => io.disconnect()
  }, [ref])
  return on
}

/** Nodes come online in sequence, then the name + CTAs reveal. */
function bootTimeline(story, { allLive }) {
  const tl = gsap.timeline()
  NODES.forEach((_, i) => tl.to(story, { [`on${i}`]: 1, duration: 0.4, ease: 'back.out(2)' }, i * 0.11))
  tl.to(story, { plan: 1, duration: 0.7, ease: 'power2.inOut' }, 0.25)
  tl.to(story, { flow: 1, duration: 0.4 }, 0.7)
  if (allLive) EDGES.forEach((_, i) => tl.to(story, { [`live${i}`]: 1, duration: 0.55, ease: 'power2.inOut' }, 0.9 + i * 0.22))
  tl.fromTo('.hero-reveal', { autoAlpha: 0, y: 22 }, { autoAlpha: 1, y: 0, duration: 0.75, stagger: 0.07 }, 0.5)
  return tl
}

// ─── Desktop: pinned, scrubbed, reversible story ─────────────────────────────
function StoryStage({ ready }) {
  const stage = useRef(null)
  const story = useRef(makeStory(false)).current
  const onScreen = useOnScreen(stage)

  // Pinned scroll story — labels mirror STEPS so reversing replays it backwards
  useGSAP(() => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: {
        id: 'hero-story',
        trigger: stage.current,
        start: 'top top',
        end: '+=340%',
        pin: true,
        scrub: 0.6,
        anticipatePin: 1,
        invalidateOnRefresh: true,
      },
    })
    tl.addLabel('hero').to({}, { duration: 0.4 })
    tl.to('.hero-copy', { autoAlpha: 0, y: -48, duration: 0.6 }, 'hero+=0.4')

    STEPS.forEach((step, i) => {
      tl.addLabel(step.id, i === 0 ? 'hero+=0.75' : '>')
      tl.fromTo(`.story-step-${i}`, { autoAlpha: 0, y: 36 }, { autoAlpha: 1, y: 0, duration: 0.5 }, step.id)
      tl.to(story, { focus: step.focus, duration: 0.3, ease: 'steps(1)' }, step.id)
      tl.to(`.story-rail-${i}`, { scaleX: 1, duration: 0.9 }, step.id)
      step.edges.forEach((e, k) => tl.to(story, { [`live${e}`]: 1, duration: 0.7, ease: 'power1.inOut' }, `${step.id}+=${0.1 + k * 0.25}`))
      tl.to({}, { duration: 0.5 })
      if (i < STEPS.length - 1) tl.to(`.story-step-${i}`, { autoAlpha: 0, y: -30, duration: 0.4 })
    })

    tl.addLabel('previews', 'ship+=0.6')
    tl.fromTo('.story-preview', { autoAlpha: 0, y: 40, rotate: 0 }, { autoAlpha: 1, y: 0, rotate: (i) => [-3, 2, -1][i], duration: 0.6, stagger: 0.15 }, 'previews')
    tl.to(story, { focus: -1, duration: 0.2, ease: 'steps(1)' }, 'previews+=0.4')
    tl.addLabel('end').to({}, { duration: 0.4 })
  }, { scope: stage })

  // First-load boot — waits for the intro so the sequence reads in order
  useGSAP(() => {
    if (!ready) { gsap.set('.hero-reveal', { autoAlpha: 0 }); return }
    bootTimeline(story, { allLive: false })
  }, { scope: stage, dependencies: [ready] })

  return (
    <section id="top" ref={stage} aria-label="Introduction" className="relative h-[100svh] min-h-[620px] overflow-hidden">
      <div className="lab-grid absolute inset-0" aria-hidden="true" />

      <div className="absolute inset-y-0 right-0 left-[40%] isolate" aria-hidden="true">
        <SceneBoundary fallback={<StaticDiagram className="h-full w-full p-16" />}>
          <Suspense fallback={null}>
            <SystemScene story={story} active={onScreen} parallax offsetX={0} scale={0.74} />
          </Suspense>
        </SceneBoundary>
      </div>

      {/* Final step: the system resolves into shipped products */}
      <div className="pointer-events-none absolute right-[4%] bottom-[9%] z-10 flex items-end gap-4" aria-hidden="true">
        {SHIPPED.map((p, i) => (
          <figure
            key={p.title}
            className="story-preview invisible w-[clamp(160px,14vw,230px)] overflow-hidden rounded-[10px] border border-[var(--line-2)] bg-[var(--surface)] shadow-[0_30px_60px_-20px_rgba(0,0,0,0.8)]"
            style={{ marginBottom: i * 28 }}
          >
            <img src={p.image} alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover object-top" />
            <figcaption className="flex items-center justify-between gap-2 px-3 py-2 font-mono text-[10.5px] text-[var(--text-2)]">
              <span className="truncate">{p.title}</span>
              <span className="text-[var(--orange)]">live</span>
            </figcaption>
          </figure>
        ))}
      </div>

      <div className="wrap relative z-10 flex h-full items-center">
        <div className="relative w-[46%] max-w-[580px]">
          <HeroCopy />
          {STEPS.map((s, i) => (
            <div
              key={s.id}
              aria-hidden="true"
              className={`story-step-${i} invisible absolute inset-x-0 top-1/2 -translate-y-1/2`}
            >
              <p className="eyebrow mb-4"><b>{s.n}</b> / how I build</p>
              <p className="font-display text-[clamp(34px,3.6vw,54px)] font-semibold leading-[1.02] tracking-[-0.02em]">{s.title}</p>
              <p className="mt-5 max-w-[30rem] text-[17px] text-[var(--text-2)]">{s.body}</p>
            </div>
          ))}
          {/* Same steps for assistive tech — the visual captions only appear while scrolling */}
          <div className="sr-only">
            <h2>How I build</h2>
            <ol>{STEPS.map(s => <li key={s.id}>{s.title}. {s.body}</li>)}</ol>
          </div>
        </div>
      </div>

      {/* Story rail */}
      <div className="wrap absolute inset-x-0 bottom-7 z-10 flex items-end justify-between" aria-hidden="true">
        <ol className="flex gap-6">
          {STEPS.map((s, i) => (
            <li key={s.id} className="w-[120px]">
              <span className="font-mono text-[10.5px] tracking-[0.12em] text-[var(--text-3)]">{s.n} {s.id.toUpperCase()}</span>
              <span className="mt-2 block h-px bg-[var(--line-2)]">
                <span className={`story-rail-${i} block h-px origin-left scale-x-0 bg-[var(--cyan)]`} />
              </span>
            </li>
          ))}
        </ol>
      </div>
      <a href="#proof" className="absolute bottom-6 right-[var(--gutter)] z-20 font-mono text-[12px] text-[var(--text-3)] hover:text-[var(--cyan)]">
        Skip the story ↓
      </a>
    </section>
  )
}

// ─── Tablet / phone / reduced motion: no pin, readable stacked layout ───────
function FlowStage({ mode, ready }) {
  const root = useRef(null)
  const canvasBox = useRef(null)
  const isStatic = mode === 'static'
  const story = useRef(makeStory(isStatic)).current
  const onScreen = useOnScreen(canvasBox)

  useGSAP(() => {
    if (isStatic) return
    if (!ready) { gsap.set('.hero-reveal', { autoAlpha: 0 }); return }
    bootTimeline(story, { allLive: true })
  }, { scope: root, dependencies: [ready, isStatic] })

  return (
    <section id="top" ref={root} aria-label="Introduction" className="relative overflow-hidden pt-28 sm:pt-32">
      <div className="lab-grid absolute inset-0" aria-hidden="true" />
      <div className="wrap relative">
        <HeroCopy />
      </div>

      <div ref={canvasBox} className="relative mt-10 h-[min(62vw,460px)] min-h-[300px] w-full" aria-hidden={isStatic ? undefined : 'true'}>
        {isStatic ? (
          <div className="wrap h-full"><StaticDiagram className="h-full w-full" /></div>
        ) : (
          <SceneBoundary fallback={<div className="wrap h-full"><StaticDiagram className="h-full w-full" /></div>}>
            <Suspense fallback={null}>
              <SystemScene story={story} active={onScreen} offsetX={0} scale={0.78} />
            </Suspense>
          </SceneBoundary>
        )}
      </div>

      <div className="wrap relative pb-6">
        <h2 className="sr-only">How I build</h2>
        <ol className="grid gap-px overflow-hidden rounded-[var(--radius-m)] border border-[var(--line)] bg-[var(--line)] sm:grid-cols-2">
          {STEPS.map(s => (
            <li key={s.id} className="bg-[var(--bg)] p-6">
              <p className="eyebrow mb-3"><b>{s.n}</b> / {s.id}</p>
              <h3 className="font-display text-[22px] font-semibold leading-tight">{s.title}</h3>
              <p className="mt-2 text-[15px] text-[var(--text-2)]">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export default function HeroStage({ mode, ready }) {
  useEffect(() => { ScrollTrigger.refresh() }, [mode])
  return mode === 'story' ? <StoryStage ready={ready} /> : <FlowStage mode={mode} ready={ready} />
}
