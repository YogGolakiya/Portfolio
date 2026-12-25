import { PROOF } from '../../data/portfolio'

export default function Proof() {
  return (
    <section id="proof" aria-labelledby="proof-title" className="border-y border-[var(--line)] bg-[var(--bg-2)]">
      <h2 id="proof-title" className="sr-only">Track record</h2>
      <dl className="wrap grid grid-cols-2 lg:grid-cols-4">
        {PROOF.map((p, i) => (
          <div
            key={p.label}
            data-reveal
            className={`flex flex-col py-9 pr-6 ${i % 2 ? 'pl-6 border-l border-[var(--line)]' : ''} ${i > 1 ? 'border-t border-[var(--line)] lg:border-t-0' : ''} ${i === 2 ? 'lg:pl-6 lg:border-l' : ''}`}
          >
            <dt className="order-2 mt-2 text-[15px] text-[var(--text)]">{p.label}</dt>
            <dd className="order-1 font-display text-[clamp(40px,5vw,64px)] font-semibold leading-none tracking-[-0.04em]">
              {p.value}
            </dd>
            <dd className="order-3 mt-1 font-mono text-[11.5px] leading-snug text-[var(--text-3)]">{p.source}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
