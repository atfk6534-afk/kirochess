import { CLASS_META } from '../lib/chess.js'

function AccuracyRing({ value, label, color }) {
  const radius = 36
  const stroke = 6
  const circumference = 2 * Math.PI * radius
  const progress = (value / 100) * circumference

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ position: 'relative', width: 90, height: 90 }}>
        <svg width={90} height={90} style={{ transform: 'rotate(-90deg)' }}>
          <circle cx={45} cy={45} r={radius} fill="none" stroke="var(--bg-4)" strokeWidth={stroke} />
          <circle
            cx={45} cy={45} r={radius} fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeDasharray={circumference}
            strokeDashoffset={circumference - progress}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)' }}
          />
        </svg>
        <div style={{
          position: 'absolute', inset: 0,
          display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <span style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1 }}>{value}</span>
          <span style={{ fontSize: 9, color: 'var(--text-3)', fontWeight: 600, marginTop: 1 }}>%</span>
        </div>
      </div>
      <div style={{ fontSize: 12, color: 'var(--text-2)', fontWeight: 600 }}>{label}</div>
    </div>
  )
}

function accColor(acc) {
  if (acc >= 90) return '#22c55e'
  if (acc >= 75) return '#84cc16'
  if (acc >= 60) return '#f59e0b'
  if (acc >= 45) return '#f97316'
  return '#ef4444'
}

export default function AccuracySummary({ accuracy, annotations, header = {} }) {
  if (!annotations?.length) return (
    <div style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-3)', fontSize: 13 }}>
      Run analysis to see your accuracy summary
    </div>
  )

  const counts = {}
  for (const ann of annotations) {
    counts[ann.class] = (counts[ann.class] || 0) + 1
  }

  const ordered = ['brilliant', 'great', 'best', 'excellent', 'good', 'inaccuracy', 'mistake', 'blunder']

  return (
    <div style={{ padding: '16px' }} className="fade-in">
      {/* Player info */}
      {(header.White || header.Black) && (
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          padding: '10px 14px', borderRadius: 8,
          background: 'var(--bg-3)', marginBottom: 16,
          fontSize: 13, gap: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 18 }}>♔</span>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-0)' }}>{header.White || 'White'}</div>
              {header.WhiteElo && <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{header.WhiteElo}</div>}
            </div>
          </div>
          <div style={{ color: 'var(--text-3)', alignSelf: 'center' }}>vs</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexDirection: 'row-reverse', textAlign: 'right' }}>
            <span style={{ fontSize: 18 }}>♚</span>
            <div>
              <div style={{ fontWeight: 600, color: 'var(--text-0)' }}>{header.Black || 'Black'}</div>
              {header.BlackElo && <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{header.BlackElo}</div>}
            </div>
          </div>
        </div>
      )}

      {/* Accuracy rings */}
      <div style={{ display: 'flex', justifyContent: 'center', gap: 32, marginBottom: 20 }}>
        <AccuracyRing value={accuracy.white} label="White" color={accColor(accuracy.white)} />
        <AccuracyRing value={accuracy.black} label="Black" color={accColor(accuracy.black)} />
      </div>

      {/* Move breakdown */}
      <div style={{ borderRadius: 8, overflow: 'hidden', border: '1px solid var(--border)' }}>
        {ordered.map(cls => {
          const cnt = counts[cls] || 0
          const meta = CLASS_META[cls]
          const total = annotations.length
          const pct = total ? Math.round((cnt / total) * 100) : 0

          return (
            <div key={cls} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              padding: '8px 12px',
              borderBottom: '1px solid var(--border)',
              opacity: cnt === 0 ? 0.35 : 1,
            }}>
              <span style={{ fontSize: 16, width: 22, textAlign: 'center' }}>{meta.emoji}</span>
              <span style={{ flex: 1, fontSize: 13, color: meta.color, fontWeight: 500 }}>{meta.label}</span>
              <div style={{ width: 80, height: 6, background: 'var(--bg-4)', borderRadius: 3, overflow: 'hidden' }}>
                <div style={{
                  width: `${pct}%`, height: '100%',
                  background: meta.color, borderRadius: 3,
                  transition: 'width 0.8s ease',
                }} />
              </div>
              <span style={{ width: 24, textAlign: 'right', fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--text-1)', fontWeight: 600 }}>{cnt}</span>
            </div>
          )
        })}
      </div>

      {/* Result */}
      {header.Result && (
        <div style={{
          marginTop: 14, textAlign: 'center',
          padding: '8px', borderRadius: 6,
          background: 'var(--bg-3)', fontSize: 13, color: 'var(--text-2)',
        }}>
          Result: <strong style={{ color: 'var(--text-0)' }}>{header.Result}</strong>
          {header.Termination && ` · ${header.Termination}`}
        </div>
      )}
    </div>
  )
}
