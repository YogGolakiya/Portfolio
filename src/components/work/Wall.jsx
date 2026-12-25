import Picture, { Phone } from '../ui/Picture'

/** A stretch of the gallery wall: plaster, skirting and floor. */
export function Wall({ children, className = '' }) {
  return <div className={`wall ${className}`}><div className="wall-hang">{children}</div></div>
}

/** Real product screens in the same frames as in the hall. */
export default function ProjectWall({ project, sizes, eager = false, travels = false }) {
  const { cover, phones } = project
  const name = travels ? { viewTransitionName: 'display' } : undefined
  return (
    <Wall>
      {cover && (
        <div className="framed" style={name}>
          <Picture name={cover.src} alt={cover.alt} w={cover.w} h={cover.h} sizes={sizes} eager={eager} className="block h-auto w-full" />
        </div>
      )}
      {phones && (
        <div style={name} className="mx-auto grid max-w-[860px] grid-cols-2 items-start gap-[5%] sm:grid-cols-3">
          {phones.map((p, i) => (
            <div key={p.src} className={`framed ${i === 2 ? 'hidden sm:block' : ''}`}><Phone name={p.src} alt={p.alt} eager={eager} /></div>
          ))}
        </div>
      )}
    </Wall>
  )
}
