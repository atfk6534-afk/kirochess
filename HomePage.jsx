import { useNavigate } from 'react-router-dom'

export default function HomePage() {
  const navigate = useNavigate()

  const features = [
    { icon: '📊', title: 'Evaluation Bar', desc: 'Live +/- score with smooth animation after every move' },
    { icon: '🤖', title: 'Stockfish Engine', desc: 'Depth 18 analysis with 3 engine lines per position' },
    { icon: '🚨', title: 'Move Classification', desc: 'Brilliant · Great · Best · Excellent · Good · Inaccuracy · Mistake · Blunder' },
    { icon: '📈', title: 'Accuracy Score', desc: 'Chess.com-style % accuracy for both players' },
    { icon: '🔍', title: 'Game Review', desc: 'Step-by-step with arrows showing best vs played move' },
    { icon: '💬', title: 'Explanations', desc: 'Simple language explanation of every mistake and blunder' },
  ]

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-0)',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* Nav */}
      <nav style={{
        height: 56, borderBottom: '1px solid var(--border)',
        display: 'flex', alignItems: 'center', padding: '0 24px',
        background: 'var(--bg-1)',
      }}>
        <span style={{
          fontSize: 22, fontWeight: 800,
          background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>♟ KiroChess</span>
        <div style={{ marginLeft: 'auto', display: 'flex', gap: 10 }}>
          <button onClick={() => navigate('/analysis')} style={{
            padding: '7px 18px', borderRadius: 8, fontSize: 14, fontWeight: 700,
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            border: 'none', color: '#fff', cursor: 'pointer',
            boxShadow: '0 2px 10px rgba(99,102,241,0.35)',
          }}>Open Analysis</button>
        </div>
      </nav>

      {/* Hero */}
      <div style={{
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '60px 24px',
        textAlign: 'center',
        gap: 0,
      }}>
        {/* Badge */}
        <div style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '5px 14px', borderRadius: 20, marginBottom: 28,
          background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)',
          fontSize: 12, color: '#a78bfa', fontWeight: 600, letterSpacing: 0.5,
        }}>
          ⚡ 100% Free · Powered by Stockfish
        </div>

        <h1 style={{
          fontSize: 'clamp(36px, 6vw, 68px)',
          fontWeight: 900,
          lineHeight: 1.1,
          marginBottom: 20,
          maxWidth: 700,
        }}>
          <span style={{
            background: 'linear-gradient(135deg, #f0f0f8, #9ca3af)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>Chess Analysis</span>
          <br />
          <span style={{
            background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>Like Chess.com</span>
          <br />
          <span style={{
            background: 'linear-gradient(135deg, #34d399, #22c55e)',
            WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          }}>But Free.</span>
        </h1>

        <p style={{
          fontSize: 18, color: 'var(--text-2)', maxWidth: 520,
          lineHeight: 1.7, marginBottom: 40,
        }}>
          Full game review with move classifications, accuracy scores, engine lines, and human-readable explanations — all free, all in your browser.
        </p>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button onClick={() => navigate('/analysis')} style={{
            padding: '14px 32px', borderRadius: 10, fontSize: 16, fontWeight: 800,
            background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
            border: 'none', color: '#fff', cursor: 'pointer',
            boxShadow: '0 4px 20px rgba(99,102,241,0.4)',
            transition: 'transform 0.15s, box-shadow 0.15s',
          }}
            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 8px 30px rgba(99,102,241,0.5)' }}
            onMouseLeave={e => { e.currentTarget.style.transform = ''; e.currentTarget.style.boxShadow = '0 4px 20px rgba(99,102,241,0.4)' }}
          >
            ⚡ Start Analyzing
          </button>
        </div>

        {/* Feature grid */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 16,
          maxWidth: 900,
          width: '100%',
          marginTop: 80,
        }}>
          {features.map((f, i) => (
            <div key={i} style={{
              padding: '20px 20px',
              background: 'var(--bg-2)',
              border: '1px solid var(--border)',
              borderRadius: 12,
              textAlign: 'left',
              transition: 'border-color 0.2s',
            }}
              onMouseEnter={e => e.currentTarget.style.borderColor = 'var(--border-light)'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--border)'}
            >
              <div style={{ fontSize: 28, marginBottom: 10 }}>{f.icon}</div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-0)', marginBottom: 6 }}>{f.title}</div>
              <div style={{ fontSize: 12, color: 'var(--text-3)', lineHeight: 1.6 }}>{f.desc}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer style={{
        textAlign: 'center', padding: '16px 24px',
        borderTop: '1px solid var(--border)',
        fontSize: 12, color: 'var(--text-3)',
      }}>
        KiroChess — Free chess analysis · Powered by Stockfish
      </footer>
    </div>
  )
}
