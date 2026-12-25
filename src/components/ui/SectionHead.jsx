export default function SectionHead({ title, lede, id }) {
  return (
    <header className="mb-10 max-w-[44rem] md:mb-14" data-reveal>
      <h2 id={id} className="text-heading font-semibold">{title}</h2>
      {lede && <p className="mt-5 text-lead text-[var(--text-2)]">{lede}</p>}
    </header>
  )
}
