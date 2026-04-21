import { useMemo } from 'react'
import { evalBarPercent, CLASS_META } from '../lib/chess.js'

export default function EvalGraph({ evalHistory = [], annotations = [], currentMove = 0, onSeek }) {
  const W = 100  // percentage-based
  const H = 80

  const points = useMemo(() => {
    return evalHistory.map((e, i) => {
      const pct = evalBarPercent(e.cpFromWhite ?? 0)
      return { x: i, y: pct }
    })
  }, [evalHistory])

  if (points.length < 2) return null

  const n = points.length
  const toSVGX = (i) => (i / (n - 1)) * 480
  const toSVGY = (pct) => H - (pct / 100) * H

  const pathD = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${toSVGX(p.x)},${toSVGY(p.y)}`).join(' ')
  const whiteArea = `${pathD} L${toSVGX(n-1)},${H/2} L0,${H/2} Z`
  const blackArea = `${pathD} L${toSVGX(n-1)},0 L0,0 Z`

  const curX = currentMove < n ? toSVGX(currentMove) : toSVGX(n-1)
  const curY = currentMove < n ? toSVGY(points[currentMove]?.y ?? 50) : H/2

  // Blunder/mistake markers
  const markers = annotations.map((ann, i) => {
    if (!['blunder','mistake','brilliant'].includes(ann.class)) return null
    const idx = i + 1
    if (idx >= n) return null
    return {
      x: toSVGX(idx),
      y: toSVGY(points[idx]?.y ?? 50),
      class: ann.class,
      color: CLASS_META[ann.class]?.color,
    }
  }).filter(Boolean)

  return (
    <div style={{ padding: '8px 12px 4px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ fontSize: 11, color: 'var(--text-3)', marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1, fontWeight: 600 }}>Evaluation</div>
      <svg
        width="100%"
        height={H}
        viewBox={`0 0 480 ${H}`}
        preserveAspectRatio="none"
        style={{ display: 'block', cursor: 'pointer', borderRadius: 4, overflow: 'visible' }}
        onClick={(e) => {
          if (!onSeek) return
          const rect = e.currentTarget.getBoundingClientRect()
          const relX = (e.clientX - rect.left) / rect.width
          const idx = Math.round(relX * (n - 1))
          onSeek(Math.max(0, Math.min(n - 1, idx)))
        }}
      >
        <defs>
          <clipPath id="egClipWhite"><rect x={0} y={H/2} width={480} height={H/2} /></clipPath>
          <clipPath id="egClipBlack"><rect x={0} y={0} width={480} height={H/2} /></clipPath>
          <linearGradient id="egGradWhite" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.3)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.08)" />
          </linearGradient>
          <linearGradient id="egGradBlack" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(0,0,0,0.5)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.1)" />
          </linearGradient>
        </defs>

        {/* Background */}
        <rect width={480} height={H} fill="var(--bg-1)" rx={4} />

        {/* White advantage */}
        <path d={whiteArea} fill="url(#egGradWhite)" clipPath="url(#egClipWhite)" />
        {/* Black advantage */}
        <path d={blackArea} fill="url(#egGradBlack)" clipPath="url(#egClipBlack)" />

        {/* Center line */}
        <line x1={0} y1={H/2} x2={480} y2={H/2} stroke="rgba(255,255,255,0.15)" strokeWidth={1} />

        {/* Eval line */}
        <path d={pathD} fill="none" stroke="rgba(96,165,250,0.8)" strokeWidth={1.5} strokeLinejoin="round" />

        {/* Blunder/mistake dots */}
        {markers.map((m, i) => (
          <circle key={i} cx={m.x} cy={m.y} r={3} fill={m.color} opacity={0.9} />
        ))}

        {/* Current position */}
        <line x1={curX} y1={0} x2={curX} y2={H} stroke="rgba(255,255,255,0.2)" strokeWidth={1} strokeDasharray="3,3" />
        <circle cx={curX} cy={curY} r={4} fill="#f59e0b" stroke="#fff" strokeWidth={1.5} />
      </svg>
    </div>
  )
}
