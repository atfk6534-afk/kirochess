import { useState, useEffect, useRef, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import ChessBoard from '../components/ChessBoard.jsx'
import EvalBar from '../components/EvalBar.jsx'
import EvalGraph from '../components/EvalGraph.jsx'
import MoveList from '../components/MoveList.jsx'
import MoveAnnotationPanel from '../components/MoveAnnotationPanel.jsx'
import AccuracySummary from '../components/AccuracySummary.jsx'
import PGNInput from '../components/PGNInput.jsx'
import { useStockfish, parseEngineOutput, ENGINE_STATUS } from '../hooks/useStockfish.js'
import {
  parsePGN,
  classifyMove,
  scoreToWhitePerspective,
  calculateAccuracy,
} from '../lib/chess.js'

const DEPTH = 18

export default function AnalysisPage() {
  const { gameId } = useParams()
  const navigate = useNavigate()
  const { status: engineStatus, analyze, stop } = useStockfish()

  // Game data
  const [gameData, setGameData] = useState(null)      // { moves, positions, header }
  const [annotations, setAnnotations] = useState([])   // per-move analysis results
  const [evalHistory, setEvalHistory] = useState([])   // { cpFromWhite, isMate, mateIn } per position
  const [accuracy, setAccuracy] = useState({ white: 0, black: 0 })

  // Navigation
  const [currentMove, setCurrentMove] = useState(0)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [analysisProgress, setAnalysisProgress] = useState(0)

  // UI
  const [tab, setTab] = useState('analysis')
  const [flipped, setFlipped] = useState(false)
  const [autoPlay, setAutoPlay] = useState(false)
  const [showPGNModal, setShowPGNModal] = useState(!gameId)
  const autoPlayRef = useRef(null)
  const analysisRef = useRef(false)

  // Keyboard navigation
  useEffect(() => {
    const handler = (e) => {
      if (e.target.tagName === 'TEXTAREA' || e.target.tagName === 'INPUT') return
      if (e.key === 'ArrowLeft')  setCurrentMove(m => Math.max(0, m - 1))
      if (e.key === 'ArrowRight') setCurrentMove(m => gameData ? Math.min(gameData.positions.length - 1, m + 1) : m)
      if (e.key === 'ArrowUp')    setCurrentMove(0)
      if (e.key === 'ArrowDown')  setCurrentMove(gameData ? gameData.positions.length - 1 : 0)
      if (e.key === 'f' || e.key === 'F') setFlipped(f => !f)
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [gameData])

  // Auto-play
  useEffect(() => {
    clearInterval(autoPlayRef.current)
    if (autoPlay && gameData) {
      autoPlayRef.current = setInterval(() => {
        setCurrentMove(m => {
          if (m >= gameData.positions.length - 1) {
            setAutoPlay(false)
            return m
          }
          return m + 1
        })
      }, 1000)
    }
    return () => clearInterval(autoPlayRef.current)
  }, [autoPlay, gameData])

  // Load PGN
  const handleLoadPGN = useCallback((pgnText) => {
    const data = parsePGN(pgnText)
    if (!data || !data.moves.length) return false

    stop()
    setAnnotations([])
    setEvalHistory([])
    setAccuracy({ white: 0, black: 0 })
    setCurrentMove(0)
    setAnalysisProgress(0)
    setGameData(data)
    setShowPGNModal(false)
    return true
  }, [stop])

  // Run full analysis
  const runAnalysis = useCallback(async () => {
    if (!gameData || isAnalyzing || engineStatus !== ENGINE_STATUS.READY) return

    setIsAnalyzing(true)
    setAnnotations([])
    setEvalHistory([])
    analysisRef.current = true

    const { positions, moves } = gameData
    const newEvals = []
    const newAnnotations = []

    for (let i = 0; i < positions.length; i++) {
      if (!analysisRef.current) break

      setAnalysisProgress(Math.round((i / positions.length) * 100))

      try {
        const lines = await analyze(positions[i], DEPTH)
        const { pvs, bestmove } = parseEngineOutput(lines)

        // Scores are always from side-to-move perspective from engine
        // Convert to white perspective
        const isBlackToMove = positions[i].includes(' b ')
        const topPV = pvs[0]
        const cpFromWhite = topPV
          ? scoreToWhitePerspective(topPV.score, isBlackToMove)
          : 0

        newEvals.push({
          cpFromWhite,
          isMate: topPV?.isMate ?? false,
          mateIn: topPV?.mateIn ?? 0,
          pvs,
          bestmove,
        })

        // Annotate the move THAT LED TO this position (i > 0)
        if (i > 0 && moves[i - 1]) {
          const prevEval = newEvals[i - 1]
          const currEval = newEvals[i]
          const move = moves[i - 1]
          const isWhiteMove = move.color === 'w'

          // cpLoss from mover's perspective:
          // White wants higher cpFromWhite, black wants lower
          const prevScore = prevEval.cpFromWhite
          const currScore = currEval.cpFromWhite
          const cpLoss = isWhiteMove
            ? Math.max(0, prevScore - currScore)
            : Math.max(0, currScore - prevScore)

          const wasBestMove = prevEval.bestmove
            ? (move.uci === prevEval.bestmove || move.uci === prevEval.bestmove.slice(0, 4))
            : false

          const cls = classifyMove(cpLoss, wasBestMove)

          newAnnotations.push({
            ...move,
            class: cls,
            cpLoss,
            scoreAfter: currScore,
            scoreBefore: prevScore,
            bestMove: prevEval.bestmove,
            pvs: currEval.pvs,
          })
        }

        // Update state incrementally
        setEvalHistory([...newEvals])
        setAnnotations([...newAnnotations])
      } catch (err) {
        console.warn('Analysis error at position', i, err)
        newEvals.push({ cpFromWhite: newEvals[newEvals.length - 1]?.cpFromWhite ?? 0, pvs: [], bestmove: null })
        if (i > 0 && moves[i - 1]) {
          newAnnotations.push({ ...moves[i - 1], class: 'good', cpLoss: 0, scoreAfter: 0, pvs: [] })
        }
      }
    }

    if (analysisRef.current) {
      // Final accuracy calculation
      const acc = {
        white: calculateAccuracy(newAnnotations, 'w'),
        black: calculateAccuracy(newAnnotations, 'b'),
      }
      setAccuracy(acc)
      setAnalysisProgress(100)
    }

    analysisRef.current = false
    setIsAnalyzing(false)
  }, [gameData, isAnalyzing, engineStatus, analyze])

  const abortAnalysis = () => {
    analysisRef.current = false
    stop()
    setIsAnalyzing(false)
  }

  // Current position data
  const currentFen = gameData?.positions[currentMove] ?? null
  const currentAnnotation = annotations[currentMove - 1] ?? null
  const currentEval = evalHistory[currentMove] ?? evalHistory[evalHistory.length - 1] ?? null
  const lastMove = currentMove > 0 ? gameData?.moves[currentMove - 1] : null

  // Arrows for best move vs played move
  const arrows = []
  if (currentAnnotation?.bestMove && currentAnnotation.bestMove !== currentAnnotation.uci) {
    arrows.push({
      from: currentAnnotation.bestMove.slice(0, 2),
      to: currentAnnotation.bestMove.slice(2, 4),
      color: 'green',
    })
  }
  if (currentAnnotation && ['blunder', 'mistake', 'inaccuracy'].includes(currentAnnotation.class)) {
    arrows.push({
      from: currentAnnotation.from,
      to: currentAnnotation.to,
      color: currentAnnotation.class === 'blunder' ? 'red' : 'orange',
    })
  }

  const totalMoves = gameData?.positions.length ?? 0

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--bg-0)',
      display: 'flex',
      flexDirection: 'column',
    }}>
      {/* ── TOP NAV ── */}
      <nav style={{
        height: 52,
        borderBottom: '1px solid var(--border)',
        display: 'flex',
        alignItems: 'center',
        padding: '0 20px',
        gap: 14,
        flexShrink: 0,
        background: 'var(--bg-1)',
      }}>
        {/* Logo */}
        <button onClick={() => navigate('/')} style={{
          fontSize: 20, fontWeight: 800,
          background: 'linear-gradient(135deg, #60a5fa, #a78bfa)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          padding: 0, cursor: 'pointer', border: 'none',
        }}>♟ KiroChess</button>

        <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />

        {/* Game title */}
        {gameData?.header && (
          <div style={{ fontSize: 13, color: 'var(--text-2)' }}>
            {gameData.header.White || 'White'} vs {gameData.header.Black || 'Black'}
            {gameData.header.Date && <span style={{ color: 'var(--text-3)', marginLeft: 6 }}>· {gameData.header.Date}</span>}
          </div>
        )}

        {/* Right side */}
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 8 }}>
          {/* Engine status pill */}
          <div style={{
            padding: '3px 10px', borderRadius: 20, fontSize: 11, fontWeight: 600,
            background: engineStatus === ENGINE_STATUS.READY ? 'rgba(34,197,94,0.12)' :
              engineStatus === ENGINE_STATUS.LOADING ? 'rgba(251,191,36,0.12)' : 'rgba(239,68,68,0.12)',
            color: engineStatus === ENGINE_STATUS.READY ? '#4ade80' :
              engineStatus === ENGINE_STATUS.LOADING ? '#fbbf24' : '#f87171',
            border: `1px solid ${engineStatus === ENGINE_STATUS.READY ? 'rgba(34,197,94,0.25)' :
              engineStatus === ENGINE_STATUS.LOADING ? 'rgba(251,191,36,0.25)' : 'rgba(239,68,68,0.25)'}`,
            display: 'flex', alignItems: 'center', gap: 5,
          }}>
            <span style={{
              width: 6, height: 6, borderRadius: '50%',
              background: 'currentColor',
              animation: engineStatus === ENGINE_STATUS.LOADING ? 'pulse 1s infinite' : 'none',
            }} />
            {engineStatus === ENGINE_STATUS.READY ? 'Stockfish Ready' :
              engineStatus === ENGINE_STATUS.LOADING ? 'Loading Engine...' : 'Engine Error'}
          </div>

          <button onClick={() => setShowPGNModal(true)} style={{
            padding: '5px 14px', borderRadius: 7, fontSize: 13, fontWeight: 600,
            background: 'var(--bg-3)', border: '1px solid var(--border)',
            color: 'var(--text-1)', cursor: 'pointer',
          }}>+ Load PGN</button>

          {gameData && !isAnalyzing && (
            <button onClick={runAnalysis} disabled={engineStatus !== ENGINE_STATUS.READY} style={{
              padding: '5px 16px', borderRadius: 7, fontSize: 13, fontWeight: 700,
              background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
              border: 'none', color: '#fff', cursor: 'pointer',
              boxShadow: '0 2px 8px rgba(99,102,241,0.3)',
            }}>⚡ Analyze</button>
          )}

          {isAnalyzing && (
            <button onClick={abortAnalysis} style={{
              padding: '5px 14px', borderRadius: 7, fontSize: 13, fontWeight: 600,
              background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.3)',
              color: '#f87171', cursor: 'pointer',
            }}>■ Stop ({analysisProgress}%)</button>
          )}
        </div>
      </nav>

      {/* ── PROGRESS BAR ── */}
      {isAnalyzing && (
        <div style={{ height: 2, background: 'var(--bg-3)', flexShrink: 0 }}>
          <div style={{
            height: '100%',
            width: `${analysisProgress}%`,
            background: 'linear-gradient(90deg, #3b82f6, #6366f1)',
            transition: 'width 0.4s ease',
            boxShadow: '0 0 8px rgba(99,102,241,0.6)',
          }} />
        </div>
      )}

      {/* ── MAIN LAYOUT ── */}
      <div style={{
        display: 'flex',
        flex: 1,
        overflow: 'hidden',
        padding: '16px',
        gap: 16,
        justifyContent: 'center',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
      }}>
        {/* LEFT: Eval bar + board + controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10, flexShrink: 0 }}>
          {/* Top player label (black) */}
          <PlayerLabel
            name={flipped ? (gameData?.header?.White || 'White') : (gameData?.header?.Black || 'Black')}
            elo={flipped ? gameData?.header?.WhiteElo : gameData?.header?.BlackElo}
            color={flipped ? 'white' : 'black'}
            accuracy={flipped ? accuracy.white : accuracy.black}
            hasAccuracy={annotations.length > 0}
          />

          {/* Board row */}
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 0 }}>
            <EvalBar
              cpFromWhite={currentEval?.cpFromWhite ?? 0}
              isMate={currentEval?.isMate ?? false}
              mateIn={currentEval?.mateIn ?? 0}
              height={480}
            />
            <ChessBoard
              fen={currentFen}
              flipped={flipped}
              lastMove={lastMove}
              arrows={arrows}
              squareSize={60}
            />
          </div>

          {/* Bottom player label (white) */}
          <PlayerLabel
            name={flipped ? (gameData?.header?.Black || 'Black') : (gameData?.header?.White || 'White')}
            elo={flipped ? gameData?.header?.BlackElo : gameData?.header?.WhiteElo}
            color={flipped ? 'black' : 'white'}
            accuracy={flipped ? accuracy.black : accuracy.white}
            hasAccuracy={annotations.length > 0}
          />

          {/* Controls */}
          <div style={{ display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center' }}>
            <NavBtn icon="⏮" onClick={() => setCurrentMove(0)} title="Go to start" />
            <NavBtn icon="◀" onClick={() => setCurrentMove(m => Math.max(0, m - 1))} title="Previous move (←)" />
            <NavBtn
              icon={autoPlay ? '⏸' : '▶'}
              onClick={() => setAutoPlay(p => !p)}
              title="Auto-play"
              active={autoPlay}
              wide
            />
            <NavBtn icon="▶" onClick={() => setCurrentMove(m => Math.min(totalMoves - 1, m + 1))} title="Next move (→)" />
            <NavBtn icon="⏭" onClick={() => setCurrentMove(totalMoves - 1)} title="Go to end" />
            <div style={{ width: 1, height: 20, background: 'var(--border)', margin: '0 4px' }} />
            <NavBtn icon="⇅" onClick={() => setFlipped(f => !f)} title="Flip board (F)" />
          </div>

          {/* Move indicator */}
          <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-3)', height: 16 }}>
            {gameData && `Move ${currentMove} / ${totalMoves - 1}`}
          </div>
        </div>

        {/* RIGHT: Sidebar */}
        <div style={{
          width: 300,
          background: 'var(--bg-1)',
          border: '1px solid var(--border)',
          borderRadius: 12,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          maxHeight: 640,
          flexShrink: 0,
        }}>
          {/* Tabs */}
          <div style={{
            display: 'flex',
            borderBottom: '1px solid var(--border)',
            flexShrink: 0,
          }}>
            {[['analysis', 'Analysis'], ['summary', 'Summary']].map(([id, label]) => (
              <button key={id} onClick={() => setTab(id)} style={{
                flex: 1, padding: '11px 0',
                background: tab === id ? 'var(--bg-2)' : 'transparent',
                border: 'none',
                borderBottom: tab === id ? '2px solid var(--accent)' : '2px solid transparent',
                color: tab === id ? 'var(--accent)' : 'var(--text-3)',
                fontSize: 13, fontWeight: tab === id ? 700 : 500,
                cursor: 'pointer', transition: 'all 0.15s',
              }}>{label}</button>
            ))}
          </div>

          {tab === 'analysis' && (
            <>
              {/* Eval graph */}
              {evalHistory.length >= 2 && (
                <EvalGraph
                  evalHistory={evalHistory}
                  annotations={annotations}
                  currentMove={currentMove}
                  onSeek={setCurrentMove}
                />
              )}

              {/* Move list */}
              {gameData?.moves.length > 0 && (
                <MoveList
                  moves={gameData.moves}
                  annotations={annotations}
                  currentMove={currentMove}
                  onSelect={setCurrentMove}
                />
              )}

              {/* Analysis detail */}
              <div style={{ borderTop: '1px solid var(--border)', flexShrink: 0, minHeight: 120 }}>
                {gameData ? (
                  <MoveAnnotationPanel
                    annotation={currentAnnotation}
                    moveNumber={currentMove}
                    isBlackMove={currentMove % 2 === 0}
                  />
                ) : (
                  <EmptyState onLoad={() => setShowPGNModal(true)} />
                )}
              </div>
            </>
          )}

          {tab === 'summary' && (
            <div style={{ flex: 1, overflowY: 'auto' }}>
              <AccuracySummary
                accuracy={accuracy}
                annotations={annotations}
                header={gameData?.header}
              />
            </div>
          )}
        </div>
      </div>

      {/* Keyboard hint */}
      <div style={{
        textAlign: 'center', fontSize: 11, color: 'var(--text-3)',
        padding: '0 0 10px', flexShrink: 0,
      }}>
        ← → navigate · F flip board · ↑ start · ↓ end
      </div>

      {/* PGN Modal */}
      {showPGNModal && (
        <PGNInput
          onLoad={handleLoadPGN}
          onClose={gameData ? () => setShowPGNModal(false) : undefined}
        />
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  )
}

// ── Sub-components ────────────────────────────────────────────────────────────
function NavBtn({ icon, onClick, title, active, wide }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        width: wide ? 48 : 36, height: 36,
        borderRadius: 7,
        background: active ? 'var(--accent)' : 'var(--bg-3)',
        border: `1px solid ${active ? 'var(--accent)' : 'var(--border)'}`,
        color: active ? '#fff' : 'var(--text-1)',
        fontSize: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer', transition: 'all 0.12s',
        flexShrink: 0,
      }}
      onMouseEnter={e => { if (!active) e.currentTarget.style.borderColor = 'var(--border-light)' }}
      onMouseLeave={e => { if (!active) e.currentTarget.style.borderColor = 'var(--border)' }}
    >
      {icon}
    </button>
  )
}

function PlayerLabel({ name, elo, color, accuracy, hasAccuracy }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '6px 12px', borderRadius: 8,
      background: 'var(--bg-2)', border: '1px solid var(--border)',
      width: 506,
    }}>
      <span style={{ fontSize: 22 }}>{color === 'white' ? '♔' : '♚'}</span>
      <div style={{ flex: 1 }}>
        <span style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-0)' }}>{name}</span>
        {elo && <span style={{ fontSize: 12, color: 'var(--text-3)', marginLeft: 6 }}>({elo})</span>}
      </div>
      {hasAccuracy && (
        <div style={{
          fontSize: 13, fontWeight: 700, fontFamily: 'var(--mono)',
          color: accuracy >= 85 ? '#4ade80' : accuracy >= 70 ? '#fbbf24' : '#f87171',
        }}>
          {accuracy}%
        </div>
      )}
    </div>
  )
}

function EmptyState({ onLoad }) {
  return (
    <div style={{
      padding: 28, textAlign: 'center',
    }}>
      <div style={{ fontSize: 40, marginBottom: 10 }}>♟</div>
      <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-0)', marginBottom: 6 }}>No game loaded</div>
      <div style={{ fontSize: 13, color: 'var(--text-3)', marginBottom: 16 }}>Load a PGN to start analyzing with Stockfish engine</div>
      <button onClick={onLoad} style={{
        padding: '8px 20px', borderRadius: 8,
        background: 'linear-gradient(135deg, #3b82f6, #6366f1)',
        border: 'none', color: '#fff', fontSize: 13, fontWeight: 700,
        cursor: 'pointer',
      }}>Load a Game</button>
    </div>
  )
}
