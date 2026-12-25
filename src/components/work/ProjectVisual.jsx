import Picture, { Phone } from '../ui/Picture'

/** Real product screens on the project's own surface colour. */
export default function ProjectVisual({ project, sizes, eager = false }) {
  const { surface, cover, phones } = project
  return (
    <div className="project-visual" style={{ background: surface }}>
      {cover && (
        <Picture
          name={cover.src} alt={cover.alt} w={cover.w} h={cover.h} sizes={sizes} eager={eager}
          className="project-shot block h-auto w-full rounded-[var(--radius-s)] shadow-[0_24px_48px_-24px_rgba(20,30,28,0.45)]"
        />
      )}
      {phones && (
        <div className="project-shot grid grid-cols-2 items-start gap-[5%] sm:grid-cols-3">
          {phones.map((p, i) => (
            <Phone key={p.src} name={p.src} alt={p.alt} eager={eager} className={`w-full ${i === 2 ? 'hidden sm:block' : ''}`} />
          ))}
        </div>
      )}
    </div>
  )
}
