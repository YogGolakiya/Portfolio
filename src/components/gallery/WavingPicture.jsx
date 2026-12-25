import { useEffect, useRef } from 'react'
import { useTheme } from '../../lib/theme'

/** The assistant for phones and for browsers without 3D: a short film that waves once, then rests on a still. */
export default function WavingPicture({ still }) {
  const theme = useTheme()
  const video = useRef(null)
  const poster = `/gallery/hero-${theme}.webp`
  const alt = 'A white AI assistant with a friendly face, waving in the gallery hall'

  useEffect(() => {
    // Some phones block autoplay to save power. The still stays in place then.
    if (!still) video.current?.play().catch(() => {})
  }, [still, theme])

  if (still) return <div className="hero-picture"><img src={poster} width="1080" height="1080" alt={alt} /></div>
  return (
    <button type="button" className="hero-picture" aria-label="Ask the assistant to wave again" onClick={() => { const v = video.current; v.currentTime = 0; v.play().catch(() => {}) }}>
      <video key={theme} ref={video} src={`/gallery/wave-${theme}.mp4`} poster={poster} width="1080" height="1080" muted playsInline autoPlay preload="auto" aria-hidden="true" />
    </button>
  )
}
