import { useEffect, useMemo, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { BLUEPRINTS, layoutBlueprint, SHEET } from '../../data/blueprints'

const pct = (v, of) => `${(v / of) * 100}%`

/** How a project is built: choose a part to read about it, or follow one real path through all of them. */
export default function Blueprint({ project, className = '' }) {
  const bp = BLUEPRINTS[project.id]
  const { layers, wires, at } = useMemo(() => layoutBlueprint(bp), [bp])
  const [part, setPart] = useState(null)  // the chosen part
  const [stage, setStage] = useState(-1)  // the step on the path, or -1
  useEffect(() => { setPart(null); setStage(-1) }, [bp])

  const steps = bp.path.steps
  const lit = stage >= 0 ? steps[stage].at : part ? [part] : []
  const seen = stage >= 0 ? steps.slice(0, stage).flatMap(s => s.at) : []
  const onPath = ({ from, to }) => (stage > 0
    ? [from, to].every(id => id === lit[0] || id === steps[stage - 1].at[0])
    : part && (from === part || to === part))

  const choose = id => { setStage(-1); setPart(p => (p === id ? null : id)) }
  const next = () => { setPart(null); setStage(s => (s + 1 >= steps.length ? -1 : s + 1)) }
  const said = stage >= 0 ? steps[stage].text : part ? at[part].text : bp.intro

  return (
    <section className={`plan ${className}`} aria-label={`How ${project.title} is built`}>
      <div className="plan-sheet">
        <h4 className="plan-title">{project.title}</h4>
        <svg className="plan-wires" viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} aria-hidden="true">
          {wires.map(x => <path key={x.id} d={x.d} data-on={!!onPath(x)} pathLength="1" />)}
        </svg>
        {layers.map((l, c) => (
          <div key={l.title} className="plan-layer" style={{ '--x': pct(l.x, SHEET.w) }}>
            <p className="plan-layer-title"><b>{l.title}</b><span>{l.note}</span></p>
            <ul>
              {l.nodes.map(n => (
                <li key={n.id} style={{ '--x': pct(n.x, SHEET.w), '--y': pct(n.y, SHEET.h) }}>
                  <button type="button" className="plan-node" aria-pressed={part === n.id} data-on={lit.includes(n.id)} data-seen={seen.includes(n.id)} onClick={() => choose(n.id)}>
                    <b>{n.name}</b><span>{n.sub}</span>
                  </button>
                </li>
              ))}
            </ul>
            {c < 2 && <i className="plan-down" aria-hidden="true" />}
          </div>
        ))}
        <div className="plan-foot">
          <button type="button" className="plan-follow" onClick={next}>
            {stage < 0 ? bp.path.label : stage + 1 < steps.length ? 'Next step' : 'Finish'} <ArrowRight size={18} aria-hidden="true" />
          </button>
          <p aria-live="polite">{stage >= 0 && <span className="slide-count">{stage + 1} / {steps.length}</span>}{said}</p>
        </div>
      </div>
    </section>
  )
}
