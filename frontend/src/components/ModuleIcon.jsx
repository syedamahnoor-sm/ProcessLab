// Visual identity for the five simulator modules: a glyph, a color and a miniature diagram.
// Diagrams are decorative illustrations of each concept, not computed results.

import { moduleColors } from './moduleMeta.js'

const glyphs = {
  'cpu-scheduling': 'M6 6h8v8H6zM8 2.5V6m4-3.5V6M8 14v3.5m4-3.5v3.5M2.5 8H6m-3.5 4H6m8-4h3.5M14 12h3.5',
  'memory-allocation': 'M2.5 5.5h15v9h-15zM7 5.5v9M11.5 5.5v9M14 8h1.5',
  'page-replacement': 'M3 3.5h6v6H3zM11 3.5h6v6h-6zM3 11.5h6v5H3zM11 11.5h6v5h-6z',
  'deadlock-avoidance': 'M6 6.5a4 4 0 0 1 7.2-1.5M14 13.5a4 4 0 0 1-7.2 1.5M13.5 2.5 13.2 5l-2.5-.3M6.5 17.5 6.8 15l2.5.3',
  'disk-scheduling': 'M10 17.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15zM10 11.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM11.2 9l4.3-3.8',
}

export default function ModuleIcon({ module, size = 18, tile = false }) {
  const icon = (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" stroke="currentColor"
      strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={glyphs[module]} />
    </svg>
  )
  if (!tile) return icon
  return <span className="module-tile" style={{ '--module': moduleColors[module] }} aria-hidden="true">{icon}</span>
}

export function ModuleDiagram({ module }) {
  const color = moduleColors[module]
  const common = { className: 'module-diagram', viewBox: '0 0 160 72', 'aria-hidden': 'true', style: { '--module': color } }
  switch (module) {
    case 'cpu-scheduling': return (
      <svg {...common}>
        {[0, 1, 2].map(row => <line key={row} x1="0" x2="160" y1={14 + row * 20} y2={14 + row * 20} className="d-guide" />)}
        <rect x="4" y="8" width="46" height="12" rx="2" className="d-fill" />
        <rect x="50" y="28" width="30" height="12" rx="2" className="d-soft" />
        <rect x="80" y="8" width="22" height="12" rx="2" className="d-fill" />
        <rect x="102" y="48" width="40" height="12" rx="2" className="d-soft" />
        <line x1="92" x2="92" y1="2" y2="70" className="d-cursor" />
      </svg>
    )
    case 'memory-allocation': return (
      <svg {...common}>
        {[[6, 40, 28], [24, 110, 46], [42, 76, 20]].map(([y, width, used]) => (
          <g key={y}>
            <rect x="4" y={y} width={width} height="12" rx="2" className="d-hatch" />
            <rect x="4" y={y} width={used} height="12" rx="2" className="d-fill" />
          </g>
        ))}
        <rect x="4" y="60" width="120" height="12" rx="2" className="d-hatch" />
        <rect x="4" y="60" width="70" height="12" rx="2" className="d-soft" />
        <rect x="74" y="60" width="22" height="12" rx="2" className="d-fill" />
      </svg>
    )
    case 'page-replacement': return (
      <svg {...common}>
        {Array.from({ length: 18 }, (_, i) => {
          const col = i % 6
          const row = Math.floor(i / 6)
          const filled = col >= row
          return <rect key={i} x={4 + col * 26} y={6 + row * 22} width="22" height="18" rx="3"
            className={col === 3 && row === 1 ? 'd-fill' : filled ? 'd-soft' : 'd-empty'} />
        })}
      </svg>
    )
    case 'deadlock-avoidance': return (
      <svg {...common}>
        {[0, 1, 2].map(row => (
          <g key={row}>
            <rect x="4" y={8 + row * 22} width="118" height="10" rx="2" className="d-empty" />
            <rect x="4" y={8 + row * 22} width={[78, 46, 96][row]} height="10" rx="2" className={row === 1 ? 'd-fill' : 'd-soft'} />
          </g>
        ))}
        <path d="m134 32 7 7 13-15" className="d-check" />
      </svg>
    )
    case 'disk-scheduling': return (
      <svg {...common}>
        <line x1="4" x2="156" y1="8" y2="8" className="d-guide" />
        {[4, 40, 76, 112, 148].map(x => <line key={x} x1={x} x2={x} y1="5" y2="11" className="d-guide" />)}
        <polyline points="70,14 92,26 104,38 140,50 30,62" className="d-path" />
        {[[70, 14], [92, 26], [104, 38], [140, 50], [30, 62]].map(([x, y]) => <circle key={y} cx={x} cy={y} r="3.2" className="d-dot" />)}
      </svg>
    )
    default: return null
  }
}
