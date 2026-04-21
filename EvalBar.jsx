import { evalBarPercent, formatScore } from '../lib/chess.js'

export default function EvalBar({ cpFromWhite = 0, isMate = false, mateIn = 0, height = 480, orientation = 'vertical' }) {
  const whitePct = evalBarPercent(cpFromWhite)
  const blackPct = 100 - whitePct

  const scoreStr = isMate
    ? (mateIn > 0 ? `+M${mateIn}` : `-M${Math.abs(mateIn)}`)
    : (() => {
        const v = cpFromWhite / 100
        return v >= 0 ? `+${v.toFixed(1)}` : v.toFixed(1)
      })()

  const isWhiteAhead = cpFromWhite >= 0

  return (
    <div style={{
      display: 'flex',
      flexDirection: orientation === 'vertical' ? 'column' : 'row',
      alignItems: 'center',
      gap: 6,
      marginRight: orientation === 'vertical' ? 10 : 0,
      marginBottom: orientation === 'horizontal' ? 8 : 0,
    }}>
      {orientation === 'vertical' ? (
        <div style={{
          width: 26,
          height,
          borderRadius: 6,
          overflow: 'hidden',
          border: '1px solid var(--border)',
          position: 'relative',
          background: '#111',
          flexShrink: 0,
        }}>
          {/* Black region (top) */}
          <div style={{
            position: 'absolute', top: 0, left: 0, right: 0,
            height: `${blackPct}%`,
            background: 'linear-gradient(180deg, #1a1a1a 0%, #2d2d2d 100%)',
            transition: 'height 0.6s cubic-bezier(0.4,0,0.2,1)',
          }} />
          {/* White region (bottom) */}
          <div style={{
            position: 'absolute', bottom: 0, left: 0, right: 0,
            height: `${whitePct}%`,
            background: 'linear-gradient(0deg, #f8f8f8 0%, #e0e0e0 100%)',
            transition: 'height 0.6s cubic-bezier(0.4,0,0.2,1)',
          }} />
          {/* Center line */}
          <div style={{
            position: 'absolute', top: '50%', left: 0, right: 0,
            height: 1, background: 'rgba(255,255,255,0.15)',
          }} />
          {/* Score badge */}
          <div style={{
            position: 'absolute',
            [isWhiteAhead ? 'bottom' : 'top']: 4,
            left: 0, right: 0,
            textAlign: 'center',
            fontSize: 9,
            fontWeight: 700,
            fontFamily: 'var(--mono)',
            color: isWhiteAhead ? '#333' : '#ccc',
            lineHeight: 1,
            padding: '2px 0',
          }}>
            {scoreStr}
          </div>
        </div>
      ) : (
        <div style={{
          height: 20,
          width: '100%',
          borderRadius: 4,
          overflow: 'hidden',
          border: '1px solid var(--border)',
          display: 'flex',
          position: 'relative',
        }}>
          <div style={{ width: `${whitePct}%`, background: '#e0e0e0', transition: 'width 0.5s ease' }} />
          <div style={{ flex: 1, background: '#1a1a1a' }} />
        </div>
      )}

      {orientation === 'vertical' && (
        <div style={{
          fontSize: 11,
          fontWeight: 700,
          fontFamily: 'var(--mono)',
          color: cpFromWhite > 0 ? '#e8e8e8' : cpFromWhite < 0 ? '#888' : '#666',
          textAlign: 'center',
          letterSpacing: '-0.5px',
        }}>
          {scoreStr}
        </div>
      )}
    </div>
  )
}
