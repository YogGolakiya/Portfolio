import { PROOF } from '../../data/portfolio'

export default function Proof() {
  return (
    <section id="proof" aria-labelledby="proof-title" className="border-y border-[var(--line)]">
      <h2 id="proof-title" className="sr-only">Track record</h2>
      <dl className="wrap grid grid-cols-2 gap-x-6 gap-y-7 py-9 lg:grid-cols-4">
        {PROOF.map(p => (
          <div key={p.label} className="flex flex-col">
            <dt className="order-2 mt-1.5">{p.label}</dt>
            <dd className="order-1 font-display text-title font-semibold leading-none">{p.value}</dd>
            <dd className="order-3 text-small text-[var(--text-3)]">{p.source}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
