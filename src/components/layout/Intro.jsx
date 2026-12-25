import { useEffect, useRef } from 'react'
import { gsap, useGSAP } from '../../lib/gsap'
import { Wordmark } from '../brand/YogMark'

/** Short, skippable brand intro: YOG. slices together, a cyan rule sweeps under it, then hands off to the hero. */
export default function Intro({ onDone }) {
  const root = useRef(null)
  const done = useRef(false)

  const finish = () => {
    if (done.current) return
    done.current = true
    try { sessionStorage.setItem('yog-intro', '1') } catch { /* private mode */ }
    gsap.to(root.current, { autoAlpha: 0, duration: 0.35, ease: 'power2.out', onComplete: onDone })
  }

  useGSAP(() => {
    const tl = gsap.timeline({ onComplete: finish, delay: 0.7 })
    tl.fromTo('.intro-rule', { scaleX: 0 }, { scaleX: 1, duration: 0.45, ease: 'power3.inOut', transformOrigin: '0% 50%' })
      .fromTo('.intro-tag', { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: 0.3 }, '-=0.15')
      .to({}, { duration: 0.45 })
  }, { scope: root })

  useEffect(() => {
    const skip = () => finish()
    window.addEventListener('keydown', skip)
    window.addEventListener('wheel', skip, { passive: true })
    window.addEventListener('touchstart', skip, { passive: true })
    return () => {
      window.removeEventListener('keydown', skip)
      window.removeEventListener('wheel', skip)
      window.removeEventListener('touchstart', skip)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div
      ref={root}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[var(--bg)]"
      onClick={finish}
      aria-hidden="true"
    >
      <div className="flex flex-col items-start">
        <Wordmark size={112} replayOnHover={false} />
        <span className="intro-rule mt-3 block h-[3px] w-full bg-[var(--cyan)]" />
        <span className="intro-tag mt-3 font-mono text-[12px] uppercase tracking-[0.24em] text-[var(--text-3)]">
          full-stack · dubai
        </span>
      </div>
      <button
        type="button"
        onClick={finish}
        className="absolute bottom-8 right-[var(--gutter)] font-mono text-[12px] text-[var(--text-3)] hover:text-[var(--cyan)]"
        tabIndex={-1}
      >
        skip intro →
      </button>
    </div>
  )
}

export function introAlreadySeen() {
  try { return sessionStorage.getItem('yog-intro') === '1' } catch { return false }
}
