import Picture, { Phone } from '../ui/Picture'

/** A stretch of the gallery wall: plaster, skirting and floor. */
export function Wall({ children, className = '' }) {
  return <div className={`wall ${className}`}><div className="wall-hang">{children}</div></div>
}

/** One slide in the same frames as in the hall: a wide screen, or three phones side by side. */
export default function ProjectWall({ project, slide = 0, sizes, eager = false, travels = false }) {
  const { shots, narrow = 2 } = project.slides[slide]
  const name = travels ? { viewTransitionName: 'display' } : undefined
  if (!shots[0].phone) {
    const [s] = shots
    return <Wall><div className="framed" style={name}><Picture name={s.src} alt={s.alt} w={s.w} h={s.h} sizes={sizes} eager={eager} className="block h-auto w-full" /></div></Wall>
  }
  return (
    <Wall>
      <div style={name} className="mx-auto grid max-w-[860px] grid-cols-2 items-start gap-[5%] sm:grid-cols-3">
        {/* Small screens have room for two phones. `narrow` is the one to leave out there. */}
        {shots.map((s, i) => (
          <div key={i} className={`framed ${i === narrow ? 'hidden sm:block' : ''}`}><Phone name={s.src} alt={s.alt} eager={eager} /></div>
        ))}
      </div>
    </Wall>
  )
}
