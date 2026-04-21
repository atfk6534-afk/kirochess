import { CLASS_META, generateExplanation, formatScore } from '../lib/chess.js'

export default function MoveAnnotationPanel({ annotation, moveNumber, isBlackMove }) {
  if (!annotation) return (
    <div style={{
      padding: '20px 16px',
      color: 'var(--text-3)',
      textAlign: 'center',
      fontSize: 13,
    }}>
      Click a move to see analysis
    </div>
  )

  const meta = CLASS_META[annotation.class]
  const explanation = generateExplanation(annotation)
  const scoreAfter = annotation.scoreAfter ?? 0
  const scoreBefore = annotation.scoreBefore ?? 0

  const fmtScore = (cp) => {
    const v = cp / 100
    return v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2)
  }

  return (
    <div style={{ padding: '12px 14px' }} className="fade-in">
      {/* Classification badge */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '10px 14px',
        borderRadius: 8,
        background: meta.bg,
        border: `1px solid ${meta.color}44`,
        marginBottom: 12,
      }}>
        <span style={{ fontSize: 26, lineHeight: 1 }}>{meta.emoji}</span>
        <div style={{ flex: 1 }}>
          <div style={{ color: meta.color, fontWeight: 700, fontSize: 15 }}>
            {meta.label} {meta.symbol && <span style={{ fontFamily: 'var(--mono)' }}>{meta.symbol}</span>}
          </div>
          <div style={{ color: 'var(--text-2)', fontSize: 12, marginTop: 1 }}>
            {isBlackMove ? `${Math.ceil(moveNumber / 2)}...` : `${Math.ceil(moveNumber / 2)}.`} {annotation.san}
          </div>
        </div>
        {/* Score delta */}
        <div style={{ textAlign: 'right' }}>
          <div style={{
            fontFamily: 'var(--mono)',
            fontSize: 13,
            fontWeight: 600,
            color: scoreAfter > 0 ? '#e8e8e8' : scoreAfter < 0 ? 'var(--text-2)' : 'var(--text-2)',
          }}>
            {fmtScore(scoreAfter)}
          </div>
          {annotation.cpLoss > 5 && (
            <div style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--c-blunder)', marginTop: 1 }}>
              -{(annotation.cpLoss / 100).toFixed(2)}
            </div>
          )}
        </div>
      </div>

      {/* Explanation */}
      <div style={{
        padding: '10px 12px',
        borderRadius: 6,
        background: 'var(--bg-3)',
        fontSize: 13,
        color: 'var(--text-1)',
        lineHeight: 1.6,
        marginBottom: 12,
      }}>
        {explanation}
      </div>

      {/* Best move row */}
      {annotation.bestMove && annotation.bestMove !== annotation.uci && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '8px 12px',
          borderRadius: 6,
          background: 'rgba(34,197,94,0.08)',
          border: '1px solid rgba(34,197,94,0.25)',
          marginBottom: 12,
          fontSize: 13,
        }}>
          <span style={{ color: '#22c55e', fontSize: 16 }}>✓</span>
          <span style={{ color: 'var(--text-1)' }}>Best move:</span>
          <code style={{
            fontFamily: 'var(--mono)',
            fontWeight: 700,
            color: '#4ade80',
            background: 'rgba(34,197,94,0.1)',
            padding: '1px 6px',
            borderRadius: 4,
          }}>{annotation.bestMove}</code>
          {annotation.pvs?.[0]?.score !== undefined && (
            <span style={{ marginLeft: 'auto', fontFamily: 'var(--mono)', fontSize: 12, color: '#4ade80' }}>
              {fmtScore(annotation.pvs[0].score)}
            </span>
          )}
        </div>
      )}

      {/* Top engine lines */}
      {annotation.pvs?.length > 0 && (
        <div>
          <div style={{
            fontSize: 11,
            color: 'var(--text-3)',
            textTransform: 'uppercase',
            letterSpacing: 1,
            fontWeight: 600,
            marginBottom: 6,
          }}>Engine Lines</div>
          {annotation.pvs.slice(0, 3).map((pv, i) => (
            <div key={i} style={{
              display: 'flex',
              gap: 8,
              padding: '5px 0',
              fontSize: 12,
              color: i === 0 ? '#86efac' : 'var(--text-2)',
              borderBottom: i < 2 ? '1px solid var(--border)' : 'none',
              alignItems: 'center',
            }}>
              <span style={{ color: 'var(--text-3)', width: 14, flexShrink: 0, fontFamily: 'var(--mono)' }}>{i + 1}.</span>
              <span style={{ fontFamily: 'var(--mono)', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {pv.moves?.slice(0, 5).join(' ') || '—'}
              </span>
              <span style={{
                fontFamily: 'var(--mono)',
                color: pv.score > 0 ? '#86efac' : pv.score < 0 ? '#f87171' : 'var(--text-2)',
                flexShrink: 0,
              }}>
                {pv.isMate ? `M${Math.abs(pv.mateIn)}` : fmtScore(pv.score)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
