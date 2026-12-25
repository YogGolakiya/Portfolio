import { NODES, EDGES } from '../../data/system'

// Static, readable version of the system graph — used for reduced motion,
// missing WebGL, phones, and as the error fallback for the 3D scene.
export default function StaticDiagram({ className = '' }) {
  return (
    <svg
      viewBox="0 0 600 380"
      className={className}
      role="img"
      aria-labelledby="sysdiag-title"
    >
      <title id="sysdiag-title">
        System diagram: interface connects to API; API connects to data and AI services; data and AI feed the deployed product.
      </title>
      <defs>
        <pattern id="sysgrid" width="30" height="30" patternUnits="userSpaceOnUse">
          <path d="M30 0H0V30" fill="none" stroke="rgba(255,255,255,0.05)" />
        </pattern>
      </defs>
      <rect width="600" height="380" fill="url(#sysgrid)" />
      {EDGES.map(([a, b], i) => (
        <line
          key={i}
          x1={NODES[a].svg[0]} y1={NODES[a].svg[1]}
          x2={NODES[b].svg[0]} y2={NODES[b].svg[1]}
          stroke="var(--cyan)" strokeWidth="1.5" strokeOpacity="0.8"
        />
      ))}
      {NODES.map((n, i) => {
        const [x, y] = n.svg
        const ship = n.id === 'ship'
        return (
          <g key={n.id}>
            <rect x={x - 13} y={y - 13} width="26" height="26" fill="#12161c" stroke="#6f7b8b" />
            <rect x={x - 4} y={y - 4} width="8" height="8" transform={`rotate(45 ${x} ${y})`} fill={ship ? 'var(--orange)' : 'var(--cyan)'} />
            <text x={x} y={n.above ? y - 42 : y + 36} textAnchor="middle" stroke="var(--bg)" strokeWidth="6" paintOrder="stroke" fill="var(--text)" fontFamily="var(--font-display)" fontWeight="600" fontSize="17">
              {n.label}
            </text>
            <text x={x} y={n.above ? y - 23 : y + 55} textAnchor="middle" stroke="var(--bg)" strokeWidth="6" paintOrder="stroke" fill="var(--text-3)" fontFamily="var(--font-body)" fontSize="14">
              {n.tech}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
