import { useEffect, useRef, useState } from 'react'
import { firstTime } from '../../lib/visit'
import { useTheme } from '../../lib/theme'

const DRESSED = 7.9 // seconds into the film: the suit is complete, and the wave begins
const CLOSER = 5.75  // here the camera moves in

/** The assistant for phones and for browsers without 3D: a short film in which the suit comes together and waves. */
export default function WavingPicture({ still }) {
  const theme = useTheme()
  const video = useRef(null)
  const [entrance, setEntrance] = useState(() => !still && firstTime()) // once per visit
  const [low, setLow] = useState(entrance) // the platform on the floor is in the picture
  const poster = `/gallery/hero-${theme}.webp`
  const alt = 'YOG-1, an assistant robot in a black suit and tie with gold glasses and a smiling glass visor, waving in the gallery hall'

  useEffect(() => {
    if (still) return
    const v = video.current
    if (!entrance) v.currentTime = DRESSED
    // Some phones block autoplay to save power. The still stays in place then.
    v.play().catch(() => { setEntrance(false); setLow(false) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- another light starts another film, a finished entrance does not
  }, [still, theme])

  // A tap skips the entrance, and afterwards asks for another wave
  const wave = () => { const v = video.current; setLow(false); v.currentTime = DRESSED; v.play().catch(() => {}) }

  if (still) return <div className="hero-picture"><img src={poster} width="1080" height="1080" alt={alt} /></div>
  return (
    <button type="button" className="hero-picture" aria-label="Ask the assistant to wave again" onClick={wave}>
      <video key={theme} ref={video} src={`/gallery/wave-${theme}.mp4`} poster={entrance ? `/gallery/hall-${theme}.webp` : poster} width="1080" height="1080"
        muted playsInline autoPlay preload="auto" aria-hidden="true" data-low={low}
        onTimeUpdate={({ currentTarget: v }) => { if (v.currentTime > CLOSER) setLow(false); if (v.currentTime > DRESSED) setEntrance(false) }} />
    </button>
  )
}
