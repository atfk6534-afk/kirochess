import { useState } from 'react'

const SAMPLE_PGNS = [
  {
    label: 'Immortal Game (Anderssen)',
    pgn: `[White "Anderssen"]
[Black "Kieseritzky"]
[Result "1-0"]
1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5
8. Nh4 Qg5 9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8
15. Bxf4 Qf6 16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6
21. Nxg7+ Kd8 22. Qf6+ Nxf6 23. Be7# 1-0`,
  },
  {
    label: 'Opera Game (Morphy)',
    pgn: `[White "Morphy"]
[Black "Allies"]
[Result "1-0"]
1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7
8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7
14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`,
  },
  {
    label: 'Modern game',
    pgn: `1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6
8. c3 O-O 9. h3 Nb8 10. d4 Nbd7 11. Nbd2 Bb7 12. Bc2 Re8 13. Nf1 Bf8
14. Ng3 g6 15. d5 c6 16. dxc6 Bxc6 17. Nf5 Nc5 18. Bg5 h6 19. Bxf6 Qxf6
20. Nd6 Bxd6 21. Qxd6 Rad8 22. Qxf6 1-0`,
  },
]

export default function PGNInput({ onLoad, onClose }) {
  const [pgn, setPgn] = useState('')
  const [error, setError] = useState('')

  const handleLoad = () => {
    if (!pgn.trim()) {
      setError('Please paste a PGN or choose a sample game')
      return
    }
    const ok = onLoad(pgn.trim())
    if (ok === false) {
      setError('Invalid PGN — please check the format and try again')
    }
  }

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 100,
      background: 'rgba(0,0,0,0.75)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      padding: 16,
    }}
      onClick={(e) => e.target === e.currentTarget && onClose?.()}
    >
      <div style={{
        background: 'var(--bg-2)',
        border: '1px solid var(--border)',
        borderRadius: 14,
        padding: 28,
        width: '100%',
        maxWidth: 560,
        boxShadow: '0 40px 80px rgba(0,0,0,0.6)',
      }} className="slide-up">
        <div style={{ display: 'flex', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-0)' }}>Load a Game</h2>
            <p style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 2 }}>Paste PGN notation to analyze with Stockfish</p>
          </div>
          {onClose && (
            <button onClick={onClose} style={{
              marginLeft: 'auto', width: 32, height: 32, borderRadius: 8,
              background: 'var(--bg-3)', color: 'var(--text-2)', fontSize: 18,
            }}>×</button>
          )}
        </div>

        {/* Sample games */}
        <div style={{ marginBottom: 14 }}>
          <div style={{ fontSize: 11, color: 'var(--text-3)', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 8, fontWeight: 600 }}>Sample Games</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {SAMPLE_PGNS.map((s, i) => (
              <button key={i} onClick={() => { setPgn(s.pgn); setError('') }} style={{
                padding: '5px 12px', borderRadius: 6,
                background: 'var(--bg-3)', border: '1px solid var(--border)',
                color: 'var(--text-1)', fontSize: 12, fontWeight: 500,
                cursor: 'pointer', transition: 'all 0.12s',
              }}
                onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--accent)'}
                onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {/* PGN textarea */}
        <textarea
          value={pgn}
          onChange={e => { setPgn(e.target.value); setError('') }}
          placeholder="[Event &quot;...&quot;]&#10;[White &quot;...&quot;]&#10;[Black &quot;...&quot;]&#10;&#10;1. e4 e5 2. Nf3 ..."
          rows={8}
          style={{
            width: '100%', padding: '12px 14px',
            background: 'var(--bg-1)', border: `1px solid ${error ? 'var(--red)' : 'var(--border)'}`,
            borderRadius: 8, color: 'var(--text-0)',
            fontSize: 13, fontFamily: 'var(--mono)',
            resize: 'vertical', lineHeight: 1.6,
            outline: 'none', transition: 'border-color 0.15s',
          }}
          onFocus={e => e.currentTarget.style.borderColor = 'var(--accent)'}
          onBlur={e => e.currentTarget.style.borderColor = error ? 'var(--red)' : 'var(--border)'}
        />

        {error && <div style={{ fontSize: 12, color: 'var(--red)', marginTop: 6 }}>{error}</div>}

        <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
          {onClose && (
            <button onClick={onClose} style={{
              flex: 1, padding: '10px', borderRadius: 8,
              background: 'var(--bg-3)', border: '1px solid var(--border)',
              color: 'var(--text-1)', fontSize: 14, fontWeight: 600,
            }}>Cancel</button>
          )}
          <button onClick={handleLoad} style={{
            flex: 2, padding: '10px', borderRadius: 8,
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            border: 'none', color: '#fff', fontSize: 14, fontWeight: 700,
            cursor: 'pointer', boxShadow: '0 4px 12px rgba(99,102,241,0.3)',
          }}>
            ▶ Load & Analyze
          </button>
        </div>
      </div>
    </div>
  )
}
