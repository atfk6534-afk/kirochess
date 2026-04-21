import { Chess } from 'chess.js'

// ── Move Classification ────────────────────────────────────────────────────────
export const CLASS = {
  BRILLIANT:  'brilliant',
  GREAT:      'great',
  BEST:       'best',
  EXCELLENT:  'excellent',
  GOOD:       'good',
  INACCURACY: 'inaccuracy',
  MISTAKE:    'mistake',
  BLUNDER:    'blunder',
}

export const CLASS_META = {
  brilliant:  { label: 'Brilliant!!', color: '#1baca6', symbol: '!!', emoji: '💎', bg: 'rgba(27,172,166,0.15)' },
  great:      { label: 'Great!',      color: '#5c8bb0', symbol: '!',  emoji: '⚡', bg: 'rgba(92,139,176,0.15)' },
  best:       { label: 'Best',        color: '#97af8b', symbol: '',   emoji: '✓',  bg: 'rgba(151,175,139,0.15)' },
  excellent:  { label: 'Excellent',   color: '#96bc4b', symbol: '!',  emoji: '✨', bg: 'rgba(150,188,75,0.15)' },
  good:       { label: 'Good',        color: '#96bc4b', symbol: '',   emoji: '👍', bg: 'rgba(150,188,75,0.1)' },
  inaccuracy: { label: 'Inaccuracy',  color: '#f0c15f', symbol: '?!', emoji: '⚠️', bg: 'rgba(240,193,95,0.15)' },
  mistake:    { label: 'Mistake',     color: '#e07e31', symbol: '?',  emoji: '❌', bg: 'rgba(224,126,49,0.15)' },
  blunder:    { label: 'Blunder',     color: '#c93838', symbol: '??', emoji: '💀', bg: 'rgba(201,56,56,0.15)' },
}

export function classifyMove(cpLoss, wasBestMove) {
  if (wasBestMove) return CLASS.BEST
  if (cpLoss <= 0)   return CLASS.BEST
  if (cpLoss <= 10)  return CLASS.EXCELLENT
  if (cpLoss <= 25)  return CLASS.GOOD
  if (cpLoss <= 50)  return CLASS.INACCURACY
  if (cpLoss <= 100) return CLASS.MISTAKE
  return CLASS.BLUNDER
}

export function scoreToWhitePerspective(score, isBlackToMove) {
  return isBlackToMove ? -score : score
}

export function formatScore(cp, isMate, mateIn) {
  if (isMate) return mateIn > 0 ? `+M${mateIn}` : `-M${Math.abs(mateIn)}`
  const v = cp / 100
  return v >= 0 ? `+${v.toFixed(2)}` : v.toFixed(2)
}

export function evalBarPercent(cpFromWhite) {
  // Sigmoid-like mapping: ±10 pawns → 0-100%
  const x = cpFromWhite / 100
  return 50 + (Math.atan(x * 0.4) / Math.PI) * 100
}

// ── PGN Parsing ────────────────────────────────────────────────────────────────
export function parsePGN(pgn) {
  const game = new Chess()
  let success = false

  try {
    game.loadPgn(pgn, { sloppy: true })
    success = true
  } catch {
    // try as move list
    const cleaned = pgn
      .replace(/\[.*?\]/g, '')
      .replace(/\{[^}]*\}/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/\d+\.(\.\.)?/g, '')
      .replace(/1-0|0-1|1\/2-1\/2|\*/g, '')
    const tokens = cleaned.trim().split(/\s+/).filter(Boolean)

    const g2 = new Chess()
    for (const tok of tokens) {
      try {
        if (!g2.move(tok, { sloppy: true })) break
      } catch { break }
    }
    if (g2.history().length > 0) {
      return extractMoveData(g2)
    }
  }

  if (success) return extractMoveData(game)
  return null
}

function extractMoveData(game) {
  const history = game.history({ verbose: true })
  const chess = new Chess()
  const positions = [chess.fen()]

  for (const move of history) {
    chess.move(move)
    positions.push(chess.fen())
  }

  // chess.js v1 header() returns null for missing fields — sanitize them
  const rawHeader = game.header ? game.header() : {}
  const header = Object.fromEntries(
    Object.entries(rawHeader).filter(([, v]) => v !== null && v !== undefined && v !== '??' && v !== '????.??.??')
  )

  return {
    moves: history.map(m => ({
      san: m.san,
      // chess.js v1 provides 'lan' (long algebraic) which is identical to UCI format
      uci: m.lan || (m.from + m.to + (m.promotion || '')),
      from: m.from,
      to: m.to,
      color: m.color,
      piece: m.piece,
      captured: m.captured || null,
      flags: m.flags,
    })),
    positions,
    header,
  }
}

// ── Accuracy Calculation ───────────────────────────────────────────────────────
export function calculateAccuracy(annotations, color) {
  const moves = annotations.filter((_, i) =>
    color === 'w' ? i % 2 === 0 : i % 2 === 1
  )
  if (!moves.length) return 100

  // Chess.com-style formula: acc = avg(100 * e^(-0.004 * cpLoss))
  const scores = moves.map(m => {
    const loss = Math.min(m.cpLoss ?? 0, 1000)
    return 100 * Math.exp(-0.004 * loss)
  })
  return Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
}

// ── Board helpers ──────────────────────────────────────────────────────────────
export const FILES = ['a','b','c','d','e','f','g','h']
export const RANKS = ['8','7','6','5','4','3','2','1']

export const PIECE_SVG_CHARS = {
  wK:'♔', wQ:'♕', wR:'♖', wB:'♗', wN:'♘', wP:'♙',
  bK:'♚', bQ:'♛', bR:'♜', bB:'♝', bN:'♞', bP:'♟',
}

export function sqToCoords(sq, flipped = false, squareSize = 60) {
  const f = FILES.indexOf(sq[0])
  const r = RANKS.indexOf(sq[1])
  const fi = flipped ? 7 - f : f
  const ri = flipped ? 7 - r : r
  return {
    x: fi * squareSize + squareSize / 2,
    y: ri * squareSize + squareSize / 2,
  }
}

export function generateExplanation(ann) {
  const { class: cls, cpLoss, san, bestMove } = ann
  const best = bestMove && bestMove !== ann.uci ? ` The engine suggests ${bestMove} instead.` : ''

  switch (cls) {
    case 'blunder':
      return `${san} is a serious blunder that loses around ${Math.round(cpLoss / 100 * 10) / 10} pawns of advantage.${best} Look for moves that keep your pieces safe and avoid hanging material.`
    case 'mistake':
      return `${san} is a mistake that gives away about ${Math.round(cpLoss / 100 * 10) / 10} pawns.${best} A more careful move could have kept the balance.`
    case 'inaccuracy':
      return `${san} is slightly inaccurate, costing about ${Math.round(cpLoss / 100 * 10) / 10} pawns.${best} There was a slightly better option available.`
    case 'best':
      return `${san} is the engine's top choice! Perfect move.`
    case 'excellent':
      return `${san} is an excellent move — nearly optimal play.`
    case 'good':
      return `${san} is a solid, good move.`
    case 'brilliant':
      return `${san} is a brilliant move — a high-level sacrifice or deep tactical idea!`
    case 'great':
      return `${san} is a great move that finds an important resource.`
    default:
      return `${san} is a reasonable move in this position.`
  }
}
