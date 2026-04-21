import { useEffect, useRef } from 'react'
import { CLASS_META } from '../lib/chess.js'

export default function MoveList({ moves = [], annotations = [], currentMove, onSelect }) {
  const activeRef = useRef(null)

  useEffect(() => {
    if (activeRef.current) {
      activeRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    }
  }, [currentMove])

  const rows = []
  for (let i = 0; i < moves.length; i += 2) {
    rows.push([moves[i], moves[i + 1]])
  }

  return (
    <div style={{
      flex: 1,
      overflowY: 'auto',
      padding: '6px 4px',
    }}>
      {rows.map((pair, ri) => (
        <div key={ri} style={{
          display: 'flex',
          alignItems: 'center',
          borderRadius: 4,
          padding: '1px 6px',
        }}>
          {/* Move number */}
          <span style={{
            width: 28, flexShrink: 0,
            fontSize: 12, color: 'var(--text-3)',
            fontFamily: 'var(--mono)',
          }}>{ri + 1}.</span>

          {/* White + black move */}
          {[0, 1].map(side => {
            const mv = pair[side]
            if (!mv) return <span key={side} style={{ flex: 1 }} />
            const idx = ri * 2 + side
            const ann = annotations[idx]
            const isActive = currentMove === idx + 1
            const meta = ann ? CLASS_META[ann.class] : null

            return (
              <button
                key={side}
                ref={isActive ? activeRef : null}
                onClick={() => onSelect(idx + 1)}
                style={{
                  flex: 1,
                  padding: '4px 8px',
                  margin: '1px 2px',
                  background: isActive ? 'var(--bg-4)' : 'transparent',
                  border: isActive ? '1px solid var(--border-light)' : '1px solid transparent',
                  borderRadius: 5,
                  cursor: 'pointer',
                  color: meta ? meta.color : 'var(--text-0)',
                  fontSize: 13,
                  fontWeight: isActive ? 600 : 400,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 3,
                  transition: 'all 0.12s',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                }}
              >
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{mv.san}</span>
                {meta?.symbol && (
                  <span style={{ fontSize: 11, opacity: 0.85, flexShrink: 0, fontWeight: 700 }}>
                    {meta.symbol}
                  </span>
                )}
                {ann && (
                  <span style={{
                    width: 6, height: 6, borderRadius: '50%',
                    background: meta?.color,
                    flexShrink: 0, marginLeft: 'auto',
                    opacity: 0.8,
                  }} />
                )}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
