export default function SectionHead({ index, path, title, lede, id }) {
  return (
    <header className="mb-14 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:items-end" data-reveal>
      <div>
        <p className="eyebrow mb-4"><b>{index}</b> / {path}</p>
        <h2 id={id} className="font-display text-[clamp(34px,4.6vw,64px)] font-semibold leading-[1] tracking-[-0.035em]">
          {title}
        </h2>
      </div>
      {lede && <p className="max-w-[36rem] text-[17px] text-[var(--text-2)] md:justify-self-end">{lede}</p>}
    </header>
  )
}
