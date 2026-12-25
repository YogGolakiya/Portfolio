import { useState } from 'react'

// YOG. — slice wordmark. Each letter snaps in from its own direction,
// the cyan full stop lands last. Replays on hover/focus of the parent link.
// Reduced motion: rendered static (handled in index.css).

const LETTERS = [
  { ch: 'Y', from: 'l' },
  { ch: 'O', from: 'b' },
  { ch: 'G', from: 'r' },
]

export function Wordmark({ size = 24, animate = true, replayOnHover = true, className = '', speed = 1 }) {
  const [run, setRun] = useState(0)
  const replay = () => replayOnHover && animate && setRun((n) => n + 1)

  return (
    <span
      className={`wm ${animate ? 'wm-anim' : ''} ${className}`}
      style={{ fontSize: size, '--wm-speed': speed }}
      onMouseEnter={replay}
      onFocus={replay}
      aria-hidden="true"
      key={run}
    >
      {LETTERS.map((l, i) => (
        <span key={l.ch} className={`wm-l wm-${l.from}`} style={{ '--i': i }}>{l.ch}</span>
      ))}
      <span className="wm-l wm-dot" style={{ '--i': 3 }} />
    </span>
  )
}

export default Wordmark
